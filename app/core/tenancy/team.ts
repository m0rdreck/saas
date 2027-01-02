import { writablePlan } from '../entitlements/quota.js'
import { createHash, randomBytes } from 'node:crypto'
import { uuidv7 } from 'uuidv7'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import mail from '@adonisjs/mail/services/main'
import env from '#start/env'
import saas from '#config/saas'
import { audit, fail, resolveMember, type Membership } from './access.js'

const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const unavailable = () => fail(409, 'Invitation indisponible ou expirée.')

export async function createWorkspace(
  ctx: HttpContext,
  name: string,
  trial: { key: string; durationDays: number }
) {
  const tenantId = uuidv7()
  const actor: Membership = {
    id: uuidv7(),
    tenantId,
    userId: ctx.auth.getUserOrFail().id,
    role: 'owner',
  }
  await db.transaction(async (trx) => {
    await trx.table('tenants').insert({ id: tenantId, name, timezone: saas.brand.defaultTimezone })
    await trx
      .table('memberships')
      .insert({ id: actor.id, tenant_id: tenantId, user_id: actor.userId, role: actor.role })
    await trx.table('subscriptions').insert({
      id: uuidv7(),
      tenant_id: tenantId,
      plan_key: trial.key,
      state: 'trial',
      trial_end: new Date(Date.now() + trial.durationDays * 86400000),
    })
    await audit(trx, actor, ctx, 'tenant.created', tenantId)
  })
  return tenantId
}

async function lockWorkspace(trx: Tx, tenantId: string) {
  const tenant = await trx
    .from('tenants')
    .where({ id: tenantId, status: 'active' })
    .forUpdate()
    .first()
  if (!tenant) fail(404, 'Espace introuvable.')
}
export async function ownerTransaction<T>(
  ctx: HttpContext,
  action: (trx: Tx, actor: Membership) => Promise<T>
) {
  return memberTransaction(ctx, action, true)
}
export async function memberTransaction<T>(
  ctx: HttpContext,
  action: (trx: Tx, actor: Membership) => Promise<T>,
  owner = false,
  operation: 'write' | 'revoke' | 'billing' | 'privacy' = 'write'
) {
  return db.transaction(async (trx) => {
    const id = ctx.membership.tenantId
    await lockWorkspace(trx, id)
    const actor = await resolveMember(trx, ctx.auth.getUserOrFail(), id, owner)
    if (operation === 'write') await writablePlan(trx, id)
    return action(trx, actor)
  })
}

type Plans = Record<string, { limits: { activeMembers: number } }>
async function checkSeats(trx: Tx, tenantId: string, plans: Plans, additional: number) {
  const key = await writablePlan(trx, tenantId)
  const plan = plans[key]
  if (!plan) fail(403, 'Offre inconnue.')
  const active = await trx
    .from('memberships')
    .where({ tenant_id: tenantId, status: 'active' })
    .count('* as total')
    .firstOrFail()
  const pending = await trx
    .from('invitations')
    .where({ tenant_id: tenantId, status: 'pending' })
    .whereRaw('expires_at > clock_timestamp()')
    .count('* as total')
    .firstOrFail()
  if (Number(active.total) + Number(pending.total) + additional > plan.limits.activeMembers)
    fail(409, 'Limite de membres atteinte.')
}

export async function issueInvitation(
  ctx: HttpContext,
  plans: Plans,
  input: { email: string } | { id: string }
) {
  const token = randomBytes(32).toString('base64url')
  const invitation = await ownerTransaction(ctx, async (trx, actor) => {
    const tenantId = actor.tenantId
    const invitations = () => trx.from('invitations').where('tenant_id', tenantId)
    await invitations()
      .where('status', 'pending')
      .whereRaw('expires_at <= clock_timestamp()')
      .update({ status: 'expired' })
    const values = {
      token_hash: digest(token),
      invited_by_membership_id: actor.id,
      expires_at: new Date(Date.now() + saas.tokens.invitationTtl * 1000),
    }
    if ('id' in input) {
      const row = await invitations().where('id', input.id).first()
      if (!row) fail(404, 'Invitation introuvable.')
      if (row.status !== 'pending') unavailable()
      await checkSeats(trx, tenantId, plans, 0)
      await invitations().where('id', input.id).update(values)
      await audit(trx, actor, ctx, 'invitation.resent', input.id)
      return { email: row.email_normalized as string, tenantId }
    }
    const email = input.email
    const member = await trx
      .from('memberships as m')
      .join('users as u', 'u.id', 'm.user_id')
      .where('m.tenant_id', tenantId)
      .where('u.email', email)
      .first()
    if (
      member ||
      (await invitations().where({ email_normalized: email, status: 'pending' }).first())
    )
      fail(409, 'Ce membre existe déjà ou a déjà été invité.')
    await checkSeats(trx, tenantId, plans, 1)
    const id = uuidv7()
    await trx
      .table('invitations')
      .insert({ id, tenant_id: tenantId, email_normalized: email, ...values })
    await audit(trx, actor, ctx, 'invitation.created', id)
    return { email, tenantId }
  })
  const link = new URL('/invitations/accept', env.get('APP_URL'))
  link.hash = invitation.tenantId + '.' + token
  try {
    await mail.send((message) => {
      message
        .to(invitation.email)
        .subject('Invitation à rejoindre une équipe')
        .text(
          `Connectez-vous avec cette adresse et vérifiez votre compte. Ouvrez ensuite ce lien sous 48 h :\n${link.href}`
        )
    })
    ctx.session.flash('success', 'Invitation envoyée.')
  } catch {
    ctx.logger.error('Invitation delivery failed')
    ctx.session.flash(
      'error',
      'Envoi impossible. Renvoyez l’invitation ou révoquez-la pour libérer la place.'
    )
  }
}

export async function acceptInvitation(
  ctx: HttpContext,
  tenantId: string,
  token: string,
  plans: Plans
) {
  const user = ctx.auth.getUserOrFail()
  await db.transaction(async (trx) => {
    await lockWorkspace(trx, tenantId)
    const row = await trx
      .from('invitations')
      .where({
        tenant_id: tenantId,
        token_hash: digest(token),
        status: 'pending',
        role: 'technician',
      })
      .whereRaw('expires_at > clock_timestamp()')
      .forUpdate()
      .first()
    if (!row) unavailable()
    if (user.email !== row.email_normalized || !user.verifiedAt)
      fail(403, 'Cette invitation ne correspond pas au compte connecté.')
    await checkSeats(trx, tenantId, plans, 0)
    if (await trx.from('memberships').where({ tenant_id: tenantId, user_id: user.id }).first())
      unavailable()
    const id = uuidv7()
    const used = await trx
      .from('invitations')
      .where({ tenant_id: tenantId, id: row.id, status: 'pending' })
      .whereRaw('expires_at > clock_timestamp()')
      .update({ status: 'accepted', used_at: new Date() })
    if (!used) unavailable()
    await trx
      .table('memberships')
      .insert({ id, tenant_id: tenantId, user_id: user.id, role: 'technician' })
    await audit(
      trx,
      { id, userId: user.id, role: 'technician', tenantId },
      ctx,
      'invitation.accepted',
      row.id
    )
  })
}
