import db from '@adonisjs/lucid/services/db'
import type { Membership } from '../../core/tenancy/access.js'
import { fail, resourceId } from '../../core/tenancy/access.js'

// Exemple du starter, sans route publique. Le contexte vient du middleware tenant.
export async function invitationStatus(actor: Membership, id: string) {
  if (actor.role !== 'owner') fail(403, 'Accès réservé au propriétaire.')
  const row = await db
    .from('invitations')
    .where({ tenant_id: actor.tenantId, id: resourceId(id) })
    .select('status', 'expires_at')
    .first()
  if (!row) fail(404, 'Invitation introuvable.')
  return row
}
