import { uuidv7 } from 'uuidv7'
import type { HttpContext } from '@adonisjs/core/http'
import type {
  QueryClientContract,
  TransactionClientContract as Tx,
} from '@adonisjs/lucid/types/database'
import { audit, fail, type Membership } from '../../../core/tenancy/access.js'
import { visible } from '../interventions/workflow.js'
import { reserve, writablePlan } from '../../../core/entitlements/quota.js'
import { enqueue } from '../../../core/jobs/outbox.js'
import { publicationLimit } from '../limits.js'
import type { Snapshot } from './snapshot.js'
import product from '#config/product'

export async function accessibleReport(db: QueryClientContract, actor: Membership, id: string) {
  const report = await db.from('reports').where({ tenant_id: actor.tenantId, id }).first()
  if (!report) fail(404, 'Rapport introuvable.')
  const visit = await visible(db, actor).where('id', report.intervention_id).first()
  if (!visit) fail(404, 'Rapport introuvable.')
  return { report, visit }
}
export async function generating(
  db: QueryClientContract,
  tenantId: string,
  interventionId: string
) {
  return db
    .from('report_versions as v')
    .join('reports as r', (join) =>
      join.on('r.id', 'v.report_id').andOn('r.tenant_id', 'v.tenant_id')
    )
    .where('v.tenant_id', tenantId)
    .where('r.intervention_id', interventionId)
    .where('v.status', 'generating')
    .select('v.id')
    .first()
}
export async function publish(
  trx: Tx,
  actor: Membership,
  ctx: HttpContext,
  id: string,
  input: { operationId: string; version: number; interventionId: string; photoIds?: string[] }
) {
  const tenantId = actor.tenantId
  const { report, visit } = await accessibleReport(trx, actor, id)
  if (visit.id !== input.interventionId) fail(404, 'Rapport introuvable.')
  const previous = await trx
    .from('report_versions')
    .where({ tenant_id: tenantId, operation_key: input.operationId })
    .first()
  if (previous) {
    if (
      previous.report_id !== id ||
      previous.draft_version !== input.version ||
      previous.author_membership_id !== actor.id
    )
      fail(409, 'Opération déjà utilisée.')
    return { versionId: previous.id as string, visitId: visit.id as string }
  }
  if (visit.status !== 'completed' || !visit.actual_end)
    fail(409, 'Terminez l’intervention avant publication.')
  const first = !report.current_published_version_id
  if (!first && actor.role !== 'owner') fail(403, 'Correction réservée au propriétaire.')
  if (!first && !report.correction_reason) fail(409, 'Créez une correction.')
  if (report.version !== input.version || (await generating(trx, tenantId, visit.id)))
    fail(409, 'Version périmée ou génération en cours.')
  const { summary, actions, observations, recommendations } = report.draft_data
  if (!summary?.trim() || !actions?.trim()) fail(422, 'Complétez le résumé et les actions.')
  const scope = { tenant_id: tenantId, report_id: id }
  const last = await trx.from('report_versions').where(scope).max('revision as n').first()
  const revision = Number(last?.n ?? 0) + 1
  const { logo_file_id: logoId, ...company } = await trx
    .from('tenants')
    .where('id', tenantId)
    .select('name', 'legal_name', 'address', 'contact_email', 'contact_phone', 'logo_file_id')
    .firstOrFail()
  let logoBytes = 0
  if (logoId) {
    const [logo] = await trx
      .from('files')
      .where({ tenant_id: tenantId, id: logoId, state: 'ready', mime_type: 'image/jpeg' })
      .update({ retained: true })
      .returning('bytes')
    if (!logo) fail(409, 'Logo indisponible.')
    logoBytes = Number(logo.bytes)
  }
  const customer = await trx
    .from('customers')
    .where({ tenant_id: tenantId, id: visit.customer_id })
    .select('name', 'address', 'city')
    .firstOrFail()
  const member = await trx
    .from('memberships as m')
    .join('users as u', 'u.id', 'm.user_id')
    .where('m.tenant_id', tenantId)
    .where('m.id', visit.assignee_membership_id)
    .select('u.full_name')
    .firstOrFail()
  const snapshot: Snapshot = {
    reference: 'I-' + visit.reference,
    revision,
    issuedAt: new Date().toISOString(),
    company,
    customer,
    technician: member.full_name || 'Intervenant de ' + company.name,
    visit: {
      title: visit.title,
      address_snapshot: visit.address_snapshot,
      equipment_label: visit.equipment_label,
      actual_start: visit.actual_start.toISOString(),
      actual_end: visit.actual_end.toISOString(),
    },
    report: { summary, actions, observations, recommendations },
  }
  const photos = await trx
    .from('report_photos as p')
    .join('files as f', (join) => join.on('f.id', 'p.file_id').andOn('f.tenant_id', 'p.tenant_id'))
    .where('p.tenant_id', tenantId)
    .where('p.report_id', id)
    .where('f.state', 'ready')
    .select('p.id', 'p.file_id', 'p.position', 'p.caption', 'p.kind', 'f.bytes')
  const chosen = input.photoIds ? photos.filter((p) => input.photoIds?.includes(p.id)) : photos
  if (input.photoIds && chosen.length !== input.photoIds.length)
    fail(422, 'Sélection de photos incorrecte.')
  const versionId = uuidv7()
  const key = await writablePlan(trx, tenantId)
  if (key !== 'trial' && key !== 'starter') fail(403, 'Offre inconnue.')
  if (first)
    await reserve(trx, {
      tenantId,
      feature: 'report.first_publication',
      operation: versionId,
      amount: 1,
      ...publicationLimit(key),
    })
  await reserve(trx, {
    tenantId,
    feature: 'storage.bytes',
    period: 'lifetime',
    operation: versionId,
    amount: 131072 + logoBytes + chosen.reduce((total, p) => total + Number(p.bytes), 0),
    limit: product.plans[key].limits.storageBytes,
  })
  await trx.table('report_versions').insert({
    ...scope,
    id: versionId,
    operation_key: input.operationId,
    author_membership_id: actor.id,
    revision,
    draft_version: input.version,
    immutable_snapshot: snapshot,
    logo_file_id: logoId,
    status: 'generating',
    correction_reason: report.correction_reason,
    first_publication: first,
  })
  for (const photo of chosen)
    await trx.table('report_version_photos').insert({
      id: uuidv7(),
      tenant_id: tenantId,
      report_version_id: versionId,
      file_id: photo.file_id,
      kind: photo.kind,
      caption: photo.caption,
      position: photo.position,
    })
  await enqueue(trx, { tenantId, resourceId: versionId, kind: 'publish' })
  await audit(trx, actor, ctx, 'report.requested', versionId)
  return { versionId, visitId: visit.id as string }
}
export function listVersions(db: QueryClientContract, tenantId: string, id: string) {
  return db
    .from('report_versions')
    .where({ tenant_id: tenantId, report_id: id })
    .select('id', 'revision', 'status', 'published_at')
    .orderBy('revision', 'desc')
}
