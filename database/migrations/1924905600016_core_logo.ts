import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('files', (t) => {
      t.boolean('retained').notNullable().defaultTo(false)
    })
    this.schema.alterTable('tenants', (t) => {
      t.uuid('logo_file_id')
      t.foreign(['id', 'logo_file_id'], 'tenant_logo_fk')
        .references(['tenant_id', 'id'])
        .inTable('files')
    })
  }
  async down() {
    this.schema.alterTable('tenants', (t) => {
      t.dropForeign(['id', 'logo_file_id'], 'tenant_logo_fk')
      t.dropColumn('logo_file_id')
    })
    this.schema.alterTable('files', (t) => t.dropColumn('retained'))
  }
}
