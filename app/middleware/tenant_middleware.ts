import { entitlement } from '../core/entitlements/access.js'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import db from '@adonisjs/lucid/services/db'
import { fail, resolveMember, resourceId, type Membership } from '../core/tenancy/access.js'

declare module '@adonisjs/core/http' {
  interface HttpContext {
    membership: Membership & { tenantName: string }
  }
}

function hasTenantField(...pending: unknown[]) {
  while (pending.length) {
    const value = pending.pop()
    if (!value || typeof value !== 'object') continue
    for (const [key, child] of Object.entries(value)) {
      if (key === 'tenantId' || key === 'tenant_id') return true
      if (child && typeof child === 'object') pending.push(child)
    }
  }
  return false
}

export default class TenantMiddleware {
  async handle(ctx: HttpContext, next: NextFn, options: { owner?: boolean } = {}) {
    const id = resourceId(ctx.params.tenantId)
    ctx.membership = await resolveMember(
      db.connection(),
      ctx.auth.getUserOrFail(),
      id,
      options.owner
    )
    const access = await entitlement(db.connection(), id)
    if (access.state === 'expired') fail(403, 'Accès à cet espace expiré.')
    const { request } = ctx
    const header = request.headers()['x-tenant-id']
    if ((header !== undefined && header !== id) || hasTenantField(request.body(), request.qs()))
      fail(422, 'Espace incohérent.')
    return next()
  }
}
