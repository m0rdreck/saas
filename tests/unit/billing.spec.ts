import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import Stripe from 'stripe'
import { verifySandboxWebhook } from '../../app/core/billing/webhook.js'

test('NEG-22.03/08 Stripe vérifie les octets, la date et le mode avant traitement', ({
  assert,
}) => {
  const secret = 'whsec_' + randomUUID()
  const now = Math.floor(Date.now() / 1000)
  const body = {
    id: 'evt_fixture',
    object: 'event',
    livemode: false,
    type: 'customer.subscription.updated',
    data: { object: { id: 'sub_fixture' } },
  }
  const payload = JSON.stringify(body)
  const sign = (text: string, timestamp = now) =>
    Stripe.webhooks.generateTestHeaderString({ payload: text, secret, timestamp })
  const signature = sign(payload)
  assert.equal(verifySandboxWebhook(Buffer.from(payload), signature, secret).id, body.id)
  const reject = (text: string, header: string, key = secret) =>
    assert.throws(
      () => verifySandboxWebhook(Buffer.from(text), header, key),
      /Notification de paiement invalide/
    )
  reject(payload + ' ', signature)
  reject(payload, signature, randomUUID())
  reject(payload, '')
  reject(payload, sign(payload, now - 310))
  reject(payload, sign(payload, now + 310))
  reject(payload, signature + ',t=' + now)
  for (const changes of [{ livemode: true }, { account: 'acct_other' }, { context: 'other' }]) {
    const other = JSON.stringify({ ...body, ...changes })
    reject(other, sign(other))
  }
})

test('US22 le SDK utilise le tarif serveur, le client associé et le retour interne', async ({
  assert,
}) => {
  const { hostedSession, fetchSandbox } = await import('../../app/core/billing/stripe.js')
  const { default: env } = await import('#start/env')
  const tenant = randomUUID()
  const priceId = 'price_fixture'
  const offer = { priceCents: 1990, currency: 'EUR', billingPeriod: 'month' as const }
  const price = {
    id: priceId,
    livemode: false,
    active: true,
    unit_amount: 1990,
    currency: 'eur',
    recurring: { interval: 'month', interval_count: 1 },
  }
  const calls: { path: string; params: URLSearchParams; key: string | null }[] = []
  const httpClient = Stripe.createFetchHttpClient(async (input, init) => {
    const path = new URL(String(input)).pathname
    const params = new URLSearchParams(String(init?.body ?? ''))
    calls.push({ path, params, key: new Headers(init?.headers).get('idempotency-key') })
    const fixtures: Record<string, unknown> = {
      '/v1/prices/price_fixture': price,
      '/v1/customers': { id: 'cus_fixture' },
      '/v1/checkout/sessions': { url: 'https://checkout.example.test/', livemode: false },
      '/v1/billing_portal/sessions': { url: 'https://portal.example.test/' },
      '/v1/subscriptions/sub_fixture': {
        id: 'sub_fixture',
        customer: 'cus_fixture',
        status: 'active',
        livemode: false,
        items: {
          data: [{ price, quantity: 1, current_period_start: 100, current_period_end: 200 }],
        },
        latest_invoice: { status: 'paid', amount_paid: 1990 },
      },
    }
    if (!fixtures[path]) throw new Error('Unexpected request')
    return Response.json(fixtures[path])
  })
  const gateway = {
    stripe: new Stripe('sk_test_' + randomUUID(), { httpClient, maxNetworkRetries: 0 }),
    priceId,
  }
  const opened = await hostedSession('checkout', tenant, null, 1, offer, gateway)
  assert.equal(opened.customerId, 'cus_fixture')
  const checkout = calls.at(-1)!
  assert.equal(checkout.params.get('customer'), opened.customerId)
  assert.equal(checkout.params.get('line_items[0][price]'), priceId)
  const destination = new URL('/app/' + tenant + '/dashboard', env.get('APP_URL')).href
  assert.equal(checkout.params.get('success_url'), destination)
  assert.equal(checkout.params.get('cancel_url'), destination)
  await hostedSession('checkout', tenant, opened.customerId, 1, offer, gateway)
  assert.equal(calls.at(-1)!.key, checkout.key)
  assert.isNotNull(checkout.key)
  await hostedSession('portal', tenant, opened.customerId, 1, offer, gateway)
  assert.equal(calls.at(-1)!.params.get('return_url'), destination)
  const snapshot = await fetchSandbox('sub_fixture', offer, gateway)
  assert.isTrue(snapshot?.paid)
  price.active = false
  assert.isNull(await fetchSandbox('sub_fixture', offer, gateway))
  await assert.rejects(
    () => hostedSession('checkout', tenant, null, 1, offer, gateway),
    /indisponible/
  )
  assert.equal(calls.at(-1)!.path, '/v1/prices/price_fixture')
}).timeout(10000)
