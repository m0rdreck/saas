import User from '#models/user'
import { loginValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { signIn, signOut, reject } from '../core/identity/session.js'

export default class SessionController {
  async create({ inertia }: HttpContext) {
    return inertia.render('auth/login', {})
  }

  async store(ctx: HttpContext) {
    const { email, password } = await ctx.request.validateUsing(loginValidator)
    const user = await User.verifyCredentials(email, password).catch((error) => {
      if (error.code !== 'E_INVALID_CREDENTIALS') throw error
      return null
    })
    if (!user || user.disabledAt)
      return reject(ctx, '/login', 'email', 'Identifiants incorrects.', 401)
    return signIn(ctx, user)
  }

  async destroy(ctx: HttpContext) {
    return signOut(ctx)
  }
}
