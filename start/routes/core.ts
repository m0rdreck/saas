import db from '@adonisjs/lucid/services/db'
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'

export function registerCoreRoutes() {
  router.post('/webhooks/stripe', [controllers.Billing, 'webhook'])
  router
    .get('/health', async ({ response }) => {
      response.header('Cache-Control', 'no-store')
      try {
        await db.rawQuery('SELECT 1')
        return { ok: true }
      } catch {
        return response.status(503).send({ ok: false })
      }
    })
    .as('health')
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
      router
        .group(() => {
          router
            .post('/billing/checkout', [controllers.Billing, 'checkout'])
            .use(fields('checkout'))
          router.post('/billing/portal', [controllers.Billing, 'portal']).use(fields('portal'))
          router.post('/exports', [controllers.Settings, 'requestExport']).use(fields('export'))
          router
            .post('/erasure', [controllers.Settings, 'requestErasure'])
            .use(fields('erasure', 'confirmed'))
          router.get('/settings', [controllers.Settings, 'show'])
          router.get('/settings/logo', [controllers.Settings, 'logo'])
          router.patch('/settings', [controllers.Settings, 'update'])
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
