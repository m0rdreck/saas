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
      .select('id', 'name', 'legal_name', 'address', 'contact_email', 'contact_phone', 'version')
      .firstOrFail()
    const pending = await db
      .from('data_requests')
      .where({ tenant_id: membership.tenantId, membership_id: membership.id })
      .whereNull('closed_at')
      .select('kind')
    return inertia.render('settings', { tenant, pending: pending.map((row) => row.kind) })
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
  async update(ctx: HttpContext) {
    const { version, ...fields } = await ctx.request.validateUsing(settings)
    await ownerTransaction(ctx, async (trx, actor) => {
      const changed = await trx
        .from('tenants')
        .where({ id: actor.tenantId, version })
        .update({ ...fields, version: version + 1, updated_at: new Date() })
      if (!Number(changed)) fail(409, 'Paramètres modifiés. Rechargez la page.')
      await audit(trx, actor, ctx, 'tenant.updated', actor.tenantId)
    })
    ctx.session.flash('success', 'Entreprise enregistrée.')
    return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/settings')
  }
}
