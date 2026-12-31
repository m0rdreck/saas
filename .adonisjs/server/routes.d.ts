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
    'dashboard': { paramsTuple?: []; params?: {} }
    'tenancy.store': { paramsTuple?: []; params?: {} }
    'tenancy.select': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'invite.form': { paramsTuple?: []; params?: {} }
    'tenancy.accept': { paramsTuple?: []; params?: {} }
    'tenancy.dashboard': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.members': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'team.invitations': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.invite': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.resend': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.revoke': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.transfer': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.disable': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'signup': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'forgot': { paramsTuple?: []; params?: {} }
    'reset': { paramsTuple?: []; params?: {} }
    'verify': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'invite.form': { paramsTuple?: []; params?: {} }
    'tenancy.dashboard': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.members': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'team.invitations': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'signup': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'forgot': { paramsTuple?: []; params?: {} }
    'reset': { paramsTuple?: []; params?: {} }
    'verify': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'invite.form': { paramsTuple?: []; params?: {} }
    'tenancy.dashboard': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.members': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'team.invitations': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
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
    'tenancy.store': { paramsTuple?: []; params?: {} }
    'tenancy.select': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.accept': { paramsTuple?: []; params?: {} }
    'tenancy.invite': { paramsTuple: [ParamValue]; params: {'tenantId': ParamValue} }
    'tenancy.resend': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.revoke': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.transfer': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
    'tenancy.disable': { paramsTuple: [ParamValue,ParamValue]; params: {'tenantId': ParamValue,'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}