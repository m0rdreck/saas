import app from '@adonisjs/core/services/app'
import { defineConfig, services } from '@adonisjs/drive'
import env from '#start/env'

function privateDisk() {
  const bucket = env.get('S3_BUCKET')
  if (app.inTest || (!app.inProduction && !bucket)) {
    return services.fs({
      location: app.tmpPath('private', app.inTest ? env.get('DB_DATABASE') : 'local'),
      serveFiles: false,
      visibility: 'private',
    })
  }
  const accessKeyId = env.get('S3_ACCESS_KEY')?.release()
  const secretAccessKey = env.get('S3_SECRET_KEY')?.release()
  const region = env.get('S3_REGION')
  const endpoint = env.get('S3_ENDPOINT')
  if (
    !bucket ||
    !accessKeyId ||
    !secretAccessKey ||
    !region ||
    (endpoint && !endpoint.startsWith('https://'))
  )
    throw new Error('Private S3 configuration required')
  return services.s3({
    bucket,
    region,
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    visibility: 'private',
    supportsACL: false,
  })
}
const config = defineConfig({ default: 'private', services: { private: privateDisk() } })
export default config
declare module '@adonisjs/drive/types' {
  export interface DriveDisks extends InferDriveDisks<typeof config> {}
}
