import product from '#config/product'
import { uploadedImage } from '../core/files/normalize.js'
import { discard, put, readPrivate, ready, stage } from '../core/files/private.js'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { settings } from '#validators/settings'
import { audit, fail } from '../core/tenancy/access.js'
import { uuidv7 } from 'uuidv7'
import { entitlement } from '../core/entitlements/access.js'
import { memberTransaction, ownerTransaction } from '../core/tenancy/team.js'
export default class SettingsController {
  async show({ membership, inertia }: HttpContext) {
    const tenant = await db
      .from('tenants')
      .where('id', membership.tenantId)
      .select(
        'id',
        'name',
        'legal_name',
        'address',
        'contact_email',
        'contact_phone',
        'version',
        'logo_file_id'
      )
      .firstOrFail()
    const pending = await db
      .from('data_requests')
      .where({ tenant_id: membership.tenantId, membership_id: membership.id })
      .whereNull('closed_at')
      .select('kind')
    const { logo_file_id: logo, ...profile } = tenant
    return inertia.render('settings', {
      tenant: { ...profile, hasLogo: Boolean(logo) },
      pending: pending.map((row) => row.kind),
    })
  }
  async requestExport(ctx: HttpContext) {
    return this.requestData(ctx, 'export')
  }
  async requestErasure(ctx: HttpContext) {
    if (ctx.request.input('confirmed') !== 'yes') fail(422, 'Confirmation nécessaire.')
    return this.requestData(ctx, 'erasure')
  }
  private async requestData(ctx: HttpContext, kind: 'export' | 'erasure') {
    await memberTransaction(
      ctx,
      async (trx, actor) => {
        const access = await entitlement(trx, actor.tenantId, true)
        if (access.state === 'expired') fail(403, 'Accès expiré.')
        const where = { tenant_id: actor.tenantId, membership_id: actor.id, kind }
        const pending = await trx.from('data_requests').where(where).whereNull('closed_at').first()
        if (pending) return
        const id = uuidv7()
        await trx.table('data_requests').insert({ id, ...where })
        await audit(trx, actor, ctx, 'privacy.' + kind, id)
      },
      true,
      'privacy'
    )
    ctx.session.flash(
      'success',
      kind === 'export' ? 'Demande d’export enregistrée.' : 'Demande d’effacement enregistrée.'
    )
    return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/settings')
  }
  async logo({ membership, response }: HttpContext) {
    const row = await db
      .from('tenants')
      .where('id', membership.tenantId)
      .select('logo_file_id')
      .firstOrFail()
    if (!row.logo_file_id) fail(404, 'Logo introuvable.')
    const bytes = await readPrivate(membership.tenantId, row.logo_file_id)
    response.header('Cache-Control', 'private, no-store')
    response.header('Content-Type', 'image/jpeg')
    return response.send(bytes)
  }
  async update(ctx: HttpContext) {
    const { version, removeLogo, ...fields } = await ctx.request.validateUsing(settings)
    const { request } = ctx
    if (request.input('logo_file_id') !== undefined || request.input('logoFileId') !== undefined)
      fail(404, 'Logo introuvable.')
    const hasUpload = Boolean(request.allFiles().logo)
    if (
      (!hasUpload && request.input('logo')) ||
      request.input('logoUrl') ||
      request.input('logo_url') ||
      (removeLogo && hasUpload)
    )
      fail(422, 'Choisissez une image locale ou retirez le logo.')
    const tenantId = ctx.membership.tenantId
    const bytes = hasUpload ? await uploadedImage(request, 'logo', product.files) : null
    const pending = bytes
      ? await ownerTransaction(ctx, async (trx, actor) => {
          const row = await trx.from('tenants').where({ id: tenantId, version }).first()
          if (!row) fail(409, 'Paramètres modifiés. Rechargez la page.')
          const { key } = await entitlement(trx, tenantId)
          if (key !== 'trial' && key !== 'starter') fail(403, 'Offre inconnue.')
          return stage(trx, actor, bytes, 'image/jpeg', product.plans[key].limits.storageBytes)
        })
      : null
    let obsolete: string | null = null
    try {
      if (pending && bytes) await put(pending, bytes, 'image/jpeg')
      obsolete = await ownerTransaction(ctx, async (trx, actor) => {
        const scope = { id: actor.tenantId, version }
        const before = await trx
          .from('tenants')
          .where(scope)
          .select('logo_file_id')
          .forUpdate()
          .first()
        if (!before) fail(409, 'Paramètres modifiés. Rechargez la page.')
        if (pending) await ready(trx, pending)
        const replacement = pending || removeLogo ? { logo_file_id: pending?.id ?? null } : {}
        await trx
          .from('tenants')
          .where(scope)
          .update({ ...fields, ...replacement, version: version + 1, updated_at: new Date() })
        await audit(trx, actor, ctx, 'tenant.updated', actor.tenantId)
        if ((pending || removeLogo) && before.logo_file_id) {
          const changed = await trx
            .from('files')
            .where({
              tenant_id: tenantId,
              id: before.logo_file_id,
              state: 'ready',
              retained: false,
            })
            .update({ state: 'deleting' })
          if (Number(changed)) return before.logo_file_id as string
        }
        return null
      })
    } catch (error) {
      if (pending) await discard(tenantId, pending.id)
      throw error
    }
    if (obsolete) await discard(tenantId, obsolete)
    ctx.session.flash('success', 'Entreprise enregistrée.')
    return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/settings')
  }
}
