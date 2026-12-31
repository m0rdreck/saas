import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'

export function registerCoreRoutes() {
  const team = controllers.Tenancy
  const fields = (action: string, ...allowed: string[]) =>
    middleware.identity({ action, fields: allowed })
  router
    .group(() => {
      router.get('/app', [team, 'index']).as('dashboard')
      router.post('/app/tenants', [team, 'store']).use(fields('create-tenant', 'name'))
      router
        .post('/app/tenants/:tenantId/select', [team, 'select'])
        .use([middleware.tenant({}), fields('select')])
      router.on('/invitations/accept').renderInertia('accept', {}).as('invite.form')
      router
        .post('/invitations/accept', [team, 'accept'])
        .use(fields('accept', 'tenantId', 'token'))
      router.get('/app/:tenantId/dashboard', [team, 'dashboard']).use(middleware.tenant({}))
      router
        .group(() => {
          router.get('/members', [team, 'members'])
          router.get('/invitations', [team, 'members']).as('team.invitations')
          router.post('/invitations', [team, 'invite']).use(fields('invite', 'email'))
          router.post('/invitations/:id/resend', [team, 'resend']).use(fields('resend-invite'))
          router.post('/invitations/:id/revoke', [team, 'revoke']).use(fields('revoke'))
          router
            .post('/members/:id/transfer', [team, 'transfer'])
            .use(fields('transfer', 'password'))
          router.post('/members/:id/disable', [team, 'disable']).use(fields('disable'))
        })
        .prefix('/app/:tenantId')
        .use(middleware.tenant({ owner: true }))
    })
    .use([middleware.auth(), middleware.verified()])
}
