import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      ALTER TABLE files ADD CONSTRAINT files_private_key CHECK (
        (mime_type = 'image/jpeg' AND storage_key = tenant_id::text || '/' || id::text)
        OR (mime_type = 'application/pdf' AND storage_key = tenant_id::text || '/' || id::text || '.pdf')
      )
    `)
  }

  async down() {
    this.schema.raw('ALTER TABLE files DROP CONSTRAINT files_private_key')
  }
}
