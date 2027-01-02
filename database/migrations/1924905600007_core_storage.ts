import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('quota_usage', (t) => {
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.string('feature_key', 64).notNullable()
      t.string('period_key', 32).notNullable()
      t.primary(['tenant_id', 'feature_key', 'period_key'])
      t.bigInteger('used').notNullable().defaultTo(0)
      t.bigInteger('reserved').notNullable().defaultTo(0)
      t.check('used >= 0 AND reserved >= 0')
      t.timestamp('updated_at').notNullable().defaultTo(this.now())
    })
    this.schema.createTable('quota_reservations', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.string('feature_key', 64).notNullable()
      t.string('period_key', 32).notNullable()
      t.string('operation_key', 180).notNullable()
      t.bigInteger('amount').notNullable()
      t.check('amount > 0')
      t.enu('state', ['reserved', 'committed', 'released']).notNullable()
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('expires_at')
      t.unique(['tenant_id', 'feature_key', 'operation_key'])
      t.foreign(['tenant_id', 'feature_key', 'period_key'])
        .references(['tenant_id', 'feature_key', 'period_key'])
        .inTable('quota_usage')
      t.index(['tenant_id', 'state', 'expires_at'])
    })
    this.schema.createTable('files', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.uuid('created_by_membership_id').notNullable()
      t.foreign(['tenant_id', 'created_by_membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.string('storage_key').unique().notNullable()
      t.string('mime_type', 80).notNullable()
      t.bigInteger('bytes').notNullable()
      t.check('bytes > 0')
      t.string('checksum', 64).notNullable()
      t.enu('state', ['pending', 'ready', 'deleting', 'failed']).notNullable()
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.unique(['tenant_id', 'id'])
      t.index(['tenant_id', 'state', 'created_at'])
    })
  }
  async down() {
    this.schema.dropTable('files')
    this.schema.dropTable('quota_reservations')
    this.schema.dropTable('quota_usage')
  }
}
