import { Bouncer } from '@adonisjs/bouncer'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import type { QueryClientContract } from '@adonisjs/lucid/types/database'
import type User from '#models/user'
import { uuidv7 } from 'uuidv7'

export type Membership = {
  id: string
  tenantId: string
  userId: string
  role: 'owner' | 'technician'
}
export function fail(status: number, message: string): never {
  throw new Exception(message, { status, code: 'E_WORKSPACE' })
}
export function resourceId(value: unknown) {
  if (typeof value !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value))
    fail(404, 'Ressource introuvable.')
  return value.toLowerCase()
}

export const manageTeam = Bouncer.ability(
  (user: User, member: Membership) => user.id === member.userId && member.role === 'owner'
)
export async function resolveMember(
  db: QueryClientContract,
  user: User,
  tenantId: string,
  owner = false
) {
  const member: (Membership & { tenantName: string }) | null = await db
    .from('memberships as m')
    .join('tenants as t', 't.id', 'm.tenant_id')
    .where('m.tenant_id', tenantId)
    .where('m.user_id', user.id)
    .where('m.status', 'active')
    .where('t.status', 'active')
    .select(
      'm.id',
      'm.role',
      't.name as tenantName',
      'm.user_id as userId',
      'm.tenant_id as tenantId'
    )
    .first()
  if (!member) fail(404, 'Espace introuvable.')
  if (owner && !(await new Bouncer(user).allows(manageTeam, member)))
    fail(403, 'Accès réservé au propriétaire.')
  return member
}

export function audit(
  db: QueryClientContract,
  actor: Membership,
  ctx: HttpContext,
  action: string,
  subjectId: string
) {
  return db.table('audit_events').insert({
    id: uuidv7(),
    tenant_id: actor.tenantId,
    actor_membership_id: actor.id,
    request_id: ctx.request.id() ?? uuidv7(),
    action,
    resource_type: action.split('.')[0],
    resource_id: subjectId,
    outcome: 'success',
  })
}
