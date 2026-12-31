import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import db from '@adonisjs/lucid/services/db'
import { fail, resolveMember, resourceId, type Membership } from '../core/tenancy/access.js'

declare module '@adonisjs/core/http' {
  interface HttpContext {
    membership: Membership
  }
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
    const { request } = ctx
    if (request.header('x-tenant-id') && request.header('x-tenant-id') !== id)
      fail(422, 'Espace incohérent.')
    return next()
  }
}
