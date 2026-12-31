import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { uuidv7 } from 'uuidv7'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

test('NEG-05.04 transfer requires fresh credentials and atomically exchanges roles', async ({
  assert,
}) => {
  const browser = new Browser()
  const email = () => randomUUID() + '@example.test'
  const password = 'Fiction-only-password'
  const a = await User.create({ email: email(), password, verifiedAt: DateTime.now() })
  const b = await User.create({ email: email(), password, verifiedAt: DateTime.now() })
  await browser.visit('/login')
  await browser.visit('/login', { email: a.email, password })
  const created = await browser.visit('/app/tenants', { name: 'Atelier de test' })
  const tenantId = created.location!.split('/')[2]
  const id = uuidv7()
  await db
    .table('memberships')
    .insert({ id, user_id: b.id, tenant_id: tenantId, role: 'technician' })
  const root = '/app/' + tenantId + '/members'
  const url = root + '/' + id + '/transfer'
  const denied = await browser.visit(url, { password: 'wrong' })
  assert.equal(denied.status, 403)
  const ok = await browser.visit(url, { password })
  assert.equal(ok.status, 302)
  const stale = await browser.visit(root)
  assert.equal(stale.status, 403)
  const owners = await db
    .from('memberships')
    .where({ tenant_id: tenantId, status: 'active', role: 'owner' })
    .select('user_id')
  assert.deepEqual(owners, [{ user_id: b.id }])
  const audit = await db
    .from('audit_events')
    .where({ tenant_id: tenantId, action: 'membership.transferred' })
  assert.lengthOf(audit, 1)
  assert.notInclude(JSON.stringify(audit), password)
})
