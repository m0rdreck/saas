import { formPage } from '../product/form_page.js'
import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import type { HttpError, StatusPageRange, StatusPageRenderer } from '@adonisjs/core/types/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * Status pages are used to display a custom HTML pages for certain error
   * codes. You might want to enable them in production only, but feel
   * free to enable them in development as well.
   */
  protected renderStatusPages = app.inProduction

  /**
   * Status pages is a collection of error code range and a callback
   * to return the HTML contents to send as a response.
   */
  protected statusPages: Record<StatusPageRange, StatusPageRenderer> = {
    '404': (_, { inertia }) => inertia.render('errors/not_found', {}),
    '500..599': (_, { inertia }) => inertia.render('errors/server_error', {}),
  }

  // The default HTML renderer flashes form input, including reset tokens.
  async renderValidationErrorAsHTML(error: HttpError, ctx: HttpContext) {
    const path = ctx.route?.pattern
    if (
      ['POST', 'PATCH', 'PUT', 'DELETE'].includes(ctx.request.method()) &&
      (ctx.membership || path === '/app/tenants')
    ) {
      if (!ctx.request.header('X-Inertia')) return this.renderValidationErrorAsJSON(error, ctx)
      ctx.session.flashValidationErrors(error, false)
      ctx.response.redirect(formPage(ctx))
      return
    }
    if (
      !path ||
      ![
        '/login',
        '/register',
        '/signup',
        '/verify-email',
        '/forgot-password',
        '/reset-password',
        '/invitations/accept',
      ].includes(path)
    ) {
      return super.renderValidationErrorAsHTML(error, ctx)
    }
    if (!ctx.request.header('X-Inertia')) {
      ctx.response.unprocessableEntity({ message: 'Formulaire invalide.' })
      return
    }
    ctx.session.flashValidationErrors(error, false)
    ctx.response.redirect(path)
  }

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    // The database-backed session can fail before or after the health query.
    if (ctx.route?.name === 'health') {
      ctx.response.header('Cache-Control', 'no-store')
      return ctx.response.status(503).send({ ok: false })
    }
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === 'E_WORKSPACE' &&
      'status' in error
    ) {
      if (
        ctx.request.header('X-Inertia') &&
        ['POST', 'PATCH', 'PUT', 'DELETE'].includes(ctx.request.method())
      ) {
        ctx.session.flash('error', error.message)
        return ctx.response.redirect(formPage(ctx))
      }
      return ctx.response.status(Number(error.status)).send({ message: error.message })
    }
    if (error instanceof Error && 'code' in error && error.code === 'E_BAD_CSRF_TOKEN') {
      return ctx.response.forbidden({ message: 'Session expirée ou formulaire invalide.' })
    }
    // The session guard would otherwise flash the entire unauthenticated POST.
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === 'E_UNAUTHORIZED_ACCESS' &&
      ['POST', 'PATCH', 'PUT', 'DELETE'].includes(ctx.request.method())
    ) {
      if (ctx.request.accepts(['html', 'json']) === 'json')
        return ctx.response.unauthorized({ message: 'Connexion requise.' })
      return ctx.response.redirect('/login')
    }
    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    if (app.inDev) return super.report(error, ctx)
    const status = error instanceof Error && 'status' in error ? Number(error.status) : 500
    if (!Number.isInteger(status) || status >= 500) {
      ctx.logger.error({ status: Number.isInteger(status) ? status : 500 }, 'HTTP request failed')
    } else if ([401, 403, 429].includes(status)) {
      ctx.logger.warn({ status }, 'HTTP request denied')
    }
  }
}
