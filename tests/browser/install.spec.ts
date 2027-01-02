import { test } from '@japa/runner'

test('US20 / NEG-20.06 : installation et nettoyage ciblé au changement de service worker', async ({
  assert,
  browserContext,
}) => {
  const page = await browserContext.newPage()
  const origin = 'http://' + process.env.HOST + ':' + process.env.PORT
  const manifest = await page.request.get(origin + '/manifest.webmanifest')
  assert.equal(manifest.status(), 200)
  const { start_url: start, display, icons } = await manifest.json()
  assert.equal(start, '/app')
  assert.equal(display, 'standalone')
  for (const size of [192, 512]) {
    const icon = icons.find((item: { sizes: string }) => item.sizes === size + 'x' + size)
    assert.match(icon.src, /^\/icons\/[\w.-]+\.png$/)
    const image = await page.request.get(origin + icon.src)
    assert.equal(image.status(), 200)
    const bytes = await image.body()
    assert.equal(bytes.readUInt32BE(16), size)
    assert.equal(bytes.readUInt32BE(20), size)
  }
  // Start on a static document so both caches exist before the first activation.
  await page.goto(origin + '/sw.js')
  await page.evaluate(
    `Promise.all(['sav-static-old','other-app'].map(key => caches.open(key))).then(() => true)`
  )
  await page.goto(origin + '/login')
  await page.waitForFunction('navigator.serviceWorker.controller !== null')
  const keys = await page.evaluate<string[]>('caches.keys()')
  assert.notInclude(keys, 'sav-static-old')
  assert.include(keys, 'other-app')
})
