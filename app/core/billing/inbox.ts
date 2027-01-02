import { uuidv7 } from 'uuidv7'
import db from '@adonisjs/lucid/services/db'
import { enqueue } from '../jobs/outbox.js'
import { fail } from '../tenancy/access.js'
import { verifySandboxWebhook } from './webhook.js'

export async function receive(raw: Buffer, signature: string, secret: string) {
  const event = verifySandboxWebhook(raw, signature, secret)
  let subscription: unknown
  let customer: unknown
  switch (event.type) {
    case 'invoice.paid':
    case 'invoice.payment_failed': {
      const invoice = event.data.object
      if (invoice?.object !== 'invoice') fail(400, 'Facture invalide.')
      if (invoice.parent?.type !== 'subscription_details') return
      subscription = invoice.parent.subscription_details?.subscription
      customer = invoice.customer
      break
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object
      if (sub?.object !== 'subscription') fail(400, 'Abonnement invalide.')
      subscription = sub.id
      customer = sub.customer
      break
    }
    default:
      return
  }
  if (
    typeof subscription !== 'string' ||
    !/^sub_\w+$/.test(subscription) ||
    typeof customer !== 'string' ||
    !/^cus_\w+$/.test(customer)
  )
    fail(400, 'Abonnement invalide.')
  await db.transaction(async (trx) => {
    const mapping = await trx
      .from('subscriptions')
      .where('stripe_customer_id', customer)
      .select('tenant_id')
      .first()
    const id = uuidv7()
    const inserted = await trx
      .table('webhook_events')
      .insert({
        id,
        provider: 'stripe',
        event_id: event.id,
        type: event.type,
        provider_object_id: subscription,
        tenant_id: mapping?.tenant_id ?? null,
        status: mapping ? 'queued' : 'failed',
        last_error_code: mapping ? null : 'unknown_customer',
      })
      .onConflict(['provider', 'event_id'])
      .ignore()
      .returning('id')
    if (mapping && inserted.length)
      await enqueue(trx, { tenantId: mapping.tenant_id, kind: 'stripe', resourceId: id })
  })
}
