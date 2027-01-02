import type { HttpContext } from '@adonisjs/core/http'
export function formPage(ctx: HttpContext) {
  if (!ctx.membership) return '/app'
  const root = '/app/' + ctx.membership.tenantId
  const path = ctx.route?.pattern
  if (path?.startsWith('/app/:tenantId/reports/')) {
    const visit = ctx.request.input('interventionId')
    return (
      root +
      '/interventions' +
      (typeof visit === 'string' && /^[a-f0-9-]{36}$/i.test(visit) ? '/' + visit : '')
    )
  }
  if (path?.startsWith('/app/:tenantId/billing/')) return root + '/dashboard'
  if (
    ['/app/:tenantId/settings', '/app/:tenantId/exports', '/app/:tenantId/erasure'].includes(
      path ?? ''
    )
  )
    return root + '/settings'
  if (
    path?.startsWith('/app/:tenantId/interventions') ||
    path?.startsWith('/app/:tenantId/tickets')
  ) {
    const section = path.split('/')[3]
    const id = ctx.params.id
    const customer = ctx.request.input('customerId')
    if (!id && typeof customer === 'string' && /^[a-f0-9-]{36}$/i.test(customer))
      return root + '/customers/' + customer
    return (
      root + '/' + section + (typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id) ? '/' + id : '')
    )
  }
  if (path?.startsWith('/app/:tenantId/customers')) {
    const id = ctx.params.id
    return (
      root + '/customers' + (typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id) ? '/' + id : '')
    )
  }
  return root + '/members'
}
