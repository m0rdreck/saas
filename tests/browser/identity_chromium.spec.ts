import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import mail from '@adonisjs/mail/services/main'
import server from '@adonisjs/core/services/server'

test('T02 verifies email in the waiting tab, logs out, resets and logs in', async ({
  assert,
  browserContext,
}) => {
  const fake = mail.fake()
  try {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw Error('missing test server')
    const origin =
      'http://' + (address.family === 'IPv6' ? '[::1]' : '127.0.0.1') + ':' + address.port
    const email = randomUUID() + '@example.test'
    const page = await browserContext.newPage()
    page.setDefaultTimeout(10000)
    const token = () =>
      String(fake.messages.sent().at(-1)?.toJSON().message.text).match(/#([\w-]{43})/)?.[1]
    await page.setViewportSize({ width: 360, height: 812 })
    await page.goto(origin + '/')
    await page.getByRole('heading', { level: 1 }).waitFor()
    const width = await page.evaluate<number>('document.documentElement.scrollWidth')
    assert.isAtMost(width, 360)
    const signup = page.getByRole('link', { name: 'Créer mon compte' })
    await signup.focus()
    await page.keyboard.press('Enter')
    await page.waitForURL('**/register')
    await page.locator('#fullName').fill('Test')
    await page.locator('#email').fill(email)
    await page.locator('#password').fill('Example-test-one')
    await page.locator('#passwordConfirmation').fill('Example-test-one')
    await page.locator('button[type=submit]').click()
    await page.waitForURL('**/verify-email')
    const confirm = token()
    assert.isString(confirm)
    await page.goto(origin + '/verify-email#' + confirm)
    const button = page.getByText('Confirmer mon email')
    await button.waitFor()
    assert.isFalse(page.url().includes('#'))
    await button.click()
    await page.waitForURL('**/app')
    await page.locator('form[action$="/logout"] button').click()
    await page.waitForURL('**/login')
    await page.getByText('Mot de passe oublié ?').click()
    await page.waitForURL('**/forgot-password')
    await page.locator('input[name=email]').fill(email)
    await page.getByText('Envoyer le lien').click()
    await page.waitForURL('**/login')
    const reset = token()
    assert.isString(reset)
    assert.notEqual(reset, confirm)
    await page.goto(origin + '/reset-password#' + reset)
    await page.locator('input[name=password]').fill('Example-test-two')
    await page.locator('input[name=passwordConfirmation]').fill('Example-test-two')
    assert.isFalse(page.url().includes('#'))
    await page.getByText('Enregistrer').click()
    await page.waitForURL('**/login')
    await page.locator('#email').fill(email)
    await page.locator('#password').fill('Example-test-two')
    await page.locator('button[type=submit]').click()
    await page.waitForURL('**/app')
    const help = page.getByText('Installer sur mon téléphone', { exact: true })
    await help.focus()
    await page.keyboard.press('Enter')
    await page.getByText(/Dans Safari/).waitFor()
    await page.getByText(/Dans Chrome/).waitFor()
    await page.getByText(/continuer dans le navigateur/).waitFor()
    assert.isAtMost(await page.evaluate<number>('document.documentElement.scrollWidth'), 360)
    await page.keyboard.press('Enter')
    await page.getByText(/Dans Safari/).waitFor({ state: 'hidden' })
  } finally {
    mail.restore()
  }
})
