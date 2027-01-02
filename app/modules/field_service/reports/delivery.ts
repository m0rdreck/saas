import db from '@adonisjs/lucid/services/db'
import mail from '@adonisjs/mail/services/main'
import { issue } from './share.js'
import { accessibleReport } from './publication.js'
import type { Event } from '../../../core/jobs/outbox.js'
import { writablePlan } from '../../../core/entitlements/quota.js'

async function finish(
  event: Event,
  outcome: 'failed' | 'uncertain' | 'sent' | 'retry' | 'exhausted'
) {
  const scope = { tenant_id: event.tenantId, id: event.resourceId }
  await db.transaction(async (trx) => {
    const row = await trx.from('report_deliveries').where(scope).forUpdate().first()
    if (!row || !['queued', 'sending'].includes(row.status)) return
    const status =
      outcome === 'exhausted' ? (row.status === 'sending' ? 'uncertain' : 'failed') : outcome
    if (status !== 'sent' && row.share_link_id)
      await trx
        .from('share_links')
        .where({ tenant_id: event.tenantId, id: row.share_link_id })
        .whereNull('revoked_at')
        .update({ revoked_at: new Date() })
    if (status === 'retry') {
      await trx
        .from('report_deliveries')
        .where(scope)
        .update({ status: 'queued', started_at: null, share_link_id: null })
      return
    }
    await trx
      .from('report_deliveries')
      .where(scope)
      .update({ status, sent_at: status === 'sent' ? new Date() : null })
    await trx
      .from('outbox_events')
      .where({ tenant_id: event.tenantId, resource_id: event.resourceId, kind: 'delivery' })
      .update({ status: status === 'sent' ? 'processed' : 'failed' })
  })
}
export async function deliver(event: Event) {
  if (event.kind !== 'delivery') return
  const tenantId = event.tenantId
  const envelope = await db.transaction(async (trx) => {
    const row = await trx
      .from('report_deliveries')
      .where({ tenant_id: tenantId, id: event.resourceId })
      .forUpdate()
      .first()
    if (!row || ['sent', 'failed', 'uncertain'].includes(row.status)) return
    if (row.status === 'sending') {
      if (Date.now() - row.started_at.getTime() < 300000) return
      return { uncertain: true as const }
    }
    await trx.from('tenants').where({ id: tenantId, status: 'active' }).forUpdate().firstOrFail()
    const member = await trx
      .from('memberships as m')
      .join('users as u', 'u.id', 'm.user_id')
      .where('m.tenant_id', tenantId)
      .where('m.id', row.created_by_membership_id)
      .where('m.status', 'active')
      .whereNull('u.disabled_at')
      .select('m.role', 'm.id', 'm.user_id as userId', 'm.tenant_id as tenantId')
      .firstOrFail()
    await writablePlan(trx, tenantId)
    const version = await trx
      .from('report_versions')
      .where({ tenant_id: tenantId, id: row.report_version_id, status: 'published' })
      .firstOrFail()
    const { report } = await accessibleReport(trx, member, version.report_id)
    if (report.current_published_version_id !== version.id) throw new Error('Superseded version')
    const link = await issue(trx, tenantId, member.id, version.id)
    await trx
      .from('report_deliveries')
      .where({ tenant_id: tenantId, id: row.id })
      .update({ status: 'sending', started_at: new Date(), share_link_id: link.id })
    return { uncertain: false as const, email: row.destination as string, url: link.url }
  })
  if (!envelope) return
  if (envelope.uncertain) return finish(event, 'uncertain')
  try {
    await mail.send((message) => {
      message
        .to(envelope.email)
        .subject('Votre rapport d’intervention')
        .text('Consultez votre rapport avec ce lien privé valable sept jours.\n' + envelope.url)
    })
  } catch (error) {
    // Only an explicit SMTP rejection proves that no acceptance took place.
    const code = error instanceof Error && 'responseCode' in error ? Number(error.responseCode) : 0
    if (code >= 400 && code < 500) {
      await finish(event, 'retry')
      throw new Error('Temporary SMTP rejection')
    }
    await finish(event, code >= 500 && code < 600 ? 'failed' : 'uncertain')
    return
  }
  await finish(event, 'sent')
}
export async function failDelivery(event: Event) {
  if (event.kind === 'delivery') await finish(event, 'exhausted')
}
