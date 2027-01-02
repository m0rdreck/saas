import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import env from '#start/env'
import { Browser } from '#tests/helpers/browser'

export async function capture(recipient: string, path: string) {
  const base = process.env.SAV_MAILPIT!
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/)
  assert.equal(env.get('SMTP_HOST'), '127.0.0.1')
  const request = async (endpoint: string) => {
    const response = await fetch(base + '/api/v1/' + endpoint, {
      redirect: 'error',
      signal: AbortSignal.timeout(2000),
    })
    assert.equal(response.status, 200)
    return response.json()
  }
  for (let attempt = 0; attempt < 30; attempt++) {
    const list = (await request('messages')) as {
      messages: { ID: string; To: { Address: string }[] }[]
    }
    const found = list.messages.filter((m) => m.To.some((r) => r.Address === recipient))
    if (found.length) {
      const message = (await request('message/' + found[0].ID)) as {
        Text: string
        Attachments: unknown[]
        To: unknown[]
      }
      assert.equal(message.Attachments?.length ?? 0, 0)
      assert.equal(message.To.length, 1)
      assert.ok(!message.Text.includes('SECRET'))
      const href = message.Text.match(/https?:\/\/\S+/)?.[0]
      if (!href) throw new Error('Missing private link')
      const url = new URL(href)
      assert.equal(url.origin, new URL(env.get('APP_URL')).origin)
      assert.equal(url.pathname, path)
      assert.equal(url.search, '')
      const token = url.hash.slice(1)
      assert.ok(/^(?:[a-f0-9-]{36}\.)?[\w-]{43}$/.test(token))
      return token
    }
    await wait(100)
  }
  throw new Error('Test inbox empty')
}

export async function checkIdentityEmails() {
  assert.equal(env.get('SMTP_HOST'), '127.0.0.1')
  assert.match(process.env.SAV_MAILPIT!, /^http:\/\/127\.0\.0\.1:\d+$/)
  const browser = new Browser()
  const email = randomUUID() + '@example.test'
  const password = 'Example-only-password'
  await browser.visit('/register')
  const registration = await browser.visit('/register', {
    email,
    password,
    passwordConfirmation: password,
  })
  assert.equal(registration.location, '/verify-email')
  const token = await capture(email, '/verify-email')
  const confirmed = await browser.visit('/verify-email', { token })
  assert.equal(confirmed.location, '/app')
  const space = await browser.visit('/app/tenants', { name: 'Test SMTP' })
  const root = space.location!.replace('/dashboard', '')
  const invitee = randomUUID() + '@example.test'
  const invitation = await browser.visit(root + '/invitations', { email: invitee })
  assert.equal(invitation.status, 302)
  const link = await capture(invitee, '/invitations/accept')
  assert.equal(link.split('.')[0], root.split('/')[2])
  await browser.visit('/logout', {})
  await browser.visit('/login')
  await browser.visit('/forgot-password', { email })
  const reset = await capture(email, '/reset-password')
  const changed = await browser.visit('/reset-password', {
    token: reset,
    password: 'New-test-only-password',
    passwordConfirmation: 'New-test-only-password',
  })
  assert.equal(changed.location, '/login')
}
