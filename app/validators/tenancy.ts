import vine from '@vinejs/vine'

export const transfer = vine.create({ password: vine.string().maxLength(128) })
export const create = vine.create({ name: vine.string().trim().minLength(1).maxLength(120) })
export const invite = vine.create({
  email: vine.string().trim().toLowerCase().email().maxLength(254),
})
export const accept = vine.create({
  tenantId: vine.string().uuid(),
  token: vine.string().regex(/^[\w-]{43}$/),
})
