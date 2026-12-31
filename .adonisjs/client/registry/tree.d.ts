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
}
