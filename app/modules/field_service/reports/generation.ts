import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import { uuidv7 } from 'uuidv7'
import type { Event } from '../../../core/jobs/outbox.js'
import { checksum, put, readPrivate, ready } from '../../../core/files/private.js'
import { settle, writablePlan } from '../../../core/entitlements/quota.js'
import { reconcileStorage } from '../../../core/entitlements/reconcile.js'
import product from '#config/product'
import { renderPdf } from './pdf.js'

async function pending(trx: Tx, event: Event) {
  const { tenantId, resourceId } = event
  if (event.kind !== 'publish') return
  const row = await trx
    .from('outbox_events')
    .where({ tenant_id: tenantId, resource_id: resourceId, kind: 'publish' })
    .whereIn('status', ['pending', 'dispatched'])
    .forUpdate()
    .first()
  if (!row) return
  const version = await trx
    .from('report_versions')
    .where({ tenant_id: tenantId, id: resourceId, status: 'generating' })
    .firstOrFail()
  return { version, eventId: row.id as string }
}
async function authorize(
  trx: Tx,
  tenantId: string,
  reportId: string,
  author: string,
  first: boolean
) {
  const member = await trx
    .from('memberships as m')
    .join('users as u', 'u.id', 'm.user_id')
    .join('tenants as t', 't.id', 'm.tenant_id')
    .where('m.tenant_id', tenantId)
    .where('m.id', author)
    .where('m.status', 'active')
    .where('t.status', 'active')
    .whereNull('u.disabled_at')
    .select('m.role')
    .firstOrFail()
  const report = await trx
    .from('reports')
    .where({ tenant_id: tenantId, id: reportId })
    .firstOrFail()
  const visit = await trx
    .from('interventions')
    .where({ tenant_id: tenantId, id: report.intervention_id, status: 'completed' })
    .firstOrFail()
  if (member.role !== 'owner' && (!first || visit.assignee_membership_id !== author))
    throw new Error('Publication no longer authorized')
  return visit.id as string
}
export async function generate(event: Event) {
  const { tenantId, resourceId: id } = event
  await db.transaction(async (trx) => {
    const job = await pending(trx, event)
    if (!job) return
    const { version: v, eventId } = job
    const check = () =>
      authorize(trx, tenantId, v.report_id, v.author_membership_id, v.first_publication)
    await check()
    const rows = await trx
      .from('report_version_photos')
      .where({ tenant_id: tenantId, report_version_id: id })
      .orderBy('position')
    const photos = []
    for (const row of rows)
      photos.push({
        kind: row.kind,
        caption: row.caption,
        bytes: await readPrivate(tenantId, row.file_id),
      })
    const logo = v.logo_file_id ? await readPrivate(tenantId, v.logo_file_id) : undefined
    const bytes = await renderPdf(v.immutable_snapshot, photos, logo)
    const file = { id, tenantId, key: tenantId + '/' + id + '.pdf' }
    const mime = 'application/pdf'
    await put(file, bytes, mime)
    await trx.from('tenants').where('id', tenantId).forUpdate().firstOrFail()
    const visitId = await check()
    const plan = await writablePlan(trx, tenantId)
    if (plan !== 'trial' && plan !== 'starter') throw new Error('Unknown plan')
    const hash = checksum(bytes)
    if (v.first_publication)
      await settle(trx, tenantId, 'report.first_publication', id, 'committed')
    await reconcileStorage(trx, tenantId, id, bytes.length, product.plans[plan].limits.storageBytes)
    await trx.table('files').insert({
      tenant_id: tenantId,
      id,
      storage_key: file.key,
      bytes: bytes.length,
      mime_type: mime,
      checksum: hash,
      state: 'pending',
      created_by_membership_id: v.author_membership_id,
    })
    await ready(trx, file)
    const now = new Date()
    await trx
      .from('report_versions')
      .where({ tenant_id: tenantId, id })
      .update({ status: 'published', pdf_file_id: id, checksum: hash, published_at: now })
    if (!v.first_publication) {
      const old = await trx
        .from('reports')
        .where({ tenant_id: tenantId, id: v.report_id })
        .firstOrFail()
      await trx
        .from('share_links')
        .where({ tenant_id: tenantId, report_version_id: old.current_published_version_id })
        .whereNull('revoked_at')
        .update({ revoked_at: now })
    }
    await trx
      .from('reports')
      .where({ tenant_id: tenantId, id: v.report_id })
      .update({ current_published_version_id: id, correction_reason: null, updated_at: now })
    await trx
      .from('interventions')
      .where({ tenant_id: tenantId, id: visitId })
      .update({ published_at: now })
    await trx
      .from('outbox_events')
      .where({ tenant_id: tenantId, id: eventId })
      .update({ status: 'processed' })
    await trx.table('audit_events').insert({
      id: uuidv7(),
      tenant_id: tenantId,
      actor_membership_id: v.author_membership_id,
      request_id: eventId,
      action: 'report.published',
      resource_type: 'report_version',
      resource_id: id,
      outcome: 'success',
    })
  })
}
export async function abandon(event: Event) {
  const { tenantId, resourceId: id } = event
  await db.transaction(async (trx) => {
    const job = await pending(trx, event)
    if (!job) return
    if (job.version.first_publication)
      await settle(trx, tenantId, 'report.first_publication', id, 'released')
    await settle(trx, tenantId, 'storage.bytes', id, 'released')
    await trx
      .from('report_versions')
      .where({ tenant_id: tenantId, id })
      .update({ status: 'failed' })
    await trx
      .from('outbox_events')
      .where({ tenant_id: tenantId, id: job.eventId })
      .update({ status: 'failed' })
  })
}
