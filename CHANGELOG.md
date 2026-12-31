# Changelog

Format inspiré de Keep a Changelog. Dates en UTC.

## [Non publié]

### 2026-12-31 — T02 : identité (US01–02, NEG-01/02)

**Fait**
- Inscription + vérification email : `new_account_controller.ts`, `identity_controller.ts` (resend/verify), migration `auth_tokens` (jeton hashé SHA-256, usage unique, TTL, `onConflict user_id+purpose`), `app/core/identity/tokens.ts` (émission/consommation transactionnelles `forUpdate`, idempotentes). Secret jamais sérialisé, email normalisé (trim + lowercase), non-divulgation de l'existence d'un compte.
- Connexion / déconnexion / reset : `session_controller.ts`, `app/core/identity/session.ts` (rotation de session au login, `identityVersion` lié à `user.sessionVersion`, `Clear-Site-Data` au logout) ; reset neutre à usage unique qui révoque les sessions antérieures (`sessionVersion++`).
- Gating d'accès : `identity_middleware.ts` (rate-limit par IP + rejet des champs non autorisés → 422), `verified_middleware.ts` (403 JSON / redirect tant que l'email n'est pas vérifié) ; routes groupées guest / auth / verified dans `start/routes.ts`.
- Pages Inertia : `auth/forgot|reset|verify.tsx`, hook `use_link_token` (token lu depuis le fragment d'URL, jamais envoyé au serveur ni conservé dans l'historique).
- Config : `config/limiter.ts`, `config/mail.ts` ; sessions stockées en base (`sessions`).
- Tests : `tests/functional/core/identity.spec.ts` — 5 tests (US01, US02, NEG-01, NEG-02) sur vraie PostgreSQL ; helper calqué sur le client Inertia réel (réconciliation `X-Inertia-Version` sur 409).

**Vérifications exécutées** (base `sav_test`, 2026-12-31)
- `lint` ✅ · `typecheck` ✅ · `migration:fresh` ✅ · `test` 5/5 ✅ · `build` ✅

**Décisions / notes**
- La matrice de traçabilité reste une référence documentaire (aucun statut « testé » n'y est inscrit, par sa propre politique) ; l'avancement d'implémentation est consigné ici.
- Reprise : correctifs qualité uniquement (lint prettier + `no-await-expression-member` + `set-state-in-effect`), aucun test / validation / policy désactivé.

### 2026-12-31 — T01 : scaffold du socle

**Fait**
- Scaffold AdonisJS v7 (kit officiel `react` : Inertia + React + Vite, Auth session, Shield, Bouncer, VineJS, Lucid, Drive, Mail, Japa + Playwright).
- Bascule **SQLite → PostgreSQL** : `config/database.ts`, `start/env.ts` (DB_HOST/PORT/USER/PASSWORD/DATABASE), `.env*`. Retrait de `better-sqlite3`, ajout de `pg`.
- Ajout `uuidv7` (PK ordonnées — ADR-0002).
- Arborescence : `app/core/{identity,tenancy,authorization,billing,entitlements,files,jobs,notifications,audit}`, `app/modules/{example,field_service/{customers,tickets,interventions,reports}}`, `start/routes/{core,field_service}.ts` (stubs), `tests/{unit,functional/{…,security},browser,helpers}`, `commands/`, `ops/`.
- Config : `config/saas.ts` (marque, TTL secrets, cycle abonnement, flags) et `config/product.ts` (plans trial/starter, quotas, contraintes fichiers — cahier §2.2).
- Documentation versionnée dans `docs/` : cahier fondateur, matrice de traçabilité, stories, recette négative, architecture ; `AGENTS.md` racine ; ADR-0001→0004 + journal des écarts CF-01→CF-10.
- Infra : `ops/compose.yml` (Postgres 17 + Mailpit), `.github/workflows/ci.yml` (install déterministe, lint, typecheck, migration base vierge, test, build).

**Décisions**
- ADR-0001 stack · ADR-0002 UUIDv7 · ADR-0003 queue expérimentale + repli outbox · ADR-0004 tenant par route (supersède tenant-session).

**Écarts ouverts (bloquants pour leurs tâches)**
- CF-04 avant T07, CF-05 avant T08, CF-01/02/03 avant T11–T17, CF-06/08/09/10 avant recette. Voir `docs/decisions/README.md`.

**Prochaines étapes**
- Intégration queue PostgreSQL + repli outbox livrée sur `t01/queue` (commits `fcfbc9b`, `deb1f92`, ADR-0003).
- T02 identité finalisée (voir section ci-dessus).
- Prochain : T03 (organisations — US03).
