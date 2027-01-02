import Stripe from 'stripe'
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { fail } from '../tenancy/access.js'
import type { Snapshot } from './reconcile.js'
type Offer = { priceCents: number; currency: string; billingPeriod: 'month' }
export function sandbox() {
  const key = env.get('STRIPE_SECRET_KEY')?.release()
  const priceId = env.get('STRIPE_PRICE_ID')
  if (
    app.inProduction ||
    !key?.startsWith('sk_test_') ||
    !priceId?.startsWith('price_') ||
    !env.get('STRIPE_WEBHOOK_SECRET')
  )
    fail(404, 'Service indisponible.')
  return { stripe: new Stripe(key, { timeout: 5000, maxNetworkRetries: 0 }), priceId }
}
export function matches(price: Stripe.Price, priceId: string, offer: Offer) {
  return (
    price.id === priceId &&
    price.livemode === false &&
    price.active &&
    price.unit_amount === offer.priceCents &&
    price.currency === offer.currency.toLowerCase() &&
    price.recurring?.interval === offer.billingPeriod &&
    price.recurring.interval_count === 1
  )
}
export async function fetchSandbox(
  id: string,
  offer: Offer,
  { stripe, priceId } = sandbox()
): Promise<Snapshot | null> {
  const sub = await stripe.subscriptions.retrieve(id, { expand: ['latest_invoice'] })
  const item = sub.items.data[0]
  if (
    sub.livemode ||
    typeof sub.customer !== 'string' ||
    sub.items.has_more ||
    sub.items.data.length !== 1 ||
    item.quantity !== 1 ||
    !matches(item.price, priceId, offer)
  )
    return null
  const invoice = sub.latest_invoice
  return {
    id: sub.id,
    customer: sub.customer,
    status: sub.status,
    periodEnd: item.current_period_end,
    periodStart: item.current_period_start,
    endedAt: sub.ended_at,
    paid:
      !!invoice &&
      typeof invoice !== 'string' &&
      invoice.status === 'paid' &&
      invoice.amount_paid >= offer.priceCents,
  }
}

export function sandboxEnabled() {
  return (
    !app.inProduction &&
    !!env.get('STRIPE_SECRET_KEY')?.release().startsWith('sk_test_') &&
    !!env.get('STRIPE_PRICE_ID')?.startsWith('price_') &&
    !!env.get('STRIPE_WEBHOOK_SECRET')
  )
}
export async function hostedSession(
  mode: 'checkout' | 'portal',
  tenantId: string,
  customerId: string | null,
  version: number,
  offer: Offer,
  { stripe, priceId } = sandbox()
) {
  const returnUrl = new URL('/app/' + tenantId + '/dashboard', env.get('APP_URL')).href
  if (mode === 'portal' && !customerId) fail(409, 'Aucun compte de facturation.')
  try {
    if (mode === 'portal' && customerId) {
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
      })
      return { customerId, url: session.url }
    }
    const price = await stripe.prices.retrieve(priceId)
    if (!matches(price, priceId, offer)) throw new Error()
    let customer = customerId
    if (!customer) {
      const created = await stripe.customers.create(
        { metadata: { workspace: tenantId } },
        { idempotencyKey: 'customer:' + tenantId }
      )
      customer = created.id
    }
    const session = await stripe.checkout.sessions.create(
      {
        mode: 'subscription',
        customer,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: returnUrl,
        cancel_url: returnUrl,
      },
      { idempotencyKey: 'checkout:' + tenantId + ':' + version }
    )
    if (!session.url || session.livemode) throw new Error()
    return { customerId: customer, url: session.url }
  } catch {
    fail(503, 'Service de facturation indisponible.')
  }
}
