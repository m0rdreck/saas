/*
|--------------------------------------------------------------------------
| Routes du socle (core) — identity, tenancy, billing, files
|--------------------------------------------------------------------------
|
| Stub T01 : à câbler depuis start/routes.ts à partir de T02.
| Carte cible (architecture §6.3) :
|   /register /login /logout /verify-email /forgot-password /reset-password
|   /invitations/accept  GET /app  POST /app/tenants  POST /app/tenants/:id/select
|   T/settings T/members T/invitations T/billing (checkout|portal) GET T/dashboard
|   /share /share/exchange /share/report /share/pdf   POST /webhooks/stripe
| Préfixe tenant T = /app/:tenantId (ADR-0004).
*/

export function registerCoreRoutes(): void {
  // Implémenté en T02+ (US01–06, US16–19, US22).
}
