import { entitlement } from './access.js'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import { uuidv7 } from 'uuidv7'
import { fail } from '../tenancy/access.js'

export async function writablePlan(trx: Tx, tenantId: string): Promise<string> {
  const access = await entitlement(trx, tenantId, true)
  if (access.readOnly) fail(403, 'Espace en lecture seule.')
  return access.key
}
type Request = {
  tenantId: string
  feature: string
  period: string
  operation: string
  amount: number
  limit: number
  expiresAt?: Date
}
export async function reserve(
  trx: Tx,
  { tenantId, feature, period, operation, amount, limit, expiresAt }: Request
) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(limit) || limit < 0)
    fail(422, 'Quantité invalide.')
  const scope = { tenant_id: tenantId, feature_key: feature, period_key: period }
  await trx
    .table('quota_usage')
    .insert(scope)
    .onConflict(['tenant_id', 'feature_key', 'period_key'])
    .ignore()
  const usage = await trx.from('quota_usage').where(scope).forUpdate().firstOrFail()
  const previous = await trx
    .from('quota_reservations')
    .where({ tenant_id: tenantId, feature_key: feature, operation_key: operation })
    .first()
  if (previous) {
    if (
      previous.period_key !== period ||
      Number(previous.amount) !== amount ||
      previous.state === 'released'
    )
      fail(409, 'Réservation incompatible.')
    return previous.id as string
  }
  if (BigInt(usage.used) + BigInt(usage.reserved) + BigInt(amount) > BigInt(limit))
    fail(409, 'Quota dépassé.')
  const id = uuidv7()
  await trx.table('quota_reservations').insert({
    ...scope,
    id,
    operation_key: operation,
    amount,
    state: 'reserved',
    expires_at: expiresAt ?? null,
  })
  await trx
    .from('quota_usage')
    .where(scope)
    .update({ reserved: Number(usage.reserved) + amount, updated_at: new Date() })
  return id
}
export async function settle(
  trx: Tx,
  tenantId: string,
  feature: string,
  operation: string,
  state: 'committed' | 'released',
  removeStored = false
) {
  const key = { tenant_id: tenantId, feature_key: feature, operation_key: operation }
  const row = await trx.from('quota_reservations').where(key).first()
  if (!row) fail(404, 'Réservation introuvable.')
  const scope = { tenant_id: tenantId, feature_key: feature, period_key: row.period_key }
  const usage = await trx.from('quota_usage').where(scope).forUpdate().firstOrFail()
  const current = await trx.from('quota_reservations').where(key).forUpdate().firstOrFail()
  if (current.state === state) return
  const removing =
    removeStored &&
    feature === 'storage.bytes' &&
    current.state === 'committed' &&
    state === 'released'
  if (current.state !== 'reserved' && !removing) fail(409, 'Réservation déjà traitée.')
  const amount = Number(current.amount)
  await trx
    .from('quota_usage')
    .where(scope)
    .update({
      reserved: Number(usage.reserved) - (removing ? 0 : amount),
      used: Number(usage.used) + (removing ? -amount : state === 'committed' ? amount : 0),
      updated_at: new Date(),
    })
  await trx.from('quota_reservations').where(key).update({ state })
}
