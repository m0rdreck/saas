import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('report_versions', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('report_id').notNullable()
      t.uuid('author_membership_id').notNullable()
      t.uuid('operation_key').notNullable()
      t.uuid('pdf_file_id')
      t.integer('revision').notNullable()
      t.check('revision >= 1')
      t.integer('draft_version').notNullable()
      t.enu('status', ['generating', 'published', 'failed']).notNullable()
      t.jsonb('immutable_snapshot').notNullable()
      t.text('correction_reason')
      t.boolean('first_publication').notNullable()
      t.string('checksum', 64)
      t.timestamp('cleaned_at')
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('published_at')
      t.unique(['tenant_id', 'id'])
      t.unique(['tenant_id', 'report_id', 'id'])
      t.unique(['tenant_id', 'report_id', 'revision'])
      t.unique(['tenant_id', 'operation_key'])
      t.foreign(['tenant_id', 'report_id']).references(['tenant_id', 'id']).inTable('reports')
      t.foreign(['tenant_id', 'author_membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.foreign(['tenant_id', 'pdf_file_id']).references(['tenant_id', 'id']).inTable('files')
      t.check(
        "status <> 'published' OR (pdf_file_id IS NOT NULL AND checksum IS NOT NULL AND published_at IS NOT NULL)"
      )
    })
    this.schema.raw(
      "CREATE UNIQUE INDEX one_generating_report ON report_versions (tenant_id,report_id) WHERE status='generating'"
    )
    this.schema.alterTable('reports', (t) => {
      t.uuid('current_published_version_id')
      t.text('correction_reason')
      t.foreign(['tenant_id', 'id', 'current_published_version_id'], 'reports_current_fk')
        .references(['tenant_id', 'report_id', 'id'])
        .inTable('report_versions')
    })
    this.schema.createTable('report_version_photos', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('report_version_id').notNullable()
      t.uuid('file_id').notNullable()
      t.integer('position').notNullable()
      t.string('caption', 240)
      t.string('kind', 16).notNullable()
      t.unique(['tenant_id', 'report_version_id', 'file_id'])
      t.foreign(['tenant_id', 'report_version_id'])
        .references(['tenant_id', 'id'])
        .inTable('report_versions')
      t.foreign(['tenant_id', 'file_id']).references(['tenant_id', 'id']).inTable('files')
    })
  }
  async down() {
    this.schema.dropTable('report_version_photos')
    this.schema.alterTable('reports', (t) => {
      t.dropForeign(['tenant_id', 'id', 'current_published_version_id'], 'reports_current_fk')
      t.dropColumns('current_published_version_id', 'correction_reason')
    })
    this.schema.dropTable('report_versions')
  }
}
