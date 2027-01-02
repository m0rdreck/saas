import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('tenants', (t) => {
      t.string('legal_name', 160)
      t.string('contact_email', 254)
      t.string('contact_phone', 32)
      t.string('address', 500)
      t.integer('version').notNullable().defaultTo(1)
    })
  }
  async down() {
    this.schema.alterTable('tenants', (t) =>
      t.dropColumns('legal_name', 'contact_email', 'contact_phone', 'address', 'version')
    )
  }
}
