import { uuidv7 } from 'uuidv7'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import db from '@adonisjs/lucid/services/db'
export type Event = { tenantId: string; resourceId: string; kind: string }
export async function enqueue(tx: Tx, event: Event) {
  const id = uuidv7()
  await tx.table('outbox_events').insert({
    id,
    tenant_id: event.tenantId,
    resource_id: event.resourceId,
    kind: event.kind,
    operation_key: event.kind + ':' + event.resourceId,
  })
  return id
}
// Claim one due event. A lost dispatch becomes eligible again after the lease.
export async function relay(
  send: (event: Event) => Promise<void>,
  onExhausted: (event: Event) => Promise<void>
) {
  const event = await db.transaction(async (trx) => {
    const row = await trx
      .from('outbox_events')
      .whereIn('status', ['pending', 'dispatched'])
      .where('next_attempt_at', '<=', new Date())
      .orderBy('next_attempt_at')
      .forUpdate()
      .skipLocked()
      .first()
    if (!row) return
    await trx
      .from('outbox_events')
      .where({ id: row.id, tenant_id: row.tenant_id })
      .update({
        status: 'dispatched',
        attempts: row.attempts + 1,
        next_attempt_at: new Date(Date.now() + 300000),
      })
    return {
      exhausted: row.attempts >= 4,
      payload: { tenantId: row.tenant_id, resourceId: row.resource_id, kind: row.kind } as Event,
    }
  })
  if (!event) return false
  if (event.exhausted) await onExhausted(event.payload)
  else await send(event.payload)
  return true
}
