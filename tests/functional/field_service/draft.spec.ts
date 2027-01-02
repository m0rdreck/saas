import { test } from '@japa/runner'
import sharp from 'sharp'
import db from '@adonisjs/lucid/services/db'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'
import { reserve, settle } from '../../../app/core/entitlements/quota.js'

test('US13 : droits, version, photos concurrentes, ordre, limite et restitution des octets', async ({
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
  const owner = await login()
  const tech = await login()
  const other = await login()
  const workspace = await owner.browser.visit('/app/tenants', { name: 'Atelier' })
  const root = workspace.location!.replace('/dashboard', '')
  const tenantId = root.split('/')[2]
  const assigneeId = randomUUID()
  for (const member of [tech, other])
    await db.table('memberships').insert({
      id: member === tech ? assigneeId : randomUUID(),
      tenant_id: tenantId,
      user_id: member.user.id,
      role: 'technician',
    })
  const client = await owner.browser.visit(root + '/customers', {
    name: 'Test',
    type: 'individual',
  })
  const customerId = client.location!.split('/').at(-1)!
  const draft = await owner.browser.visit(root + '/interventions', { customerId, title: 'Test' })
  const path = draft.location!
  const photoPath = path + '/photos'
  const report = path + '/report'
  const save = (browser: Browser, version: number, extra = {}) =>
    browser.visit(report, { version, summary: 'Diagnostic', ...extra }, true, {}, 'PUT')
  const before = await save(owner.browser, 0)
  assert.equal(before.status, 409)
  await owner.browser.visit(
    path,
    { version: 1, assigneeId, plannedStart: '2027-01-03T08:30' },
    true,
    {},
    'PATCH'
  )
  const b = tech.browser
  const started = await b.visit(
    path + '/status',
    { version: 2, status: 'in_progress' },
    true,
    {},
    'PATCH'
  )
  assert.equal(started.status, 302)
  const foreign = await save(other.browser, 0)
  assert.equal(foreign.status, 404)
  const saved = await save(b, 0)
  assert.equal(saved.status, 302)
  const stale = await save(b, 0)
  assert.equal(stale.status, 409)
  const data = await sharp({ create: { width: 12, height: 12, channels: 3, background: 'red' } })
    .png()
    .toBuffer()
  function upload(browser: Browser, version: number, bytes = new Uint8Array(data)) {
    const form = new FormData()
    form.set('photo', new Blob([bytes], { type: 'image/png' }), '../../photo.png')
    form.set('version', String(version))
    return browser.visit(photoPath, form)
  }
  const forbidden = await upload(other.browser, 1)
  assert.equal(forbidden.status, 404)
  const bad = await upload(b, 1, new TextEncoder().encode('<svg/>'))
  assert.equal(bad.status, 422)
  const race = await Promise.all([upload(b, 1), upload(b, 1)])
  assert.sameMembers(
    race.map((r) => r.status),
    [302, 409]
  )
  const usage = () =>
    db
      .from('quota_usage')
      .where({ tenant_id: tenantId, feature_key: 'storage.bytes', period_key: 'lifetime' })
      .firstOrFail()
  const account = await usage()
  assert.equal(Number(account.reserved), 0)
  const file = await db.from('files').where({ tenant_id: tenantId, state: 'ready' }).firstOrFail()
  assert.equal(Number(account.used), Number(file.bytes))
  assert.notInclude(file.storage_key, 'photo.png')
  // SVC-03.03: even an inconsistent database write must not redirect a read or a deletion.
  const second = await owner.browser.visit('/app/tenants', { name: 'Autre atelier' })
  const otherTenant = second.location!.split('/')[2]
  assert.notEqual(otherTenant, tenantId)
  const stored = () => db.from('files').where({ tenant_id: tenantId, id: file.id })
  for (const change of [
    { storage_key: otherTenant + '/' + file.id },
    { storage_key: tenantId + '/' + randomUUID() },
    { storage_key: tenantId + '/../' + otherTenant + '/' + file.id },
    { mime_type: 'application/pdf' },
    { mime_type: 'text/html' },
  ]) {
    await assert.rejects(async () => {
      await stored().update(change)
    }, /files_private_key/)
  }
  const unchanged = await stored().firstOrFail()
  assert.equal(unchanged.storage_key, file.storage_key)
  for (let version = 2; version <= 10; version++) {
    const add = await upload(b, version)
    assert.equal(add.status, 302)
  }
  const excess = await upload(b, 11)
  assert.equal(excess.status, 409)
  const detail = await b.visit(path)
  assert.notInclude(detail.body, file.storage_key)
  const photos = JSON.parse(detail.body).props.draft.photos as { id: string }[]
  assert.lengthOf(photos, 10)
  const ids = photos.map((p) => p.id).reverse()
  const denied = await other.browser.visit(photoPath + '/' + ids[0])
  assert.equal(denied.status, 404)
  const invalidOrder = await save(b, 11, { photoIds: [randomUUID(), ...ids.slice(1)] })
  assert.equal(invalidOrder.status, 422)
  const reordered = await save(b, 11, { photoIds: ids })
  assert.equal(reordered.status, 302)
  const result = await b.visit(path)
  assert.deepEqual(
    JSON.parse(result.body).props.draft.photos.map((p: { id: string }) => p.id),
    ids
  )
  for (const [index, id] of ids.entries()) {
    const removed = await b.visit(photoPath + '/' + id, { version: index + 12 }, true, {}, 'DELETE')
    assert.equal(removed.status, 302)
  }
  const final = await usage()
  assert.equal(Number(final.used), 0)
  assert.equal(Number(final.reserved), 0)
  const request = {
    tenantId,
    feature: 'storage.bytes',
    period: 'lifetime',
    operation: randomUUID(),
    amount: 10,
    limit: 10,
  }
  await db.transaction(async (trx) => {
    const key = await reserve(trx, request)
    assert.equal(await reserve(trx, request), key)
    await assert.rejects(() => reserve(trx, { ...request, operation: randomUUID() }), /Quota/)
    await assert.rejects(() => reserve(trx, { ...request, amount: -1 }), /invalide/)
    await assert.rejects(
      () => settle(trx, randomUUID(), request.feature, request.operation, 'released'),
      /introuvable/
    )
    await settle(trx, tenantId, request.feature, request.operation, 'released')
    await settle(trx, tenantId, request.feature, request.operation, 'released')
  })
})
