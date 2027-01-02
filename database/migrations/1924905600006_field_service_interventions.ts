import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('interventions', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.uuid('customer_id').notNullable()
      t.uuid('ticket_id')
      t.uuid('assignee_membership_id')
      t.foreign(['tenant_id', 'customer_id']).references(['tenant_id', 'id']).inTable('customers')
      t.foreign(['tenant_id', 'ticket_id', 'customer_id'])
        .references(['tenant_id', 'id', 'customer_id'])
        .inTable('tickets')
      t.foreign(['tenant_id', 'assignee_membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.integer('reference').notNullable()
      t.string('title', 180).notNullable()
      for (const field of [
        'description',
        'equipment_label',
        'address_snapshot',
        'internal_notes',
        'close_reason',
      ])
        t.text(field)
      for (const field of [
        'planned_start',
        'planned_end',
        'actual_start',
        'actual_end',
        'published_at',
      ])
        t.timestamp(field, { useTz: true })
      t.enu('status', ['draft', 'planned', 'in_progress', 'completed', 'cancelled'])
        .notNullable()
        .defaultTo('draft')
      t.integer('version').notNullable().defaultTo(1)
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('updated_at').notNullable().defaultTo(this.now())
      t.unique(['tenant_id', 'id'])
      t.unique(['tenant_id', 'reference'])
      t.index(['tenant_id', 'status', 'planned_start'])
      t.index(['tenant_id', 'assignee_membership_id', 'planned_start'])
      t.index(['tenant_id', 'customer_id'])
      t.index(['tenant_id', 'ticket_id'])
      t.check('planned_end IS NULL OR (planned_start IS NOT NULL AND planned_end > planned_start)')
      t.check('actual_end IS NULL OR (actual_start IS NOT NULL AND actual_end >= actual_start)')
      t.check(
        "status NOT IN ('planned','in_progress','completed') OR (planned_start IS NOT NULL AND assignee_membership_id IS NOT NULL)"
      )
      t.check("status NOT IN ('in_progress','completed') OR actual_start IS NOT NULL")
      t.check("status <> 'completed' OR actual_end IS NOT NULL")
    })
    this.schema.createTable('intervention_history', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable()
      t.uuid('intervention_id').notNullable()
      t.uuid('membership_id').notNullable()
      t.foreign(['tenant_id', 'intervention_id'])
        .references(['tenant_id', 'id'])
        .inTable('interventions')
      t.foreign(['tenant_id', 'membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.string('action', 32).notNullable()
      t.text('reason')
      t.jsonb('details').notNullable()
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.index(['tenant_id', 'intervention_id', 'created_at'])
    })
  }
  async down() {
    this.schema.dropTable('intervention_history')
    this.schema.dropTable('interventions')
  }
}
