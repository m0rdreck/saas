import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import limiter from '@adonisjs/limiter/services/main'

export default class IdentityMiddleware {
  async handle(
    { request, response, logger }: HttpContext,
    next: NextFn,
    { fields, action }: { fields: string[]; action: string }
  ) {
    const guard = limiter.use({ requests: 10, duration: '1 minute' })
    if (!(await guard.attempt(`identity:${action}:${request.ip()}`, async () => true))) {
      logger.warn({ action }, 'Identity rate limit exceeded')
      response.header('Retry-After', '60')
      return response
        .status(429)
        .send({ message: 'Trop de tentatives. Réessayez dans une minute.' })
    }
    if (
      Object.keys(request.qs()).length ||
      Object.keys(request.body()).some((key) => key !== '_csrf' && !fields.includes(key))
    ) {
      return response.unprocessableEntity({ message: 'Champs non autorisés.' })
    }
    return next()
  }
}
