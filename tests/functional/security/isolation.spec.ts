import { test } from '@japa/runner'
import { randomUUID, randomBytes } from 'node:crypto'
import { DateTime } from 'luxon'
import { uuidv7 } from 'uuidv7'
import mail from '@adonisjs/mail/services/main'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

async function status(result: ReturnType<Browser['visit']>) {
  const response = await result
  return response.status
}

const email = () => `${randomUUID()}@example.test`
const PASSWORD = 'Test-only password'

const verifiedUser = (address = email()) =>
  User.create({ email: address, password: PASSWORD, verifiedAt: DateTime.now() })

async function authed(user: User) {
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', { email: user.email, password: PASSWORD })
  return b
}

async function createTenant(browser: Browser) {
  const res = await browser.visit('/app/tenants', { name: 'Atelier' })
  const location = res.location ?? ''
  return location.match(/\/app\/([\w-]{36})\/dashboard/)?.[1] ?? ''
}

const inviteToken = (fake: ReturnType<typeof mail.fake>) => {
  const text = String(fake.messages.sent().at(-1)?.toJSON().message.text)
  const token = text.match(/accept#[\w-]{36}\.([\w-]{43})/)?.[1]
  if (!token) throw new Error('Expected invitation email')
  return token
}

async function membershipId(tenantId: string, userId: string) {
  const row = await db.from('memberships').where({ tenant_id: tenantId, user_id: userId }).first()
  if (!row) throw new Error('Membership fixture missing')
  return row.id as string
}

async function invitationCount(tenantId: string, address: string) {
  const rows = await db
    .from('invitations')
    .where({ tenant_id: tenantId, email_normalized: address })
    .count('* as n')
  return Number(rows[0].n)
}

/** Insère en transaction puis rollback ; renvoie le code d'erreur pg s'il y en a. */
async function insertInRollback(sql: string, bindings: (string | Date)[]) {
  const trx = await db.transaction()
  let code = ''
  let message = ''
  try {
    await trx.rawQuery(sql, bindings)
  } catch (error) {
    const err = error as { code?: string; message?: string }
    if (!err.code) throw error
    code = err.code
    message = err.message ?? ''
  } finally {
    await trx.rollback()
  }
  return { code, message }
}

const INVITATION_SQL =
  'INSERT INTO invitations (id, tenant_id, email_normalized, token_hash, invited_by_membership_id, expires_at)' +
  ' VALUES (?, ?, ?, ?, ?, ?)'
const AUDIT_SQL =
  'INSERT INTO audit_events (id, tenant_id, actor_membership_id, action, resource_type, resource_id, request_id, outcome)' +
  ' VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
const future = () => new Date(Date.now() + 3_600_000)
const isFk = (r: { code: string; message: string }) => r.code === '23503'

test.group('T04 tenant isolation', (group) => {
  group.each.setup(() => {
    return async () => {
      mail.restore()
      await db.from('rate_limits').whereLike('key', '%identity:%').delete()
    }
  })

  /** Utilisateur multi-membre : owner de A, technician de B (même session). */
  async function multiMember(fake: ReturnType<typeof mail.fake>) {
    const user = await verifiedUser()
    const session = await authed(user)
    const a = await createTenant(session)
    const ownerB = await authed(await verifiedUser())
    const b = await createTenant(ownerB)
    await ownerB.visit(`/app/${b}/invitations`, { email: user.email })
    await session.visit('/invitations/accept', { tenantId: b, token: inviteToken(fake) })
    return { user, session, a, b, ownerB }
  }

  test('ADD-07 / NEG-03.03 : deux onglets, aucune élévation, ancien onglet A reste valide', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const { session, a, b } = await multiMember(fake)

    // Positifs : owner de A, membre (technician) de B.
    assert.equal(await status(session.visit(`/app/${a}/dashboard`)), 200)
    const teamA = await session.visit(`/app/${a}/members`, undefined, true, { 'x-tenant-id': a })
    assert.equal(teamA.status, 200)
    assert.notInclude(teamA.body, b)
    assert.lengthOf(JSON.parse(teamA.body).props.members, 1)
    assert.equal(await status(session.visit(`/app/${b}/dashboard`)), 200)

    // Négatifs : pas d'élévation en B (technician -> owner only = 403).
    assert.equal(await status(session.visit(`/app/${b}/members`)), 403)
    assert.equal(await status(session.visit(`/app/${b}/invitations`, { email: email() })), 403)

    const recipient = email()
    for (const payload of [{ tenant_id: a }, { tenantId: b }, { filters: [{ tenantId: b }] }]) {
      const result = await session.visit(`/app/${a}/invitations`, { email: recipient, ...payload })
      assert.equal(result.status, 422)
    }
    assert.equal(await invitationCount(a, recipient), 0)
    assert.equal(await invitationCount(b, recipient), 0)

    // La session n'est pas l'autorité : sélectionner B ne change pas les droits
    // en A ni ne confère owner en B.
    assert.equal(await status(session.visit(`/app/tenants/${b}/select`, {})), 302)
    assert.equal(await status(session.visit(`/app/${a}/dashboard`)), 200)
    assert.equal(await status(session.visit(`/app/${b}/invitations`, { email: email() })), 403)
  })

  test('NEG-03.02 : tenantId/tenant_id en query, body imbriqué et x-tenant-id divergents refusés', async ({
    assert,
  }) => {
    mail.fake()
    const user = await verifiedUser()
    const owner = await authed(user)
    const a = await createTenant(owner)
    const stranger = await authed(await verifiedUser())
    const b = await createTenant(stranger) // UUID d'un autre tenant, pour les tentatives

    const invite = `/app/${a}/invitations`
    // Query refusée (identity middleware : toute query -> 422).
    assert.equal(await status(owner.visit(`${invite}?tenantId=${b}`, { email: email() })), 422)
    assert.equal(await status(owner.visit(`${invite}?tenant_id=${b}`, { email: email() })), 422)
    // Champ body hors whitelist (plat ou imbriqué) -> 422.
    assert.equal(await status(owner.visit(invite, { email: email(), tenant_id: b })), 422)
    assert.equal(await status(owner.visit(invite, { email: email(), tenant: { id: b } })), 422)
    // En-tête x-tenant-id divergent -> 422 (tenant middleware), sur POST et GET.
    assert.equal(
      await status(owner.visit(invite, { email: email() }, true, { 'x-tenant-id': b })),
      422
    )
    assert.equal(
      await status(owner.visit(`/app/${a}/dashboard`, undefined, true, { 'x-tenant-id': b })),
      422
    )

    for (const header of ['', b, a + ', ' + b]) {
      const result = await owner.visit(`/app/${a}/dashboard`, undefined, true, {
        'X-Tenant-ID': header,
      })
      assert.equal(result.status, 422)
    }
    assert.equal(await status(owner.visit(`/app/${a}/dashboard?filter[tenantId]=${a}`)), 422)

    // Positif : invitation valide créée sous A, rien sous B.
    const valid = email()
    assert.equal(await status(owner.visit(invite, { email: valid })), 302)
    assert.equal(await invitationCount(a, valid), 1)
    assert.equal(await invitationCount(b, valid), 0)

    assert.equal(await status(owner.visit(`/app/${a}/dashboard?tenantId=${b}`)), 422)
    assert.equal(await status(owner.visit(`/app/${a}/dashboard?filter[tenant_id]=${b}`)), 422)
  })

  test('NEG-03.04 / 404 : UUID invalide, non-membre, membre désactivé', async ({ assert }) => {
    const user = await verifiedUser()
    const owner = await authed(user)
    const a = await createTenant(owner)

    assert.equal(await status(owner.visit('/app/not-a-uuid/dashboard')), 404)
    assert.equal(await status(owner.visit(`/app/${uuidv7()}/dashboard`)), 404)

    const outsider = await authed(await verifiedUser())
    assert.equal(await status(outsider.visit(`/app/${a}/dashboard`)), 404)

    // Désactivation après connexion : la session ne donne plus accès (immédiat).
    assert.equal(await status(owner.visit(`/app/${a}/dashboard`)), 200)
    await db
      .from('memberships')
      .where({ tenant_id: a, user_id: user.id })
      .update({ status: 'disabled', disabled_at: new Date() })
    assert.equal(await status(owner.visit(`/app/${a}/dashboard`)), 404)
  })

  test('NEG-05.02 / .06 : refus croisé et révocation avant écriture', async ({ assert }) => {
    const fake = mail.fake()
    const { user, session, a, b } = await multiMember(fake)
    const foreign = await membershipId(b, user.id)
    assert.equal(await status(session.visit(`/app/${a}/members/${foreign}/disable`, {})), 404)
    assert.equal(await status(session.visit(`/app/${b}/dashboard`)), 200)
    await db
      .from('memberships')
      .where({ tenant_id: a, user_id: user.id })
      .update({ status: 'disabled', disabled_at: new Date() })
    const address = email()
    assert.equal(await status(session.visit(`/app/${a}/invitations`, { email: address })), 404)
    assert.equal(await invitationCount(a, address), 0)
    assert.equal(await status(session.visit(`/app/${b}/dashboard`)), 200)
  })

  test('NEG-06/07 : un compte multi-membre ne traverse pas les organisations', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const { session, a, b, ownerB } = await multiMember(fake)
    const address = email()
    const fields = { name: 'Atelier voisin', type: 'business', email: address }
    const create = await ownerB.visit(`/app/${b}/customers`, fields)
    assert.equal(create.status, 302)
    const path = create.location!
    const foreign = path.replace(b, a)
    const list = await session.visit(`/app/${a}/customers?q=Atelier`)
    assert.equal(JSON.parse(list.body).props.total, 0)
    assert.notInclude(list.body, address)
    for (const [url, code] of [
      [path, 403],
      [foreign, 404],
    ] as const) {
      const denied = await session.visit(url)
      assert.equal(denied.status, code)
      assert.notInclude(denied.body, address)
      assert.equal(
        await status(session.visit(url, { ...fields, version: 1 }, true, {}, 'PATCH')),
        code
      )
      assert.equal(await status(session.visit(url + '/archive', { version: 1 })), code)
    }
    for (const url of ['settings', 'customers']) {
      assert.equal(await status(session.visit(`/app/${b}/${url}`)), 403)
    }
    assert.equal(
      await status(
        session.visit(`/app/${b}/settings`, { name: 'Intrus', version: 1 }, true, {}, 'PATCH')
      ),
      403
    )
    const unchanged = await ownerB.visit(path)
    assert.equal(JSON.parse(unchanged.body).props.customer.version, 1)
  })

  test('NEG-03.06 : FK composites inter-tenant refusées (23503) par SQL, positifs valides', async ({
    assert,
  }) => {
    const userA = await verifiedUser()
    const a = await createTenant(await authed(userA))
    const userB = await verifiedUser()
    const b = await createTenant(await authed(userB))
    const ownerA = await membershipId(a, userA.id)
    const ownerB = await membershipId(b, userB.id)

    // invitations : (tenant A, membership de B) -> FK composite violée.
    const invCross = await insertInRollback(INVITATION_SQL, [
      uuidv7(),
      a,
      email(),
      randomBytes(32).toString('hex'),
      ownerB,
      future(),
    ])
    assert.isTrue(isFk(invCross), `attendu 23503, reçu ${invCross.code}`)

    // audit_events : (tenant A, membership de B) -> FK composite violée.
    const auditCross = await insertInRollback(AUDIT_SQL, [
      uuidv7(),
      a,
      ownerB,
      'member.disable',
      'member',
      uuidv7(),
      uuidv7(),
      'success',
    ])
    assert.isTrue(isFk(auditCross), `attendu 23503, reçu ${auditCross.code}`)

    // Positifs : la même paire cohérente (tenant A, membership de A) est acceptée.
    const invSame = await insertInRollback(INVITATION_SQL, [
      uuidv7(),
      a,
      email(),
      randomBytes(32).toString('hex'),
      ownerA,
      future(),
    ])
    assert.equal(invSame.code, '')
    const auditSame = await insertInRollback(AUDIT_SQL, [
      uuidv7(),
      a,
      ownerA,
      'member.disable',
      'member',
      uuidv7(),
      uuidv7(),
      'success',
    ])
    assert.equal(auditSame.code, '')
  })
})

test('NEG-22.01/02 propriétaire, technicien, tiers et données financières imposées', async ({
  assert,
}) => {
  const owner = await verifiedUser()
  const client = await authed(owner)
  const id = await createTenant(client)
  const url = '/app/' + id + '/billing/'
  const member = await verifiedUser()
  const tech = await authed(member)
  const outsider = await authed(await verifiedUser())
  await db
    .table('memberships')
    .insert({ id: uuidv7(), tenant_id: id, user_id: member.id, role: 'technician' })
  for (const action of ['checkout', 'portal']) {
    assert.equal(await status(tech.visit(url + action, { customer_id: 'cus_elsewhere' })), 403)
    assert.equal(await status(outsider.visit(url + action, {})), 404)
    assert.equal(
      await status(client.visit(url + action, { price: 1, return_url: 'https://example.test' })),
      422
    )
    assert.equal(await status(client.visit(url + action, {}, false)), 403)
  }
})

test('NEG-19 export privé en lecture seule, neutralisation CSV, révocation et effacement manuel', async ({
  assert,
}) => {
  const { prepareExport, authorizeExport } =
    await import('../../../app/modules/field_service/export.js')
  const { execFileSync } = await import('node:child_process')
  const { rm } = await import('node:fs/promises')
  const { dirname } = await import('node:path')
  const owner = await verifiedUser()
  const client = await authed(owner)
  const id = await createTenant(client)
  const other = await createTenant(client)
  const root = '/app/' + id
  const tech = await verifiedUser()
  const member = await authed(tech)
  await db
    .table('memberships')
    .insert({ id: uuidv7(), tenant_id: id, user_id: tech.id, role: 'technician' })
  for (const action of ['/exports', '/erasure']) {
    assert.equal(await status(member.visit(root + action, { confirmed: 'yes' })), 403)
    assert.equal(await status(client.visit(root + action, { path: '../private' })), 422)
  }
  assert.equal(await status(client.visit(root + '/erasure', {})), 422)
  for (const tenant of [id, other])
    await db.table('customers').insert({
      id: uuidv7(),
      tenant_id: tenant,
      type: 'business',
      name: tenant === id ? '  =1+2' : 'OTHER_TENANT',
      normalized_name: 'fixture',
    })
  const scope = { tenant_id: id }
  await db
    .from('subscriptions')
    .where(scope)
    .update({ state: 'read_only', read_only_until: new Date(Date.now() + 86400000) })
  assert.equal(await status(client.visit(root + '/erasure', { confirmed: 'yes' })), 302)
  for (let n = 0; n < 2; n++) assert.equal(await status(client.visit(root + '/exports', {})), 302)
  const requests = await db.from('data_requests').where({ ...scope, kind: 'export' })
  assert.lengthOf(requests, 1)
  const request = requests[0].id
  await assert.rejects(() => prepareExport(other, request), /indisponible/)
  const result = await prepareExport(id, request)
  try {
    const csv = execFileSync('unzip', ['-p', result.archive, 'customers.csv'], { encoding: 'utf8' })
    assert.include(csv, "'  =1+2")
    assert.notInclude(csv, 'OTHER_TENANT')
  } finally {
    await rm(dirname(result.archive), { recursive: true })
  }
  await db
    .from('memberships')
    .where({ ...scope, user_id: owner.id })
    .update({ status: 'disabled' })
  await assert.rejects(() => authorizeExport(id, request), /indisponible/)
  assert.equal(await status(client.visit(root + '/exports', {})), 404)
})
