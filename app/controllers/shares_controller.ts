import { uuidv7 } from 'uuidv7'
import { sendReport } from '#validators/reports'
import { enqueue } from '../core/jobs/outbox.js'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import { memberTransaction } from '../core/tenancy/team.js'
import { audit, fail, resourceId } from '../core/tenancy/access.js'
import { readPrivate } from '../core/files/private.js'
import { accessibleReport } from '../modules/field_service/reports/publication.js'
import {
  issue,
  digest,
  resolveShare,
  secret,
  unavailable,
} from '../modules/field_service/reports/share.js'

const cookie = 'report_reader'
function protect({ response }: HttpContext) {
  response.header('Cache-Control', 'private, no-store')
  response.header('X-Robots-Tag', 'noindex, nofollow')
  response.header('Referrer-Policy', 'no-referrer')
}
function protectReader(ctx: HttpContext) {
  protect(ctx)
  if (Object.keys(ctx.request.qs()).length) unavailable()
}
export default class SharesController {
  async store(ctx: HttpContext) {
    protect(ctx)
    const id = resourceId(ctx.params.id)
    const versionId = resourceId(ctx.request.input('versionId'))
    return memberTransaction(ctx, async (trx, actor) => {
      const { report } = await accessibleReport(trx, actor, id)
      if (report.current_published_version_id !== versionId) fail(409, 'Version non partageable.')
      const link = await issue(trx, actor.tenantId, actor.id, versionId)
      await audit(trx, actor, ctx, 'share.created', link.id)
      return link
    })
  }
  async revoke(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    await memberTransaction(
      ctx,
      async (trx, actor) => {
        const scope = { tenant_id: actor.tenantId, id }
        const link = await trx.from('share_links').where(scope).first()
        if (!link) fail(404, 'Lien introuvable.')
        const version = await trx
          .from('report_versions')
          .where({ tenant_id: actor.tenantId, id: link.report_version_id })
          .firstOrFail()
        await accessibleReport(trx, actor, version.report_id)
        if (link.revoked_at) return
        await trx.from('share_links').where(scope).update({ revoked_at: new Date() })
        await audit(trx, actor, ctx, 'share.revoked', id)
      },
      false,
      'revoke'
    )
    return ctx.response.noContent()
  }
  async send(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    const input = await ctx.request.validateUsing(sendReport)
    const deliveryId = await memberTransaction(ctx, async (trx, actor) => {
      const { report } = await accessibleReport(trx, actor, id)
      if (report.current_published_version_id !== input.versionId)
        fail(409, 'Version non partageable.')
      const key = { tenant_id: actor.tenantId, operation_key: input.operationId }
      const existing = await trx.from('report_deliveries').where(key).first()
      if (existing) {
        if (
          existing.report_version_id !== input.versionId ||
          existing.destination !== input.email ||
          existing.created_by_membership_id !== actor.id
        )
          fail(409, 'Opération déjà utilisée.')
        return existing.id
      }
      const deliveryKey = uuidv7()
      await trx.table('report_deliveries').insert({
        ...key,
        id: deliveryKey,
        report_version_id: input.versionId,
        created_by_membership_id: actor.id,
        destination: input.email,
      })
      await enqueue(trx, { tenantId: actor.tenantId, kind: 'delivery', resourceId: deliveryKey })
      await audit(trx, actor, ctx, 'delivery.queued', deliveryKey)
      return deliveryKey
    })
    return ctx.response.status(202).send({ deliveryId })
  }
  async landing(ctx: HttpContext) {
    protectReader(ctx)
    return ctx.view.render('share', { authorized: false })
  }
  async exchange(ctx: HttpContext) {
    protect(ctx)
    const link = await resolveShare(ctx.request.input('token'), false)
    const token = secret()
    await db.table('share_sessions').insert({
      tenant_id: link.tenantId,
      share_link_id: link.id,
      token_hash: digest(token),
      expires_at: new Date(Date.now() + 900000),
    })
    ctx.response.cookie(cookie, link.tenantId + '.' + token, {
      httpOnly: true,
      secure: app.inProduction,
      sameSite: 'strict',
      path: '/share',
      maxAge: 900,
    })
    return ctx.response.redirect('/share/report')
  }
  async report(ctx: HttpContext) {
    protectReader(ctx)
    await resolveShare(ctx.request.cookie(cookie), true)
    return ctx.view.render('share', { authorized: true })
  }
  async pdf(ctx: HttpContext) {
    protectReader(ctx)
    const link = await resolveShare(ctx.request.cookie(cookie), true)
    const bytes = await readPrivate(link.tenantId, link.fileId)
    ctx.response.header('Content-Type', 'application/pdf')
    ctx.response.header('Content-Disposition', 'attachment; filename="rapport.pdf"')
    return ctx.response.send(bytes)
  }
}
