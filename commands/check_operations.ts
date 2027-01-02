import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
export default class CheckOperations extends BaseCommand {
  static commandName = 'ops:check'
  static description =
    'Vérifie HTTP, disque local et traitements PostgreSQL sans afficher de données privées.'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { default: env } = await import('#start/env')
    const { alerts } = await import('../app/core/operations/monitor.js')
    const issues = await alerts(env.get('APP_URL'))
    if (issues.length) {
      this.logger.error('Alertes : ' + issues.join(', '))
      this.exitCode = 1
    } else this.logger.success('Contrôles HTTP, disque et traitements réussis.')
  }
}
