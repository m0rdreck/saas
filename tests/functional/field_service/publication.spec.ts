import sharp from 'sharp'
import { exerciseSmtp } from './smtp_fixture.js'
import mail from '@adonisjs/mail/services/main'
import { deliver } from '../../../app/modules/field_service/reports/delivery.js'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'
import { relay } from '../../../app/core/jobs/outbox.js'
import { readPrivate, checksum } from '../../../app/core/files/private.js'
import { generate, abandon } from '../../../app/modules/field_service/reports/generation.js'
import Dispatch from '../../../app/jobs/dispatch.js'

test('US14/15 : worker PostgreSQL, publication unique, données figées, échec et correction', async ({
  assert,
}) => {
  const password = 'Example-only-password'
  const email = randomUUID() + '@example.test'
  const user = await User.create({
    email,
    password,
    fullName: 'Alex Martin',
    verifiedAt: DateTime.now(),
  })
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', { email, password })
  const workspace = await b.visit('/app/tenants', { name: 'Atelier initial' })
  const root = workspace.location!.replace('/dashboard', '')
  const tenantId = root.split('/')[2]
  const scope = { tenant_id: tenantId }
  const actor = await db
    .from('memberships')
    .where({ ...scope, user_id: user.id })
    .firstOrFail()
  const client = await b.visit(root + '/customers', {
    name: 'Client initial',
    type: 'individual',
    internal_notes: 'SECRET CLIENT',
  })
  const customerId = client.location!.split('/').at(-1)!
  const draft = await b.visit(root + '/interventions', {
    customerId,
    title: 'Inspection',
    internal_notes: 'SECRET INTERNE',
  })
  const path = draft.location!
  const interventionId = path.split('/').at(-1)!
  const patch = (url: string, data: Record<string, unknown>) =>
    b.visit(url, data, true, {}, 'PATCH')
  await patch(path, { version: 1, assigneeId: actor.id, plannedStart: '2027-01-03T08:30' })
  await patch(path + '/status', { version: 2, status: 'in_progress' })
  const save = (version: number, actions: string) =>
    b.visit(path + '/report', { version, summary: 'Diagnostic', actions }, true, {}, 'PUT')
  await save(0, 'Test initial')
  const report = await db
    .from('reports')
    .where({ ...scope, intervention_id: interventionId })
    .firstOrFail()
  const url = root + '/reports/' + report.id
  const input = { operationId: randomUUID(), version: 1, interventionId }
  const publish = (data: typeof input) => b.visit(url + '/publish', data)
  const denied = await publish(input)
  assert.equal(denied.status, 409)
  await patch(path + '/status', { version: 3, status: 'completed' })
  const logo = await sharp({ create: { width: 64, height: 32, channels: 3, background: 'blue' } })
    .png()
    .toBuffer()
  const profile = new FormData()
  profile.set('name', 'Atelier initial')
  profile.set('version', '1')
  profile.set('logo', new Blob([new Uint8Array(logo)], { type: 'image/png' }), 'logo.png')
  const branded = await b.visit(root + '/settings', profile, true, {}, 'PATCH')
  assert.equal(branded.status, 302, branded.body)
  const [one, two] = await Promise.all([publish(input), publish(input)])
  assert.equal(one.status, 202)
  assert.equal(two.status, 202)
  const id = JSON.parse(one.body).versionId
  assert.equal(id, JSON.parse(two.body).versionId)
  const event = { kind: 'publish', tenantId, resourceId: id }
  const version = (key: string) =>
    db
      .from('report_versions')
      .where({ ...scope, id: key })
      .firstOrFail()
  const pending = await version(id)
  assert.equal(pending.status, 'generating')
  assert.isString(pending.logo_file_id)
  const removed = await patch(root + '/settings', {
    name: 'Nouvelle identité',
    version: 2,
    removeLogo: 'yes',
  })
  assert.equal(removed.status, 302)
  const originalLogo = await readPrivate(tenantId, pending.logo_file_id)
  assert.notInclude(JSON.stringify(pending.immutable_snapshot), 'SECRET')
  const hidden = await b.visit(url + '/versions/' + id + '/pdf')
  assert.equal(hidden.status, 404)
  const locked = await save(1, 'Autre')
  assert.equal(locked.status, 409)
  await patch(client.location!, { version: 1, name: 'Nom modifié', type: 'individual' })
  await generate({ ...event, tenantId: randomUUID() })
  const queue = 'publish-' + randomUUID()
  const worker = spawn(process.execPath, ['ace', 'queue:work', '--queue', queue], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'test' },
  })
  const exited = once(worker, 'exit')
  try {
    const sent = await relay(async (payload) => {
      await Dispatch.dispatch(payload).toQueue(queue)
    }, abandon)
    assert.isTrue(sent)
    for (let i = 0; i < 120; i++) {
      const current = await version(id)
      if (current.status !== 'generating') break
      await wait(100)
    }
  } finally {
    worker.kill('SIGTERM')
    const timer = setTimeout(() => worker.kill('SIGKILL'), 3000)
    try {
      await exited
    } finally {
      clearTimeout(timer)
    }
  }
  const published = await version(id)
  assert.equal(published.status, 'published')
  assert.equal(published.immutable_snapshot.customer.name, 'Client initial')
  const pdf = await readPrivate(tenantId, published.pdf_file_id)
  assert.isTrue(pdf.includes(originalLogo))
  assert.equal(published.immutable_snapshot.company.name, 'Atelier initial')
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
  assert.equal(checksum(pdf), published.checksum)
  assert.lengthOf(pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? [], 1)
  await generate(event)
  const reader = new Browser()
  const queryLink = await reader.visit('/share?token=' + randomUUID())
  assert.equal(queryLink.status, 404)
  assert.include(queryLink.headers.get('cache-control'), 'no-store')
  const landing = await reader.visit('/share')
  assert.equal(landing.status, 200)
  const csrf = landing.body.match(/name='_csrf' value='([^']+)'/)?.[1]
  assert.isString(csrf)
  const share = async (checkInvalid = false) => {
    const result = await b.visit(url + '/shares', { versionId: id })
    assert.equal(result.status, 200)
    const link = JSON.parse(result.body)
    const token = new URL(link.url).hash.slice(1)
    if (checkInvalid)
      for (const invalid of [
        randomUUID() + '.' + token.split('.')[1],
        tenantId + '.' + 'x'.repeat(43),
      ]) {
        const rejected = await reader.visit(
          '/share/exchange',
          { token: invalid, _csrf: csrf },
          false
        )
        assert.equal(rejected.status, 404)
      }
    const session = await reader.visit('/share/exchange', { token, _csrf: csrf }, false)
    assert.equal(session.status, 302)
    assert.notInclude(session.location ?? '', token)
    const read = await reader.visit('/share/pdf')
    assert.equal(read.status, 200)
    assert.equal(read.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.include(read.headers.get('cache-control'), 'no-store')
    const row = await db
      .from('share_links')
      .where({ ...scope, id: link.id })
      .firstOrFail()
    assert.notInclude(JSON.stringify(row), token.split('.')[1])
    return link.id
  }
  const linkId = await share(true)
  for (const route of ['/share/pdf', '/share/report']) {
    const tampered = await reader.visit(route + '?versionId=' + randomUUID())
    assert.equal(tampered.status, 404)
    assert.notInclude(tampered.body, '%PDF-')
    assert.notInclude(tampered.body, 'Client initial')
    assert.include(tampered.headers.get('cache-control'), 'no-store')
    assert.equal(tampered.headers.get('referrer-policy'), 'no-referrer')
  }
  const subscription = db.from('subscriptions').where(scope)
  const { trial_end: trialEnd } = await subscription.clone().firstOrFail()
  await subscription.clone().update({ trial_end: new Date() })
  const readable = await reader.visit('/share/pdf')
  assert.equal(readable.status, 200)
  const blockedLink = await b.visit(url + '/shares', { versionId: id })
  assert.equal(blockedLink.status, 403)
  const blockedEmail = await b.visit(url + '/deliveries', {
    operationId: randomUUID(),
    email: 'reader@example.test',
    confirmed: true,
    versionId: id,
  })
  assert.equal(blockedEmail.status, 403)
  const links = await db.from('share_links').where(scope)
  assert.lengthOf(links, 1)
  const deliveries = await db.from('report_deliveries').where(scope)
  assert.lengthOf(deliveries, 0)
  for (let n = 0; n < 2; n++) {
    const revoke = await b.visit(root + '/shares/' + linkId, {}, true, {}, 'DELETE')
    assert.equal(revoke.status, 204)
  }
  const afterRevoke = await reader.visit('/share/pdf')
  assert.equal(afterRevoke.status, 404)
  await subscription.clone().update({ trial_end: trialEnd })
  const stale = await share()
  await subscription.clone().update({ trial_end: new Date(0) })
  const accessEnded = await reader.visit('/share/pdf')
  assert.equal(accessEnded.status, 404)
  assert.equal(accessEnded.body, afterRevoke.body)
  await subscription.clone().update({ trial_end: trialEnd })
  await db
    .from('share_sessions')
    .where({ ...scope, share_link_id: stale })
    .update({ expires_at: new Date(0) })
  const timeout = await reader.visit('/share/pdf')
  assert.equal(timeout.status, 404)
  const expired = await share()
  await db
    .from('share_links')
    .where({ ...scope, id: expired })
    .update({ expires_at: new Date(0) })
  const expiredRead = await reader.visit('/share/pdf')
  assert.equal(expiredRead.status, 404)
  const nextLink = await share()
  const blocked = await save(1, 'Modification interdite')
  assert.equal(blocked.status, 409)
  const missing = await b.visit(url + '/corrections', { version: 1, reason: '' })
  assert.equal(missing.status, 422)
  const correction = await b.visit(url + '/corrections', { version: 1, reason: 'Complément' })
  assert.equal(correction.status, 204)
  const edited = await save(2, 'Test corrigé')
  assert.equal(edited.status, 302)
  const failed = await publish({ ...input, version: 3, operationId: randomUUID() })
  assert.equal(failed.status, 202)
  const failedEvent = { ...event, resourceId: JSON.parse(failed.body).versionId }
  let lost = 0
  for (let attempt = 0; attempt < 5; attempt++) {
    await db
      .from('outbox_events')
      .where({ ...scope, resource_id: failedEvent.resourceId })
      .update({ next_attempt_at: new Date(0) })
    const claimed = await relay(async (payload) => {
      assert.deepEqual(payload, failedEvent)
      lost++
    }, abandon)
    assert.isTrue(claimed)
  }
  assert.equal(lost, 4)
  await generate(failedEvent)
  await abandon(failedEvent)
  const exhausted = await version(failedEvent.resourceId)
  assert.equal(exhausted.status, 'failed')
  const old = await db
    .from('reports')
    .where({ ...scope, id: report.id })
    .firstOrFail()
  assert.equal(old.current_published_version_id, id)
  const surviving = await reader.visit('/share/pdf')
  assert.equal(surviving.status, 200)
  const retry = await publish({ ...input, version: 3, operationId: randomUUID() })
  const nextId = JSON.parse(retry.body).versionId
  await Promise.all([
    generate({ ...event, resourceId: nextId }),
    generate({ ...event, resourceId: nextId }),
  ])
  const updated = await version(nextId)
  assert.equal(updated.status, 'published')
  assert.notEqual(updated.checksum, published.checksum)
  assert.isNull(updated.logo_file_id)
  const revised = await readPrivate(tenantId, updated.pdf_file_id)
  assert.isFalse(revised.includes(originalLogo))
  const obsolete = await reader.visit('/share/pdf')
  assert.equal(obsolete.status, 404)
  const link = await db
    .from('share_links')
    .where({ ...scope, id: nextLink })
    .firstOrFail()
  assert.isNotNull(link.revoked_at)
  const oldShare = await b.visit(url + '/shares', { versionId: id })
  assert.equal(oldShare.status, 409)
  const delivery = {
    operationId: randomUUID(),
    email: 'reader@example.test',
    confirmed: true,
    versionId: nextId,
  }
  const unconfirmed = await b.visit(url + '/deliveries', { ...delivery, confirmed: false })
  assert.equal(unconfirmed.status, 422)
  const injection = await b.visit(url + '/deliveries', {
    ...delivery,
    email: 'reader@example.test\r\nBcc: other@example.test',
  })
  assert.equal(injection.status, 422)
  const sent = await b.visit(url + '/deliveries', delivery)
  assert.equal(sent.status, 202)
  const repeat = await b.visit(url + '/deliveries', delivery)
  assert.equal(repeat.body, sent.body)
  const deliveryId = JSON.parse(sent.body).deliveryId
  const emailEvent = { kind: 'delivery', tenantId, resourceId: deliveryId }
  const fake = mail.fake()
  try {
    await Promise.all([deliver(emailEvent), deliver(emailEvent)])
    await deliver(emailEvent)
    const messages = fake.messages.sent()
    assert.lengthOf(messages, 1)
    const body = String(messages[0].toJSON().message.text)
    assert.include(body, '/share#')
    assert.notInclude(body, 'SECRET')
    const stored = await db
      .from('report_deliveries')
      .where({ ...scope, id: deliveryId })
      .firstOrFail()
    assert.equal(stored.status, 'sent')
    const queued = await db
      .from('outbox_events')
      .where({ ...scope, resource_id: deliveryId })
      .firstOrFail()
    assert.equal(queued.status, 'processed')
    assert.notInclude(JSON.stringify(queued), delivery.email)
  } finally {
    mail.restore()
  }
  const requestEmail = async (recipient: string) => {
    const response = await b.visit(url + '/deliveries', {
      ...delivery,
      email: recipient,
      operationId: randomUUID(),
    })
    assert.equal(response.status, 202)
    return { ...emailEvent, resourceId: JSON.parse(response.body).deliveryId as string }
  }
  const rejected = await requestEmail('reject@example.test')
  const interrupted = await requestEmail(delivery.email)
  const transient = await requestEmail('later@example.test')
  await exerciseSmtp(rejected, interrupted, transient)
  const replay = mail.fake()
  try {
    await deliver(interrupted)
    const current = await db
      .from('report_deliveries')
      .where({ ...scope, id: interrupted.resourceId })
      .firstOrFail()
    assert.equal(current.status, 'sending')
    await db
      .from('report_deliveries')
      .where({ ...scope, id: interrupted.resourceId })
      .update({ started_at: new Date(0) })
    for (const job of [rejected, interrupted]) {
      await Promise.all([deliver(job), deliver(job)])
      const record = await db
        .from('report_deliveries')
        .where({ ...scope, id: job.resourceId })
        .firstOrFail()
      assert.equal(record.status, job === rejected ? 'failed' : 'uncertain')
      assert.isNull(record.sent_at)
      const revoked = await db
        .from('share_links')
        .where({ ...scope, id: record.share_link_id })
        .firstOrFail()
      assert.isNotNull(revoked.revoked_at)
      const task = await db
        .from('outbox_events')
        .where({ ...scope, resource_id: job.resourceId })
        .firstOrFail()
      assert.equal(task.status, 'failed')
    }
    assert.lengthOf(replay.messages.sent(), 0)
    const explicit = await requestEmail(delivery.email)
    await deliver(explicit)
    assert.lengthOf(replay.messages.sent(), 1)
  } finally {
    mail.restore()
  }
  if (process.env.SAV_MAILPIT) {
    const { checkIdentityEmails, capture } = await import('./mailpit_fixture.js')
    await checkIdentityEmails()
    const recipient = randomUUID() + '@example.test'
    const captured = await requestEmail(recipient)
    await deliver(captured)
    const token = await capture(recipient, '/share')
    assert.equal(token.split('.')[0], tenantId)
    const opened = await reader.visit('/share/exchange', { token, _csrf: csrf }, false)
    assert.equal(opened.status, 302)
    const download = await reader.visit('/share/pdf')
    assert.equal(download.status, 200)
    console.log('SVC-04 Mailpit: verification, invitation, reset, private report OK')
  }
  const prior = await readPrivate(tenantId, published.pdf_file_id)
  assert.equal(checksum(prior), published.checksum)
  const usage = await db
    .from('quota_usage')
    .where({ ...scope, feature_key: 'report.first_publication' })
    .firstOrFail()
  assert.equal(Number(usage.used), 1)
  assert.equal(Number(usage.reserved), 0)
  const files = await db
    .from('files')
    .where({ ...scope, state: 'ready', mime_type: 'application/pdf' })
  assert.lengthOf(files, 2)
  const storage = await db
    .from('quota_usage')
    .where({ ...scope, feature_key: 'storage.bytes' })
    .firstOrFail()
  assert.equal(
    Number(storage.used),
    files.reduce((n, f) => n + Number(f.bytes), originalLogo.length)
  )
  assert.equal(Number(storage.reserved), 0)
})
