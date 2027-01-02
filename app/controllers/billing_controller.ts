import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { receive } from '../core/billing/inbox.js'
import { memberTransaction } from '../core/tenancy/team.js'
import { hostedSession } from '../core/billing/stripe.js'
import product from '#config/product'
import { audit, fail } from '../core/tenancy/access.js'
export default class BillingController {
  async webhook({ request, response }: HttpContext) {
    const secret = env.get('STRIPE_WEBHOOK_SECRET')?.release()
    if (app.inProduction || !secret) fail(404, 'Service indisponible.')
    const raw = request.raw()
    if (!raw || !request.is(['application/json'])) fail(400, 'Notification invalide.')
    await receive(Buffer.from(raw), request.header('stripe-signature') ?? '', secret)
    return response.noContent()
  }

  async checkout(ctx: HttpContext) {
    return this.open(ctx, 'checkout')
  }
  async portal(ctx: HttpContext) {
    return this.open(ctx, 'portal')
  }
  private async open(ctx: HttpContext, mode: 'checkout' | 'portal') {
    const url = await memberTransaction(
      ctx,
      async (trx, actor) => {
        const where = { tenant_id: actor.tenantId }
        const sub = await trx.from('subscriptions').where(where).forUpdate().firstOrFail()
        if (mode === 'checkout' && sub.stripe_subscription_id) fail(409, 'Abonnement déjà associé.')
        const session = await hostedSession(
          mode,
          actor.tenantId,
          sub.stripe_customer_id,
          sub.version,
          product.plans.starter
        )
        if (!sub.stripe_customer_id)
          await trx
            .from('subscriptions')
            .where(where)
            .update({ stripe_customer_id: session.customerId })
        await audit(trx, actor, ctx, 'billing.' + mode, sub.id)
        return session.url
      },
      true,
      'billing'
    )
    return ctx.inertia.location(url)
  }
}
