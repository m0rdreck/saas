import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { fail, resourceId, audit } from '../core/tenancy/access.js'
import { memberTransaction, ownerTransaction } from '../core/tenancy/team.js'
import { readPrivate } from '../core/files/private.js'
import {
  accessibleReport,
  listVersions,
  generating,
  publish,
} from '../modules/field_service/reports/publication.js'
import { publishReport, correctReport } from '#validators/reports'
function respond(ctx: HttpContext, visitId: string) {
  if (ctx.request.header('x-inertia'))
    return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/interventions/' + visitId)
}
export default class PublicationsController {
  async store(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    const input = await ctx.request.validateUsing(publishReport)
    if (input.selection && !input.photoIds) input.photoIds = []
    const result = await memberTransaction(ctx, (trx, actor) => publish(trx, actor, ctx, id, input))
    if (ctx.request.header('x-inertia')) return respond(ctx, result.visitId)
    return ctx.response.status(202).send({ versionId: result.versionId })
  }
  async correct(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    const { version, reason } = await ctx.request.validateUsing(correctReport)
    const visitId = await ownerTransaction(ctx, async (trx, actor) => {
      const { report, visit } = await accessibleReport(trx, actor, id)
      if (
        report.version !== version ||
        !report.current_published_version_id ||
        report.correction_reason ||
        (await generating(trx, actor.tenantId, visit.id))
      )
        fail(409, 'Correction impossible.')
      await trx
        .from('reports')
        .where({ tenant_id: actor.tenantId, id })
        .update({ correction_reason: reason, version: version + 1, updated_at: new Date() })
      await audit(trx, actor, ctx, 'report.correction', id)
      return visit.id
    })
    if (ctx.request.header('x-inertia')) return respond(ctx, visitId)
    return ctx.response.noContent()
  }
  async index({ params, membership }: HttpContext) {
    const id = resourceId(params.id)
    await accessibleReport(db.connection(), membership, id)
    return listVersions(db.connection(), membership.tenantId, id)
  }
  async download({ params, membership, response }: HttpContext) {
    const reportId = resourceId(params.id)
    await accessibleReport(db.connection(), membership, reportId)
    const row = await db
      .from('report_versions')
      .where({
        tenant_id: membership.tenantId,
        report_id: reportId,
        id: resourceId(params.versionId),
        status: 'published',
      })
      .select('pdf_file_id', 'revision')
      .first()
    if (!row) fail(404, 'Document introuvable.')
    const bytes = await readPrivate(membership.tenantId, row.pdf_file_id)
    response.header('Content-Type', 'application/pdf')
    response.header(
      'Content-Disposition',
      'attachment; filename="rapport-v' + row.revision + '.pdf"'
    )
    return response.send(bytes)
  }
}
