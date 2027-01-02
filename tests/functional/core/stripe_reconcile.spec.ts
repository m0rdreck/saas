import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import Stripe from 'stripe'
import { Browser } from '#tests/helpers/browser'
import { processStripe, reconcile } from '../../../app/core/billing/reconcile.js'
import { entitlement } from '../../../app/core/entitlements/access.js'
test('NEG-22.04–08 reprise, doublons, ordre, séparation et fin de droits', async ({ assert }) => {
  const tenantId = randomUUID()
  const other = randomUUID()
  const key = () => randomUUID().replaceAll('-', '')
  const customer = 'cus_' + key()
  const id = 'sub_' + key()
  const now = Math.floor(Date.now() / 1000)
  const secret = process.env.STRIPE_WEBHOOK_SECRET!
  for (const tenant of [tenantId, other]) {
    await db.table('tenants').insert({ id: tenant, name: 'Test' })
    await db.table('subscriptions').insert({
      id: randomUUID(),
      tenant_id: tenant,
      state: 'trial',
      plan_key: 'trial',
      trial_end: new Date(Date.now() + 86400000),
      stripe_customer_id: tenant === tenantId ? customer : 'cus_' + key(),
    })
  }
  const read = (tenant = tenantId) =>
    db.from('subscriptions').where('tenant_id', tenant).firstOrFail()
  async function queue(created: number, invoice = false) {
    const eventId = 'evt_' + key()
    const body = {
      id: eventId,
      created,
      object: 'event',
      livemode: false,
      type: invoice ? 'invoice.paid' : 'customer.subscription.updated',
      data: {
        object: invoice
          ? {
              object: 'invoice',
              customer,
              parent: { type: 'subscription_details', subscription_details: { subscription: id } },
            }
          : { object: 'subscription', id, customer, status: 'canceled' },
      },
    }
    const payload = JSON.stringify(body)
    const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret })
    const post = () =>
      new Browser().visit('/webhooks/stripe', body, false, { 'stripe-signature': signature })
    const replies = await Promise.all([post(), post()])
    assert.deepEqual(
      replies.map((r) => r.status),
      [204, 204]
    )
    const rows = await db.from('webhook_events').where({ tenant_id: tenantId, event_id: eventId })
    assert.lengthOf(rows, 1)
    return { kind: 'stripe', tenantId, resourceId: rows[0].id }
  }
  const first = await queue(now, true)
  const snapshot = {
    id,
    customer,
    periodStart: now,
    periodEnd: now + 86400,
    endedAt: null,
    status: 'active',
    paid: true,
  }
  let calls = 0
  const fetchSub = async () => {
    calls++
    return snapshot
  }
  await processStripe({ ...first, tenantId: other }, fetchSub, 'starter')
  await assert.rejects(
    () =>
      processStripe(
        first,
        async () => {
          throw new Error('offline')
        },
        'starter'
      ),
    /offline/
  )
  const before = await read()
  assert.equal(before.state, 'trial')
  await Promise.all([
    processStripe(first, fetchSub, 'starter'),
    processStripe(first, fetchSub, 'starter'),
  ])
  assert.equal(calls, 1)
  const active = await read()
  assert.equal(active.state, 'active')
  const old = await queue(now - 1000)
  await processStripe(old, fetchSub, 'starter')
  const same = await read()
  assert.equal(same.version, active.version)
  for (const bad of [{ ...snapshot, customer: 'cus_other' }, { ...snapshot, paid: false }, null]) {
    const wrong = await queue(now)
    await processStripe(wrong, async () => bad, 'starter')
    const row = await db
      .from('webhook_events')
      .where({ tenant_id: tenantId, id: wrong.resourceId })
      .firstOrFail()
    assert.equal(row.status, 'failed')
  }
  const grace = async (days: number) =>
    reconcile(
      tenantId,
      id,
      async () => ({ ...snapshot, status: 'past_due', periodStart: now - days * 86400 }),
      'starter'
    )
  await grace(1)
  const allowed = await entitlement(db.connection(), tenantId)
  assert.equal(allowed.state, 'grace')
  await grace(8)
  const ended = await entitlement(db.connection(), tenantId)
  assert.equal(ended.state, 'read_only')
  await reconcile(
    tenantId,
    id,
    async () => ({ ...snapshot, status: 'canceled', endedAt: now }),
    'starter'
  )
  const canceled = await read()
  assert.equal(canceled.state, 'read_only')
  const untouched = await read(other)
  assert.equal(untouched.version, 1)
})
