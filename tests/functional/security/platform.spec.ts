import { test } from '@japa/runner'
import { Browser } from '#tests/helpers/browser'

test('NEG-23.01/.04 health minimal, aucun accès exploitation et CSP', async ({ assert }) => {
  const browser = new Browser()
  const health = await browser.visit('/health')
  assert.equal(health.status, 200)
  assert.deepEqual(JSON.parse(health.body), { ok: true })
  assert.include(health.headers.get('cache-control') ?? '', 'no-store')
  const login = await browser.visit('/login')
  assert.equal(login.headers.get('referrer-policy'), 'no-referrer')
  const policy = login.headers.get('content-security-policy') ?? ''
  assert.include(policy, "object-src 'none'")
  assert.include(policy, "frame-ancestors 'none'")
  assert.match(policy, /script-src 'self' 'nonce-[^']+'/)
  for (const route of ['/ops', '/metrics', '/audit']) {
    const denied = await browser.visit(route)
    assert.equal(denied.status, 404)
  }
})

test('SVC-09 alertes HTTP, stockage et retard de distribution sans données métier', async ({
  assert,
}) => {
  const { alerts, diskLow } = await import('../../../app/core/operations/monitor.js')
  const { default: db } = await import('@adonisjs/lucid/services/db')
  const { randomUUID } = await import('node:crypto')
  const url = 'http://' + process.env.HOST + ':' + process.env.PORT
  assert.isTrue(diskLow({ blocks: 100, bavail: 9 }))
  assert.isFalse(diskLow({ blocks: 100, bavail: 10 }))
  const unavailable = await alerts('http://127.0.0.1:0')
  assert.include(unavailable, 'http')
  const checks = await alerts(url)
  assert.notInclude(checks, 'http')
  assert.notInclude(checks, 'database')
  assert.notInclude(checks, 'backlog')
  const id = randomUUID()
  const tenantId = randomUUID()
  await db.table('tenants').insert({ id: tenantId, name: 'Fictif' })
  const scope = { id, tenant_id: tenantId }
  await db.table('outbox_events').insert({
    ...scope,
    kind: 'test',
    operation_key: id,
    resource_id: id,
    created_at: new Date(Date.now() - 660000),
  })
  try {
    const issues = await alerts(url)
    assert.include(issues, 'backlog')
    assert.notInclude(JSON.stringify(issues), tenantId)
  } finally {
    await db.from('outbox_events').where(scope).delete()
    await db.from('tenants').where('id', tenantId).delete()
  }
})
