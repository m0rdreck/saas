import Stripe from 'stripe'
import { fail } from '../tenancy/access.js'

// The pilot only accepts sandbox events from its own account.
export function verifySandboxWebhook(raw: Buffer, signature: string, secret: string) {
  try {
    const timestamps = signature.split(',').filter((part) => part.startsWith('t='))
    if (!secret || timestamps.length !== 1 || !/^t=\d+$/.test(timestamps[0])) throw new Error()
    const timestamp = Number(timestamps[0].slice(2))
    if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) throw new Error()
    const event = Stripe.webhooks.constructEvent(raw, signature, secret, 300)
    if (
      event.livemode !== false ||
      event.account ||
      event.context ||
      event.object !== 'event' ||
      !/^evt_\w+$/.test(event.id)
    )
      throw new Error()
    return event
  } catch {
    fail(400, 'Notification de paiement invalide.')
  }
}
