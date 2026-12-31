/*
|--------------------------------------------------------------------------
| Routes produit (field_service) — customers, tickets, interventions, reports
|--------------------------------------------------------------------------
|
| Stub T01 : à câbler depuis start/routes.ts à partir de T05.
| Carte cible (architecture §6.3), toutes sous T = /app/:tenantId :
|   T/customers (GET|POST) T/customers/:id (GET|PATCH) /archive /restore
|   T/tickets (GET|POST) T/tickets/:id (GET|PATCH) /status
|   T/interventions (GET|POST) T/interventions/:id (GET|PATCH) /status /photos
|   PUT T/interventions/:id/report  POST T/reports/:id/publish|corrections|shares
|   GET T/reports/:id/versions[/:versionId/pdf]  DELETE T/shares/:id
|   POST T/exports  GET T/exports/:id/download
*/

export function registerFieldServiceRoutes(): void {
  // Implémenté en T05+ (US07–19).
}
