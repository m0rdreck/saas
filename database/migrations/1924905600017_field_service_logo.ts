import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('report_versions', (t) => {
      t.uuid('logo_file_id')
      t.foreign(['tenant_id', 'logo_file_id'], 'version_logo_fk')
        .references(['tenant_id', 'id'])
        .inTable('files')
      t.index(['tenant_id', 'logo_file_id'])
    })
  }
  async down() {
    this.schema.alterTable('report_versions', (t) => {
      t.dropForeign(['tenant_id', 'logo_file_id'], 'version_logo_fk')
      t.dropColumn('logo_file_id')
    })
  }
}
