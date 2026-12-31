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
  'tenancy.dashboard': {
    methods: ["GET","HEAD"],
    pattern: '/app/:tenantId/dashboard',
    tokens: [[0,"app"],[1,"tenantId"],[0,"dashboard"]],
    types: placeholder as Registry['tenancy.dashboard']['types'],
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
