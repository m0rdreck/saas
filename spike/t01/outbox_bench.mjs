// Spike T01 — harnais de validation du CONTRAT OUTBOX + idempotence (ADR-0003).
//
// PÉRIMÈTRE STRICT : ce banc valide le contrat outbox (transactionnel, idempotent,
// scoped tenant) avec PostgreSQL réel. Il NE teste PAS le driver @adonisjs/queue
// et AUCUNE conclusion sur ce driver ne peut en être tirée (voir README §5).
//
// AUTONOME : `pg` uniquement (déjà installé). Aucun worker produit. Données fictives.
// Cible EXCLUSIVEMENT une base locale au nom exact spike_t01_<16 hex>, créée par
// run.sh pour cette exécution. Aucun repli sur une autre cible. Aucun DROP ici :
// le nettoyage de la base est assuré par le trap de run.sh (après création réussie).
//
//   PGDATABASE=spike_t01_<16hex> volta run --node 24.24.0 -- node spike/t01/outbox_bench.mjs
//
// Exit : 0 si tous PASS, 1 si un FAIL, 2 si refus de garde-fou, 3 si erreur banc.

import pg from 'pg'
import process from 'node:process'
import { randomBytes } from 'node:crypto'

// ---------- Garde-fous / tests de refus (documentés) ----------
// R-A : PGDATABASE doit être le nom EXACT attendu (base unique de cette exécution).
// R-B : hôte local uniquement, aucun repli silencieux vers une autre cible.
// R-C : aucun mot de passe en clair dans le code (pris de l'environnement seulement).
const NAME_RE = /^spike_t01_[0-9a-f]{16}$/
const DB = process.env.PGDATABASE
const HOST = process.env.PGHOST ?? 'localhost'

if (!DB || !NAME_RE.test(DB)) {
  console.error(
    `REFUS (R-A) : PGDATABASE="${DB ?? ''}" ne correspond pas à ^spike_t01_[0-9a-f]{16}$.`
  )
  process.exit(2)
}
if (HOST !== 'localhost' && HOST !== '127.0.0.1') {
  console.error(`REFUS (R-B) : PGHOST="${HOST}" — cible locale uniquement, aucun repli.`)
  process.exit(2)
}

const cfg = {
  host: HOST,
  port: Number(process.env.PGPORT ?? 5433),
  user: process.env.PGUSER ?? 'app',
  database: DB, // pas de valeur par défaut : aucune autre cible possible
  password: process.env.PGPASSWORD, // R-C : jamais en dur ; undefined si absent
}

const pool = new pg.Pool(cfg)
const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`)
}

async function q(sql, params) {
  const c = await pool.connect()
  try {
    return await c.query(sql, params)
  } finally {
    c.release()
  }
}

// Schéma NEUF par passage (scénario). Aucun DROP, aucune réutilisation, aucune
// suppression d'un schéma préexistant. Le nom est généré ici (identifiant sûr).
async function freshSchema(tag) {
  const s = `spk_${tag}_${randomBytes(6).toString('hex')}`
  await q(`CREATE SCHEMA "${s}"`) // exclusif (pas de IF NOT EXISTS)
  await q(`
    CREATE TABLE "${s}".outbox_events (
      id              bigserial PRIMARY KEY,
      tenant_id       text NOT NULL,
      operation_key   text NOT NULL,
      UNIQUE (tenant_id, operation_key),
      status          text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','processing','processed','failed')),
      attempts        int NOT NULL DEFAULT 0 CHECK (attempts >= 0),
      max_attempts    int NOT NULL DEFAULT 5,
      next_attempt_at timestamptz NOT NULL DEFAULT now(),
      last_error      text,
      created_at      timestamptz NOT NULL DEFAULT now()
    )`)
  await q(`
    CREATE TABLE "${s}".effects (
      id            bigserial PRIMARY KEY,
      tenant_id     text NOT NULL,
      operation_key text NOT NULL,
      UNIQUE (tenant_id, operation_key)
    )`)
  return s
}

// Enqueue dans la transaction de l'appelant.
async function enqueue(client, s, tenantId, opKey) {
  const result = await client.query(
    `INSERT INTO "${s}".outbox_events (tenant_id, operation_key) VALUES ($1,$2) RETURNING id`,
    [tenantId, opKey]
  )
  return result.rows[0].id
}

// Effet métier idempotent ; renvoie true si effet neuf.
async function applyEffect(client, s, tenantId, opKey) {
  const r = await client.query(
    `INSERT INTO "${s}".effects (tenant_id, operation_key) VALUES ($1,$2)
       ON CONFLICT (tenant_id, operation_key) DO NOTHING RETURNING id`,
    [tenantId, opKey]
  )
  return r.rowCount === 1
}

async function countEffects(s, tenantId, opKey) {
  const r = await q(
    `SELECT count(*)::int n FROM "${s}".effects WHERE tenant_id=$1 AND operation_key=$2`,
    [tenantId, opKey]
  )
  return r.rows[0].n
}

async function transaction(fn) {
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    const result = await fn(c)
    await c.query('COMMIT')
    return result
  } catch (error) {
    await c.query('ROLLBACK')
    throw error
  } finally {
    c.release()
  }
}

function commitEnqueue(s, tenantId, opKey) {
  return transaction((c) => enqueue(c, s, tenantId, opKey))
}

// Relire la ligne dans le périmètre du tenant, y compris au rejeu.
function dispatchOne(s, tenantId, id) {
  return transaction(async (c) => {
    const {
      rows: [job],
    } = await c.query(
      `SELECT * FROM "${s}".outbox_events
       WHERE tenant_id=$1 AND id=$2 AND status='pending'
       FOR UPDATE SKIP LOCKED`,
      [tenantId, id]
    )
    if (!job) return false
    await applyEffect(c, s, tenantId, job.operation_key)
    await c.query(
      `UPDATE "${s}".outbox_events SET status='processed' WHERE tenant_id=$1 AND id=$2`,
      [tenantId, id]
    )
    return true
  })
}

// ---------- Scénarios (schéma neuf chacun) ----------

async function f2_rollback() {
  const s = await freshSchema('f2')
  const op = 'f2-rollback'
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    await enqueue(c, s, 'A', op)
    await c.query('ROLLBACK') // la transaction métier échoue APRÈS enqueue
  } finally {
    c.release()
  }
  const jobs = (
    await q(`SELECT count(*)::int n FROM "${s}".outbox_events WHERE operation_key=$1`, [op])
  ).rows[0].n
  const effects = await countEffects(s, 'A', op)
  check(
    'F2 rollback : aucun job fantôme ni effet',
    jobs === 0 && effects === 0,
    `jobs=${jobs} effets=${effects}`
  )
}

async function f1_idempotence() {
  const s = await freshSchema('f1')
  const op = 'f1-idem'
  const id = await commitEnqueue(s, 'A', op)
  // Effet déjà validé, traitement interrompu avant acquittement.
  const created = await transaction((c) => applyEffect(c, s, 'A', op))
  const replay = await dispatchOne(s, 'A', id)
  const effects = await countEffects(s, 'A', op)
  check(
    'F1 rejeu après effet durable',
    created && replay && effects === 1 && !(await dispatchOne(s, 'A', id))
  )
}

async function f4_isolation_ab() {
  const s = await freshSchema('f4')
  const op = 'f4-iso'
  const id = await commitEnqueue(s, 'B', op)
  const refused = !(await dispatchOne(s, 'A', id))
  const before = await countEffects(s, 'B', op)
  const accepted = await dispatchOne(s, 'B', id)
  const effA = await countEffects(s, 'A', op)
  const effB = await countEffects(s, 'B', op)
  check(
    'F4 isolation A/B : contexte A refusé, effet sous B seulement, zéro fuite A',
    refused && before === 0 && accepted && effA === 0 && effB === 1,
    `refusé=${refused} effetA=${effA} effetB=${effB}`
  )
}

async function concurrency() {
  const s = await freshSchema('conc')
  const op = 'conc'
  const id = await commitEnqueue(s, 'A', op)
  // 8 dispatchers concurrents sur le même job : FOR UPDATE SKIP LOCKED -> 1 gagnant.
  const runs = await Promise.all(Array.from({ length: 8 }, () => dispatchOne(s, 'A', id)))
  const processed = runs.filter(Boolean).length
  const effects = await countEffects(s, 'A', op)
  check(
    'Concurrence : 1 seul gagnant, 1 effet',
    processed === 1 && effects === 1,
    `gagnants=${processed} effets=${effects}`
  )

  // Concurrence d'enqueue de la même operation_key -> UNIQUE : 1 insert, autres rejetés.
  const s2 = await freshSchema('conc2')
  const op2 = 'conc-enq'
  const tries = await Promise.allSettled(
    Array.from({ length: 6 }, () => commitEnqueue(s2, 'A', op2))
  )
  const ok = tries.filter((t) => t.status === 'fulfilled').length
  const rows = (
    await q(`SELECT count(*)::int n FROM "${s2}".outbox_events WHERE operation_key=$1`, [op2])
  ).rows[0].n
  check(
    'Concurrence enqueue : operation_key unique, 1 insert',
    ok === 1 &&
      rows === 1 &&
      tries.every((t) => t.status === 'fulfilled' || t.reason.code === '23505'),
    `ok=${ok} lignes=${rows}`
  )
}

async function main() {
  console.log(
    `Spike T01 — CONTRAT OUTBOX (pas le driver) — base ${cfg.database}@${cfg.host}:${cfg.port}\n`
  )
  await f2_rollback()
  await f1_idempotence()
  await f4_isolation_ab()
  await concurrency()
  await pool.end()
  const failed = results.filter((r) => !r.ok)
  console.log(
    `\n${results.length - failed.length}/${results.length} PASS (contrat outbox uniquement)`
  )
  process.exit(failed.length ? 1 : 0)
}

// Préserve les erreurs : toute exception non prévue remonte et fait échouer le banc.
main().catch(async (e) => {
  console.error('ERREUR banc :', e.stack || e.message)
  try {
    await pool.end()
  } catch {}
  process.exit(3)
})
