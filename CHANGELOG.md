# Changelog

Format inspiré de Keep a Changelog. Dates en UTC.

## [Non publié]

### 2026-12-31 — T04 · Isolation des organisations

- Rejet des identifiants tenant dans le corps et la query, y compris imbriqués. Un en-tête X-Tenant-ID présent doit correspondre exactement à la route, même si sa valeur est vide. Vérification des rôles entre onglets, révocation immédiate et clés étrangères composites des invitations et de l’audit.
- Les conflits de version des fiches seront testés avec les premières ressources modifiables en T05.

### 2026-12-31 — T03 · Organisations et équipe (US03–05)

- Création transactionnelle de l’organisation, du propriétaire, de l’essai et de l’audit. La dernière sélection est mémorisée en session, les droits sont relus sur la route.
- Invitations nominatives de techniciens, lien individuel valable 48 h et réservation de place sous verrou PostgreSQL. Un renvoi remplace le secret. En cas d’échec SMTP, le propriétaire peut renvoyer ou révoquer.
- Désactivation immédiate et transfert de propriété après vérification du mot de passe. Historique des adhésions conservé. La réaffectation des interventions relèvera de T08.
- Bouncer 4.0.1 (MIT, compatible AdonisJS 7), migration réversible et tests de concurrence. Parcours Chromium avec deux sessions isolées et courriels fictifs.


### 2026-12-31 — T02 · Identité (US01–02, NEG-01/02)

- Inscription avec email normalisé, contrôle des doublons en base et vérification avant accès à `/app`. Le lien de confirmation est lié au compte connecté et expire après 24 h. Le renvoi invalide le lien précédent.
- Récupération du mot de passe avec réponse neutre et lien valable 30 minutes. Seule l’empreinte du jeton est conservée en base. Le navigateur lit le fragment avant l’historique Inertia et transmet le jeton dans le corps du POST protégé par CSRF. Les erreurs de saisie ne recopient pas le formulaire en session.
- Sessions PostgreSQL, rotation à la connexion, invalidation après reset, historique Inertia chiffré et effacé à la déconnexion. Limite de 10 requêtes par minute par IP et par action sensible. Les contrôles métier sur les organisations relèvent de T03 et T04.
- Migration des utilisateurs vers UUIDv7 avec conservation des identifiants numériques pour le retour arrière. En cas de collision après normalisation des emails, la transaction s’arrête avant conversion. Le retour arrière préserve les comptes et les adresses normalisées, mais supprime les sessions et jetons de T02.
- Adonis Mail 10.4.1 et Limiter 3.1.0, paquets officiels MIT compatibles AdonisJS 7, versions figées pour SMTP et la limitation PostgreSQL. Mailpit en local, TLS obligatoire en production. Configurer `APP_URL` avec l’origine HTTPS publique avant toute utilisation réelle.

**Vérifications locales**

- Node 24, PostgreSQL 17 isolé, `npm run lint`, `npm run typecheck`, `npm run build` et `npm test` réussis. 15 tests dont 7 sur les liens, 6 HTTP, 1 parcours Chromium et 1 test du worker T01. Installer le navigateur avec `npx playwright install --only-shell chromium` avant le premier lancement.
- Migration et retour arrière vérifiés avec des comptes fictifs existants et une collision d’emails. Vérification du build minifié dans Chromium avec contrôle du cookie Secure, HttpOnly et SameSite=Lax. Emails capturés par le transport de test. La délivrabilité SMTP réelle reste à vérifier en staging.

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
