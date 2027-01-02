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
  billing: {
    webhook: typeof routes['billing.webhook']
    checkout: typeof routes['billing.checkout']
    portal: typeof routes['billing.portal']
  }
  health: typeof routes['health']
  dashboard: typeof routes['dashboard']
  tenancy: {
    store: typeof routes['tenancy.store']
    select: typeof routes['tenancy.select']
    accept: typeof routes['tenancy.accept']
    members: typeof routes['tenancy.members']
    invite: typeof routes['tenancy.invite']
    resend: typeof routes['tenancy.resend']
    revoke: typeof routes['tenancy.revoke']
    transfer: typeof routes['tenancy.transfer']
    disable: typeof routes['tenancy.disable']
    dashboard: typeof routes['tenancy.dashboard']
  }
  invite: {
    form: typeof routes['invite.form']
  }
  settings: {
    requestExport: typeof routes['settings.request_export']
    requestErasure: typeof routes['settings.request_erasure']
    show: typeof routes['settings.show']
    logo: typeof routes['settings.logo']
    update: typeof routes['settings.update']
  }
  team: {
    invitations: typeof routes['team.invitations']
  }
  shares: {
    landing: typeof routes['shares.landing']
    exchange: typeof routes['shares.exchange']
    report: typeof routes['shares.report']
    pdf: typeof routes['shares.pdf']
    send: typeof routes['shares.send']
    store: typeof routes['shares.store']
    revoke: typeof routes['shares.revoke']
  }
  interventions: {
    index: typeof routes['interventions.index']
    show: typeof routes['interventions.show']
    status: typeof routes['interventions.status']
    store: typeof routes['interventions.store']
    update: typeof routes['interventions.update']
  }
  publications: {
    store: typeof routes['publications.store']
    index: typeof routes['publications.index']
    download: typeof routes['publications.download']
    correct: typeof routes['publications.correct']
  }
  reports: {
    update: typeof routes['reports.update']
    upload: typeof routes['reports.upload']
    photo: typeof routes['reports.photo']
    remove: typeof routes['reports.remove']
  }
  tickets: {
    index: typeof routes['tickets.index']
    store: typeof routes['tickets.store']
    show: typeof routes['tickets.show']
    update: typeof routes['tickets.update']
    status: typeof routes['tickets.status']
  }
  customers: {
    index: typeof routes['customers.index']
    store: typeof routes['customers.store']
    show: typeof routes['customers.show']
    update: typeof routes['customers.update']
    archive: typeof routes['customers.archive']
    restore: typeof routes['customers.restore']
  }
}
