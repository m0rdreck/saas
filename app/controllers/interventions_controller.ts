import { generating, listVersions } from '../modules/field_service/reports/publication.js'
import { draftFor } from '../modules/field_service/reports/draft.js'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { Bouncer } from '@adonisjs/bouncer'
import { uuidv7 } from 'uuidv7'
import { draft, schedule, changeStatus } from '#validators/interventions'
import { fail, resourceId } from '../core/tenancy/access.js'
import { ownerTransaction, memberTransaction } from '../core/tenancy/team.js'
import {
  visible,
  execute,
  advance,
  parseTime,
  plan,
  record,
  type Visit,
} from '../modules/field_service/interventions/workflow.js'

function redirect(ctx: HttpContext, id: string) {
  return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/interventions/' + id)
}
export default class InterventionsController {
  async store(ctx: HttpContext) {
    const { customerId, ticketId, ...fields } = await ctx.request.validateUsing(draft)
    const id = uuidv7()
    await ownerTransaction(ctx, async (trx, actor) => {
      const tenantId = actor.tenantId
      const customer = await trx
        .from('customers')
        .where({ tenant_id: tenantId, id: customerId })
        .first()
      if (!customer) fail(404, 'Client introuvable.')
      if (customer.archived_at) fail(409, 'Client archivé.')
      if (ticketId) {
        const ticket = await trx
          .from('tickets')
          .where({ tenant_id: tenantId, id: ticketId })
          .first()
        if (!ticket) fail(404, 'Ticket introuvable.')
        if (ticket.customer_id !== customerId) fail(422, 'Client incompatible.')
        if (ticket.status === 'closed') fail(409, 'Ticket clos.')
      }
      const last = await trx
        .from('interventions')
        .where('tenant_id', tenantId)
        .max('reference as n')
        .first()
      await trx.table('interventions').insert({
        ...fields,
        id,
        tenant_id: tenantId,
        customer_id: customerId,
        ticket_id: ticketId ?? null,
        reference: Number(last?.n ?? 0) + 1,
      })
      await record(trx, ctx, actor, id, 'created')
    })
    ctx.session.flash('success', 'Intervention créée.')
    return redirect(ctx, id)
  }
  async show({ params, membership: actor, inertia }: HttpContext) {
    const tenantId = actor.tenantId
    const owner = actor.role === 'owner'
    const id = resourceId(params.id)
    const visit = await visible(db.connection(), actor)
      .where('id', id)
      .select(
        'id',
        'customer_id',
        'title',
        'reference',
        'description',
        'equipment_label',
        'address_snapshot',
        'planned_start',
        'planned_end',
        'actual_start',
        'actual_end',
        'status',
        'version',
        'published_at',
        ...(owner ? ['internal_notes', 'assignee_membership_id', 'ticket_id'] : [])
      )
      .first()
    if (!visit) fail(404, 'Intervention introuvable.')
    const customer = await db
      .from('customers')
      .where({ tenant_id: tenantId, id: visit.customer_id })
      .select('name', 'phone')
      .firstOrFail()
    const members = owner
      ? await db
          .from('memberships as m')
          .join('users as u', 'u.id', 'm.user_id')
          .where('m.tenant_id', tenantId)
          .where('m.status', 'active')
          .select('m.id', 'u.email')
      : []
    const history = owner
      ? await db
          .from('intervention_history')
          .where({ tenant_id: tenantId, intervention_id: id })
          .select('id', 'action', 'created_at', 'reason')
          .orderBy('created_at', 'desc')
          .limit(100)
      : []
    const report = await db
      .from('reports')
      .where({ tenant_id: tenantId, intervention_id: id })
      .select('id', 'version', 'correction_reason', 'current_published_version_id')
      .first()
    const versions = report ? await listVersions(db.connection(), tenantId, report.id) : []
    const current = report?.current_published_version_id
    const links = current
      ? await db
          .from('share_links')
          .where({ tenant_id: tenantId, report_version_id: current })
          .whereNull('revoked_at')
          .whereRaw('expires_at > clock_timestamp()')
          .select('id', 'expires_at')
          .orderBy('created_at', 'desc')
      : []
    const deliveries = current
      ? await db
          .from('report_deliveries')
          .where({ tenant_id: tenantId, report_version_id: current })
          .select('id', 'status', 'created_at')
          .orderBy('created_at', 'desc')
          .limit(10)
      : []
    const pending = versions.some((v) => v.status === 'generating')
    return inertia.render('field_service/interventions/show', {
      publication: report
        ? {
            id: report.id,
            version: report.version,
            versions,
            links,
            deliveries,
            current: report.current_published_version_id,
            correcting: !!report.correction_reason,
            pending,
            operationId: uuidv7(),
          }
        : null,
      visit,
      draft:
        (!visit.published_at || (owner && report?.correction_reason)) &&
        !pending &&
        ['in_progress', 'completed'].includes(visit.status)
          ? await draftFor(db.connection(), tenantId, id)
          : null,
      owner,
      tenantId,
      customer,
      members,
      history,
    })
  }
  async update(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    const {
      version,
      assigneeId,
      plannedStart,
      plannedEnd,
      actualStart,
      actualEnd,
      reason,
      ...fields
    } = await ctx.request.validateUsing(schedule)
    const conflict = await ownerTransaction(ctx, async (trx, actor) => {
      const scope = { tenant_id: actor.tenantId, id }
      const row: Visit | null = await trx.from('interventions').where(scope).forUpdate().first()
      if (!row) fail(404, 'Intervention introuvable.')
      if (await generating(trx, actor.tenantId, id)) fail(409, 'Publication en cours.')
      if (row.version !== version || row.published_at) fail(409, 'Version périmée ou déjà publiée.')
      const next = { version: version + 1, updated_at: new Date() }
      if (actualStart !== undefined || actualEnd !== undefined) {
        if (!['completed', 'in_progress'].includes(row.status))
          fail(409, 'Intervention non démarrée.')
        if (!reason?.trim()) fail(422, 'Motif obligatoire.')
        const start = actualStart === undefined ? row.actual_start : parseTime(actualStart)
        const end = actualEnd === undefined ? row.actual_end : parseTime(actualEnd)
        if (
          !start ||
          start > new Date() ||
          Boolean(end) !== (row.status === 'completed') ||
          (end && (end < start || end > new Date()))
        )
          fail(422, 'Horaires incohérents.')
        await trx
          .from('interventions')
          .where(scope)
          .update({ ...next, actual_start: start, actual_end: end })
        await record(trx, ctx, actor, id, 'corrected', reason)
        return false
      }
      const { values, conflict: overlap } = await plan(
        trx,
        actor,
        row,
        assigneeId === undefined ? row.assignee_membership_id : assigneeId,
        plannedStart === undefined ? row.planned_start : parseTime(plannedStart),
        plannedEnd === undefined ? row.planned_end : parseTime(plannedEnd)
      )
      await trx
        .from('interventions')
        .where(scope)
        .update({ ...fields, ...next, ...values })
      await record(trx, ctx, actor, id, values.status)
      return overlap
    })
    if (conflict)
      ctx.session.flash(
        'error',
        'Créneau enregistré. Une autre intervention chevauche cet horaire.'
      )
    else ctx.session.flash('success', 'Intervention enregistrée.')
    return redirect(ctx, id)
  }
  async status(ctx: HttpContext) {
    const id = resourceId(ctx.params.id)
    const { version, status, reason } = await ctx.request.validateUsing(changeStatus)
    const previousStatus = await memberTransaction(ctx, async (trx, actor) => {
      const row: Visit | null = await visible(trx, actor).where('id', id).forUpdate().first()
      if (!row || !(await new Bouncer(ctx.auth.getUserOrFail()).allows(execute, actor, row)))
        fail(404, 'Intervention introuvable.')
      if (await generating(trx, actor.tenantId, id)) fail(409, 'Publication en cours.')
      if (row.version !== version) fail(409, 'Version périmée.')
      if (row.ticket_id && row.status === 'completed') {
        const ticket = await trx
          .from('tickets')
          .where({ tenant_id: actor.tenantId, id: row.ticket_id })
          .firstOrFail()
        if (ticket.status === 'closed') fail(409, 'Rouvrez le ticket avant l’intervention.')
      }
      const fields = advance(actor, row, status, reason)
      await trx
        .from('interventions')
        .where({ tenant_id: actor.tenantId, id })
        .update({ ...fields, version: version + 1, updated_at: new Date() })
      await record(trx, ctx, actor, id, status, reason)
      return row.status
    })
    const labels = {
      in_progress:
        previousStatus === 'completed' ? 'Intervention rouverte.' : 'Intervention démarrée.',
      completed: 'Intervention terminée.',
      cancelled: 'Intervention annulée.',
    }
    ctx.session.flash('success', labels[status])
    return redirect(ctx, id)
  }
}
