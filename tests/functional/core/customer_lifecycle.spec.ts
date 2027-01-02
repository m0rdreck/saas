import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

test('US06/07 validation, recherche littérale, version concurrente et restauration', async ({
  assert,
}) => {
  const credentials = { email: randomUUID() + '@example.test', password: 'Example-only-password' }
  await User.create({ ...credentials, verifiedAt: DateTime.now() })
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', credentials)
  const workspace = await b.visit('/app/tenants', { name: 'Atelier' })
  const root = workspace.location!.replace('/dashboard', '')
  const list = root + '/customers'
  const patch = (url: string, data: Record<string, unknown>) =>
    b.visit(url, data, true, {}, 'PATCH')
  const settings = root + '/settings'
  const bad = await patch(settings, { name: 'Atelier', version: 1, contact_email: 'invalide' })
  assert.equal(bad.status, 422)
  const saved = await patch(settings, {
    name: 'Atelier 2',
    version: 1,
    contact_phone: '0123456789',
  })
  assert.isTrue([302, 303].includes(saved.status))
  const stale = await patch(settings, { name: 'Perdu', version: 1 })
  assert.equal(stale.status, 409)
  const profile = await b.visit(settings)
  assert.equal(JSON.parse(profile.body).props.tenant.name, 'Atelier 2')
  for (const data of [
    { name: ' ', type: 'business' },
    { name: 'Test', type: 'admin' },
    { name: 'Test', type: 'individual', phone: '1'.repeat(33) },
  ]) {
    const response = await b.visit(list, data)
    assert.equal(response.status, 422)
  }
  const fields = { name: 'Étoile', type: 'business', city: 'Tours', internal_notes: 'Confidentiel' }
  const created = await b.visit(list, fields)
  assert.equal(created.status, 302)
  const path = created.location!
  for (const [query, count] of [
    ['tOuRs', 1],
    ['%', 0],
    ["' OR TRUE --", 0],
  ] as const) {
    const response = await b.visit(list + '?q=' + encodeURIComponent(query))
    assert.equal(response.status, 200)
    assert.equal(JSON.parse(response.body).props.total, count)
    assert.notInclude(response.body, fields.internal_notes)
  }
  for (const query of ['limit=101', 'page=-1', 'sort=internal_notes']) {
    const response = await b.visit(list + '?' + query)
    assert.equal(response.status, 422)
  }
  const changes = await Promise.all(
    ['Premier', 'Second'].map((name) => patch(path, { name, type: fields.type, version: 1 }))
  )
  assert.lengthOf(
    changes.filter((r) => r.status === 409),
    1
  )
  assert.lengthOf(
    changes.filter((r) => [302, 303].includes(r.status)),
    1
  )
  const detail = await b.visit(path)
  const customer = JSON.parse(detail.body).props.customer
  assert.equal(customer.version, 2)
  assert.equal(customer.internal_notes, fields.internal_notes)
  const archive = await b.visit(path + '/archive', { version: 2 })
  assert.equal(archive.status, 302)
  const hidden = await b.visit(list)
  assert.equal(JSON.parse(hidden.body).props.total, 0)
  const archived = await b.visit(list + '?archived=1')
  assert.equal(JSON.parse(archived.body).props.total, 1)
  const repeat = await b.visit(path + '/archive', { version: 3 })
  assert.equal(repeat.status, 409)
  const restore = await b.visit(path + '/restore', { version: 3 })
  assert.equal(restore.status, 302)
  const visible = await b.visit(list)
  assert.equal(JSON.parse(visible.body).props.total, 1)
  const events = await db
    .from('audit_events')
    .where({ tenant_id: root.split('/').at(-1)!, resource_id: customer.id })
    .select('action')
  assert.sameMembers(
    events.map((e) => e.action),
    ['customer.created', 'customer.updated', 'customer.archived', 'customer.restored']
  )
})
