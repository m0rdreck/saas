import type { HttpContext } from '@adonisjs/core/http'
import type User from '#models/user'

export async function signIn({ auth, session, response }: HttpContext, user: User) {
  await auth.use('web').login(user)
  session.put('identityVersion', user.sessionVersion)
  return response.redirect(user.verifiedAt ? '/app' : '/verify-email')
}

export async function signOut({ auth, session, response, inertia }: HttpContext) {
  await auth.use('web').logout()
  session.clear()
  session.regenerate()
  inertia.clearHistory()
  response.header('Clear-Site-Data', '"cache", "storage"')
  return response.redirect('/login')
}

export function reject(
  ctx: HttpContext,
  path: string,
  field: string,
  message: string,
  status = 422
) {
  if (!ctx.request.header('X-Inertia')) return ctx.response.status(status).send({ message })
  ctx.session.flash('inputErrorsBag', { [field]: [message] })
  return ctx.response.redirect(path)
}
