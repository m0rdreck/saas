import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('customers', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.enu('type', ['individual', 'business']).notNullable()
      t.string('name', 160).notNullable()
      t.text('normalized_name').notNullable()
      t.string('email', 254)
      t.string('phone', 32)
      t.string('address', 500)
      t.string('city', 120)
      t.string('internal_notes', 4000)
      t.timestamp('archived_at')
      t.integer('version').notNullable().defaultTo(1)
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('updated_at').notNullable().defaultTo(this.now())
      t.unique(['tenant_id', 'id'])
      t.index(['tenant_id', 'archived_at', 'normalized_name'])
    })
  }
  async down() {
    this.schema.dropTable('customers')
  }
}
