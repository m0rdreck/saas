import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('tickets', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.uuid('customer_id').notNullable()
      t.foreign(['tenant_id', 'customer_id']).references(['tenant_id', 'id']).inTable('customers')
      t.integer('reference').notNullable()
      t.uuid('operation_id')
      t.string('operation_hash', 64)
      t.string('subject', 180).notNullable()
      t.text('description').notNullable()
      t.enu('priority', ['normal', 'high']).notNullable()
      t.enu('status', ['open', 'in_progress', 'waiting', 'resolved', 'closed'])
        .notNullable()
        .defaultTo('open')
      t.text('waiting_reason')
      t.text('resolution')
      t.integer('version').notNullable().defaultTo(1)
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('updated_at').notNullable().defaultTo(this.now())
      t.unique(['tenant_id', 'reference'])
      t.unique(['tenant_id', 'operation_id'])
      t.unique(['tenant_id', 'id', 'customer_id'])
      t.unique(['tenant_id', 'id'])
      t.index(['tenant_id', 'status', 'updated_at'])
      t.index(['tenant_id', 'customer_id'])
    })
    this.schema.createTable('ticket_history', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('ticket_id').notNullable()
      t.uuid('membership_id').notNullable()
      t.foreign(['tenant_id', 'ticket_id']).references(['tenant_id', 'id']).inTable('tickets')
      t.foreign(['tenant_id', 'membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.string('action', 32).notNullable()
      t.text('reason')
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.index(['tenant_id', 'ticket_id', 'created_at'])
    })
  }
  async down() {
    this.schema.dropTable('ticket_history')
    this.schema.dropTable('tickets')
  }
}
