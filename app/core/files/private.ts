import { createHash } from 'node:crypto'
import drive from '@adonisjs/drive/services/main'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import { uuidv7 } from 'uuidv7'
import { reserve, settle } from '../entitlements/quota.js'
import { fail, type Membership } from '../tenancy/access.js'

export const checksum = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')
export async function stage(
  trx: Tx,
  actor: Membership,
  bytes: Buffer,
  mime: string,
  limit: number
) {
  const id = uuidv7()
  const tenantId = actor.tenantId
  const key = tenantId + '/' + id
  await reserve(trx, {
    tenantId,
    feature: 'storage.bytes',
    period: 'lifetime',
    operation: id,
    amount: bytes.length,
    limit,
    expiresAt: new Date(Date.now() + 3600000),
  })
  await trx.table('files').insert({
    id,
    tenant_id: tenantId,
    storage_key: key,
    bytes: bytes.length,
    mime_type: mime,
    checksum: checksum(bytes),
    state: 'pending',
    created_by_membership_id: actor.id,
  })
  return { id, tenantId, key }
}
type Staged = Awaited<ReturnType<typeof stage>>
export async function put(file: Staged, data: Buffer, mime: string) {
  const disk = drive.use()
  try {
    await disk.put(file.key, data, { contentType: mime, visibility: 'private' })
    const meta = await disk.getMetaData(file.key)
    if (meta.contentLength !== data.length) throw new Error('Storage size mismatch')
  } catch {
    fail(503, 'Stockage indisponible. Réessayez.')
  }
}
export async function ready(trx: Tx, file: Staged) {
  const changed = await trx
    .from('files')
    .where({ tenant_id: file.tenantId, id: file.id, state: 'pending' })
    .update({ state: 'ready' })
  if (!Number(changed)) fail(409, 'Réservation expirée.')
  await settle(trx, file.tenantId, 'storage.bytes', file.id, 'committed')
}
export async function readPrivate(tenantId: string, id: string) {
  const file = await db.from('files').where({ tenant_id: tenantId, id, state: 'ready' }).first()
  if (!file) fail(404, 'Fichier introuvable.')
  try {
    const bytes = Buffer.from(await drive.use().getBytes(file.storage_key))
    if (bytes.length !== Number(file.bytes) || checksum(bytes) !== file.checksum)
      throw new Error('Integrity mismatch')
    return bytes
  } catch {
    fail(503, 'Fichier indisponible.')
  }
}
export async function discard(tenantId: string, id: string) {
  const scope = { tenant_id: tenantId, id }
  await db.from('files').where(scope).where('state', 'pending').update({ state: 'deleting' })
  const row = await db.from('files').where(scope).where('state', 'deleting').first()
  if (!row) return
  try {
    await drive.use().delete(row.storage_key)
  } catch {
    return false
  }
  await db.transaction(async (trx) => {
    const removed = await trx.from('files').where(scope).where('state', 'deleting').delete()
    if (Number(removed)) await settle(trx, tenantId, 'storage.bytes', id, 'released', true)
  })
  return true
}
