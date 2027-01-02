/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractRawResponse, ExtractResponse, Method, PathWithRegistry, PatternsByMethod, RouteWithRegistry } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'
import type { routes } from './index.ts'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'home': {
    methods: ["GET","HEAD"]
    pattern: '/'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'new_account.create': {
    methods: ["GET","HEAD"]
    pattern: '/register'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['create']>>>
    }
  }
  'new_account.store': {
    methods: ["POST"]
    pattern: '/register'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').signupValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').signupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'signup': {
    methods: ["GET","HEAD"]
    pattern: '/signup'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['create']>>>
    }
  }
  'signup.store': {
    methods: ["POST"]
    pattern: '/signup'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').signupValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').signupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/new_account_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'session.create': {
    methods: ["GET","HEAD"]
    pattern: '/login'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
    }
  }
  'session.store': {
    methods: ["POST"]
    pattern: '/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'forgot': {
    methods: ["GET","HEAD"]
    pattern: '/forgot-password'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'identity.forgot': {
    methods: ["POST"]
    pattern: '/forgot-password'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').forgotValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').forgotValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['forgot']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['forgot']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['forgot']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reset': {
    methods: ["GET","HEAD"]
    pattern: '/reset-password'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'identity.reset': {
    methods: ["POST"]
    pattern: '/reset-password'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').resetValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').resetValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['reset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['reset']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['reset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'verify': {
    methods: ["GET","HEAD"]
    pattern: '/verify-email'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'identity.verify': {
    methods: ["POST"]
    pattern: '/verify-email'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').verifyValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').verifyValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['verify']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['verify']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['verify']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'identity.resend': {
    methods: ["POST"]
    pattern: '/verify-email/resend'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['resend']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['resend']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['resend']>>>
    }
  }
  'session.destroy': {
    methods: ["POST"]
    pattern: '/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
    }
  }
  'billing.webhook': {
    methods: ["POST"]
    pattern: '/webhooks/stripe'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['webhook']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['webhook']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['webhook']>>>
    }
  }
  'health': {
    methods: ["GET","HEAD"]
    pattern: '/health'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'dashboard': {
    methods: ["GET","HEAD"]
    pattern: '/app'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['index']>>>
    }
  }
  'tenancy.store': {
    methods: ["POST"]
    pattern: '/app/tenants'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/tenancy').create)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/tenancy').create)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tenancy.select': {
    methods: ["POST"]
    pattern: '/app/tenants/:tenantId/select'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['select']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['select']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['select']>>>
    }
  }
  'invite.form': {
    methods: ["GET","HEAD"]
    pattern: '/invitations/accept'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'tenancy.accept': {
    methods: ["POST"]
    pattern: '/invitations/accept'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/tenancy').accept)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/tenancy').accept)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['accept']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['accept']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['accept']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'billing.checkout': {
    methods: ["POST"]
    pattern: '/app/:tenantId/billing/checkout'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['checkout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['checkout']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['checkout']>>>
    }
  }
  'billing.portal': {
    methods: ["POST"]
    pattern: '/app/:tenantId/billing/portal'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['portal']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['portal']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/billing_controller').default['portal']>>>
    }
  }
  'settings.request_export': {
    methods: ["POST"]
    pattern: '/app/:tenantId/exports'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['requestExport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['requestExport']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['requestExport']>>>
    }
  }
  'settings.request_erasure': {
    methods: ["POST"]
    pattern: '/app/:tenantId/erasure'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['requestErasure']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['requestErasure']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['requestErasure']>>>
    }
  }
  'settings.show': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/settings'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['show']>>>
    }
  }
  'settings.logo': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/settings/logo'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['logo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['logo']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['logo']>>>
    }
  }
  'settings.update': {
    methods: ["PATCH"]
    pattern: '/app/:tenantId/settings'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/settings').settings)>>
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/settings').settings)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tenancy.members': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/members'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['members']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['members']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['members']>>>
    }
  }
  'team.invitations': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/invitations'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['members']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['members']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['members']>>>
    }
  }
  'tenancy.invite': {
    methods: ["POST"]
    pattern: '/app/:tenantId/invitations'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/tenancy').invite)>>
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/tenancy').invite)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['invite']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['invite']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['invite']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tenancy.resend': {
    methods: ["POST"]
    pattern: '/app/:tenantId/invitations/:id/resend'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['resend']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['resend']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['resend']>>>
    }
  }
  'tenancy.revoke': {
    methods: ["POST"]
    pattern: '/app/:tenantId/invitations/:id/revoke'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['revoke']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['revoke']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['revoke']>>>
    }
  }
  'tenancy.transfer': {
    methods: ["POST"]
    pattern: '/app/:tenantId/members/:id/transfer'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/tenancy').transfer)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/tenancy').transfer)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['transfer']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['transfer']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['transfer']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tenancy.disable': {
    methods: ["POST"]
    pattern: '/app/:tenantId/members/:id/disable'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['disable']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['disable']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tenancy_controller').default['disable']>>>
    }
  }
  'shares.landing': {
    methods: ["GET","HEAD"]
    pattern: '/share'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['landing']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['landing']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['landing']>>>
    }
  }
  'shares.exchange': {
    methods: ["POST"]
    pattern: '/share/exchange'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['exchange']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['exchange']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['exchange']>>>
    }
  }
  'shares.report': {
    methods: ["GET","HEAD"]
    pattern: '/share/report'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['report']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['report']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['report']>>>
    }
  }
  'shares.pdf': {
    methods: ["GET","HEAD"]
    pattern: '/share/pdf'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['pdf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['pdf']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['pdf']>>>
    }
  }
  'tenancy.dashboard': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/dashboard'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/planning_controller').default['dashboard']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/planning_controller').default['dashboard']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/planning_controller').default['dashboard']>>>
    }
  }
  'interventions.index': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/interventions'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/interventions').planning)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/planning_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/planning_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/planning_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'shares.send': {
    methods: ["POST"]
    pattern: '/app/:tenantId/reports/:id/deliveries'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/reports').sendReport)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/reports').sendReport)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['send']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['send']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['send']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'shares.store': {
    methods: ["POST"]
    pattern: '/app/:tenantId/reports/:id/shares'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['store']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['store']>>>
    }
  }
  'shares.revoke': {
    methods: ["DELETE"]
    pattern: '/app/:tenantId/shares/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['revoke']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['revoke']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/shares_controller').default['revoke']>>>
    }
  }
  'publications.store': {
    methods: ["POST"]
    pattern: '/app/:tenantId/reports/:id/publish'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/reports').publishReport)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/reports').publishReport)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'publications.index': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/reports/:id/versions'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['index']>>>
    }
  }
  'publications.download': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/reports/:id/versions/:versionId/pdf'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue; versionId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['download']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['download']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['download']>>>
    }
  }
  'reports.update': {
    methods: ["PUT"]
    pattern: '/app/:tenantId/interventions/:id/report'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/reports').draftReport)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/reports').draftReport)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reports.upload': {
    methods: ["POST"]
    pattern: '/app/:tenantId/interventions/:id/photos'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/reports').photoVersion)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/reports').photoVersion)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['upload']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['upload']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['upload']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reports.photo': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/interventions/:id/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['photo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['photo']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['photo']>>>
    }
  }
  'reports.remove': {
    methods: ["DELETE"]
    pattern: '/app/:tenantId/interventions/:id/photos/:photoId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/reports').photoVersion)>>
      paramsTuple: [ParamValue, ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue; photoId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/reports').photoVersion)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['remove']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['remove']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['remove']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'interventions.show': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/interventions/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['show']>>>
    }
  }
  'interventions.status': {
    methods: ["PATCH"]
    pattern: '/app/:tenantId/interventions/:id/status'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/interventions').changeStatus)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/interventions').changeStatus)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['status']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['status']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['status']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'publications.correct': {
    methods: ["POST"]
    pattern: '/app/:tenantId/reports/:id/corrections'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/reports').correctReport)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/reports').correctReport)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['correct']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['correct']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/publications_controller').default['correct']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'interventions.store': {
    methods: ["POST"]
    pattern: '/app/:tenantId/interventions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/interventions').draft)>>
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/interventions').draft)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'interventions.update': {
    methods: ["PATCH"]
    pattern: '/app/:tenantId/interventions/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/interventions').schedule)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/interventions').schedule)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/interventions_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tickets.index': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/tickets'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/tickets').ticketFilters)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tickets.store': {
    methods: ["POST"]
    pattern: '/app/:tenantId/tickets'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/tickets').newTicket)>>
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/tickets').newTicket)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tickets.show': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/tickets/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['show']>>>
    }
  }
  'tickets.update': {
    methods: ["PATCH"]
    pattern: '/app/:tenantId/tickets/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/tickets').editTicket)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/tickets').editTicket)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tickets.status': {
    methods: ["PATCH"]
    pattern: '/app/:tenantId/tickets/:id/status'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/tickets').transition)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/tickets').transition)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['status']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['status']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/tickets_controller').default['status']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customers.index': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/customers'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/customers').filters)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customers.store': {
    methods: ["POST"]
    pattern: '/app/:tenantId/customers'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customers').createCustomer)>>
      paramsTuple: [ParamValue]
      params: { tenantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/customers').createCustomer)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customers.show': {
    methods: ["GET","HEAD"]
    pattern: '/app/:tenantId/customers/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['show']>>>
    }
  }
  'customers.update': {
    methods: ["PATCH"]
    pattern: '/app/:tenantId/customers/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customers').editCustomer)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/customers').editCustomer)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customers.archive': {
    methods: ["POST"]
    pattern: '/app/:tenantId/customers/:id/archive'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customers').changeArchive)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/customers').changeArchive)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['archive']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['archive']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['archive']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customers.restore': {
    methods: ["POST"]
    pattern: '/app/:tenantId/customers/:id/restore'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customers').changeArchive)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { tenantId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/customers').changeArchive)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['restore']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['restore']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['restore']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
}

export namespace Route {
  export type Request<Name extends keyof typeof routes> = RouteWithRegistry.Request<typeof routes, Name>
  export type Response<Name extends keyof typeof routes> = RouteWithRegistry.Response<typeof routes, Name>
  export type Params<Name extends keyof typeof routes> = RouteWithRegistry.Params<typeof routes, Name>
  export type Body<Name extends keyof typeof routes> = RouteWithRegistry.Body<typeof routes, Name>
  export type Query<Name extends keyof typeof routes> = RouteWithRegistry.Query<typeof routes, Name>
  export type Error<Name extends keyof typeof routes> = RouteWithRegistry.Error<typeof routes, Name>
}

export namespace Path {
  export type Request<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Request<typeof routes, M, P>
  export type Response<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Response<typeof routes, M, P>
  export type Params<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Params<typeof routes, M, P>
  export type Body<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Body<typeof routes, M, P>
  export type Query<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Query<typeof routes, M, P>
  export type Error<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Error<typeof routes, M, P>
}
