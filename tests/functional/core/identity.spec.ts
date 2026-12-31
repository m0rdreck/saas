import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import server from '@adonisjs/core/services/server'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'

class Browser {
  cookies = new Map<string, string>()
  version = ''
  async visit(
    path: string,
    data?: Record<string, unknown>,
    csrf = true,
    headers: Record<string, string> = {}
  ) {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Missing test server')
    const host = address.family === 'IPv6' ? '[::1]' : '127.0.0.1'
    const url = `http://${host}:${address.port}${path}`
    // Behave like the real Inertia client: carry the asset version and, on a
    // version-mismatch 409, adopt the version the server advertises and replay
    // the GET once. A fresh browser learns the version on its first navigation.
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(url, {
        redirect: 'manual',
        method: data ? 'POST' : 'GET',
        headers: {
          'accept': 'application/json',
          'content-type': 'application/json',
          'cookie': Array.from(this.cookies, ([k, v]) => k + '=' + v).join('; '),
          ...(data && csrf ? { 'x-xsrf-token': this.cookies.get('XSRF-TOKEN') ?? '' } : {}),
          ...(!data ? { 'x-inertia': 'true', 'x-inertia-version': this.version } : {}),
          ...headers,
        },
        body: data ? JSON.stringify(data) : undefined,
      })
      for (const entry of res.headers.getSetCookie()) {
        const pair = entry.split(';')[0]
        const index = pair.indexOf('=')
        this.cookies.set(pair.slice(0, index), pair.slice(index + 1))
      }
      const body = await res.text()
      const advertised = res.headers.get('x-inertia-version')
      if (
        !data &&
        res.status === 409 &&
        attempt === 0 &&
        advertised &&
        advertised !== this.version
      ) {
        this.version = advertised
        continue
      }
      if (res.status >= 500) throw new Error(`HTTP ${res.status} ${path}: ${body.slice(0, 200)}`)
      return {
        status: res.status,
        body,
        headers: res.headers,
        location: res.headers.get('location'),
      }
    }
    throw new Error(`Unresolved Inertia asset version for ${path}`)
  }
}

const email = () => `${randomUUID()}@example.test`
const password = 'Test-only password'
const signup = (address: string) => ({ email: address, password, passwordConfirmation: password })
const latest = (fake: ReturnType<typeof mail.fake>) => {
  const text = String(fake.messages.sent().at(-1)?.toJSON().message.text)
  const token = text.match(/#([\w-]{43})/)?.[1]
  if (!token) throw new Error('Expected email with link')
  return token
}

test.group('T02 identity', (group) => {
  group.each.setup(() => {
    mail.fake()
    return async () => {
      mail.restore()
      await db.from('rate_limits').whereLike('key', '%identity:%').delete()
    }
  })

  test('US01 normalizes email, rotates sessions and gates access until one-time confirmation', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const browser = new Browser()
    const address = email()
    const page = await browser.visit('/register')
    assert.equal(page.status, 200)
    const cookie = page.headers.getSetCookie().find((c) => c.startsWith('adonis-session='))
    assert.match(cookie!, /HttpOnly/i)
    assert.match(cookie!, /SameSite=Lax/i)
    const old = browser.cookies.get('adonis-session')
    const res = await browser.visit('/register', signup(' ' + address.toUpperCase() + ' '))
    assert.equal(res.location, '/verify-email')
    assert.notEqual(old, browser.cookies.get('adonis-session'))
    const user = await User.findByOrFail('email', address)
    assert.equal(user.id[14], '7')
    assert.notEqual(user.password, password)
    assert.notProperty(user.serialize(), 'password')
    const guarded = await browser.visit('/app')
    assert.equal(guarded.status, 403)
    const first = latest(fake)
    const stored = await db.from('auth_tokens').where('user_id', user.id).firstOrFail()
    assert.notEqual(stored.token_hash, first)
    const resend = await browser.visit('/verify-email/resend', {})
    assert.equal(resend.status, 302)
    const token = latest(fake)
    assert.notEqual(first, token)
    const stale = await browser.visit('/verify-email', { token: first })
    assert.equal(stale.status, 422)
    const confirm = await browser.visit('/verify-email', { token })
    assert.equal(confirm.location, '/app')
    const replayConfirm = await browser.visit('/verify-email', { token })
    assert.equal(replayConfirm.status, 422)
    const home = await browser.visit('/app')
    assert.equal(home.status, 200)
    assert.isTrue(JSON.parse(home.body).encryptHistory)
    assert.notInclude(home.body, user.password)
    assert.include(home.headers.get('cache-control')!, 'no-store')
  })

  test('NEG-01 rejects injected fields, invalid signup, CSRF, duplicate and foreign token', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const a = new Browser()
    const b = new Browser()
    await a.visit('/login')
    await b.visit('/login')
    const address = email()
    const noCsrf = await a.visit('/register', signup(address), false)
    assert.equal(noCsrf.status, 403)
    const injected = await a.visit('/register', { ...signup(address), role: 'owner' })
    assert.equal(injected.status, 422)
    const badEmail = await a.visit('/register', signup('bad'))
    assert.equal(badEmail.status, 422)
    const weak = await a.visit('/register', { ...signup(address), password: 'a' })
    assert.equal(weak.status, 422)
    assert.lengthOf(fake.messages.sent(), 0)
    const results = await Promise.all([
      a.visit('/register', signup(address)),
      b.visit('/register', signup(address.toUpperCase())),
    ])
    assert.deepEqual(results.map((r) => r.status).sort(), [302, 422])
    assert.lengthOf(fake.messages.sent(), 1)
    const token = latest(fake)
    const other = results[0].status === 302 ? b : a
    await other.visit('/register', signup(email()))
    const foreign = await other.visit('/verify-email', { token })
    assert.equal(foreign.status, 422)
    const user = await User.findByOrFail('email', address)
    assert.isNull(user.verifiedAt)
    await db
      .from('auth_tokens')
      .where('user_id', user.id)
      .update({ expires_at: new Date(0) })
    const expired = await (other === a ? b : a).visit('/verify-email', { token })
    assert.equal(expired.status, 422)
  })

  test('US02 revokes old links and sessions, rejects concurrent replay, rotates login and logout', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const a = new Browser()
    const b = new Browser()
    const address = email()
    await a.visit('/register')
    await a.visit('/register', signup(address))
    await a.visit('/verify-email', { token: latest(fake) })
    await b.visit('/login')
    const unknown = await b.visit('/forgot-password', { email: email() })
    const known = await b.visit('/forgot-password', { email: address })
    assert.equal(unknown.location, known.location)
    assert.equal(unknown.status, known.status)
    const first = latest(fake)
    await b.visit('/forgot-password', { email: address })
    const token = latest(fake)
    const next = 'Changed test password'
    const form = { password: next, passwordConfirmation: next }
    const staleReset = await b.visit('/reset-password', { ...form, token: first })
    assert.equal(staleReset.status, 422)
    const concurrent = await Promise.all([
      b.visit('/reset-password', { ...form, token }),
      b.visit('/reset-password', { ...form, token }),
    ])
    assert.deepEqual(concurrent.map((r) => r.status).sort(), [302, 422])
    const evicted = await a.visit('/app')
    assert.equal(evicted.location, '/login')
    await b.visit('/login')
    const oldPassword = await b.visit('/login', { email: address, password })
    assert.equal(oldPassword.status, 401)
    const before = new Map(b.cookies)
    const loggedIn = await b.visit('/login', { email: address, password: next })
    assert.equal(loggedIn.location, '/app')
    const replay = new Browser()
    replay.cookies = before
    const replayed = await replay.visit('/app')
    assert.notEqual(replayed.status, 200)
    const home = await b.visit('/app')
    assert.equal(home.status, 200)
    replay.cookies = new Map(b.cookies)
    const logoutNoCsrf = await b.visit('/logout', {}, false)
    assert.equal(logoutNoCsrf.status, 403)
    const loggedOut = await b.visit('/logout', {})
    assert.equal(loggedOut.location, '/login')
    const loginPage = await b.visit('/login')
    assert.isTrue(JSON.parse(loginPage.body).clearHistory)
    const replayedAfterLogout = await replay.visit('/app')
    assert.notEqual(replayedAfterLogout.status, 200)
  })

  test('NEG-02 generic errors, disabled account, no open redirect and rate limits', async ({
    assert,
  }) => {
    const b = new Browser()
    await b.visit('/login')
    const address = email()
    await User.create({ email: address, password, disabledAt: DateTime.now() })
    const unknown = await b.visit('/login', { email: email(), password })
    const disabled = await b.visit('/login', { email: address, password })
    assert.equal(unknown.status, 401)
    assert.equal(unknown.body, disabled.body)
    assert.notInclude(unknown.body, password)
    const openRedirect = await b.visit('/login', {
      email: address,
      password,
      redirect: 'https://example.test',
    })
    assert.equal(openRedirect.status, 422)
    for (let i = 0; i < 7; i++) await b.visit('/login', { email: address, password })
    const limited = await b.visit('/login', { email: address, password })
    assert.equal(limited.status, 429)
  })

  test('NEG-02 HTML validation never stores recovery secrets or redirects off site', async ({
    assert,
  }) => {
    const browser = new Browser()
    await browser.visit('/reset-password')
    const token = randomUUID().replaceAll('-', '') + 'invalid'
    const passwordConfirmation = randomUUID()
    const result = await browser.visit(
      '/reset-password',
      { token, password, passwordConfirmation },
      true,
      {
        accept: 'text/html',
        referer: 'https://example.test/foreign',
      }
    )
    const anonymous = await browser.visit('/verify-email', { token }, true, { accept: 'text/html' })
    assert.equal(anonymous.location, '/login')
    const stored = await db
      .from('sessions')
      .whereLike('data', '%' + token + '%')
      .orWhereLike('data', '%' + passwordConfirmation + '%')
    assert.lengthOf(stored, 0)
    assert.equal(result.status, 422)
    assert.isNull(result.location)
    const inertia = await browser.visit(
      '/reset-password',
      { token, password, passwordConfirmation },
      true,
      {
        'accept': 'text/html',
        'x-inertia': 'true',
        'referer': 'https://example.test/foreign',
      }
    )
    assert.equal(inertia.location, '/reset-password')
    const page = await browser.visit('/reset-password')
    assert.isString(JSON.parse(page.body).props.errors.token)
    assert.notInclude(page.body, passwordConfirmation)
  })

  test('NEG-01/02 missing CSRF and recovery bursts cannot send mail', async ({ assert }) => {
    const fake = mail.fake()
    const browser = new Browser()
    await browser.visit('/login')
    for (const route of ['/login', '/forgot-password', '/reset-password', '/verify-email']) {
      const result = await browser.visit(route, {}, false)
      assert.equal(result.status, 403)
    }
    for (let i = 0; i < 10; i++) {
      const result = await browser.visit('/forgot-password', { email: email() })
      assert.equal(result.status, 302)
    }
    const blocked = await browser.visit('/forgot-password', { email: email() })
    assert.equal(blocked.status, 429)
    assert.lengthOf(fake.messages.sent(), 0)
  })
})
