import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import Stripe from 'stripe'
import db from '@adonisjs/lucid/services/db'
import { Browser } from '#tests/helpers/browser'

// Identifiants Stripe : verifySandboxWebhook/receive valident /^(evt|sub|cus)_\w+$/,
// or \w exclut le tiret des UUID -> on les retire.
const id = (prefix: string) => `${prefix}_${randomUUID().replaceAll('-', '')}`

/** POST brut signé vers le webhook, hors CSRF (route exemptée), comme Stripe. */
const deliver = (signature: string, event: Record<string, unknown>) =>
  new Browser().visit('/webhooks/stripe', event, false, { 'stripe-signature': signature })

test('NEG-22.03/.04/.05 webhook Stripe : signature, client inconnu, idempotence', async ({
  assert,
}) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET!
  const customer = id('cus') // inconnu : aucune ligne dans subscriptions
  const subscription = id('sub')
  const forgedEvent = id('evt')
  const signedEvent = id('evt')
  const build = (eventId: string) => ({
    id: eventId,
    object: 'event',
    livemode: false,
    type: 'customer.subscription.updated',
    data: { object: { id: subscription, object: 'subscription', customer } },
  })
  // Signature calculée sur les octets JSON.stringify exacts que le Browser renverra.
  const sign = (event: Record<string, unknown>, key = secret) =>
    Stripe.webhooks.generateTestHeaderString({
      payload: JSON.stringify(event),
      secret: key,
      timestamp: Math.floor(Date.now() / 1000),
    })
  const rows = (eventId: string) =>
    db.from('webhook_events').where({ provider: 'stripe', event_id: eventId })

  try {
    // NEG-22.03 — signature d'un mauvais secret : rejet 400 avant tout effet, aucune ligne.
    const forged = build(forgedEvent)
    const rejected = await deliver(sign(forged, id('whsec')), forged)
    assert.equal(rejected.status, 400)
    assert.lengthOf(await rows(forgedEvent), 0)

    // NEG-22.04/.05 — signature valide, client inconnu, double envoi concurrent du même eventID.
    const signed = build(signedEvent)
    const header = sign(signed)
    const [a, b] = await Promise.all([deliver(header, signed), deliver(header, signed)])
    assert.equal(a.status, 204)
    assert.equal(b.status, 204)

    // Idempotence : une seule ligne (unique provider+event_id), en quarantaine faute de tenant.
    const stored = await rows(signedEvent)
    assert.lengthOf(stored, 1)
    assert.equal(stored[0].status, 'failed')
    assert.isNull(stored[0].tenant_id)
  } finally {
    await db.from('webhook_events').whereIn('event_id', [forgedEvent, signedEvent]).delete()
  }
})
