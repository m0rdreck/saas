import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { uuidv7 } from 'uuidv7'
import { filters, createCustomer, editCustomer, changeArchive } from '#validators/customers'
import { audit, fail, resourceId } from '../core/tenancy/access.js'
import { ownerTransaction } from '../core/tenancy/team.js'

const summary = ['id', 'name', 'type', 'city', 'email', 'phone']
export default class CustomersController {
  async index({ membership: { tenantId }, request, inertia }: HttpContext) {
    const qs = request.qs()
    if (Object.keys(qs).some((k) => !['page', 'limit', 'q', 'archived'].includes(k)))
      fail(422, 'Filtre inconnu.')
    const { q, page = 1, limit = 25, archived = '0' } = await filters.validate(qs)
    const query = db
      .from('customers')
      .where('tenant_id', tenantId)
      .select(...summary)
    if (archived === '1') query.whereNotNull('archived_at')
    else query.whereNull('archived_at')
    if (q)
      query.whereRaw(
        "strpos(lower(concat_ws(' ', normalized_name, email, phone, city)), lower(?::text)) > 0",
        [q]
      )
    const rows = await query.orderBy('updated_at', 'desc').orderBy('id').paginate(page, limit)
    return inertia.render('field_service/customers/index', {
      tenantId,
      items: rows.all(),
      q: q ?? '',
      page,
      limit,
      archived,
      total: rows.total,
    })
  }
  async show({ membership: { tenantId }, params, inertia }: HttpContext) {
    const customer = await db
      .from('customers')
      .where({ tenant_id: tenantId, id: resourceId(params.id) })
      .select(...summary, 'address', 'internal_notes', 'version', 'archived_at')
      .first()
    if (!customer) fail(404, 'Client introuvable.')
    const tickets = await db
      .from('tickets')
      .where({ tenant_id: tenantId, customer_id: customer.id })
      .select('id', 'subject', 'reference')
      .orderBy('updated_at', 'desc')
      .orderBy('id')
      .limit(10)
    return inertia.render('field_service/customers/show', {
      tenantId,
      customer,
      tickets,
      operationId: uuidv7(),
    })
  }
  async store(ctx: HttpContext) {
    const fields = await ctx.request.validateUsing(createCustomer)
    const id = uuidv7()
    await ownerTransaction(ctx, async (trx, actor) => {
      await trx.table('customers').insert({
        ...fields,
        id,
        tenant_id: actor.tenantId,
        normalized_name: fields.name.toLowerCase(),
      })
      await audit(trx, actor, ctx, 'customer.created', id)
    })
    ctx.session.flash('success', 'Client créé.')
    return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/customers/' + id)
  }
  async update(ctx: HttpContext) {
    const { version, ...fields } = await ctx.request.validateUsing(editCustomer)
    return this.change(ctx, version, 'updated', {
      ...fields,
      normalized_name: fields.name.toLowerCase(),
    })
  }
  async archive(ctx: HttpContext) {
    const { version } = await ctx.request.validateUsing(changeArchive)
    return this.change(ctx, version, 'archived', { archived_at: new Date() })
  }
  async restore(ctx: HttpContext) {
    const { version } = await ctx.request.validateUsing(changeArchive)
    return this.change(ctx, version, 'restored', { archived_at: null })
  }
  private async change(
    ctx: HttpContext,
    version: number,
    action: 'archived' | 'restored' | 'updated',
    fields: Record<string, unknown>
  ) {
    const id = resourceId(ctx.params.id)
    await ownerTransaction(ctx, async (trx, actor) => {
      const scope = { tenant_id: actor.tenantId, id }
      const row = await trx
        .from('customers')
        .where(scope)
        .select('version', 'archived_at')
        .forUpdate()
        .first()
      if (!row) fail(404, 'Client introuvable.')
      if (row.version !== version || Boolean(row.archived_at) !== (action === 'restored'))
        fail(409, 'Fiche modifiée ou archivée. Rechargez la page.')
      await trx
        .from('customers')
        .where(scope)
        .update({ ...fields, version: version + 1, updated_at: new Date() })
      await audit(trx, actor, ctx, 'customer.' + action, id)
    })
    const messages = {
      updated: 'Client mis à jour.',
      archived: 'Client archivé.',
      restored: 'Client restauré.',
    }
    ctx.session.flash('success', messages[action])
    return ctx.response.redirect('/app/' + ctx.membership.tenantId + '/customers/' + id)
  }
}
