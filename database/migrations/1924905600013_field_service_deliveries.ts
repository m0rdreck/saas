import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('report_deliveries', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('report_version_id').notNullable()
      t.uuid('share_link_id')
      t.uuid('created_by_membership_id').notNullable()
      t.foreign(['tenant_id', 'report_version_id'])
        .references(['tenant_id', 'id'])
        .inTable('report_versions')
      t.foreign(['tenant_id', 'share_link_id'])
        .references(['tenant_id', 'id'])
        .inTable('share_links')
      t.foreign(['tenant_id', 'created_by_membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.string('destination', 254).notNullable()
      t.uuid('operation_key').notNullable()
      t.unique(['tenant_id', 'operation_key'])
      t.enu('status', ['queued', 'sending', 'sent', 'failed', 'uncertain'])
        .notNullable()
        .defaultTo('queued')
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('started_at')
      t.timestamp('sent_at')
      t.index(['tenant_id', 'report_version_id'])
    })
  }
  async down() {
    this.schema.dropTable('report_deliveries')
  }
}
