/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  home: typeof routes['home']
  newAccount: {
    create: typeof routes['new_account.create']
    store: typeof routes['new_account.store']
  }
  signup: typeof routes['signup'] & {
    store: typeof routes['signup.store']
  }
  session: {
    create: typeof routes['session.create']
    store: typeof routes['session.store']
    destroy: typeof routes['session.destroy']
  }
  forgot: typeof routes['forgot']
  identity: {
    forgot: typeof routes['identity.forgot']
    reset: typeof routes['identity.reset']
    verify: typeof routes['identity.verify']
    resend: typeof routes['identity.resend']
  }
  reset: typeof routes['reset']
  verify: typeof routes['verify']
  dashboard: typeof routes['dashboard']
  tenancy: {
    store: typeof routes['tenancy.store']
    select: typeof routes['tenancy.select']
    accept: typeof routes['tenancy.accept']
    dashboard: typeof routes['tenancy.dashboard']
    members: typeof routes['tenancy.members']
    invite: typeof routes['tenancy.invite']
    resend: typeof routes['tenancy.resend']
    revoke: typeof routes['tenancy.revoke']
    transfer: typeof routes['tenancy.transfer']
    disable: typeof routes['tenancy.disable']
  }
  invite: {
    form: typeof routes['invite.form']
  }
  team: {
    invitations: typeof routes['team.invitations']
  }
}
