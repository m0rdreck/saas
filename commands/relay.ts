import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
export default class Relay extends BaseCommand {
  static commandName = 'outbox:relay'
  static description = 'Distribue les événements en attente au worker.'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { relay } = await import('../app/core/jobs/outbox.js')
    const { dispatchEvent, failEvent } = await import('../app/jobs/dispatch.js')
    for (let i = 0; i < 100; i++) if (!(await relay(dispatchEvent, failEvent))) break
  }
}
