import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class VerifiedMiddleware {
  async handle({ auth, request, response }: HttpContext, next: NextFn) {
    if (auth.getUserOrFail().verifiedAt) return next()
    if (request.accepts(['html', 'json']) === 'json')
      return response.forbidden({ message: 'Email non vérifié.' })
    return response.redirect('/verify-email')
  }
}
