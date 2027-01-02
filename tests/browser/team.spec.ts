import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import User from '#models/user'

test('US03–05 owner invites a technician who loses access immediately on disable', async ({
  assert,
  browserContext,
  browser,
}) => {
  const fake = mail.fake()
  const colleague = await browser.newContext()
  try {
    const owner = await browserContext.newPage()
    const tech = await colleague.newPage()
    const password = 'Example-only-password'
    const email = () => randomUUID() + '@example.test'
    const recipient = email()
    const origin = 'http://' + process.env.HOST + ':' + process.env.PORT
    for (const [page, address] of [
      [owner, email()],
      [tech, recipient],
    ] as const) {
      await User.create({ email: address, password, verifiedAt: DateTime.now() })
      page.setDefaultTimeout(7500)
      await page.goto(origin + '/login')
      await page.locator('#email').fill(address)
      await page.locator('#password').fill(password)
      await page.locator('button[type=submit]').click()
      await page.waitForURL('**/app')
    }
    const name = 'Atelier ' + randomUUID()
    await owner.locator('input[name=name]').fill(name)
    await owner.getByText('Créer mon organisation').click()
    await owner.waitForURL('**/dashboard')
    const workspace = owner.url()
    await owner.getByText('Gérer mon équipe').click()
    await owner.locator('input[name=email]').fill(recipient)
    await owner.getByText('Envoyer l’invitation').click()
    await owner.getByText('Révoquer').waitFor()
    const link = String(fake.messages.sent().at(-1)?.toJSON().message.text).match(/#([\w.-]+)/)?.[1]
    assert.isString(link)
    await tech.goto(origin + '/invitations/accept#' + link)
    await tech.getByText('Accepter comme technicien').click()
    await tech.waitForURL(workspace)
    await tech.getByRole('heading', { name }).waitFor()
    const management = await tech.getByText('Gérer mon équipe').count()
    assert.equal(management, 0)
    await colleague.setOffline(true)
    await tech.getByText(/Hors connexion/).waitFor()
    await owner.setViewportSize({ width: 360, height: 812 })
    await owner.reload()
    const transfer = owner.getByText('Transférer la propriété', { exact: true })
    await transfer.click()
    await owner.getByRole('button', { name: 'Transférer à ' + recipient }).waitFor()
    assert.isTrue(
      await owner.evaluate<boolean>('document.documentElement.scrollWidth <= innerWidth')
    )
    await transfer.click()
    await owner.getByText('Désactiver').click()
    await owner.getByText(/Désactivé/).waitFor()
    await colleague.setOffline(false)
    await tech.waitForURL(origin + '/app')
    await tech.getByRole('heading', { name: 'Mes organisations' }).waitFor()
    const afterReconnect = await tech.locator('body').innerText()
    assert.notInclude(afterReconnect, name)
    const refused = await tech.goto(workspace)
    assert.equal(refused?.status(), 404)
    const body = await tech.locator('body').innerText()
    assert.notInclude(body, name)
  } finally {
    mail.restore()
    await colleague.close()
  }
})
