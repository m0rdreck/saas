import type { HttpContext } from '@adonisjs/core/http'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { fail } from '../tenancy/access.js'
type Limits = {
  maxInputPixels: number
  maxImageDimensionPx: number
  maxBytesPerFile: number
  allowedMime: readonly string[]
}
export async function normalizePhoto(data: Buffer, mime: string, limits: Limits) {
  if (data.length > limits.maxBytesPerFile) fail(413, 'Photo trop volumineuse.')
  if (!limits.allowedMime.includes(mime)) fail(422, 'Choisissez une image JPEG, PNG ou WebP.')
  try {
    const image = sharp(data, { limitInputPixels: limits.maxInputPixels, failOn: 'warning' })
    const meta = await image.metadata()
    if ('image/' + meta.format !== mime || (meta.pages ?? 1) !== 1)
      throw new Error('Invalid format')
    return await image
      .rotate()
      .resize({
        width: limits.maxImageDimensionPx,
        height: limits.maxImageDimensionPx,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: 'white' })
      .jpeg({ quality: 85 })
      .toBuffer()
  } catch {
    fail(422, 'Photo illisible, trop grande ou de format incorrect.')
  }
}

export async function uploadedImage(
  request: HttpContext['request'],
  field: string,
  limits: Limits
) {
  const files = request.files(field)
  const file = files[0]
  if (files.length !== 1 || !file?.tmpPath || !file.isValid) fail(422, 'Choisissez une image.')
  if (file.size > limits.maxBytesPerFile) fail(413, 'Image trop volumineuse.')
  return normalizePhoto(await readFile(file.tmpPath), String(file.headers['content-type']), limits)
}
