import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import { fail } from '../tenancy/access.js'
export async function reconcileStorage(
  trx: Tx,
  tenantId: string,
  operation: string,
  actual: number,
  limit: number
) {
  const scope = { tenant_id: tenantId, feature_key: 'storage.bytes', period_key: 'lifetime' }
  const usage = await trx.from('quota_usage').where(scope).forUpdate().firstOrFail()
  const key = { ...scope, operation_key: operation, state: 'reserved' }
  const hold = await trx.from('quota_reservations').where(key).forUpdate().firstOrFail()
  const next = Number(usage.reserved) - Number(hold.amount) + actual
  if (!Number.isSafeInteger(actual) || actual < 1 || next + Number(usage.used) > limit)
    fail(409, 'Stockage insuffisant.')
  await trx.from('quota_usage').where(scope).update({ reserved: next, updated_at: new Date() })
  await trx.from('quota_reservations').where(key).update({ amount: actual })
}
