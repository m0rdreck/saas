import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { forgotValidator, resetValidator, verifyValidator } from '#validators/user'
import { consumeLink, sendLink } from '../core/identity/tokens.js'
import { reject, signOut } from '../core/identity/session.js'

export default class IdentityController {
  async verify(ctx: HttpContext) {
    const { token } = await ctx.request.validateUsing(verifyValidator)
    const ok = await consumeLink(token, { purpose: 'verify', userId: ctx.auth.getUserOrFail().id })
    if (!ok) return reject(ctx, '/verify-email', 'token', 'Lien invalide ou expiré.')
    return ctx.response.redirect('/app')
  }

  async resend(ctx: HttpContext) {
    const user = ctx.auth.getUserOrFail()
    if (user.verifiedAt) return ctx.response.redirect('/app')
    const sent = await sendLink(user, 'verify')
    ctx.session.flash(
      sent ? 'success' : 'error',
      sent ? 'Nouveau lien envoyé.' : 'Envoi impossible. Réessayez plus tard.'
    )
    return ctx.response.redirect('/verify-email')
  }

  async forgot(ctx: HttpContext) {
    const { email } = await ctx.request.validateUsing(forgotValidator)
    const user = await User.findBy('email', email)
    if (user && !user.disabledAt) await sendLink(user, 'reset')
    ctx.session.flash('success', 'Si ce compte existe, un lien vous sera envoyé.')
    return ctx.response.redirect('/login')
  }

  async reset(ctx: HttpContext) {
    const { token, password } = await ctx.request.validateUsing(resetValidator)
    const ok = await consumeLink(token, { purpose: 'reset', password, userId: ctx.auth.user?.id })
    if (!ok) return reject(ctx, '/reset-password', 'token', 'Lien invalide ou expiré.')
    return signOut(ctx)
  }
}
