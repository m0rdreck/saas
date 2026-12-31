import { Job } from '@adonisjs/queue'

export default class QueueProbe extends Job<{ fail: boolean }> {
  static options = { maxRetries: 0, removeOnComplete: false, removeOnFail: false }

  async execute() {
    if (this.payload.fail) throw new Error('T01 intentional failure')
  }
}
