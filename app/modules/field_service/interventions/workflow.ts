import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import type {
  QueryClientContract,
  TransactionClientContract as Tx,
} from '@adonisjs/lucid/types/database'
import { uuidv7 } from 'uuidv7'
import { Bouncer } from '@adonisjs/bouncer'
import type User from '#models/user'
import { audit, fail, type Membership } from '../../../core/tenancy/access.js'

export type Visit = {
  id: string
  customer_id: string
  ticket_id: string | null
  assignee_membership_id: string | null
  status: string
  version: number
  planned_start: Date | null
  planned_end: Date | null
  actual_start: Date | null
  actual_end: Date | null
  published_at: Date | null
}
export function visible(db: QueryClientContract, actor: Membership) {
  const query = db.from('interventions').where('tenant_id', actor.tenantId)
  if (actor.role !== 'owner')
    query
      .where('assignee_membership_id', actor.id)
      .whereIn('status', ['planned', 'in_progress', 'completed'])
  return query
}
export const execute = Bouncer.ability(
  (user: User, actor: Membership, row: Visit) =>
    user.id === actor.userId && (actor.role === 'owner' || row.assignee_membership_id === actor.id)
)
export function parseTime(value: string | null | undefined) {
  if (!value) return null
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) {
    const local = DateTime.fromISO(value, { zone: 'Europe/Paris' })
    if (
      !local.isValid ||
      local.toFormat("yyyy-MM-dd'T'HH:mm") !== value ||
      local.getPossibleOffsets().length !== 1
    )
      fail(422, 'Heure locale ambiguë ou inexistante.')
    return local.toJSDate()
  }
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(value))
    fail(422, 'Date avec fuseau horaire requise.')
  const time = DateTime.fromISO(value, { setZone: true })
  if (!time.isValid) fail(422, 'Date invalide.')
  return time.toJSDate()
}
export async function plan(
  trx: Tx,
  actor: Membership,
  row: Visit,
  assignee: string | null,
  start: Date | null,
  end: Date | null
) {
  if (!['draft', 'planned'].includes(row.status))
    fail(409, 'Modification impossible dans cet état.')
  if ((start && !assignee) || (end && (!start || end <= start)))
    fail(422, 'Vérifiez le créneau et l’intervenant.')
  if (assignee) {
    const member = await trx
      .from('memberships')
      .where({ tenant_id: actor.tenantId, id: assignee })
      .first()
    if (!member) fail(404, 'Membre introuvable.')
    if (member.status !== 'active') fail(422, 'Membre désactivé.')
  }
  const conflict =
    start &&
    (await trx
      .from('interventions')
      .where({ tenant_id: actor.tenantId, assignee_membership_id: assignee })
      .whereNot('id', row.id)
      .whereIn('status', ['planned', 'in_progress'])
      .whereRaw(
        '(planned_start,coalesce(planned_end,planned_start)) overlaps (?::timestamptz,?::timestamptz)',
        [start, end ?? start]
      )
      .first())
  return {
    conflict: !!conflict,
    values: {
      planned_start: start,
      planned_end: end,
      assignee_membership_id: assignee,
      status: start ? 'planned' : 'draft',
    },
  }
}
export function advance(actor: Membership, row: Visit, status: string, reason?: string | null) {
  const owner = actor.role === 'owner'
  if (row.published_at) fail(409, 'Rapport déjà publié.')
  if (status === 'cancelled' || (row.status === 'completed' && status === 'in_progress')) {
    if (!owner) fail(403, 'Action réservée au propriétaire.')
    if (status === 'cancelled' && !['draft', 'planned'].includes(row.status))
      fail(409, 'Intervention déjà commencée.')
    if (!reason?.trim()) fail(422, 'Motif obligatoire.')
    return status === 'cancelled'
      ? { status, close_reason: reason }
      : { status, actual_end: null, close_reason: null }
  }
  if (row.status === 'planned' && status === 'in_progress')
    return { status, actual_start: new Date() }
  if (row.status === 'in_progress' && status === 'completed') {
    if (actor.id !== row.assignee_membership_id && !reason?.trim())
      fail(422, 'Motif de clôture exceptionnelle obligatoire.')
    const end = new Date()
    if (!row.actual_start || row.actual_start > end) fail(409, 'Horaire de début incohérent.')
    return { status, actual_end: end, close_reason: reason ?? null }
  }
  fail(409, 'Transition impossible.')
}
export async function record(
  trx: Tx,
  ctx: HttpContext,
  actor: Membership,
  id: string,
  action: string,
  reason?: string | null
) {
  const details = await trx
    .from('interventions')
    .where({ tenant_id: actor.tenantId, id })
    .select(
      'version',
      'status',
      'assignee_membership_id',
      'planned_start',
      'planned_end',
      'actual_start',
      'actual_end'
    )
    .firstOrFail()
  await trx.table('intervention_history').insert({
    id: uuidv7(),
    tenant_id: actor.tenantId,
    intervention_id: id,
    membership_id: actor.id,
    action,
    reason: reason ?? null,
    details,
  })
  await audit(trx, actor, ctx, 'intervention.' + action, id)
}
