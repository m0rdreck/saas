import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

test('US09/10/12 : ticket actif, heure Paris, double démarrage, correction, réouverture et audit', async ({
  assert,
}) => {
  const credentials = { email: randomUUID() + '@example.test', password: 'Example-only-password' }
  const user = await User.create({ ...credentials, verifiedAt: DateTime.now() })
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', credentials)
  const setup = await b.visit('/app/tenants', { name: 'Atelier' })
  const root = setup.location!.replace('/dashboard', '')
  const tenantId = root.split('/')[2]
  const actor = await db
    .from('memberships')
    .where({ tenant_id: tenantId, user_id: user.id })
    .firstOrFail()
  const client = await b.visit(root + '/customers', { name: 'Visite', type: 'individual' })
  const customerId = client.location!.split('/').at(-1)!
  const ticket = await b.visit(root + '/tickets', {
    customerId,
    subject: 'Test',
    description: 'Panne',
    priority: 'normal',
  })
  const ticketId = ticket.location!.split('/').at(-1)!
  const create = await b.visit(root + '/interventions', { title: 'Réparer', customerId, ticketId })
  assert.equal(create.status, 302)
  const path = create.location!
  const change = async (url: string, data: Record<string, unknown>) => {
    const result = await b.visit(url, data, true, {}, 'PATCH')
    return result.status
  }
  const ticketStatus = ticket.location + '/status'
  const status = path + '/status'
  assert.equal(await change(ticketStatus, { status: 'in_progress', version: 1 }), 302)
  assert.equal(await change(ticketStatus, { status: 'resolved', reason: 'OK', version: 2 }), 302)
  assert.equal(await change(ticketStatus, { status: 'closed', version: 3 }), 409)
  assert.equal(await change(status, { status: 'in_progress', version: 1 }), 409)
  for (const plannedStart of ['2027-03-28T02:30', '2027-10-31T02:30', '2027-02-31T10:00']) {
    assert.equal(await change(path, { version: 1, assigneeId: actor.id, plannedStart }), 422)
  }
  const slot = { version: 1, assigneeId: actor.id, plannedStart: '2027-01-02T09:00' }
  assert.equal(await change(path, { ...slot, plannedEnd: '2027-01-02T08:30' }), 422)
  assert.equal(await change(path, { ...slot, plannedEnd: '2027-01-02T10:00' }), 302)
  const concurrent = await Promise.all(
    [1, 2].map(() =>
      change(status, { status: 'in_progress', version: 2, actual_start: '2000-01-01' })
    )
  )
  assert.sameMembers(concurrent, [302, 409])
  assert.equal(await change(status, { status: 'cancelled', reason: 'Test', version: 3 }), 409)
  assert.equal(await change(status, { status: 'completed', version: 3 }), 302)
  const ended = await b.visit(path)
  assert.equal(JSON.parse(ended.body).flash.success, 'Intervention terminée.')
  const scope = { tenant_id: tenantId, id: path.split('/').at(-1)! }
  const completed = await db.from('interventions').where(scope).firstOrFail()
  assert.equal(completed.planned_start.toISOString(), '2027-01-02T08:00:00.000Z')
  assert.isTrue(completed.actual_end >= completed.actual_start)
  assert.isAbove(completed.actual_start.getTime(), Date.now() - 60000)
  const actualStart = new Date(Date.now() - 120000).toISOString()
  assert.equal(await change(path, { actualStart, version: 4 }), 422)
  assert.equal(await change(path, { actualStart, version: 4, reason: 'Rectification' }), 302)
  assert.equal(await change(status, { status: 'in_progress', version: 5 }), 422)
  assert.equal(await change(status, { status: 'in_progress', version: 5, reason: 'Reprise' }), 302)
  const reopened = await b.visit(path)
  assert.equal(JSON.parse(reopened.body).flash.success, 'Intervention rouverte.')
  assert.equal(await change(ticketStatus, { status: 'closed', version: 3 }), 409)
  assert.equal(await change(status, { status: 'completed', version: 6 }), 302)
  assert.equal(await change(ticketStatus, { status: 'closed', version: 3 }), 302)
  assert.equal(await change(status, { status: 'in_progress', version: 7, reason: 'Reprise' }), 409)
  const history = await db
    .from('intervention_history')
    .where({ tenant_id: tenantId, intervention_id: scope.id })
  assert.lengthOf(history, 7)
})
