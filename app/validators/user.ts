import vine from '@vinejs/vine'

const email = () => vine.string().trim().toLowerCase().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(128)
const credentials = () => ({
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})
const token = () => vine.string().regex(/^[A-Za-z0-9_-]{43}$/)

export const signupValidator = vine.create({
  fullName: vine.string().trim().maxLength(120).nullable().optional(),
  email: email(),
  ...credentials(),
})
export const loginValidator = vine.create({
  email: email(),
  password: vine.string().maxLength(128),
})
export const forgotValidator = vine.create({ email: email() })
export const verifyValidator = vine.create({ token: token() })
export const resetValidator = vine.create({ token: token(), ...credentials() })
