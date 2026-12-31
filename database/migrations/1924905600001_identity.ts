import { BaseSchema } from '@adonisjs/lucid/schema'
import { uuidv7 } from 'uuidv7'

export default class extends BaseSchema {
  async up() {
    // Preserve the starter sequence and all numeric IDs for rollback.
    this.defer(async (db) => {
      await db.rawQuery('LOCK TABLE users IN ACCESS EXCLUSIVE MODE')
      const duplicates = await db.rawQuery(
        'SELECT 1 FROM users GROUP BY lower(btrim(email)) HAVING count(*) > 1 LIMIT 1'
      )
      if (duplicates.rows.length)
        throw new Error('T02: resolve duplicate normalized emails before migration')
      await db.rawQuery(`ALTER TABLE users RENAME COLUMN id TO legacy_id;
        ALTER TABLE users DROP CONSTRAINT users_pkey, ADD UNIQUE(legacy_id),
        ADD COLUMN id uuid, ADD COLUMN verified_at timestamptz,
        ADD COLUMN disabled_at timestamptz, ADD COLUMN session_version integer NOT NULL DEFAULT 0`)
      for (const user of await db.from('users').select('legacy_id')) {
        await db.from('users').where('legacy_id', user.legacy_id).update({ id: uuidv7() })
      }
      await db.rawQuery(`UPDATE users SET email=lower(btrim(email));
        ALTER TABLE users ADD PRIMARY KEY(id),
        ADD CONSTRAINT users_email_normalized CHECK(email=lower(btrim(email)))`)
    })
    this.schema.createTable('auth_tokens', (table) => {
      table.uuid('id').primary()
      table.uuid('user_id').notNullable().references('users.id').onDelete('CASCADE')
      table.enu('purpose', ['verify', 'reset']).notNullable()
      table.string('token_hash', 64).notNullable().unique()
      table.timestamp('expires_at', { useTz: true }).notNullable()
      table.timestamp('used_at', { useTz: true }).nullable()
      table.unique(['user_id', 'purpose'])
    })
    this.schema.createTable('sessions', (table) => {
      table.string('id').primary()
      table.text('data').notNullable()
      table.string('user_id').nullable().index()
      table.timestamp('expires_at').notNullable().index()
    })
    this.schema.createTable('rate_limits', (table) => {
      table.string('key', 255).notNullable().primary()
      table.integer('points').notNullable().defaultTo(0)
      table.bigint('expire').unsigned()
    })
  }

  async down() {
    this.schema.dropTable('rate_limits')
    this.schema.dropTable('sessions')
    this.schema.dropTable('auth_tokens')
    this.defer(async (db) => {
      await db.rawQuery(`ALTER TABLE users DROP CONSTRAINT users_email_normalized,
        DROP CONSTRAINT users_legacy_id_key, DROP COLUMN id, DROP COLUMN verified_at,
        DROP COLUMN disabled_at, DROP COLUMN session_version, ADD PRIMARY KEY(legacy_id);
        ALTER TABLE users RENAME COLUMN legacy_id TO id`)
    })
  }
}
