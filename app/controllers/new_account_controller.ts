import User from '#models/user'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { signIn, reject } from '../core/identity/session.js'
import { sendLink } from '../core/identity/tokens.js'

export default class NewAccountController {
  async create({ inertia }: HttpContext) {
    return inertia.render('auth/signup', {})
  }

  async store(ctx: HttpContext) {
    const { fullName, email, password } = await ctx.request.validateUsing(signupValidator)
    let user: User
    try {
      user = await User.create({ fullName: fullName ?? null, email, password })
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !('code' in error) ||
        !('constraint' in error) ||
        error.code !== '23505' ||
        error.constraint !== 'users_email_unique'
      )
        throw error
      return reject(
        ctx,
        '/register',
        'email',
        'Inscription impossible. Essayez de vous connecter ou de récupérer votre accès.'
      )
    }
    await user.refresh()
    if (!(await sendLink(user, 'verify')))
      ctx.session.flash('error', 'Envoi impossible. Demandez un nouveau lien.')
    return signIn(ctx, user)
  }
}
