import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('outbox_events', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').references('tenants.id')
      t.string('kind', 64).notNullable()
      t.string('operation_key', 180).notNullable().unique()
      t.uuid('resource_id').notNullable()
      t.enu('status', ['pending', 'dispatched', 'processed', 'failed'])
        .notNullable()
        .defaultTo('pending')
      t.integer('attempts').notNullable().defaultTo(0)
      t.timestamp('next_attempt_at').notNullable().defaultTo(this.now())
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.index(['status', 'next_attempt_at'])
    })
  }
  async down() {
    this.schema.dropTable('outbox_events')
  }
}
