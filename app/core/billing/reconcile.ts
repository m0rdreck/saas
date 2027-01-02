import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import type { Event } from '../jobs/outbox.js'
import saas from '#config/saas'

export type Snapshot = {
  id: string
  customer: string
  status: string
  paid: boolean
  periodEnd: number
  periodStart: number
  endedAt: number | null
}
export type FetchSubscription = (id: string) => Promise<Snapshot | null>
const day = 86400000
async function apply(
  trx: Tx,
  tenantId: string,
  id: string,
  fetchSubscription: FetchSubscription,
  plan: string
) {
  const where = { tenant_id: tenantId }
  const sub = await trx.from('subscriptions').where(where).forUpdate().firstOrFail()
  if (sub.stripe_subscription_id && sub.stripe_subscription_id !== id) return false
  const remote = await fetchSubscription(id)
  if (!remote || remote.id !== id || remote.customer !== sub.stripe_customer_id) return false
  const period = new Date(remote.periodEnd * 1000)
  const now = new Date()
  let until: Date
  let state: string
  if (remote.status === 'active' && remote.paid && period > now) {
    state = 'active'
    until = period
  } else if (sub.stripe_subscription_id === id && remote.status === 'past_due') {
    state = 'grace'
    until = new Date(remote.periodStart * 1000 + saas.billingLifecycle.graceDays * day)
  } else if (
    sub.stripe_subscription_id === id &&
    ['canceled', 'unpaid', 'paused'].includes(remote.status)
  ) {
    state = 'read_only'
    until = new Date((remote.endedAt ?? remote.periodStart) * 1000)
  } else return false
  const changed =
    sub.state !== state ||
    sub.provider_status !== remote.status ||
    sub.access_until?.getTime() !== until.getTime() ||
    sub.period_end?.getTime() !== period.getTime()
  await trx
    .from('subscriptions')
    .where(where)
    .update({
      last_reconciled_at: now,
      ...(changed
        ? {
            stripe_subscription_id: id,
            plan_key: plan,
            state,
            provider_status: remote.status,
            period_end: period,
            access_until: until,
            read_only_until: new Date(until.getTime() + saas.billingLifecycle.readOnlyDays * day),
            version: sub.version + 1,
          }
        : {}),
    })
  return true
}
export async function processStripe(
  event: Event,
  fetchSubscription: FetchSubscription | null,
  plan: string
) {
  if (event.kind !== 'stripe') return
  await db.transaction(async (trx) => {
    const scope = { tenant_id: event.tenantId, resource_id: event.resourceId, kind: event.kind }
    const job = await trx
      .from('outbox_events')
      .where(scope)
      .whereIn('status', ['pending', 'dispatched'])
      .forUpdate()
      .first()
    if (!job) return
    const where = {
      tenant_id: event.tenantId,
      id: event.resourceId,
      provider: 'stripe',
      status: 'queued',
    }
    const row = await trx.from('webhook_events').where(where).forUpdate().firstOrFail()
    const ok =
      fetchSubscription &&
      (await apply(trx, event.tenantId, row.provider_object_id, fetchSubscription, plan))
    await trx
      .from('webhook_events')
      .where(where)
      .update({
        status: ok ? 'processed' : 'failed',
        last_error_code: ok
          ? null
          : fetchSubscription
            ? 'inconsistent_subscription'
            : 'retries_exhausted',
        processed_at: new Date(),
      })
    await trx
      .from('outbox_events')
      .where(scope)
      .update({ status: ok ? 'processed' : 'failed' })
  })
}
export async function reconcile(
  tenantId: string,
  id: string,
  fetchSubscription: FetchSubscription,
  plan: string
) {
  return db.transaction((trx) => apply(trx, tenantId, id, fetchSubscription, plan))
}
