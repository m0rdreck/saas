import vine from '@vinejs/vine'
import { version, textField } from './settings.js'
const priority = () => vine.enum(['normal', 'high'])
const state = () => vine.enum(['open', 'in_progress', 'waiting', 'resolved', 'closed'])
const content = () => ({
  subject: vine.string().trim().minLength(1).maxLength(180),
  description: vine.string().trim().minLength(1).maxLength(8000),
  priority: priority(),
})
export const newTicket = vine.create({
  ...content(),
  customerId: vine.string().uuid(),
  operationId: vine.string().uuid().optional(),
})
export const editTicket = vine.create({ ...content(), version: version() })
export const transition = vine.create({
  status: state(),
  reason: textField(2000),
  version: version(),
})
export const ticketFilters = vine.create({
  status: state().optional(),
  priority: priority().optional(),
  customerId: vine.string().uuid().optional(),
  date: vine.string().optional(),
  page: vine.number().withoutDecimals().min(1).max(10000).optional(),
})
