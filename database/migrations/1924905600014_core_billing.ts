import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('subscriptions', (t) => {
      t.string('stripe_customer_id').unique()
      t.string('stripe_subscription_id').unique()
      t.string('provider_status')
      t.timestamp('last_reconciled_at')
    })
    this.schema.createTable('webhook_events', (t) => {
      t.uuid('id').primary()
      t.string('provider').notNullable()
      t.string('event_id').notNullable()
      t.unique(['provider', 'event_id'])
      t.timestamp('received_at').notNullable().defaultTo(this.now())
      t.string('type').notNullable()
      t.string('provider_object_id').notNullable()
      t.uuid('tenant_id').references('tenants.id')
      t.enu('status', ['queued', 'processed', 'failed']).notNullable()
      t.string('last_error_code')
      t.timestamp('processed_at')
      t.index(['tenant_id', 'status'])
    })
  }
  async down() {
    this.schema.dropTable('webhook_events')
    this.schema.alterTable('subscriptions', (t) =>
      t.dropColumns(
        'stripe_customer_id',
        'stripe_subscription_id',
        'provider_status',
        'last_reconciled_at'
      )
    )
  }
}
