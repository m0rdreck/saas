import { createHash } from 'node:crypto'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { uuidv7 } from 'uuidv7'
import { DateTime } from 'luxon'
import { newTicket, editTicket, transition, ticketFilters } from '#validators/tickets'
import { fail, resourceId } from '../core/tenancy/access.js'
import { ownerTransaction } from '../core/tenancy/team.js'
import {
  move,
  record,
  transitions,
  type TicketState,
} from '../modules/field_service/tickets/workflow.js'

const summary = ['id', 'reference', 'subject', 'priority', 'status', 'created_at']
function redirect(ctx: HttpContext, id: string) {
  return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/tickets/' + id)
}
export default class TicketsController {
  async index({ membership: { tenantId }, request, inertia }: HttpContext) {
    const qs = request.qs()
    if (
      Object.keys(qs).some((k) => !['page', 'customerId', 'status', 'priority', 'date'].includes(k))
    )
      fail(422, 'Filtre inconnu.')
    const {
      customerId,
      status,
      priority,
      date,
      page = 1,
    } = await ticketFilters.validate(
      Object.fromEntries(Object.entries(qs).filter(([, v]) => v !== ''))
    )
    const query = db
      .from('tickets')
      .where('tenant_id', tenantId)
      .select(...summary)
    if (customerId) query.where('customer_id', customerId)
    if (status) query.where('status', status)
    if (priority) query.where('priority', priority)
    if (date) {
      const day = DateTime.fromFormat(date, 'yyyy-MM-dd', { zone: 'Europe/Paris' })
      if (!day.isValid) fail(422, 'Date invalide.')
      query
        .where('created_at', '>=', day.toJSDate())
        .where('created_at', '<', day.plus({ days: 1 }).toJSDate())
    }
    const rows = await query.orderBy('updated_at', 'desc').orderBy('id').paginate(page, 25)
    return inertia.render('field_service/tickets/index', {
      tenantId,
      items: rows.all(),
      total: rows.total,
      filters: { customerId, status, priority, date, page },
    })
  }
  async show({ membership: { tenantId }, params, inertia }: HttpContext) {
    const id = resourceId(params.id)
    const ticket = await db
      .from('tickets')
      .where({ tenant_id: tenantId, id })
      .select(...summary, 'customer_id', 'description', 'version', 'waiting_reason', 'resolution')
      .first()
    if (!ticket) fail(404, 'Ticket introuvable.')
    const history = await db
      .from('ticket_history')
      .where({ tenant_id: tenantId, ticket_id: id })
      .select('id', 'action', 'created_at', 'reason')
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(100)
    return inertia.render('field_service/tickets/show', {
      tenantId,
      ticket,
      history,
      choices: transitions[ticket.status],
    })
  }
  async store(ctx: HttpContext) {
    const { customerId, operationId, ...fields } = await ctx.request.validateUsing(newTicket)
    const id = await ownerTransaction(ctx, async (trx, actor) => {
      const tenantId = actor.tenantId
      const fingerprint = operationId
        ? createHash('sha256')
            .update(
              JSON.stringify([customerId, fields.subject, fields.description, fields.priority])
            )
            .digest('hex')
        : null
      if (operationId) {
        const previous = await trx
          .from('tickets')
          .where({ tenant_id: tenantId, operation_id: operationId })
          .first()
        if (previous) {
          if (previous.operation_hash !== fingerprint) fail(409, 'Opération déjà utilisée.')
          return previous.id
        }
      }
      const customer = await trx
        .from('customers')
        .where({ tenant_id: tenantId, id: customerId })
        .first()
      if (!customer) fail(404, 'Client introuvable.')
      if (customer.archived_at) fail(422, 'Client archivé.')
      const last = await trx
        .from('tickets')
        .where({ tenant_id: tenantId })
        .max('reference as n')
        .first()
      const ticketId = uuidv7()
      await trx.table('tickets').insert({
        ...fields,
        id: ticketId,
        tenant_id: tenantId,
        customer_id: customerId,
        reference: Number(last?.n ?? 0) + 1,
        operation_id: operationId ?? null,
        operation_hash: fingerprint,
      })
      await record(trx, actor, ctx, ticketId, 'created')
      return ticketId
    })
    ctx.session.flash('success', 'Ticket créé.')
    return redirect(ctx, id)
  }
  async update(ctx: HttpContext) {
    if (ctx.request.input('status') !== undefined) fail(422, 'Utilisez le changement d’état.')
    const { version, ...fields } = await ctx.request.validateUsing(editTicket)
    return this.change(ctx, version, fields)
  }
  async status(ctx: HttpContext) {
    const { version, ...fields } = await ctx.request.validateUsing(transition)
    return this.change(ctx, version, fields)
  }
  private async change(
    ctx: HttpContext,
    version: number,
    fields:
      | { status: TicketState; reason?: string | null }
      | { subject: string; description: string; priority: string }
  ) {
    const id = resourceId(ctx.params.id)
    await ownerTransaction(ctx, async (trx, actor) => {
      const scope = { tenant_id: actor.tenantId, id }
      const ticket = await trx.from('tickets').where(scope).forUpdate().first()
      if (!ticket) fail(404, 'Ticket introuvable.')
      if (ticket.version !== version) fail(409, 'Ticket modifié. Rechargez la page.')
      if (!('status' in fields) && ['resolved', 'closed'].includes(ticket.status))
        fail(409, 'Rouvrez ce ticket avant modification.')
      const values = 'status' in fields ? move(ticket.status, fields.status, fields.reason) : fields
      if ('status' in fields && fields.status === 'closed') {
        const active = await trx
          .from('interventions')
          .where({ tenant_id: actor.tenantId, ticket_id: id })
          .whereIn('status', ['draft', 'planned', 'in_progress'])
          .first()
        if (active) fail(409, 'Une intervention reste active.')
      }
      await trx
        .from('tickets')
        .where(scope)
        .update({ ...values, version: version + 1, updated_at: new Date() })
      await record(
        trx,
        actor,
        ctx,
        id,
        'status' in fields ? fields.status : 'updated',
        'status' in fields ? fields.reason : undefined
      )
    })
    ctx.session.flash(
      'success',
      'status' in fields ? 'État du ticket mis à jour.' : 'Ticket mis à jour.'
    )
    return redirect(ctx, id)
  }
}
