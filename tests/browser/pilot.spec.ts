import { test } from '@japa/runner'

test('T22 / US21 : informations du pilote sans compte et sans achat', async ({
  assert,
  browserContext,
}) => {
  const page = await browserContext.newPage()
  await page.setViewportSize({ width: 360, height: 812 })
  await page.goto('http://' + process.env.HOST + ':' + process.env.PORT + '/')
  for (const [title, expected] of [
    ['Tarifs', /19,90\s€ HT par mois/],
    ['Mentions légales', /restent à confirmer/],
    ['Confidentialité', /uniquement des données fictives/],
  ] as const) {
    const section = page.locator('details').filter({ hasText: title })
    await section.locator('summary').click()
    await section.getByText(expected).waitFor()
    assert.equal(await section.locator('form, button, a').count(), 0)
  }
  assert.isAtMost(await page.evaluate<number>('document.documentElement.scrollWidth'), 360)
})
