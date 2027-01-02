import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
export default class ReconcileBilling extends BaseCommand {
  static commandName = 'billing:reconcile'
  static description = 'Vérifie les abonnements associés en environnement de test Stripe.'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { reconcile } = await import('../app/core/billing/reconcile.js')
    const { fetchSandbox, sandboxEnabled } = await import('../app/core/billing/stripe.js')
    const { default: product } = await import('#config/product')
    if (!sandboxEnabled()) {
      this.logger.error('Sandbox Stripe indisponible.')
      this.exitCode = 1
      return
    }
    const offer = product.plans.starter
    const rows = await db
      .from('subscriptions')
      .whereNotNull('stripe_subscription_id')
      .select('tenant_id', 'stripe_subscription_id')
    let failed = 0
    for (const row of rows) {
      try {
        const ok = await reconcile(
          row.tenant_id,
          row.stripe_subscription_id,
          (id) => fetchSandbox(id, offer),
          offer.key
        )
        if (!ok) failed++
      } catch {
        failed++
      }
    }
    if (failed) {
      this.logger.error('Abonnements à vérifier : ' + failed)
      this.exitCode = 1
    }
  }
}
