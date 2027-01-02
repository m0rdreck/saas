import { sandboxEnabled } from '../core/billing/stripe.js'
import product from '#config/product'
import { entitlement } from '../core/entitlements/access.js'
import { publicationLimit } from '../modules/field_service/limits.js'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { planning, planningFields } from '#validators/interventions'
import { fail, type Membership } from '../core/tenancy/access.js'
import { visible } from '../modules/field_service/interventions/workflow.js'

function visits(actor: Membership, status?: string) {
  const query = visible(db.connection(), actor)
  if (status === 'upcoming')
    return query.where('status', 'planned').where('planned_start', '>=', new Date())
  if (status === 'unpublished') return query.where('status', 'completed').whereNull('published_at')
  if (status) query.where('status', status)
  return query
}
async function count(query: ReturnType<typeof visits>) {
  const result = await query.count('* as total').first()
  return Number(result?.total ?? 0)
}
async function allowances(tenantId: string) {
  const access = await entitlement(db.connection(), tenantId)
  if (access.key !== 'trial' && access.key !== 'starter') fail(403, 'Offre inconnue.')
  const limits = product.plans[access.key].limits
  const publication = publicationLimit(access.key)
  const rows = await db
    .from('quota_usage')
    .where('tenant_id', tenantId)
    .where((q) =>
      q
        .where({ feature_key: 'storage.bytes', period_key: 'lifetime' })
        .orWhere({ feature_key: 'report.first_publication', period_key: publication.period })
    )
  const total = (key: string) => {
    const row = rows.find((r) => r.feature_key === key)
    return row ? Number(row.used) + Number(row.reserved) : 0
  }
  const active = await db
    .from('memberships')
    .where({ tenant_id: tenantId, status: 'active' })
    .count('* as n')
    .firstOrFail()
  const pending = await db
    .from('invitations')
    .where({ tenant_id: tenantId, status: 'pending' })
    .whereRaw('expires_at > clock_timestamp()')
    .count('* as n')
    .firstOrFail()
  return {
    state: access.state,
    sandbox: sandboxEnabled(),
    trialEnd: access.trialEnd?.toISOString() ?? null,
    seats: Number(active.n) + Number(pending.n),
    maxSeats: limits.activeMembers,
    bytes: total('storage.bytes'),
    maxBytes: limits.storageBytes,
    publications: total('report.first_publication'),
    maxPublications: publication.limit,
  }
}
export default class PlanningController {
  async dashboard({ membership: actor, inertia }: HttpContext) {
    const brand =
      actor.role === 'owner'
        ? await db
            .from('tenants')
            .where('id', actor.tenantId)
            .whereNotNull('logo_file_id')
            .select('version')
            .first()
        : null
    const tenant = { id: actor.tenantId, name: actor.tenantName, logoVersion: brand?.version }
    const [upcoming, inProgress, unpublished] = await Promise.all(
      ['upcoming', 'in_progress', 'unpublished'].map((status) => count(visits(actor, status)))
    )
    const ticketCounts =
      actor.role === 'owner'
        ? await db
            .from('tickets')
            .where('tenant_id', actor.tenantId)
            .whereIn('status', ['open', 'waiting'])
            .groupBy('status')
            .select('status')
            .count('* as total')
        : null
    const tickets = ticketCounts
      ? {
          open: Number(ticketCounts.find((t) => t.status === 'open')?.total ?? 0),
          waiting: Number(ticketCounts.find((t) => t.status === 'waiting')?.total ?? 0),
        }
      : undefined
    return inertia.render('workspace', {
      tenant,
      role: actor.role,
      activity: { upcoming, inProgress, unpublished },
      ...(tickets ? { tickets, allowances: await allowances(tenant.id) } : {}),
    })
  }
  async index({ membership: actor, request, inertia }: HttpContext) {
    const qs = request.qs()
    if (Object.keys(qs).some((k) => !Object.hasOwn(planningFields, k))) fail(422, 'Filtre inconnu.')
    const filters = await planning.validate(
      Object.fromEntries(Object.entries(qs).filter(([, v]) => v !== ''))
    )
    const { page = 1, limit = 25, status, date, q, customerId, assigneeId, ticketId } = filters
    const owner = actor.role === 'owner'
    const query = visits(actor, status)
    if (assigneeId) query.where('assignee_membership_id', assigneeId)
    if (customerId) query.where('customer_id', customerId)
    if (ticketId) query.where('ticket_id', ticketId)
    if (date) {
      const day = DateTime.fromFormat(date, 'yyyy-MM-dd', { zone: 'Europe/Paris' })
      if (!day.isValid) fail(422, 'Date invalide.')
      query
        .where('planned_start', '>=', day.toJSDate())
        .where('planned_start', '<', day.plus({ days: 1 }).toJSDate())
    }
    const customerName =
      '(select c.name from customers c where c.tenant_id=interventions.tenant_id and c.id=interventions.customer_id)'
    if (q)
      query.whereRaw(
        "strpos(lower(concat_ws(' ',title,equipment_label,reference," +
          customerName +
          ')),lower(?::text))>0',
        [q]
      )
    const rows = await query
      .select(
        'id',
        'title',
        'reference',
        'status',
        'planned_start',
        'planned_end',
        'actual_start',
        'actual_end',
        db.raw(customerName + ' as customer'),
        ...(owner ? ['assignee_membership_id'] : [])
      )
      .orderBy('planned_start', 'asc')
      .orderBy('id')
      .paginate(page, limit)
    const members = owner
      ? await db
          .from('memberships as m')
          .join('users as u', 'u.id', 'm.user_id')
          .where('m.tenant_id', actor.tenantId)
          .select('m.id', 'u.email')
          .orderBy('u.email')
      : []
    return inertia.render('field_service/interventions/index', {
      tenantId: actor.tenantId,
      items: rows.all(),
      members,
      owner,
      total: rows.total,
      filters: { ...filters, page, limit },
      today: DateTime.now().setZone('Europe/Paris').toISODate()!,
    })
  }
}
