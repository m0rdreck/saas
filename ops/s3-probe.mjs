import 'reflect-metadata'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { Ignitor } from '@adonisjs/core/ignitor'
import {
  S3Client,
  CreateBucketCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
  CopyObjectCommand,
} from '@aws-sdk/client-s3'
import sharp from 'sharp'

const endpoint = 'https://storage.test:8443'
assert.equal(process.env.S3_ENDPOINT, endpoint)
assert.equal(process.env.S3_BUCKET, 'private')
function client(name) {
  return new S3Client({
    endpoint,
    region: 'us-east-1',
    credentials: { accessKeyId: name, secretAccessKey: 'fake-' + name },
  })
}
const setup = client('setup')
const reader = client('reader')
const pilot = client('pilot')
for (let i = 0; i < 30; i++) {
  try {
    await fetch(endpoint, { signal: AbortSignal.timeout(1000) })
    break
  } catch {
    await sleep(1000)
  }
}
for (const Bucket of ['private', 'other']) await setup.send(new CreateBucketCommand({ Bucket }))
const root = new URL('./', import.meta.url)
const app = new Ignitor(root, { importer: (path) => import(path) }).createApp('console')
await app.init()
await app.boot()
try {
  await app.start(() => {})
  const { default: drive } = await import('@adonisjs/drive/services/main')
  const { put, checksum } = await import('./app/core/files/private.js')
  const disk = drive.use()
  const tenantId = crypto.randomUUID()
  const id = crypto.randomUUID()
  const key = tenantId + '/' + id
  const object = { Bucket: 'private', Key: key }
  const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'white' } })
    .jpeg()
    .toBuffer()
  await put({ tenantId, id, key }, bytes, 'image/jpeg')
  const head = await reader.send(new HeadObjectCommand(object))
  assert.equal(head.ContentLength, bytes.length)
  assert.equal(head.ContentType, 'image/jpeg')
  const actual = await disk.getBytes(key)
  assert.equal(checksum(actual), checksum(bytes))
  const anonymous = await fetch('https://private.storage.test:8443/' + key, { redirect: 'manual' })
  assert.equal(anonymous.status, 403)
  const denied = (error) => error.$metadata?.httpStatusCode === 403
  await assert.rejects(reader.send(new PutObjectCommand({ ...object, Body: bytes })), denied)
  await assert.rejects(reader.send(new DeleteObjectCommand(object)), denied)
  await assert.rejects(
    pilot.send(new PutObjectCommand({ ...object, Bucket: 'other', Body: bytes })),
    denied
  )
  const backup = { ...object, Bucket: 'other' }
  await setup.send(new CopyObjectCommand({ ...backup, CopySource: 'private/' + key }))
  await assert.rejects(pilot.send(new GetObjectCommand(backup)), denied)
  await assert.rejects(pilot.send(new DeleteObjectCommand(backup)), denied)
  await disk.delete(key)
  await assert.rejects(
    pilot.send(new HeadObjectCommand(object)),
    (error) => error.$metadata?.httpStatusCode === 404
  )
  await setup.send(new CopyObjectCommand({ ...object, CopySource: 'other/' + key }))
  assert.equal(checksum(await disk.getBytes(key)), checksum(bytes))
  const restored = await fetch('https://private.storage.test:8443/' + key, { redirect: 'manual' })
  assert.equal(restored.status, 403)
  await disk.delete(key)
  await setup.send(new DeleteObjectCommand(backup))
  for (const target of [object, backup]) {
    await assert.rejects(
      setup.send(new HeadObjectCommand(target)),
      (error) => error.$metadata?.httpStatusCode === 404
    )
  }
  console.log('S3 OK: HTTPS, private JPEG, metadata, checksum, scoped permissions, restore, delete')
} finally {
  await app.terminate()
}
