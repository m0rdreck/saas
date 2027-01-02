import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

test('US08/09 : idempotence, transition, concurrence, isolation et historique', async ({
  assert,
}) => {
  const credentials = { email: randomUUID() + '@example.test', password: 'Example-only-password' }
  await User.create({ ...credentials, verifiedAt: DateTime.now() })
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', credentials)
  async function setup(name: string) {
    const workspace = await b.visit('/app/tenants', { name })
    const root = workspace.location!.replace('/dashboard', '')
    const client = await b.visit(root + '/customers', { name, type: 'individual' })
    return { root, customerId: client.location!.split('/').at(-1)!, list: root + '/tickets' }
  }
  const a = await setup('Atelier A')
  const other = await setup('Atelier B')
  const data = {
    customerId: a.customerId,
    subject: 'Panne',
    priority: 'high',
    description: 'Diagnostic',
    operationId: randomUUID(),
  }
  const cross = await b.visit(other.list, data)
  assert.equal(cross.status, 404)
  const invalid = await b.visit(a.list, { ...data, priority: 'urgent' })
  assert.equal(invalid.status, 422)
  const [first, replay] = await Promise.all([b.visit(a.list, data), b.visit(a.list, data)])
  assert.equal(first.status, 302)
  assert.equal(replay.status, 302)
  assert.equal(first.location, replay.location)
  const path = first.location!
  const wrong = await b.visit(path.replace(a.root, other.root))
  assert.equal(wrong.status, 404)
  assert.notInclude(wrong.body, data.subject)
  const filtered = await b.visit(a.list + '?priority=high&status=open&customerId=' + a.customerId)
  assert.equal(JSON.parse(filtered.body).props.total, 1)
  const patch = (url: string, payload: Record<string, unknown>) =>
    b.visit(url, payload, true, {}, 'PATCH')
  const transition = (status: string, version: number, reason?: string) =>
    patch(path + '/status', { status, version, reason })
  const illegal = await transition('closed', 1)
  assert.equal(illegal.status, 409)
  const missing = await transition('waiting', 1)
  assert.equal(missing.status, 422)
  const waiting = await transition('waiting', 1, 'Pièce')
  assert.equal(waiting.status, 302)
  const resumed = await transition('in_progress', 2)
  assert.equal(resumed.status, 302)
  const race = await Promise.all([
    transition('resolved', 3, 'Réparé'),
    transition('resolved', 3, 'Reprise'),
  ])
  assert.sameMembers(
    race.map((r) => r.status),
    [302, 409]
  )
  const closed = await transition('closed', 4)
  assert.equal(closed.status, 302)
  const denied = await transition('open', 5)
  assert.equal(denied.status, 422)
  const reopened = await transition('open', 5, 'Nouvelle panne')
  assert.equal(reopened.status, 302)
  const detail = await b.visit(path)
  const props = JSON.parse(detail.body).props
  assert.equal(props.ticket.version, 6)
  assert.equal(props.ticket.status, 'open')
  assert.lengthOf(props.history, 6)
  const stale = await patch(path, { ...data, version: 1 })
  assert.equal(stale.status, 409)
  const bypass = await patch(path, { ...data, version: 6, status: 'closed' })
  assert.equal(bypass.status, 422)
  const edited = await patch(path, { ...data, version: 6, description: 'Diagnostic corrigé' })
  assert.equal(edited.status, 302)
  const afterEdit = await b.visit(a.list, data)
  assert.equal(afterEdit.location, path)
  const conflict = await b.visit(a.list, { ...data, description: 'Nouvelle demande' })
  assert.equal(conflict.status, 409)
  const history = await b.visit(a.root + '/customers/' + a.customerId)
  assert.include(history.body, data.subject)
  const attempts = await Promise.all(
    Array.from({ length: 4 }, () => b.visit(a.list, { ...data, operationId: randomUUID() }))
  )
  for (const result of attempts) assert.equal(result.status, 302)
  assert.equal(new Set(attempts.map((r) => r.location)).size, 4)
  const archived = await b.visit(a.root + '/customers/' + a.customerId + '/archive', { version: 1 })
  assert.equal(archived.status, 302)
  const retry = await b.visit(a.list, { ...data, operationId: randomUUID() })
  assert.equal(retry.status, 422)
  const rows = await db.from('tickets').where('tenant_id', a.root.split('/')[2])
  assert.lengthOf(rows, 5)
  assert.sameMembers(
    rows.map((row) => row.reference),
    [1, 2, 3, 4, 5]
  )
})
