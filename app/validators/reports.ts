import vine from '@vinejs/vine'
import { textField } from './settings.js'
const version = () => vine.number().withoutDecimals().min(0).max(2147483646)
export const draftReport = vine.create({
  version: version(),
  summary: textField(2000),
  actions: textField(8000),
  observations: textField(4000),
  recommendations: textField(4000),
  photoIds: vine.array(vine.string().uuid()).maxLength(10).optional(),
})
export const photoVersion = vine.create({ version: version() })
export const publishReport = vine.create({
  selection: vine.literal('explicit').optional(),
  operationId: vine.string().uuid(),
  version: version(),
  interventionId: vine.string().uuid(),
  photoIds: vine.array(vine.string().uuid()).maxLength(10).optional(),
})
export const correctReport = vine.create({
  version: version(),
  reason: vine.string().trim().minLength(1).maxLength(2000),
})
export const sendReport = vine.create({
  email: vine
    .string()
    .regex(/^[^\r\n]+$/)
    .email()
    .maxLength(254),
  versionId: vine.string().uuid(),
  operationId: vine.string().uuid(),
  confirmed: vine.literal(true),
})
