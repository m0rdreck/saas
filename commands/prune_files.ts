import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

export default class PruneFiles extends BaseCommand {
  static commandName = 'files:prune'
  static description = 'Nettoie les transferts expirés et les suppressions privées en attente.'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { discard } = await import('../app/core/files/private.js')
    const { pruneProduct } = await import('../app/product/prune.js')
    const tenants = await db.from('tenants').select('id')
    let failures = 0
    for (const tenant of tenants) {
      failures += await pruneProduct(tenant.id)
      const rows = await db
        .from('files')
        .where('tenant_id', tenant.id)
        .where((q) =>
          q
            .where('state', 'deleting')
            .orWhere((sub) =>
              sub.where('state', 'pending').where('created_at', '<', new Date(Date.now() - 3600000))
            )
        )
        .orderBy('created_at')
        .limit(100)
      for (const row of rows) if ((await discard(tenant.id, row.id)) === false) failures++
    }
    if (failures) {
      this.logger.error('Certaines suppressions restent en attente.')
      this.exitCode = 1
    }
  }
}
