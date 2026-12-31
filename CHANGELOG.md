# Changelog

Format inspiré de Keep a Changelog. Dates en UTC.

## [Non publié]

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
- T01 reste à finir : **spike `@adonisjs/queue`** (driver DB) + critère de repli (ADR-0003).
- Puis T02 (identity : US01–02, NEG-01/02).
