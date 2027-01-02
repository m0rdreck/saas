import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { transfer, create, invite, accept } from '#validators/tenancy'
import product from '#config/product'
import { audit, fail, resourceId } from '../core/tenancy/access.js'
import {
  ownerTransaction,
  memberTransaction,
  createWorkspace,
  issueInvitation,
  acceptInvitation,
} from '../core/tenancy/team.js'

function selected(ctx: HttpContext, id: string) {
  ctx.inertia.clearHistory()
  ctx.session.put('lastTenantId', id)
  return ctx.response.redirect(`/app/${id}/dashboard`)
}
function team(ctx: HttpContext) {
  return ctx.response.redirect(`/app/${ctx.membership.tenantId}/members`)
}
export default class TenancyController {
  async index({ auth, inertia, session }: HttpContext) {
    const spaces = await db
      .from('memberships as m')
      .join('tenants as t', 't.id', 'm.tenant_id')
      .where('m.user_id', auth.getUserOrFail().id)
      .where('m.status', 'active')
      .where('t.status', 'active')
      .select('t.id', 't.name', 'm.role')
      .orderBy('t.name')
      .orderBy('t.id')
    return inertia.render('dashboard', {
      spaces: spaces.map(({ id, name, role }) => ({
        id,
        name,
        role,
        last: id === session.get('lastTenantId'),
      })),
    })
  }
  async store(ctx: HttpContext) {
    const { name } = await ctx.request.validateUsing(create)
    const id = await createWorkspace(ctx, name, product.plans.trial)
    ctx.session.flash('success', 'Organisation créée.')
    return selected(ctx, id)
  }
  async select(ctx: HttpContext) {
    return selected(ctx, ctx.membership.tenantId)
  }
  async members({ membership, inertia }: HttpContext) {
    const id = membership.tenantId
    const members = await db
      .from('memberships as m')
      .join('users as u', 'u.id', 'm.user_id')
      .where('m.tenant_id', id)
      .select('m.id', 'm.role', 'm.status', 'u.email')
      .orderBy('m.joined_at')
    const invitations = await db
      .from('invitations')
      .where('tenant_id', id)
      .select(
        'id',
        'email_normalized as email',
        db.raw(
          "CASE WHEN status='pending' AND expires_at <= now() THEN 'expired' ELSE status END as status"
        )
      )
      .orderBy('created_at', 'desc')
      .limit(100)
    return inertia.render('members', { tenantId: id, members, invitations })
  }
  async invite(ctx: HttpContext) {
    const input = await ctx.request.validateUsing(invite)
    await issueInvitation(ctx, product.plans, input)
    return team(ctx)
  }
  async resend(ctx: HttpContext) {
    await issueInvitation(ctx, product.plans, { id: resourceId(ctx.params.id) })
    return team(ctx)
  }
  async revoke(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    await memberTransaction(
      ctx,
      async (trx, actor) => {
        const row = await trx.from('invitations').where({ tenant_id: actor.tenantId, id }).first()
        if (!row) fail(404, 'Invitation introuvable.')
        if (row.status !== 'pending' || row.expires_at <= new Date())
          fail(409, 'Invitation indisponible.')
        await trx
          .from('invitations')
          .where({ tenant_id: actor.tenantId, id })
          .update({ status: 'revoked' })
        await audit(trx, actor, ctx, 'invitation.revoked', id)
      },
      true,
      'revoke'
    )
    ctx.session.flash('success', 'Invitation révoquée.')
    return team(ctx)
  }
  async accept(ctx: HttpContext) {
    const { tenantId, token } = await ctx.request.validateUsing(accept)
    await acceptInvitation(ctx, tenantId, token, product.plans)
    ctx.session.flash('success', 'Invitation acceptée.')
    return selected(ctx, tenantId)
  }
  async transfer(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    const { password } = await ctx.request.validateUsing(transfer)
    const user = ctx.auth.getUserOrFail()
    if (!(await user.verifyPassword(password))) fail(403, 'Mot de passe incorrect.')
    await ownerTransaction(ctx, async (trx, actor) => {
      const current = await trx.from('users').where('id', actor.userId).forUpdate().firstOrFail()
      if (current.disabled_at || current.session_version !== user.sessionVersion)
        fail(403, 'Reconnectez-vous.')
      const target = await trx
        .from('memberships as m')
        .join('users as u', 'u.id', 'm.user_id')
        .where('m.tenant_id', actor.tenantId)
        .where('m.id', id)
        .where('m.status', 'active')
        .where('m.role', 'technician')
        .whereNull('u.disabled_at')
        .whereNotNull('u.verified_at')
        .forUpdate()
        .first()
      if (!target) fail(404, 'Membre introuvable.')
      await trx
        .from('memberships')
        .where({ tenant_id: actor.tenantId, id })
        .update({ role: 'owner' })
      await trx
        .from('memberships')
        .where({ tenant_id: actor.tenantId, id: actor.id })
        .update({ role: 'technician' })
      await audit(trx, actor, ctx, 'membership.transferred', id)
    })
    ctx.session.flash('success', 'Propriété transférée.')
    return selected(ctx, ctx.membership.tenantId)
  }
  async disable(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    await ownerTransaction(ctx, async (trx, actor) => {
      const active = () =>
        trx.from('memberships').where({ tenant_id: actor.tenantId, status: 'active' })
      const member = await active().where('id', id).first()
      if (!member) fail(404, 'Membre introuvable.')
      if (member.role === 'owner') {
        if (!(await active().where('role', 'owner').whereNot('id', id).first()))
          fail(409, 'Conservez au moins un propriétaire actif.')
        fail(403, 'Transfert de propriété requis.')
      }
      await active().where('id', id).update({ status: 'disabled', disabled_at: new Date() })
      await audit(trx, actor, ctx, 'membership.disabled', id)
    })
    ctx.session.flash('success', 'Membre désactivé.')
    return team(ctx)
  }
}
