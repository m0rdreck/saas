import vine from '@vinejs/vine'
export const version = () => vine.number().withoutDecimals().min(1).max(2147483646)
export const textField = (length: number) =>
  vine.string().trim().maxLength(length).nullable().optional()
export const emailField = () => vine.string().trim().email().maxLength(254).nullable().optional()
export const settings = vine.create({
  name: vine.string().trim().minLength(1).maxLength(120),
  legal_name: textField(160),
  contact_email: emailField(),
  contact_phone: textField(32),
  address: textField(500),
  removeLogo: vine.literal('yes').optional(),
  version: version(),
})
