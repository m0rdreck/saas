import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('reports', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('intervention_id').notNullable()
      t.foreign(['tenant_id', 'intervention_id'])
        .references(['tenant_id', 'id'])
        .inTable('interventions')
      t.uuid('created_by').notNullable()
      t.foreign(['tenant_id', 'created_by']).references(['tenant_id', 'id']).inTable('memberships')
      t.jsonb('draft_data').notNullable().defaultTo('{}')
      t.integer('version').notNullable().defaultTo(0)
      t.timestamp('updated_at').notNullable().defaultTo(this.now())
      t.unique(['tenant_id', 'id'])
      t.unique(['tenant_id', 'intervention_id'])
    })
    this.schema.createTable('report_photos', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('report_id').notNullable()
      t.uuid('file_id').notNullable()
      t.foreign(['tenant_id', 'report_id']).references(['tenant_id', 'id']).inTable('reports')
      t.foreign(['tenant_id', 'file_id']).references(['tenant_id', 'id']).inTable('files')
      t.enu('kind', ['before', 'after', 'other']).notNullable().defaultTo('other')
      t.string('caption', 240)
      t.integer('position').notNullable()
      t.unique(['tenant_id', 'report_id', 'file_id'])
      t.index(['tenant_id', 'report_id', 'position'])
    })
  }
  async down() {
    this.schema.dropTable('report_photos')
    this.schema.dropTable('reports')
  }
}
