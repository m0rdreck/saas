import vine from '@vinejs/vine'
import { textField, emailField, version } from './settings.js'
const fields = () => ({
  name: vine.string().trim().minLength(1).maxLength(160),
  type: vine.enum(['individual', 'business']),
  email: emailField(),
  phone: textField(32),
  address: textField(500),
  city: textField(120),
  internal_notes: textField(4000),
})
export const createCustomer = vine.create(fields())
export const editCustomer = vine.create({ ...fields(), version: version() })
export const changeArchive = vine.create({ version: version() })
export const filters = vine.create({
  q: textField(120),
  archived: vine.enum(['0', '1']).optional(),
  page: vine.number().withoutDecimals().min(1).max(10000).optional(),
  limit: vine.number().withoutDecimals().min(1).max(100).optional(),
})
