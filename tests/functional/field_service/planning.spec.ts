import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

test('US11/18 : calendrier de Paris, pagination, compteurs et filtrage A/B avant agrégation', async ({
  assert,
}) => {
  const password = 'Example-only-password'
  async function login() {
    const email = randomUUID() + '@example.test'
    const user = await User.create({ email, password, verifiedAt: DateTime.now() })
    const browser = new Browser()
    await browser.visit('/login')
    await browser.visit('/login', { email, password })
    return { user, browser }
  }
  const { user, browser } = await login()
  const tech = await login()
  async function setup() {
    const result = await browser.visit('/app/tenants', { name: 'Atelier' })
    const root = result.location!.replace('/dashboard', '')
    const tenantId = root.split('/')[2]
    const customer = await browser.visit(root + '/customers', {
      name: 'Martin',
      type: 'individual',
    })
    const customerId = customer.location!.split('/').at(-1)!
    const actor = await db
      .from('memberships')
      .where({ tenant_id: tenantId, user_id: user.id })
      .firstOrFail()
    return { root, tenantId, customerId, actorId: actor.id as string }
  }
  const a = await setup()
  const b = await setup()
  const techId = randomUUID()
  await db
    .table('memberships')
    .insert({ tenant_id: a.tenantId, id: techId, user_id: tech.user.id, role: 'technician' })
  const list = a.root + '/interventions'
  async function props(client: Browser, path: string) {
    const response = await client.visit(path)
    assert.equal(response.status, 200)
    return JSON.parse(response.body).props
  }
  const empty = await props(browser, a.root + '/dashboard')
  assert.deepEqual(empty.activity, { upcoming: 0, inProgress: 0, unpublished: 0 })
  const base = {
    tenant_id: a.tenantId,
    customer_id: a.customerId,
    assignee_membership_id: techId,
    status: 'planned',
    internal_notes: 'Secret interne',
  }
  const times = ['2027-03-27T22:59Z', '2027-03-27T23:00Z', '2027-03-28T21:59Z', '2027-03-28T22:00Z']
  await db.table('interventions').multiInsert(
    times.map((value, i) => ({
      ...base,
      reference: i + 1,
      id: randomUUID(),
      title: 'Tâche ' + i,
      planned_start: new Date(value),
    }))
  )
  const future = new Date(Date.now() + 86400000)
  for (const [i, row] of [
    { ...base, planned_start: future, title: 'Prochaine' },
    { ...base, planned_start: future, title: 'Collègue', assignee_membership_id: a.actorId },
    {
      ...base,
      planned_start: future,
      title: 'Hors espace',
      tenant_id: b.tenantId,
      customer_id: b.customerId,
      assignee_membership_id: b.actorId,
    },
    { ...base, title: 'Brouillon', status: 'draft' },
    { ...base, title: 'Annulée', status: 'cancelled' },
  ].entries())
    await db.table('interventions').insert({ ...row, id: randomUUID(), reference: i + 5 })
  const visible = await props(tech.browser, list)
  assert.equal(visible.total, 5)
  assert.isEmpty(visible.members)
  for (const text of [
    'Collègue',
    'Hors espace',
    'Brouillon',
    'Annulée',
    'Secret interne',
    user.email,
  ])
    assert.notInclude(JSON.stringify(visible), text)
  const first = await props(tech.browser, list + '?date=2027-03-28&limit=1&q=Martin')
  const second = await props(tech.browser, list + '?date=2027-03-28&limit=1&page=2')
  assert.equal(first.total, 2)
  assert.equal(first.items[0].title, 'Tâche 1')
  assert.equal(second.items[0].title, 'Tâche 2')
  for (const filter of [
    'assigneeId=' + a.actorId,
    'customerId=' + b.customerId,
    'assigneeId=' + b.actorId,
  ]) {
    const forced = await props(tech.browser, list + '?' + filter)
    assert.equal(forced.total, 0)
  }
  for (const filter of ['all=true', 'page=-1', 'limit=101', 'sort=title', 'date=2027-02-31']) {
    const invalid = await tech.browser.visit(list + '?' + filter)
    assert.equal(invalid.status, 422)
  }
  const dashboard = await props(tech.browser, a.root + '/dashboard')
  assert.notProperty(dashboard, 'tickets')
  const upcoming = await props(tech.browser, list + '?status=upcoming')
  assert.equal(upcoming.total, dashboard.activity.upcoming)
  const owner = await props(browser, a.root + '/dashboard')
  assert.equal(owner.activity.upcoming, upcoming.total + 1)
  assert.deepEqual(owner.tickets, { open: 0, waiting: 0 })
  const scoped = await props(browser, list + '?customerId=' + b.customerId)
  assert.equal(scoped.total, 0)
})
