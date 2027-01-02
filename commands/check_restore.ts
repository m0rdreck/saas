import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import assert from 'node:assert/strict'

export default class CheckRestore extends BaseCommand {
  static commandName = 'restore:check'
  static description = 'Contrôle les accès sur une restauration locale fictive.'
  static options: CommandOptions = { startApp: true }

  async run() {
    const { default: env } = await import('#start/env')
    assert.equal(env.get('NODE_ENV'), 'test')
    assert.match(env.get('DB_DATABASE'), /^restore_sav_[a-f0-9]{16}$/)
    assert.equal(env.get('DB_HOST'), '127.0.0.1')
    assert.equal(env.get('DB_PORT'), 5433)
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { readPrivate, checksum } = await import('../app/core/files/private.js')
    const { resolveMember } = await import('../app/core/tenancy/access.js')
    const { default: User } = await import('#models/user')
    const tenants = await db.from('tenants').where('status', 'active').select('id')
    let checked = 0
    for (const { id } of tenants) {
      const file = await db
        .from('files')
        .where({ tenant_id: id, state: 'ready', mime_type: 'application/pdf' })
        .first()
      if (!file) continue
      const member = await db
        .from('memberships')
        .where({ tenant_id: id, status: 'active', role: 'owner' })
        .firstOrFail()
      const user = await User.findOrFail(member.user_id)
      await resolveMember(db.connection(), user, id, true)
      const other = tenants.find((row) => row.id !== id)
      assert.ok(other)
      await assert.rejects(() => readPrivate(other.id, file.id), { status: 404 })
      const bytes = await readPrivate(id, file.id)
      assert.equal(bytes.subarray(0, 5).toString(), '%PDF-')
      assert.equal(checksum(bytes), file.checksum)
      checked++
    }
    assert.ok(checked >= 2)
    this.logger.success(
      'PDF restaurés et accès croisés refusés dans ' + checked + ' organisations.'
    )
  }
}
