import { test } from '@japa/runner'
import { randomUUID, randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { DateTime } from 'luxon'
import sharp from 'sharp'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'
import { readPrivate } from '../../app/core/files/private.js'

test('N-04 · 100 organisations et 10 sessions concurrentes, publication de 10 photos', async ({
  assert,
}) => {
  const samples = new Map<string, number[]>()
  async function time(name: string, job: () => ReturnType<Browser['visit']>, expected: number) {
    const start = performance.now()
    const response = await job()
    const elapsed = performance.now() - start
    assert.equal(response.status, expected)
    if (!samples.has(name)) samples.set(name, [])
    samples.get(name)!.push(elapsed)
    return response
  }
  const password = 'Fictitious-only-password'
  const users = await Promise.all(
    Array.from({ length: 10 }, () =>
      User.create({ email: randomUUID() + '@example.test', password, verifiedAt: DateTime.now() })
    )
  )
  const tenants = Array.from({ length: 100 }, (_, i) => ({
    id: randomUUID(),
    name: 'Atelier ' + i,
  }))
  const members = tenants.map((t, i) => ({
    tenant_id: t.id,
    id: randomUUID(),
    user_id: users[i % 10].id,
    role: 'owner',
  }))
  const customers = tenants.flatMap((t) =>
    Array.from({ length: 20 }, (_, i) => ({
      tenant_id: t.id,
      id: randomUUID(),
      type: 'individual',
      name: 'Client ' + i,
      normalized_name: 'client ' + i,
    }))
  )
  await db.table('tenants').multiInsert(tenants)
  await db.table('memberships').multiInsert(members)
  await db.table('subscriptions').multiInsert(
    tenants.map((t) => ({
      id: randomUUID(),
      tenant_id: t.id,
      state: 'trial',
      plan_key: 'trial',
      trial_end: new Date(Date.now() + 86400000),
    }))
  )
  await db.table('customers').multiInsert(customers)
  const sessions = await Promise.all(
    users.map(async (user, i) => {
      const b = new Browser()
      await b.visit('/login')
      const tenantId = tenants[i].id
      const root = '/app/' + tenantId
      const customerId = customers[i * 20].id
      return { b, tenantId, root, customerId, email: user.email }
    })
  )
  await Promise.all(
    sessions.map(({ b, email }) => time('login', () => b.visit('/login', { email, password }), 302))
  )
  const visits = await Promise.all(
    sessions.map(async ({ b, root, customerId }, i) => {
      const created = await b.visit(root + '/interventions', { customerId, title: 'Vérification' })
      const path = created.location!
      const patch = (url: string, data: Record<string, unknown>) =>
        b.visit(url, data, true, {}, 'PATCH')
      const planned = await patch(path, {
        version: 1,
        assigneeId: members[i].id,
        plannedStart: '2027-01-03T08:30',
      })
      assert.equal(planned.status, 302)
      const started = await patch(path + '/status', { version: 2, status: 'in_progress' })
      assert.equal(started.status, 302)
      await b.visit(root + '/customers')
      await b.visit(path)
      return { path, patch }
    })
  )
  for (let round = 0; round < 10; round++)
    await Promise.all(
      sessions.map(async ({ b, root }, i) => {
        await time('list', () => b.visit(root + '/customers'), 200)
        await time('detail', () => b.visit(visits[i].path), 200)
      })
    )
  await Promise.all(
    visits.map(({ path, patch }) =>
      time('complete', () => patch(path + '/status', { version: 3, status: 'completed' }), 302)
    )
  )
  const { b, root, tenantId } = sessions[0]
  const path = visits[0].path
  const saved = await b.visit(
    path + '/report',
    { version: 0, summary: 'Vérification', actions: 'Réparation effectuée' },
    true,
    {},
    'PUT'
  )
  assert.equal(saved.status, 302)
  for (let n = 1; n <= 10; n++) {
    const photo = await sharp(randomBytes(1600 * 1000 * 3), {
      raw: { width: 1600, height: 1000, channels: 3 },
    })
      .jpeg()
      .toBuffer()
    const form = new FormData()
    form.set('photo', new Blob([new Uint8Array(photo)], { type: 'image/jpeg' }), 'photo.jpg')
    form.set('version', String(n))
    const added = await b.visit(path + '/photos', form)
    assert.equal(added.status, 302)
  }
  const interventionId = path.split('/').at(-1)!
  const report = await db
    .from('reports')
    .where({ tenant_id: tenantId, intervention_id: interventionId })
    .firstOrFail()
  const worker = spawn(process.execPath, ['ace', 'queue:work'], { stdio: 'inherit' })
  const exited = once(worker, 'exit')
  try {
    const start = performance.now()
    const result = await b.visit(root + '/reports/' + report.id + '/publish', {
      version: 11,
      interventionId,
      operationId: randomUUID(),
    })
    assert.equal(result.status, 202)
    const scope = { tenant_id: tenantId, id: JSON.parse(result.body).versionId }
    await wait(5000)
    const relay = spawn(process.execPath, ['ace', 'outbox:relay'], { stdio: 'inherit' })
    const [code] = await once(relay, 'exit')
    assert.equal(code, 0)
    let published
    while (performance.now() - start < 30000) {
      published = await db.from('report_versions').where(scope).where('status', 'published').first()
      if (published) break
      await wait(100)
    }
    assert.exists(published)
    const pdf = await readPrivate(tenantId, published.pdf_file_id)
    const elapsed = performance.now() - start
    assert.lengthOf(pdf.toString('latin1').match(/\/Subtype \/Image\b/g) ?? [], 10)
    console.log('N04 PDF ms', Math.round(elapsed))
    assert.isBelow(elapsed, 30000)
  } finally {
    worker.kill('SIGTERM')
    const timer = setTimeout(() => worker.kill('SIGKILL'), 3000)
    try {
      await exited
    } finally {
      clearTimeout(timer)
    }
  }
  for (const [name, values] of samples) {
    values.sort((left, right) => left - right)
    const p95 = values[Math.ceil(values.length * 0.95) - 1]
    console.log('N04', name, values.length, 'p95 ms', Math.round(p95))
  }
  for (const values of samples.values())
    assert.isBelow(values[Math.ceil(values.length * 0.95) - 1], 500)
})
