import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('data_requests', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('membership_id').notNullable()
      t.foreign(['tenant_id', 'membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.enu('kind', ['export', 'erasure']).notNullable()
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('closed_at')
    })
    this.schema.raw(
      'CREATE UNIQUE INDEX data_requests_open ON data_requests (tenant_id,membership_id,kind) WHERE closed_at IS NULL'
    )
  }
  async down() {
    this.schema.dropTable('data_requests')
  }
}
