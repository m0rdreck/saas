import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'

export function registerFieldServiceRoutes() {
  const shares = controllers.Shares
  router.get('/share', [shares, 'landing'])
  router
    .post('/share/exchange', [shares, 'exchange'])
    .use(middleware.identity({ action: 'share-exchange', fields: ['token'] }))
  router.get('/share/report', [shares, 'report'])
  router.get('/share/pdf', [shares, 'pdf'])
  const reports = controllers.Reports
  const visits = controllers.Interventions
  router
    .group(() => {
      router.get('/dashboard', [controllers.Planning, 'dashboard']).as('tenancy.dashboard')
      router.get('/interventions', [controllers.Planning, 'index']).as('interventions.index')
      router.post('/reports/:id/deliveries', [shares, 'send'])
      router.post('/reports/:id/shares', [shares, 'store'])
      router.delete('/shares/:id', [shares, 'revoke'])
      router.post('/reports/:id/publish', [controllers.Publications, 'store'])
      router.get('/reports/:id/versions', [controllers.Publications, 'index'])
      router.get('/reports/:id/versions/:versionId/pdf', [controllers.Publications, 'download'])
      router.put('/interventions/:id/report', [reports, 'update'])
      router.post('/interventions/:id/photos', [reports, 'upload'])
      router.get('/interventions/:id/photos/:photoId', [reports, 'photo'])
      router.delete('/interventions/:id/photos/:photoId', [reports, 'remove'])
      router.get('/interventions/:id', [visits, 'show'])
      router.patch('/interventions/:id/status', [visits, 'status'])
    })
    .prefix('/app/:tenantId')
    .use([middleware.auth(), middleware.verified(), middleware.tenant({})])
  const customers = controllers.Customers
  const tickets = controllers.Tickets
  router
    .group(() => {
      router.post('/reports/:id/corrections', [controllers.Publications, 'correct'])
      router.post('/interventions', [visits, 'store'])
      router.patch('/interventions/:id', [visits, 'update'])
      router.get('/tickets', [tickets, 'index'])
      router.post('/tickets', [tickets, 'store'])
      router.get('/tickets/:id', [tickets, 'show'])
      router.patch('/tickets/:id', [tickets, 'update'])
      router.patch('/tickets/:id/status', [tickets, 'status'])
      router.get('/customers', [customers, 'index'])
      router.post('/customers', [customers, 'store'])
      router.get('/customers/:id', [customers, 'show'])
      router.patch('/customers/:id', [customers, 'update'])
      router.post('/customers/:id/archive', [customers, 'archive'])
      router.post('/customers/:id/restore', [customers, 'restore'])
    })
    .prefix('/app/:tenantId')
    .use([middleware.auth(), middleware.verified(), middleware.tenant({ owner: true })])
}
