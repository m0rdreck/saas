/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'home': {
    methods: ["GET","HEAD"],
    pattern: '/',
    tokens: [[0,"/"]],
    types: placeholder as Registry['home']['types'],
  },
  'new_account.create': {
    methods: ["GET","HEAD"],
    pattern: '/register',
    tokens: [[0,"register"]],
    types: placeholder as Registry['new_account.create']['types'],
  },
  'new_account.store': {
    methods: ["POST"],
    pattern: '/register',
    tokens: [[0,"register"]],
    types: placeholder as Registry['new_account.store']['types'],
  },
  'signup': {
    methods: ["GET","HEAD"],
    pattern: '/signup',
    tokens: [[0,"signup"]],
    types: placeholder as Registry['signup']['types'],
  },
  'signup.store': {
    methods: ["POST"],
    pattern: '/signup',
    tokens: [[0,"signup"]],
    types: placeholder as Registry['signup.store']['types'],
  },
  'session.create': {
    methods: ["GET","HEAD"],
    pattern: '/login',
    tokens: [[0,"login"]],
    types: placeholder as Registry['session.create']['types'],
  },
  'session.store': {
    methods: ["POST"],
    pattern: '/login',
    tokens: [[0,"login"]],
    types: placeholder as Registry['session.store']['types'],
  },
  'forgot': {
    methods: ["GET","HEAD"],
    pattern: '/forgot-password',
    tokens: [[0,"forgot-password"]],
    types: placeholder as Registry['forgot']['types'],
  },
  'identity.forgot': {
    methods: ["POST"],
    pattern: '/forgot-password',
    tokens: [[0,"forgot-password"]],
    types: placeholder as Registry['identity.forgot']['types'],
  },
  'reset': {
    methods: ["GET","HEAD"],
    pattern: '/reset-password',
    tokens: [[0,"reset-password"]],
    types: placeholder as Registry['reset']['types'],
  },
  'identity.reset': {
    methods: ["POST"],
    pattern: '/reset-password',
    tokens: [[0,"reset-password"]],
    types: placeholder as Registry['identity.reset']['types'],
  },
  'verify': {
    methods: ["GET","HEAD"],
    pattern: '/verify-email',
    tokens: [[0,"verify-email"]],
    types: placeholder as Registry['verify']['types'],
  },
  'identity.verify': {
    methods: ["POST"],
    pattern: '/verify-email',
    tokens: [[0,"verify-email"]],
    types: placeholder as Registry['identity.verify']['types'],
  },
  'identity.resend': {
    methods: ["POST"],
    pattern: '/verify-email/resend',
    tokens: [[0,"verify-email"],[0,"resend"]],
    types: placeholder as Registry['identity.resend']['types'],
  },
  'session.destroy': {
    methods: ["POST"],
    pattern: '/logout',
    tokens: [[0,"logout"]],
    types: placeholder as Registry['session.destroy']['types'],
  },
  'billing.webhook': {
    methods: ["POST"],
    pattern: '/webhooks/stripe',
    tokens: [[0,"webhooks"],[0,"stripe"]],
    types: placeholder as Registry['billing.webhook']['types'],
  },
  'health': {
    methods: ["GET","HEAD"],
    pattern: '/health',
    tokens: [[0,"health"]],
    types: placeholder as Registry['health']['types'],
  },
  'dashboard': {
    methods: ["GET","HEAD"],
    pattern: '/app',
    tokens: [[0,"app"]],
    types: placeholder as Registry['dashboard']['types'],
  },
  'tenancy.store': {
    methods: ["POST"],
    pattern: '/app/tenants',
    tokens: [[0,"app"],[0,"tenants"]],
    types: placeholder as Registry['tenancy.store']['types'],
  },
  'tenancy.select': {
    methods: ["POST"],
    pattern: '/app/tenants/:tenantId/select',
    tokens: [[0,"app"],[0,"tenants"],[1,"tenantId"],[0,"select"]],
    types: placeholder as Registry['tenancy.select']['types'],
  },
  'invite.form': {
    methods: ["GET","HEAD"],
    pattern: '/invitations/accept',
    tokens: [[0,"invitations"],[0,"accept"]],
    types: placeholder as Registry['invite.form']['types'],
  },
  'tenancy.accept': {
    methods: ["POST"],
    pattern: '/invitations/accept',
    tokens: [[0,"invitations"],[0,"accept"]],
    types: placeholder as Registry['tenancy.accept']['types'],
  },
  'billing.checkout': {
    methods: ["POST"],
    pattern: '/app/:tenantId/billing/checkout',
    tokens: [[0,"app"],[1,"tenantId"],[0,"billing"],[0,"checkout"]],
    types: placeholder as Registry['billing.checkout']['types'],
  },
  'billing.portal': {
    methods: ["POST"],
    pattern: '/app/:tenantId/billing/portal',
    tokens: [[0,"app"],[1,"tenantId"],[0,"billing"],[0,"portal"]],
    types: placeholder as Registry['billing.portal']['types'],
  },
  'settings.request_export': {
    methods: ["POST"],
    pattern: '/app/:tenantId/exports',
    tokens: [[0,"app"],[1,"tenantId"],[0,"exports"]],
    types: placeholder as Registry['settings.request_export']['types'],
  },
  'settings.request_erasure': {
    methods: ["POST"],
    pattern: '/app/:tenantId/erasure',
    tokens: [[0,"app"],[1,"tenantId"],[0,"erasure"]],
    types: placeholder as Registry['settings.request_erasure']['types'],
  },
  'settings.show': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/settings',
    tokens: [[0,"app"],[1,"tenantId"],[0,"settings"]],
    types: placeholder as Registry['settings.show']['types'],
  },
  'settings.logo': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/settings/logo',
    tokens: [[0,"app"],[1,"tenantId"],[0,"settings"],[0,"logo"]],
    types: placeholder as Registry['settings.logo']['types'],
  },
  'settings.update': {
    methods: ["PATCH"],
    pattern: '/app/:tenantId/settings',
    tokens: [[0,"app"],[1,"tenantId"],[0,"settings"]],
    types: placeholder as Registry['settings.update']['types'],
  },
  'tenancy.members': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/members',
    tokens: [[0,"app"],[1,"tenantId"],[0,"members"]],
    types: placeholder as Registry['tenancy.members']['types'],
  },
  'team.invitations': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/invitations',
    tokens: [[0,"app"],[1,"tenantId"],[0,"invitations"]],
    types: placeholder as Registry['team.invitations']['types'],
  },
  'tenancy.invite': {
    methods: ["POST"],
    pattern: '/app/:tenantId/invitations',
    tokens: [[0,"app"],[1,"tenantId"],[0,"invitations"]],
    types: placeholder as Registry['tenancy.invite']['types'],
  },
  'tenancy.resend': {
    methods: ["POST"],
    pattern: '/app/:tenantId/invitations/:id/resend',
    tokens: [[0,"app"],[1,"tenantId"],[0,"invitations"],[1,"id"],[0,"resend"]],
    types: placeholder as Registry['tenancy.resend']['types'],
  },
  'tenancy.revoke': {
    methods: ["POST"],
    pattern: '/app/:tenantId/invitations/:id/revoke',
    tokens: [[0,"app"],[1,"tenantId"],[0,"invitations"],[1,"id"],[0,"revoke"]],
    types: placeholder as Registry['tenancy.revoke']['types'],
  },
  'tenancy.transfer': {
    methods: ["POST"],
    pattern: '/app/:tenantId/members/:id/transfer',
    tokens: [[0,"app"],[1,"tenantId"],[0,"members"],[1,"id"],[0,"transfer"]],
    types: placeholder as Registry['tenancy.transfer']['types'],
  },
  'tenancy.disable': {
    methods: ["POST"],
    pattern: '/app/:tenantId/members/:id/disable',
    tokens: [[0,"app"],[1,"tenantId"],[0,"members"],[1,"id"],[0,"disable"]],
    types: placeholder as Registry['tenancy.disable']['types'],
  },
  'shares.landing': {
    methods: ["GET","HEAD"],
    pattern: '/share',
    tokens: [[0,"share"]],
    types: placeholder as Registry['shares.landing']['types'],
  },
  'shares.exchange': {
    methods: ["POST"],
    pattern: '/share/exchange',
    tokens: [[0,"share"],[0,"exchange"]],
    types: placeholder as Registry['shares.exchange']['types'],
  },
  'shares.report': {
    methods: ["GET","HEAD"],
    pattern: '/share/report',
    tokens: [[0,"share"],[0,"report"]],
    types: placeholder as Registry['shares.report']['types'],
  },
  'shares.pdf': {
    methods: ["GET","HEAD"],
    pattern: '/share/pdf',
    tokens: [[0,"share"],[0,"pdf"]],
    types: placeholder as Registry['shares.pdf']['types'],
  },
  'tenancy.dashboard': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/dashboard',
    tokens: [[0,"app"],[1,"tenantId"],[0,"dashboard"]],
    types: placeholder as Registry['tenancy.dashboard']['types'],
  },
  'interventions.index': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/interventions',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"]],
    types: placeholder as Registry['interventions.index']['types'],
  },
  'shares.send': {
    methods: ["POST"],
    pattern: '/app/:tenantId/reports/:id/deliveries',
    tokens: [[0,"app"],[1,"tenantId"],[0,"reports"],[1,"id"],[0,"deliveries"]],
    types: placeholder as Registry['shares.send']['types'],
  },
  'shares.store': {
    methods: ["POST"],
    pattern: '/app/:tenantId/reports/:id/shares',
    tokens: [[0,"app"],[1,"tenantId"],[0,"reports"],[1,"id"],[0,"shares"]],
    types: placeholder as Registry['shares.store']['types'],
  },
  'shares.revoke': {
    methods: ["DELETE"],
    pattern: '/app/:tenantId/shares/:id',
    tokens: [[0,"app"],[1,"tenantId"],[0,"shares"],[1,"id"]],
    types: placeholder as Registry['shares.revoke']['types'],
  },
  'publications.store': {
    methods: ["POST"],
    pattern: '/app/:tenantId/reports/:id/publish',
    tokens: [[0,"app"],[1,"tenantId"],[0,"reports"],[1,"id"],[0,"publish"]],
    types: placeholder as Registry['publications.store']['types'],
  },
  'publications.index': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/reports/:id/versions',
    tokens: [[0,"app"],[1,"tenantId"],[0,"reports"],[1,"id"],[0,"versions"]],
    types: placeholder as Registry['publications.index']['types'],
  },
  'publications.download': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/reports/:id/versions/:versionId/pdf',
    tokens: [[0,"app"],[1,"tenantId"],[0,"reports"],[1,"id"],[0,"versions"],[1,"versionId"],[0,"pdf"]],
    types: placeholder as Registry['publications.download']['types'],
  },
  'reports.update': {
    methods: ["PUT"],
    pattern: '/app/:tenantId/interventions/:id/report',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"],[1,"id"],[0,"report"]],
    types: placeholder as Registry['reports.update']['types'],
  },
  'reports.upload': {
    methods: ["POST"],
    pattern: '/app/:tenantId/interventions/:id/photos',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"],[1,"id"],[0,"photos"]],
    types: placeholder as Registry['reports.upload']['types'],
  },
  'reports.photo': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/interventions/:id/photos/:photoId',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"],[1,"id"],[0,"photos"],[1,"photoId"]],
    types: placeholder as Registry['reports.photo']['types'],
  },
  'reports.remove': {
    methods: ["DELETE"],
    pattern: '/app/:tenantId/interventions/:id/photos/:photoId',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"],[1,"id"],[0,"photos"],[1,"photoId"]],
    types: placeholder as Registry['reports.remove']['types'],
  },
  'interventions.show': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/interventions/:id',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"],[1,"id"]],
    types: placeholder as Registry['interventions.show']['types'],
  },
  'interventions.status': {
    methods: ["PATCH"],
    pattern: '/app/:tenantId/interventions/:id/status',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"],[1,"id"],[0,"status"]],
    types: placeholder as Registry['interventions.status']['types'],
  },
  'publications.correct': {
    methods: ["POST"],
    pattern: '/app/:tenantId/reports/:id/corrections',
    tokens: [[0,"app"],[1,"tenantId"],[0,"reports"],[1,"id"],[0,"corrections"]],
    types: placeholder as Registry['publications.correct']['types'],
  },
  'interventions.store': {
    methods: ["POST"],
    pattern: '/app/:tenantId/interventions',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"]],
    types: placeholder as Registry['interventions.store']['types'],
  },
  'interventions.update': {
    methods: ["PATCH"],
    pattern: '/app/:tenantId/interventions/:id',
    tokens: [[0,"app"],[1,"tenantId"],[0,"interventions"],[1,"id"]],
    types: placeholder as Registry['interventions.update']['types'],
  },
  'tickets.index': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/tickets',
    tokens: [[0,"app"],[1,"tenantId"],[0,"tickets"]],
    types: placeholder as Registry['tickets.index']['types'],
  },
  'tickets.store': {
    methods: ["POST"],
    pattern: '/app/:tenantId/tickets',
    tokens: [[0,"app"],[1,"tenantId"],[0,"tickets"]],
    types: placeholder as Registry['tickets.store']['types'],
  },
  'tickets.show': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/tickets/:id',
    tokens: [[0,"app"],[1,"tenantId"],[0,"tickets"],[1,"id"]],
    types: placeholder as Registry['tickets.show']['types'],
  },
  'tickets.update': {
    methods: ["PATCH"],
    pattern: '/app/:tenantId/tickets/:id',
    tokens: [[0,"app"],[1,"tenantId"],[0,"tickets"],[1,"id"]],
    types: placeholder as Registry['tickets.update']['types'],
  },
  'tickets.status': {
    methods: ["PATCH"],
    pattern: '/app/:tenantId/tickets/:id/status',
    tokens: [[0,"app"],[1,"tenantId"],[0,"tickets"],[1,"id"],[0,"status"]],
    types: placeholder as Registry['tickets.status']['types'],
  },
  'customers.index': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/customers',
    tokens: [[0,"app"],[1,"tenantId"],[0,"customers"]],
    types: placeholder as Registry['customers.index']['types'],
  },
  'customers.store': {
    methods: ["POST"],
    pattern: '/app/:tenantId/customers',
    tokens: [[0,"app"],[1,"tenantId"],[0,"customers"]],
    types: placeholder as Registry['customers.store']['types'],
  },
  'customers.show': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/customers/:id',
    tokens: [[0,"app"],[1,"tenantId"],[0,"customers"],[1,"id"]],
    types: placeholder as Registry['customers.show']['types'],
  },
  'customers.update': {
    methods: ["PATCH"],
    pattern: '/app/:tenantId/customers/:id',
    tokens: [[0,"app"],[1,"tenantId"],[0,"customers"],[1,"id"]],
    types: placeholder as Registry['customers.update']['types'],
  },
  'customers.archive': {
    methods: ["POST"],
    pattern: '/app/:tenantId/customers/:id/archive',
    tokens: [[0,"app"],[1,"tenantId"],[0,"customers"],[1,"id"],[0,"archive"]],
    types: placeholder as Registry['customers.archive']['types'],
  },
  'customers.restore': {
    methods: ["POST"],
    pattern: '/app/:tenantId/customers/:id/restore',
    tokens: [[0,"app"],[1,"tenantId"],[0,"customers"],[1,"id"],[0,"restore"]],
    types: placeholder as Registry['customers.restore']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
