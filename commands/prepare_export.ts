import { BaseCommand, args, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
export default class PrepareExport extends BaseCommand {
  static commandName = 'privacy:export'
  static description = 'Prépare une archive privée pour une demande vérifiée du pilote.'
  static options: CommandOptions = { startApp: true }
  @args.string() declare tenant: string
  @args.string() declare request: string
  @flags.boolean() declare check: boolean
  async run() {
    const { authorizeExport, prepareExport } =
      await import('../app/modules/field_service/export.js')
    const { resourceId } = await import('../app/core/tenancy/access.js')
    try {
      const tenant = resourceId(this.tenant)
      const request = resourceId(this.request)
      if (this.check) {
        await authorizeExport(tenant, request)
        this.logger.success('Demande toujours autorisée.')
        return
      }
      const result = await prepareExport(tenant, request)
      this.logger.success('Archive privée à détruire après remise : ' + result.archive)
    } catch {
      this.logger.error('Export refusé ou indisponible.')
      this.exitCode = 1
    }
  }
}
