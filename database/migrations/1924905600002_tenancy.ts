import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('tenants', (t) => {
      t.uuid('id').primary()
      t.string('name', 120).notNullable()
      t.string('timezone').notNullable().defaultTo('Europe/Paris')
      t.enu('status', ['active', 'closing', 'expired']).notNullable().defaultTo('active')
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.timestamp('updated_at').notNullable().defaultTo(this.now())
    })
    this.schema.createTable('memberships', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.uuid('user_id').notNullable().references('users.id')
      t.enu('role', ['owner', 'technician']).notNullable()
      t.enu('status', ['active', 'disabled']).notNullable().defaultTo('active')
      t.timestamp('joined_at').notNullable().defaultTo(this.now())
      t.timestamp('disabled_at').nullable()
      t.unique(['tenant_id', 'id'])
      t.unique(['tenant_id', 'user_id'])
      t.index(['user_id', 'status'])
    })
    this.schema.createTable('subscriptions', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').unique().notNullable().references('tenants.id')
      t.string('plan_key').notNullable()
      t.enu('state', ['trial', 'active', 'grace', 'read_only', 'expired']).notNullable()
      t.timestamp('trial_end').nullable()
      t.integer('version').notNullable().defaultTo(1)
    })
    this.schema.createTable('invitations', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.string('email_normalized', 254).notNullable()
      t.enu('role', ['technician']).notNullable().defaultTo('technician')
      t.string('token_hash', 64).unique().notNullable()
      t.uuid('invited_by_membership_id').notNullable()
      t.foreign(['tenant_id', 'invited_by_membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.enu('status', ['pending', 'accepted', 'revoked', 'expired'])
        .notNullable()
        .defaultTo('pending')
      t.timestamp('expires_at').notNullable()
      t.timestamp('used_at').nullable()
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.index(['tenant_id', 'status', 'expires_at'])
    })
    this.schema.raw(
      "CREATE UNIQUE INDEX invitations_one_pending ON invitations(tenant_id,email_normalized) WHERE status='pending'"
    )
    this.schema.createTable('audit_events', (t) => {
      t.uuid('id').primary()
      t.uuid('tenant_id').notNullable().references('tenants.id')
      t.uuid('actor_membership_id').notNullable()
      t.foreign(['tenant_id', 'actor_membership_id'])
        .references(['tenant_id', 'id'])
        .inTable('memberships')
      t.string('action').notNullable()
      t.string('resource_type').notNullable()
      t.uuid('resource_id').notNullable()
      t.string('request_id').notNullable()
      t.string('outcome').notNullable()
      t.timestamp('created_at').notNullable().defaultTo(this.now())
      t.index(['tenant_id', 'created_at'])
    })
  }
  async down() {
    for (const table of ['audit_events', 'invitations', 'subscriptions', 'memberships', 'tenants'])
      this.schema.dropTable(table)
  }
}
