import type { HttpContext } from '@adonisjs/core/http'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import { uuidv7 } from 'uuidv7'
import { audit, fail, type Membership } from '../../../core/tenancy/access.js'
export type TicketState = 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed'
export const transitions: Record<string, TicketState[]> = {
  open: ['in_progress', 'waiting'],
  in_progress: ['waiting', 'resolved'],
  waiting: ['in_progress', 'resolved'],
  resolved: ['closed', 'open'],
  closed: ['open'],
}
export function move(from: string, status: TicketState, reason?: string | null) {
  if (!transitions[from]?.includes(status)) fail(409, 'Transition impossible.')
  if (['waiting', 'resolved', 'open'].includes(status) && !reason?.trim())
    fail(422, 'Motif ou résumé requis.')
  return {
    status,
    waiting_reason: status === 'waiting' ? reason : null,
    ...(status === 'closed' ? {} : { resolution: status === 'resolved' ? reason : null }),
  }
}
export async function record(
  trx: Tx,
  actor: Membership,
  ctx: HttpContext,
  id: string,
  action: string,
  reason?: string | null
) {
  await trx.table('ticket_history').insert({
    id: uuidv7(),
    tenant_id: actor.tenantId,
    ticket_id: id,
    membership_id: actor.id,
    action,
    reason: reason ?? null,
  })
  await audit(trx, actor, ctx, 'ticket.' + action, id)
}
