import { executeProduct, failProduct } from '../product/jobs.js'
import product from '#config/product'
import { fetchSandbox } from '../core/billing/stripe.js'
import { processStripe } from '../core/billing/reconcile.js'
import { Job } from '@adonisjs/queue'
import type { Event } from '../core/jobs/outbox.js'

export default class Dispatch extends Job<Event> {
  static options = { maxRetries: 3 }
  async execute() {
    try {
      if (this.payload.kind === 'stripe')
        return await processStripe(
          this.payload,
          (id) => fetchSandbox(id, product.plans.starter),
          product.plans.starter.key
        )
      await executeProduct(this.payload)
    } catch {
      throw new Error('Outbox processing failed')
    }
  }
  async failed() {
    await failEvent(this.payload)
  }
}
export async function dispatchEvent(event: Event) {
  await Dispatch.dispatch(event)
}
export async function failEvent(event: Event) {
  if (event.kind === 'stripe') return processStripe(event, null, product.plans.starter.key)
  return failProduct(event)
}
