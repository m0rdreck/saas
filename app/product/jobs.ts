import { deliver, failDelivery } from '../modules/field_service/reports/delivery.js'
import type { Event } from '../core/jobs/outbox.js'
import { generate, abandon } from '../modules/field_service/reports/generation.js'
export async function executeProduct(event: Event) {
  if (event.kind === 'delivery') return await deliver(event)
  if (event.kind !== 'publish') throw new Error('Unsupported event')
  await generate(event)
}
export async function failProduct(event: Event) {
  if (event.kind === 'delivery') return failDelivery(event)
  if (event.kind === 'publish') return abandon(event)
  throw new Error('Unsupported event')
}
