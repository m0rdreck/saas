import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'new_account.store': { paramsTuple?: []; params?: {} }
    'signup': { paramsTuple?: []; params?: {} }
    'signup.store': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'forgot': { paramsTuple?: []; params?: {} }
    'identity.forgot': { paramsTuple?: []; params?: {} }
    'reset': { paramsTuple?: []; params?: {} }
    'identity.reset': { paramsTuple?: []; params?: {} }
    'verify': { paramsTuple?: []; params?: {} }
    'identity.verify': { paramsTuple?: []; params?: {} }
    'identity.resend': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'billing.webhook': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'tenancy.store': { paramsTuple?: []; params?: {} }
    'tenancy.select': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'invite.form': { paramsTuple?: []; params?: {} }
    'tenancy.accept': { paramsTuple?: []; params?: {} }
    'billing.checkout': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'billing.portal': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.request_export': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.request_erasure': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.show': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.logo': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.update': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.members': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'team.invitations': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.invite': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.resend': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.revoke': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.transfer': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.disable': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'shares.landing': { paramsTuple?: []; params?: {} }
    'shares.exchange': { paramsTuple?: []; params?: {} }
    'shares.report': { paramsTuple?: []; params?: {} }
    'shares.pdf': { paramsTuple?: []; params?: {} }
    'tenancy.dashboard': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'interventions.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'shares.send': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'shares.store': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'shares.revoke': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.store': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.index': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.download': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'versionId': ParamValue} }
    'reports.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'reports.upload': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'reports.photo': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'photoId': ParamValue} }
    'reports.remove': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'photoId': ParamValue} }
    'interventions.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'interventions.status': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.correct': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'interventions.store': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'interventions.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tickets.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tickets.store': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tickets.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tickets.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tickets.status': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'customers.store': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'customers.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.archive': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.restore': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'signup': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'forgot': { paramsTuple?: []; params?: {} }
    'reset': { paramsTuple?: []; params?: {} }
    'verify': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'invite.form': { paramsTuple?: []; params?: {} }
    'settings.show': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.logo': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.members': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'team.invitations': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'shares.landing': { paramsTuple?: []; params?: {} }
    'shares.report': { paramsTuple?: []; params?: {} }
    'shares.pdf': { paramsTuple?: []; params?: {} }
    'tenancy.dashboard': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'interventions.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'publications.index': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.download': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'versionId': ParamValue} }
    'reports.photo': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'photoId': ParamValue} }
    'interventions.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tickets.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tickets.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'customers.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'signup': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'forgot': { paramsTuple?: []; params?: {} }
    'reset': { paramsTuple?: []; params?: {} }
    'verify': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'invite.form': { paramsTuple?: []; params?: {} }
    'settings.show': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.logo': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.members': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'team.invitations': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'shares.landing': { paramsTuple?: []; params?: {} }
    'shares.report': { paramsTuple?: []; params?: {} }
    'shares.pdf': { paramsTuple?: []; params?: {} }
    'tenancy.dashboard': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'interventions.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'publications.index': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.download': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'versionId': ParamValue} }
    'reports.photo': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'photoId': ParamValue} }
    'interventions.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tickets.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tickets.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.index': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'customers.show': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
  POST: {
    'new_account.store': { paramsTuple?: []; params?: {} }
    'signup.store': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'identity.forgot': { paramsTuple?: []; params?: {} }
    'identity.reset': { paramsTuple?: []; params?: {} }
    'identity.verify': { paramsTuple?: []; params?: {} }
    'identity.resend': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'billing.webhook': { paramsTuple?: []; params?: {} }
    'tenancy.store': { paramsTuple?: []; params?: {} }
    'tenancy.select': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.accept': { paramsTuple?: []; params?: {} }
    'billing.checkout': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'billing.portal': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.request_export': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'settings.request_erasure': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.invite': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.resend': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.revoke': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.transfer': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.disable': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'shares.exchange': { paramsTuple?: []; params?: {} }
    'shares.send': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'shares.store': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.store': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'reports.upload': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'publications.correct': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'interventions.store': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tickets.store': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'customers.store': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'customers.archive': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.restore': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
  PATCH: {
    'settings.update': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'interventions.status': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'interventions.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tickets.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tickets.status': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'customers.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
  DELETE: {
    'shares.revoke': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'reports.remove': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue,'photoId': ParamValue} }
  }
  PUT: {
    'reports.update': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}