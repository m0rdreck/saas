import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import mail from '@adonisjs/mail/services/main'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'
import { effectiveState } from '../../../app/core/entitlements/access.js'
import { reserve, settle } from '../../../app/core/entitlements/quota.js'
import { publicationLimit } from '../../../app/modules/field_service/limits.js'

test('US21 : borne exacte, mois de Paris et lecture seule avec révocation', async ({ assert }) => {
  const end = new Date('2027-03-31T22:00:00Z')
  const sub = {
    state: 'trial' as const,
    trial_end: end,
    plan_key: 'trial',
    period_end: null,
    read_only_until: null,
    access_until: null,
  }
  assert.equal(effectiveState(sub, new Date(end.getTime() - 1)), 'trial')
  assert.equal(effectiveState(sub, end), 'read_only')
  assert.equal(effectiveState(sub, new Date(end.getTime() + 30 * 86400000)), 'expired')
  assert.equal(publicationLimit('starter', DateTime.fromJSDate(end)).period, '2027-04')
  assert.equal(
    publicationLimit('starter', DateTime.fromJSDate(end).minus({ milliseconds: 1 })).period,
    '2027-03'
  )
  const credentials = { email: randomUUID() + '@example.test', password: 'Example-only-password' }
  await User.create({ ...credentials, verifiedAt: DateTime.now() })
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', credentials)
  const workspace = await b.visit('/app/tenants', { name: 'Essai' })
  const root = workspace.location!.replace('/dashboard', '')
  const tenantId = root.split('/')[2]
  const scope = { tenant_id: tenantId }
  mail.fake()
  try {
    const sent = await b.visit(root + '/invitations', { email: randomUUID() + '@example.test' })
    assert.equal(sent.status, 302)
  } finally {
    mail.restore()
  }
  const invitation = await db.from('invitations').where(scope).firstOrFail()
  const dashboard = await b.visit(root + '/dashboard')
  const limits = JSON.parse(dashboard.body).props.allowances
  assert.equal(limits.seats, 2)
  assert.equal(limits.maxSeats, 3)
  assert.equal(limits.maxPublications, 10)
  assert.equal(limits.maxBytes, 500 * 1024 * 1024)
  const request = {
    tenantId,
    feature: 'report.first_publication',
    period: 'trial',
    limit: 10,
    amount: 1,
  }
  const attempt = (operation: string) =>
    db.transaction((trx) => reserve(trx, { ...request, operation }))
  const results = await Promise.allSettled(Array.from({ length: 11 }, (_, i) => attempt(String(i))))
  assert.lengthOf(
    results.filter((r) => r.status === 'fulfilled'),
    10
  )
  const rejected = results.find((r) => r.status === 'rejected')
  assert.match(String(rejected?.reason), /Quota/)
  const op = String(results.findIndex((r) => r.status === 'fulfilled'))
  for (let i = 0; i < 2; i++)
    await db.transaction((trx) => settle(trx, tenantId, request.feature, op, 'committed'))
  const usage = await db.from('quota_usage').where(scope).firstOrFail()
  assert.equal(Number(usage.used), 1)
  assert.equal(Number(usage.reserved), 9)
  await db.from('subscriptions').where(scope).update({ trial_end: new Date() })
  const read = await b.visit(root + '/customers')
  assert.equal(read.status, 200)
  const blocked = await b.visit(root + '/customers', { name: 'Refusé', type: 'individual' })
  assert.equal(blocked.status, 403)
  const change = await b.visit(
    root + '/settings',
    { name: 'Refusé', version: 1 },
    true,
    {},
    'PATCH'
  )
  assert.equal(change.status, 403)
  const revoked = await b.visit(root + '/invitations/' + invitation.id + '/revoke', {})
  assert.equal(revoked.status, 302)
  await db
    .from('subscriptions')
    .where(scope)
    .update({ trial_end: new Date(Date.now() - 31 * 86400000) })
  const expired = await b.visit(root + '/customers')
  assert.equal(expired.status, 403)
  await db.from('rate_limits').whereLike('key', '%identity:%').delete()
})
