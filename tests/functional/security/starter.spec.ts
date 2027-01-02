import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import db from '@adonisjs/lucid/services/db'
import { resolveMember } from '../../../app/core/tenancy/access.js'
import { invitationStatus } from '../../../app/modules/example/invitations.js'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

test('NEG-25.04 exemple sans SAV : deux organisations, invitation et isolation', async ({
  assert,
}) => {
  mail.fake()
  try {
    const credentials = { email: randomUUID() + '@example.test', password: 'Example-only-password' }
    const user = await User.create({ ...credentials, verifiedAt: DateTime.now() })
    const b = new Browser()
    await b.visit('/login')
    await b.visit('/login', credentials)
    const create = async (name: string) => {
      const result = await b.visit('/app/tenants', { name })
      assert.equal(result.status, 302)
      return resolveMember(db.connection(), user, result.location!.split('/')[2], true)
    }
    const a = await create('A')
    const other = await create('B')
    const email = randomUUID() + '@example.test'
    const response = await b.visit('/app/' + a.tenantId + '/invitations', { email })
    assert.equal(response.status, 302)
    const invitation = await db
      .from('invitations')
      .where({ tenant_id: a.tenantId, email_normalized: email })
      .firstOrFail()
    const local = await invitationStatus(a, invitation.id)
    assert.sameMembers(Object.keys(local), ['status', 'expires_at'])
    assert.equal(local.status, 'pending')
    await assert.rejects(() => invitationStatus(other, invitation.id), /Invitation introuvable/)
    for (const route of ['/ops', '/metrics', '/audit']) {
      const denied = await b.visit(route)
      assert.equal(denied.status, 404)
    }
  } finally {
    mail.restore()
    await db.from('rate_limits').whereLike('key', '%identity:%').delete()
  }
})
