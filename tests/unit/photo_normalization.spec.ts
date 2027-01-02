/**
 * T10 — Normalisation photo (N-02, cahier §9.2). Tests unitaires Japa autonomes
 * de app/core/files/normalize.ts et config/product.ts : Sharp en mémoire,
 * données fictives, aucune E/S disque ni réseau.
 */
import { test } from '@japa/runner'
import sharp from 'sharp'
import { productConfig } from '#config/product'
import { normalizePhoto } from '../../app/core/files/normalize.js'

const LIMITS = {
  maxInputPixels: 40_000_000,
  maxImageDimensionPx: 1600,
  maxBytesPerFile: 10 * 1024 * 1024,
  allowedMime: ['image/jpeg', 'image/png', 'image/webp'] as const,
}

function makeImage(fmt: 'jpeg' | 'png' | 'webp', width: number, height: number) {
  const base = sharp({
    create: { width, height, channels: 3, background: { r: 120, g: 80, b: 40 } },
  })
  if (fmt === 'png') return base.png().toBuffer()
  if (fmt === 'webp') return base.webp().toBuffer()
  return base.jpeg().toBuffer()
}

async function thrownStatus(run: () => Promise<unknown>): Promise<number> {
  try {
    await run()
    return 0
  } catch (error) {
    return (error as { status?: number }).status ?? -1
  }
}

test.group('Normalisation photo', () => {
  test('accepte JPEG, PNG, WebP et réencode toujours en JPEG', async ({ assert }) => {
    const cases = [
      ['jpeg', 'image/jpeg'],
      ['png', 'image/png'],
      ['webp', 'image/webp'],
    ] as const
    for (const [fmt, mime] of cases) {
      const input = await makeImage(fmt, 80, 60)
      const output = await normalizePhoto(input, mime, LIMITS)
      assert.instanceOf(output, Buffer)
      const meta = await sharp(output).metadata()
      assert.equal(meta.format, 'jpeg')
    }
  })

  test('applique l’orientation EXIF puis supprime toute métadonnée', async ({ assert }) => {
    const source = await sharp({
      create: { width: 120, height: 60, channels: 3, background: { r: 200, g: 100, b: 50 } },
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer()
    const sourceMeta = await sharp(source).metadata()
    assert.equal(sourceMeta.orientation, 6)

    const output = await normalizePhoto(source, 'image/jpeg', LIMITS)
    const meta = await sharp(output).metadata()
    assert.isUndefined(meta.exif)
    assert.isUndefined(meta.orientation)
    assert.equal(meta.width, 60)
    assert.equal(meta.height, 120)
  })

  test('borne la dimension sans agrandir, sortie JPEG', async ({ assert }) => {
    const big = await makeImage('png', 400, 200)
    const bounded = { ...LIMITS, maxImageDimensionPx: 100 }
    const reduced = await normalizePhoto(big, 'image/png', bounded)
    const reducedMeta = await sharp(reduced).metadata()
    assert.equal(reducedMeta.format, 'jpeg')
    assert.equal(reducedMeta.width, 100)
    assert.equal(reducedMeta.height, 50)

    const small = await makeImage('jpeg', 48, 32)
    const kept = await normalizePhoto(small, 'image/jpeg', LIMITS)
    const keptMeta = await sharp(kept).metadata()
    assert.equal(keptMeta.width, 48)
    assert.equal(keptMeta.height, 32)
  })

  test('refuse un MIME non autorisé et un MIME mensonger', async ({ assert }) => {
    const jpeg = await makeImage('jpeg', 40, 40)
    assert.equal(await thrownStatus(() => normalizePhoto(jpeg, 'image/gif', LIMITS)), 422)

    const png = await makeImage('png', 40, 40)
    assert.equal(await thrownStatus(() => normalizePhoto(png, 'image/jpeg', LIMITS)), 422)
  })

  test('refuse HTML, SVG et données corrompues', async ({ assert }) => {
    const html = Buffer.from('<!doctype html><title>x</title><body>hello</body>')
    assert.equal(await thrownStatus(() => normalizePhoto(html, 'image/jpeg', LIMITS)), 422)

    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8"/></svg>'
    )
    assert.equal(await thrownStatus(() => normalizePhoto(svg, 'image/webp', LIMITS)), 422)
    assert.equal(await thrownStatus(() => normalizePhoto(svg, 'image/svg+xml', LIMITS)), 422)

    const garbage = Buffer.from('not-an-image-at-all-'.repeat(8))
    assert.equal(await thrownStatus(() => normalizePhoto(garbage, 'image/png', LIMITS)), 422)
  })

  test('applique des limites basses en octets et en pixels', async ({ assert }) => {
    const jpeg = await makeImage('jpeg', 64, 64)
    const tinyBytes = { ...LIMITS, maxBytesPerFile: 32 }
    assert.isAbove(jpeg.length, 32)
    assert.equal(await thrownStatus(() => normalizePhoto(jpeg, 'image/jpeg', tinyBytes)), 413)

    const dense = await makeImage('jpeg', 200, 200)
    const fewPixels = { ...LIMITS, maxInputPixels: 1000 }
    assert.equal(await thrownStatus(() => normalizePhoto(dense, 'image/jpeg', fewPixels)), 422)
  })

  test('les contraintes fichiers du produit normalisent une photo valide', async ({ assert }) => {
    const files = productConfig.files
    assert.deepEqual([...files.allowedMime], ['image/jpeg', 'image/png', 'image/webp'])
    assert.isAbove(files.maxBytesPerFile, 0)
    assert.isAbove(files.maxImageDimensionPx, 0)
    assert.isAbove(files.maxInputPixels, 0)
    assert.isAbove(files.maxPhotosPerReport, 0)

    const input = await makeImage('webp', 300, 200)
    const output = await normalizePhoto(input, 'image/webp', files)
    const meta = await sharp(output).metadata()
    assert.equal(meta.format, 'jpeg')
    assert.isAtMost(Math.max(meta.width ?? 0, meta.height ?? 0), files.maxImageDimensionPx)
  })
})
