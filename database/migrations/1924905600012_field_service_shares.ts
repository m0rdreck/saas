import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('share_links', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('report_version_id').notNullable()
      t.uuid('created_by_membership_id').notNullable()
      t.foreign(['tenant_id', 'report_version_id'])
        .references(['tenant_id', 'id'])
        .inTable('report_versions')
      t.foreign(['tenant_id', 'created_by_membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.string('token_hash', 64).notNullable().unique()
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('expires_at').notNullable()
      t.timestamp('revoked_at')
      t.unique(['tenant_id', 'id'])
      t.index(['tenant_id', 'report_version_id'])
    })
    this.schema.createTable('share_sessions', (t) => {
      t.string('token_hash', 64).primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('share_link_id').notNullable()
      t.foreign(['tenant_id', 'share_link_id'])
        .references(['tenant_id', 'id'])
        .inTable('share_links')
      t.timestamp('expires_at').notNullable()
      t.index(['tenant_id', 'expires_at'])
    })
  }
  async down() {
    this.schema.dropTable('share_sessions')
    this.schema.dropTable('share_links')
  }
}
