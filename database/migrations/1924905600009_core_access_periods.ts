import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('subscriptions', (t) => {
      t.timestamp('access_until', { useTz: true })
      t.timestamp('read_only_until', { useTz: true })
      t.timestamp('period_end', { useTz: true })
    })
  }
  async down() {
    this.schema.alterTable('subscriptions', (t) =>
      t.dropColumns('access_until', 'read_only_until', 'period_end')
    )
  }
}
