import { generating } from './publication.js'
import { uuidv7 } from 'uuidv7'
import type {
  TransactionClientContract as Tx,
  QueryClientContract,
} from '@adonisjs/lucid/types/database'
import type { HttpContext } from '@adonisjs/core/http'
import { Bouncer } from '@adonisjs/bouncer'
import { execute, visible, type Visit } from '../interventions/workflow.js'
import { fail, resourceId, type Membership, audit } from '../../../core/tenancy/access.js'
import { writablePlan } from '../../../core/entitlements/quota.js'

export async function allowed(db: QueryClientContract, actor: Membership, ctx: HttpContext) {
  const row: Visit | null = await visible(db, actor).where('id', resourceId(ctx.params.id)).first()
  if (!row || !(await new Bouncer(ctx.auth.getUserOrFail()).allows(execute, actor, row)))
    fail(404, 'Intervention introuvable.')
  if (!['in_progress', 'completed'].includes(row.status))
    fail(409, 'Démarrez cette intervention avant de rédiger le rapport.')
  return row
}
export async function edit(trx: Tx, actor: Membership, ctx: HttpContext, version: number) {
  const row = await allowed(trx, actor, ctx)
  if (await generating(trx, actor.tenantId, row.id)) fail(409, 'Publication en cours.')
  const tenantId = actor.tenantId
  const plan = await writablePlan(trx, tenantId)
  const scope = { tenant_id: tenantId, intervention_id: row.id }
  let report = await trx.from('reports').where(scope).forUpdate().first()
  if (row.published_at && (!report?.correction_reason || actor.role !== 'owner'))
    fail(409, 'Rapport publié. Créez une correction.')
  if (!report) {
    if (version !== 0) fail(409, 'Version périmée.')
    report = { ...scope, id: uuidv7(), created_by: actor.id, version: 0 }
    await trx.table('reports').insert(report)
  }
  if (report.version !== version) fail(409, 'Brouillon modifié. Rechargez la fiche.')
  return { reportId: report.id as string, plan }
}
export async function save(
  trx: Tx,
  actor: Membership,
  ctx: HttpContext,
  reportId: string,
  version: number,
  action: string,
  data?: Record<string, unknown>
) {
  const updated = await trx
    .from('reports')
    .where({ tenant_id: actor.tenantId, id: reportId, version })
    .update({ version: version + 1, updated_at: new Date(), ...(data ? { draft_data: data } : {}) })
  if (!Number(updated)) fail(409, 'Brouillon modifié.')
  await audit(trx, actor, ctx, 'report.' + action, reportId)
}
export async function draftFor(db: QueryClientContract, tenantId: string, visitId: string) {
  const report = await db
    .from('reports')
    .where({ tenant_id: tenantId, intervention_id: visitId })
    .select('id', 'draft_data', 'version')
    .first()
  if (!report) return { id: null, version: 0, data: {}, photos: [] }
  const photos = await db
    .from('report_photos')
    .where({ tenant_id: tenantId, report_id: report.id })
    .select('id', 'kind', 'caption')
    .orderBy('position')
    .orderBy('id')
  return { id: report.id, version: report.version, data: report.draft_data, photos }
}
