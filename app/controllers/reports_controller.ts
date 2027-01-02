import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { uuidv7 } from 'uuidv7'
import { readFile } from 'node:fs/promises'
import product from '#config/product'
import { draftReport, photoVersion } from '#validators/reports'
import { memberTransaction } from '../core/tenancy/team.js'
import { fail, resourceId } from '../core/tenancy/access.js'
import { normalizePhoto } from '../core/files/normalize.js'
import { stage, put, ready, discard, readPrivate } from '../core/files/private.js'
import { allowed, edit, save } from '../modules/field_service/reports/draft.js'

function redirect(ctx: HttpContext) {
  return ctx.response.redirect(
    '/app/' + ctx.membership.tenantId + '/interventions/' + resourceId(ctx.params.id)
  )
}
export default class ReportsController {
  async update(ctx: HttpContext) {
    const { version, photoIds, ...data } = await ctx.request.validateUsing(draftReport)
    await memberTransaction(ctx, async (trx, actor) => {
      const { reportId } = await edit(trx, actor, ctx, version)
      if (photoIds) {
        const scope = { tenant_id: actor.tenantId, report_id: reportId }
        const current = await trx.from('report_photos').where(scope).select('id')
        if (
          current.length !== photoIds.length ||
          new Set(photoIds).size !== current.length ||
          current.some((r) => !photoIds.includes(r.id))
        )
          fail(422, 'Liste des photos incorrecte.')
        for (const [position, id] of photoIds.entries())
          await trx
            .from('report_photos')
            .where({ ...scope, id })
            .update({ position })
      }
      await save(trx, actor, ctx, reportId, version, 'saved', data)
    })
    ctx.session.flash('success', 'Brouillon enregistré.')
    return redirect(ctx)
  }
  async upload(ctx: HttpContext) {
    const { version } = await ctx.request.validateUsing(photoVersion)
    await allowed(db.connection(), ctx.membership, ctx)
    const files = ctx.request.files('photo')
    const file = files[0]
    if (files.length !== 1 || !file?.tmpPath || !file.isValid) fail(422, 'Choisissez une photo.')
    if (file.size > product.files.maxBytesPerFile) fail(413, 'Photo trop volumineuse.')
    const bytes = await normalizePhoto(
      await readFile(file.tmpPath),
      String(file.headers['content-type']),
      product.files
    )
    const pending = await memberTransaction(ctx, async (trx, actor) => {
      const { reportId, plan } = await edit(trx, actor, ctx, version)
      const count = await trx
        .from('report_photos')
        .where({ tenant_id: actor.tenantId, report_id: reportId })
        .count('* as n')
        .firstOrFail()
      if (Number(count.n) >= product.files.maxPhotosPerReport)
        fail(409, 'Limite de photos atteinte.')
      if (plan !== 'trial' && plan !== 'starter') fail(403, 'Offre inconnue.')
      return stage(trx, actor, bytes, 'image/jpeg', product.plans[plan].limits.storageBytes)
    })
    try {
      await put(pending, bytes, 'image/jpeg')
      await memberTransaction(ctx, async (trx, actor) => {
        const { reportId } = await edit(trx, actor, ctx, version)
        const scope = { tenant_id: actor.tenantId, report_id: reportId }
        const last = await trx.from('report_photos').where(scope).max('position as n').first()
        await ready(trx, pending)
        await trx.table('report_photos').insert({
          ...scope,
          id: uuidv7(),
          file_id: pending.id,
          position: Number(last?.n ?? -1) + 1,
        })
        await save(trx, actor, ctx, reportId, version, 'photo_added')
      })
    } catch (error) {
      await discard(pending.tenantId, pending.id)
      throw error
    }
    ctx.session.flash('success', 'Photo ajoutée.')
    return redirect(ctx)
  }
  async photo(ctx: HttpContext) {
    const actor = ctx.membership
    const row = await allowed(db.connection(), actor, ctx)
    const photo = await db
      .from('report_photos as p')
      .join('reports as r', (join) =>
        join.on('r.id', 'p.report_id').andOn('r.tenant_id', 'p.tenant_id')
      )
      .where('p.tenant_id', actor.tenantId)
      .where('r.intervention_id', row.id)
      .where('p.id', resourceId(ctx.params.photoId))
      .select('p.file_id')
      .first()
    if (!photo) fail(404, 'Photo introuvable.')
    const bytes = await readPrivate(actor.tenantId, photo.file_id)
    ctx.response.header('Cache-Control', 'private, no-store')
    ctx.response.header('Content-Type', 'image/jpeg')
    return ctx.response.send(bytes)
  }
  async remove(ctx: HttpContext) {
    const { version } = await ctx.request.validateUsing(photoVersion)
    const fileId = await memberTransaction(ctx, async (trx, actor) => {
      const { reportId } = await edit(trx, actor, ctx, version)
      const scope = {
        tenant_id: actor.tenantId,
        report_id: reportId,
        id: resourceId(ctx.params.photoId),
      }
      const photo = await trx.from('report_photos').where(scope).first()
      if (!photo) fail(404, 'Photo introuvable.')
      await trx.from('report_photos').where(scope).delete()
      const frozen = await trx
        .from('report_version_photos')
        .where({ tenant_id: actor.tenantId, file_id: photo.file_id })
        .first()
      if (!frozen)
        await trx
          .from('files')
          .where({ tenant_id: actor.tenantId, id: photo.file_id, state: 'ready' })
          .update({ state: 'deleting' })
      await save(trx, actor, ctx, reportId, version, 'photo_removed')
      return photo.file_id as string
    })
    await discard(ctx.membership.tenantId, fileId)
    ctx.session.flash('success', 'Photo retirée.')
    return redirect(ctx)
  }
}
