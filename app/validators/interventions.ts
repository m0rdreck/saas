import vine from '@vinejs/vine'
import { version, textField } from './settings.js'
const details = () => ({
  description: textField(8000),
  equipment_label: textField(180),
  address_snapshot: textField(500),
  internal_notes: textField(4000),
})
const title = () => vine.string().trim().minLength(1).maxLength(180)
export const draft = vine.create({
  customerId: vine.string().uuid(),
  ticketId: vine.string().uuid().optional(),
  title: title(),
  ...details(),
})
export const schedule = vine.create({
  version: version(),
  title: title().optional(),
  ...details(),
  assigneeId: vine.string().uuid().nullable().optional(),
  plannedStart: textField(40),
  plannedEnd: textField(40),
  actualStart: textField(40),
  actualEnd: textField(40),
  reason: textField(2000),
})
export const changeStatus = vine.create({
  version: version(),
  status: vine.enum(['in_progress', 'completed', 'cancelled']),
  reason: textField(2000),
})

export const planningFields = {
  status: vine
    .enum(['draft', 'planned', 'in_progress', 'completed', 'cancelled', 'upcoming', 'unpublished'])
    .optional(),
  date: vine.string().optional(),
  customerId: vine.string().uuid().optional(),
  ticketId: vine.string().uuid().optional(),
  assigneeId: vine.string().uuid().optional(),
  q: textField(120),
  page: vine.number().withoutDecimals().min(1).max(10000).optional(),
  limit: vine.number().withoutDecimals().min(1).max(100).optional(),
}
export const planning = vine.create(planningFields)
