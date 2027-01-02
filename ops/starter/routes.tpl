import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

export function registerProductRoutes() {
  router
    .get('/app/:tenantId/dashboard', ({ membership, inertia }) =>
      inertia.render('workspace', {
        tenant: { id: membership.tenantId, name: membership.tenantName },
        role: membership.role,
      })
    )
    .use([middleware.auth(), middleware.verified(), middleware.tenant({})])
    .as('tenancy.dashboard')
}
