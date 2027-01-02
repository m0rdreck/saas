import type { QueryClientContract } from '@adonisjs/lucid/types/database'
import saas from '#config/saas'
import { fail } from '../tenancy/access.js'
type Subscription = {
  state: 'trial' | 'active' | 'grace' | 'read_only' | 'expired'
  plan_key: string
  trial_end: Date | null
  access_until: Date | null
  read_only_until: Date | null
  period_end: Date | null
}
export function effectiveState(sub: Subscription, now = new Date()) {
  if (sub.state === 'expired') return 'expired'
  const end = sub.state === 'trial' ? sub.trial_end : (sub.access_until ?? sub.period_end)
  if (sub.state !== 'read_only' && end && now < end) return sub.state
  const readUntil =
    sub.read_only_until ??
    (end && new Date(end.getTime() + saas.billingLifecycle.readOnlyDays * 86400000))
  return readUntil && now < readUntil ? 'read_only' : 'expired'
}
export async function entitlement(db: QueryClientContract, tenantId: string, lock = false) {
  const query = db.from('subscriptions').where('tenant_id', tenantId)
  if (lock) query.forUpdate()
  const sub: Subscription | null = await query.first()
  if (!sub) fail(403, 'Abonnement indisponible.')
  const state = effectiveState(sub)
  return {
    state,
    key: sub.plan_key,
    trialEnd: sub.trial_end,
    readOnly: state === 'read_only' || state === 'expired',
  }
}
