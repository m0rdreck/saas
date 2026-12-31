> Source : Google Drive (dossier ChatGPT), export du 2026-12-31.
> Spécification de référence — PAS une preuve d'implémentation ni d'exécution de tests.
> Ne pas renuméroter les identifiants F/N/R. Toute divergence → ADR daté, jamais d'édition masquée.

---

SaaS Starter AdonisJS — Architecture technique
Complément au cahier des charges SAV — Version 1.0 — 31 décembre 2026
Ce document constitue le référentiel d'implémentation du socle et du premier produit. Il complète le cahier des charges fonctionnel et technique sans prétendre que le code existe déjà. Les user stories et le cahier de recette négative associés fixent le comportement attendu. Les exigences P0 et les critères de sécurité sont contractuels pour la recette interne ; les estimations de temps, le tarif et les quotas restent des hypothèses.
1. Décisions d'architecture
D01 — Monolithe modulaire TypeScript : AdonisJS v7, Node.js 24 LTS, React/Inertia/Vite, PostgreSQL, Lucid, VineJS, Bouncer, Shield, Auth session, Drive privé, Mail, PDFKit et Sharp. Utiliser le starter React officiel et ses fichiers de configuration ; ne pas reconstituer le framework. Verrouiller Node, packages et lockfile.
D02 — Une application, un worker, un PostgreSQL, un stockage privé S3 compatible, SMTP et Stripe. Pas de microservices, Hasura, GraphQL ou Redis au MVP. Pages publiques HTML côté serveur (Edge), application Inertia dans le même domaine et endpoints JSON ciblés.
D03 — Le socle est un template Git privé autonome, non un service central multi-produit. Un SaaS déployé = une base, un bucket et un jeu de secrets indépendants. Démarrer avec le socle dans le dépôt saas-starter puis créer une branche/dépôt produit ; remonter les corrections génériques par PR, extraire des packages seulement au deuxième usage réel.
D04 — Un compte utilisateur global peut appartenir à plusieurs organisations dans une même application. Rôles MVP : owner (propriétaire/gestionnaire) et technician. Pas de rôle superadmin métier ; exploitation séparée avec autorisation et audit. Le premier propriétaire peut également s'affecter une intervention. Le rôle manager distinct est post-MVP.
D05 — Isolation applicative obligatoire par TenantContext explicite, politiques Bouncer et FK composites en BD. Les filtres serveur ne peuvent pas être remplacés par des filtres côté UI. RLS PostgreSQL est une option de défense supplémentaire après preuve de compatibilité, non un prérequis MVP.
D06 — Le cahier initial proposait un tenant actif en session. Raffinement technique : toutes les routes métier comportent /app/:tenantId/… ; la session mémorise uniquement le dernier espace, sans être l'autorité. L'ID de route est revalidé contre les memberships à chaque requête ; un ancien onglet reste dans son organisation au lieu d'écrire silencieusement ailleurs. Les endpoints indicatifs /app/... du cahier initial se déclinent sous ce préfixe. L'ID dans le formulaire, s'il existe, doit correspondre à la route.
D07 — Contrat de publication : snapshot immuable, génération asynchrone, compteurs atomiques, nouvelle version pour corriger. Une version publiée ne se modifie pas en place. QR code, signature probante et réclamation automatique exclus.
D08 — PWA online-first, cache de ressources publiques versionnées uniquement ; aucun cache d'information client. Le package queue AdonisJS est expérimental au moment de ce document : figer une version et tester tôt le driver DB. Abstraction Jobs permet de le remplacer. Si l'essai technique échoue, utiliser une implémentation PostgreSQL éprouvée ; ne pas inventer une queue artisanale complexe.
D09 — Un plan au lancement (19,90 € HT/mois, 3 utilisateurs, 100 premiers rapports/mois civil, 2 Go) ; essai sans carte (14 jours, 3 utilisateurs, 10 rapports, 500 Mo). Tous les seuils dans la config produit. Un abonnement ne détermine pas les permissions individuelles.
2. Vue d'ensemble et structure du dépôt
2.1. Flux d'une requête
Navigateur/PWA → reverse proxy HTTPS → router AdonisJS → auth + verified + tenant + Bouncer + entitlement → contrôleur + VineJS → action métier → service/requête Lucid dans transaction → transformer/DTO → réponse Inertia ou JSON. Les erreurs métier ne doivent pas être converties en succès, ni exposer de détails SQL. Worker → résolution tenant + job idempotent → service autorisé → PostgreSQL / Drive / Mail / Stripe.
Les contrôleurs, middleware, validateurs, modèles et transformers restent dans les répertoires conventionnels ; les règles métier sont regroupées par domaine. Cette variante de l'arborescence initiale évite de casser l'auto-génération de certaines intégrations Adonis. Voir structure officielle et Inertia. Vérifier les chemins générés et les alias au sprint 1 ; importer les contrôleurs explicitement si la découverte des sous-dossiers n'est pas prise en charge.
2.2. Arborescence de référence
saas-starter/
├── app/
│   ├── controllers/
│   │   ├── core/                 # auth, tenants, billing, files
│   │   └── field_service/        # customers, tickets, reports
│   ├── middleware/
│   │   ├── tenant_middleware.ts
│   │   ├── verified_middleware.ts
│   │   └── entitlement_middleware.ts
│   ├── models/                   # Lucid ; core/ et field_service/
│   ├── validators/               # VineJS ; core/ et field_service/
│   ├── policies/                 # Bouncer ; core/ et field_service/
│   ├── transformers/             # DTO exposés à Inertia
│   ├── exceptions/               # erreurs métier + handler HTTP
│   ├── core/
│   │   ├── identity/              # actions, sessions, tokens
│   │   ├── tenancy/               # TenantContext, invitations
│   │   ├── authorization/         # capabilities, policies
│   │   ├── billing/               # StripeAdapter, reconciliation
│   │   ├── entitlements/          # plans, réservations, quotas
│   │   ├── files/                 # FileStore, quotas, validation
│   │   ├── jobs/                  # port Jobs, outbox, handler registry
│   │   ├── notifications/         # Mailer, templates, retries
│   │   └── audit/                 # AuditWriter, événements
│   ├── modules/
│   │   ├── example/              # démo minimale dans starter
│   │   └── field_service/         # seulement dans dépôt produit
│   │       ├── customers/
│   │       ├── tickets/
│   │       ├── interventions/
│   │       └── reports/           # PDF, versions, partage
│   └── jobs/                     # adaptateurs/handlers worker
├── inertia/
│   ├── app.tsx
│   ├── client.ts                 # si présent dans starter
│   ├── layouts/{auth,app,public}.tsx
│   ├── components/{ui,forms,feedback}/
│   ├── pages/{auth,organization,billing}/
│   ├── pages/field_service/{customers,tickets,interventions,reports}/
│   ├── hooks/                    # connexion, formulaires, mutations
│   └── css/app.css
├── resources/
│   ├── views/                    # Edge, pages publiques et emails
│   └── pdf/                      # polices embarquées et templates locaux
├── database/
│   ├── migrations/              # ordre horodaté core puis produit
│   ├── factories/               # fixtures A/B, utilisateurs, tickets
│   ├── seeders/                 # données fictives uniquement
│   └── schema.ts                # généré selon la version Lucid
├── providers/                   # liaison ports/adaptateurs dans IoC
├── start/
│   ├── routes.ts                # assemble les route groups
│   ├── routes/{core,field_service}.ts
│   ├── kernel.ts                # ordre des middleware
│   └── env.ts                   # validation des variables
├── config/{app,auth,database,session,shield,drive,mail,queue}.ts
├── config/{saas,product}.ts      # plans, limites, marque, feature flags
├── public/{manifest.webmanifest,icons,service-worker.js}
├── tests/
│   ├── unit/{core,field_service}/
│   ├── functional/{core,field_service,security}/
│   ├── browser/                 # Playwright
│   └── helpers/{fixtures,tenant_context}.ts
├── commands/                   # reconciliation, purge, outbox/maintenance
├── ops/{Dockerfile,compose.yml,Caddyfile,runbooks/}
├── docs/{architecture.md,decisions/,stories.md,test-negative.md}
├── .github/workflows/ci.yml
├── .env.example                 # valeurs fictives, aucune clé
├── AGENTS.md
├── README.md
├── adonisrc.ts
├── ace.js                       # point d'entrée issu du starter
├── package.json & lockfile
└── tsconfig.json
Dans chaque domaine app/core ou app/modules : actions/ pour cas d'usage et transactions, services/ pour règles réutilisées, queries/ pour lectures scoping, contracts.ts pour types publics, index.ts pour exports explicitement autorisés. Ne créer qu'un fichier si une seule responsabilité suffit ; pas d'interface par classe ni de couche repository générique artificielle.
2.3. Ce que contient le starter et ce que contient le produit
Core fournit identity, tenancy, authorization, files, jobs, notifications, audit, billing, entitlements, UI/PWA générique, tests d'isolation et configuration de marque. Le module example illustre une ressource tenant-scoped et peut être supprimé. Field_service ajoute customers, tickets, interventions, reports, routes/contrôleurs, migrations, tests et pages spécifiques. Le starter ne doit contenir ni champ « intervention », ni plan nommé SAV, ni template de rapport métier. Les limites report.first_publication ne sont déclarées que dans config/product.ts du produit.
Extraction : créer le starter et tester l'exemple avant développement métier ; utiliser un template Git pour créer le produit ; éviter la synchronisation magique. Une correction core générique est testée dans le starter puis reportée explicitement au produit ; suivre par tag/release et note de migration. Test de validation : clone propre, installation, migration, créer deux tenants, invitations, isolation, plan factice et ressource exemple sans dossier field_service.
2.4. Configuration et démarrage
Dans .env.example : NODE_ENV, PORT, HOST, APP_KEY, APP_URL, DB_HOST/PORT/USER/PASSWORD/DATABASE, SESSION_DRIVER, DRIVE_DISK, S3_ENDPOINT/REGION/BUCKET/ACCESS_KEY/SECRET_KEY, SMTP_HOST/PORT/USER/PASSWORD/FROM, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_ID, QUEUE_DRIVER. Les noms exacts suivent la configuration générée ; vérifier env.ts. Pas de vrai secret, ni de clé de test personnelle. Auth, Stripe, bucket et SMTP distincts entre dev/staging/prod.
Initialisation : npm ci, config .env locale, PostgreSQL via Compose, node ace migration:run, seed de démo sur dev uniquement, node ace serve --hmr. Documentation de commandes : npm run typecheck, lint, test, test:e2e et build, en utilisant les scripts déclarés réellement dans package.json ; node ace build pour la livraison. Vérifier le point d'entrée worker et les commandes de queue dans la version figée. Ne jamais lancer rollback/reset/migration destructive en production sans sauvegarde, revue et autorisation.
3. Modèle relationnel PostgreSQL
3.1. Conventions de schéma
Type uuid (PK générée par l'application ou DB, convention unique par projet), timestamptz UTC, int/bigint pour compteurs/bytes, text + CHECK ou enum explicite pour statuts, jsonb seulement pour snapshots et métadonnées non relationnelles. Montants en centimes entiers, currency ISO (EUR au MVP). Email normalisé insensible à la casse, unique global. Par défaut : NOT NULL sur champs obligatoires, created_at et updated_at, id UUID ; ? désigne nullable. Placeholders en notation compactée ci-dessous. Toutes les tables métier avec ID portent tenant_id NOT NULL REFERENCES tenants(id) et UNIQUE(tenant_id,id) en plus de la PK. Une clé étrangère composite utilise un UNIQUE/PK cible conforme aux contraintes PostgreSQL.
3.2. Tables du socle

Table
Champs principaux et contraintes
users
id uuid PK, email text UNIQUE normalisé, password_hash text, verified_at?, display_name?, created_at, updated_at ; aucun rôle d'entreprise global.
tenants
id uuid PK, name, legal_name?, contact_email?, contact_phone?, address?, logo_file_id? (FK tenant,id vers files), timezone default Europe/Paris, status active/closing/expired, created_at, updated_at.
memberships
id, tenant_id, user_id FK users(id), role owner/technician, status active/disabled, invited_at?, joined_at?, disabled_at? ; UNIQUE(tenant_id,user_id), UNIQUE(tenant_id,id).
invitations
id, tenant_id, email_normalized, role, token_hash UNIQUE, invited_by_membership_id FK composite, status pending/accepted/revoked/expired, expires_at, used_at?, created_at ; unique partiel pending sur tenant/email ; expirer avant réinvitation.
auth_tokens / sessions
Tables du starter : user_id si applicable, token_hash unique, purpose, expires_at, used_at ; sessions côté serveur, rotation/révocation. Ne pas dupliquer les mécanismes natifs.
audit_events
id, tenant_id, actor_membership_id? FK composite ou actor_type system/operator, action, resource_type/resource_id?, request_id, outcome, metadata jsonb minimale, created_at. Append-only applicatif ; purge encadrée.
files
id, tenant_id, storage_key UNIQUE, original_name_safe? (interne), mime_type, bytes bigint, checksum, state pending/ready/deleting/failed, created_by_membership_id?, created_at ; FK composite membership ; quota storage.bytes.
exports
id, tenant_id, requested_by_membership_id, state queued/ready/failed/expired, file_id? FK composite, filters jsonb validés, expires_at, created_at ; option automatisée, sinon procédure opérateur.
tenant_counters
tenant_id, kind, period, value bigint ≥0 ; PK(tenant_id,kind,period) ; compteur référence humaine transactionnel.

Chaque membership est unique par tenant/utilisateur, même désactivé ; réactivation explicite. Le dernier owner actif ne peut être retiré. Verrouiller la ligne tenant lors des opérations de membership et de réservation de place ; invitations en attente non expirées comptent dans la limite. Le rôle global de l'opérateur n'est PAS un membership owner. Pas de stockage du mot de passe, du token d'invitation ou de reset en clair ; hash du secret et comparaison sûre. Les tables de session/réinitialisation sont celles du starter/framework, adaptées à PostgreSQL si le driver est supporté.
3.3. Facturation, quotas et traitements asynchrones

Table
Champs et contraintes
subscriptions
id, tenant_id UNIQUE, stripe_customer_id? UNIQUE, stripe_subscription_id? UNIQUE, plan_key, state trial/active/grace/read_only/expired, trial_end?, period_end?, access_until?, read_only_until?, provider_status?, last_reconciled_at?, version.
quota_usage
tenant_id, feature_key, period_key, used bigint ≥0, reserved bigint ≥0, updated_at ; PK(tenant_id,feature_key,period_key) ; verrou atomique pour réserver.
quota_reservations
id, tenant_id, feature_key, period_key, operation_key, amount bigint >0, state reserved/committed/released, expires_at?, created_at ; UNIQUE(tenant_id,feature_key,operation_key), FK composite vers quota_usage.
webhook_events
provider + event_id PK (Stripe), received_at, type, provider_object_id?, tenant_id? (résolu après signature), status queued/processed/failed, attempts, last_error_code?, processed_at?. Min. payload vérifié ou ID pour relecture.
outbox_events
id, tenant_id (nullable uniquement événement global entrant), kind, operation_key UNIQUE avec namespace, resource_id?, payload minimal jsonb, status pending/dispatched/processed/failed, attempts, next_attempt_at, lease_until?, created_at ; idempotence au handler.
queue_jobs / queue schedules
Tables générées par le package figé @adonisjs/queue (driver DB) ; ne pas les réimplémenter. Les jobs transportent tenantId, kind, resourceId et operationKey, jamais un contexte d'utilisateur fourni par le client.

L'état des droits applicatifs ne vient jamais d'une valeur du navigateur. Les plans sont configurés côté serveur. Les périodes de quota sont déterministes : essai = ID de l'essai, mois civil Europe/Paris = YYYY-MM, stockage = compteur courant, membres = nombre de memberships actifs + réservations d'invitations valides. Une correction ne consomme pas un deuxième quota de première publication, mais ses fichiers consomment leur taille réellement stockée. Une réserve est liée à une opération stable, atomiquement convertie en consommation ou libérée ; libérations et retries idempotents. Les réservations bloquées sont réconciliées à partir de l'état métier, jamais supprimées sans vérifier la génération en cours.
3.4. Tables du module interventions/SAV

Table
Champs principaux et contraintes
customers
id, tenant_id, type individual/business, name, normalized_name, email?, phone?, address?, city?, internal_notes?, archived_at?, version int ; historique archives.
tickets
id, tenant_id, customer_id FK composite, reference, subject, description, priority normal/high, status open/in_progress/waiting/resolved/closed, waiting_reason?, resolution?, version ; UNIQUE tenant/reference, tenant/id/customer_id.
interventions
id, tenant_id, customer_id FK composite, ticket_id?, assignee_membership_id?, reference, title, description?, equipment_label?, address_snapshot?, planned_start/end?, actual_start/end?, internal_notes?, status draft/planned/in_progress/completed/cancelled, close_reason?, version ; UNIQUE tenant/reference ; FK ticket/client composite, FK assignee.
reports
id, tenant_id, intervention_id FK composite, current_published_version_id?, draft_data jsonb validé (summary, actions, observations, recommendations), version, created_by?, updated_at ; UNIQUE(tenant_id,intervention_id). Pointeur composite vers même rapport.
report_versions
id, tenant_id, report_id FK composite, revision int ≥1, status generating/published/failed, immutable_snapshot jsonb, pdf_file_id? FK composite, operation_key, published_at?, author_membership_id?, correction_reason?, checksum?, created_at ; UNIQUE(tenant_id,report_id,revision), UNIQUE(tenant_id,report_id,id), UNIQUE tenant/operation_key.
report_photos
id, tenant_id, report_id FK composite, file_id FK composite, kind before/after/other, caption?, position int ; photos brouillon (modifiables avant snapshot). UNIQUE tenant/report/file.
report_version_photos
id, tenant_id, report_version_id FK composite, file_id FK composite, kind, caption?, position ; copie figée à publication. UNIQUE tenant/version/file. Ne pas exposer les photos non sélectionnées.
share_links
id, tenant_id, report_version_id FK composite, token_hash UNIQUE, expires_at, revoked_at?, created_by_membership_id? FK composite, created_at ; état dérivé de date et révocation, accès lecture uniquement.
report_deliveries
id, tenant_id, report_version_id FK composite, share_link_id? FK composite, destination email minimal, operation_key UNIQUE scoped tenant, status queued/sent/failed, sent_at?, attempts, last_error_code?. Aucune preuve de réception.

Les FK composites garantissent l'appartenance au tenant. Pour associer une intervention à un ticket, garantir aussi le même customer_id : UNIQUE tickets(tenant_id,id,customer_id) puis FK interventions(tenant_id,ticket_id,customer_id) ; ticket_id nullable avec MATCH SIMPLE. Assignee membership doit être actif au moment de l'affectation, règle transactionnelle ; FK assure le tenant, non le statut. Pas de cascade non contrôlée des rapports publiés. Les liens ne sont pas un mécanisme d'authentification général. Les photos de version sont figées et les fichiers référencés ne sont effacés qu'après traitement de toutes les références et des demandes RGPD légitimes.
3.5. Relations, contraintes et index
users N:N tenants via memberships ; tenants 1:N invitations, customers, files, audit_events ; tenant 1:1 subscriptions ; customer 1:N tickets et interventions ; ticket 1:N interventions (facultatif côté intervention).
intervention 1:0..1 report ; report 1:N report_versions ; report_version 1:N version_photos et share_links ; file 1:N références explicites. Le pointeur de version publiée doit appartenir au même report ET au même tenant.
Index : memberships(user_id,status), invitations(tenant_id,status,expires_at), customers(tenant_id,archived_at,normalized_name), tickets(tenant_id,status,updated_at), tickets(tenant_id,customer_id), interventions(tenant_id,status,planned_start), interventions(tenant_id,assignee_membership_id,planned_start), interventions(tenant_id,customer_id), report_versions(tenant_id,report_id,revision), share_links(token_hash), audit_events(tenant_id,created_at), outbox_events(status,next_attempt_at), quota_reservations(tenant_id,status,expires_at). PK/unique existants couvrent déjà certains index : ne pas dupliquer. Pagination stable tri date + id, limites 25 par défaut/max 100.
Références lisibles : compteur annuel par tenant et type (TKT / INT), transaction + verrou ligne ou séquence dédiée, UNIQUE(tenant_id,reference). Jamais SELECT MAX + 1 sans verrou. Un numéro peut avoir un trou ; l'ID technique ne change pas.
CHECK quantités/bytes ≥ 0, version ≥ 1, fin ≥ début si les deux existent, enums de statut. Statuts et champs croisés dynamiques (membership actif, limite de quota, transitions) restent dans les actions transactionnelles. Utiliser version pour UPDATE ... WHERE tenant_id AND id AND version ; 409 si affectation concurrente.
3.6. Exemple DDL à transposer en migrations Lucid
Extrait illustratif (non migration exhaustive). Les cibles doivent exister avant FK ; rattacher report.current_published_version_id après création des versions. D'abord tenants/users/memberships, files, billing/quotas/outbox/audit, puis customers/tickets/interventions/reports/versions/photos/shares ; migrations core et produit séparées par préfixe et ordre.
ALTER TABLE memberships
  ADD CONSTRAINT memberships_tenant_id_unique
  UNIQUE (tenant_id, id);
ALTER TABLE customers
  ADD CONSTRAINT customers_tenant_id_unique
  UNIQUE (tenant_id, id);
ALTER TABLE tickets
  ADD CONSTRAINT tickets_customer_tenant_fk
  FOREIGN KEY (tenant_id, customer_id)
  REFERENCES customers (tenant_id, id) ON DELETE RESTRICT;
ALTER TABLE tickets
  ADD CONSTRAINT tickets_tenant_id_customer_unique
  UNIQUE (tenant_id, id, customer_id);
ALTER TABLE interventions
  ADD CONSTRAINT intervention_ticket_customer_fk
  FOREIGN KEY (tenant_id, ticket_id, customer_id)
  REFERENCES tickets (tenant_id, id, customer_id);
ALTER TABLE interventions
  ADD CONSTRAINT intervention_assignee_tenant_fk
  FOREIGN KEY (tenant_id, assignee_membership_id)
  REFERENCES memberships (tenant_id, id);
ALTER TABLE report_versions
  ADD CONSTRAINT version_report_unique
  UNIQUE (tenant_id, report_id, id);
ALTER TABLE reports
  ADD CONSTRAINT latest_version_same_report_fk
  FOREIGN KEY (tenant_id, id, current_published_version_id)
  REFERENCES report_versions (tenant_id, report_id, id);
Ajouter le FK interventions(tenant_id,customer_id) → customers, FK report_versions(tenant_id,report_id) → reports, et FK de chaque pièce/partage vers sa cible composite. Les CHECK/UNIQUE décrits dans le dictionnaire ne sont pas remplacés par cet extrait. Tests de migration sur une base vierge et tests SQL de régression avec relations croisées.
4. Conventions de développement
4.1. Nommage et responsabilités
Classes PascalCase, fonctions/variables camelCase, fichiers snake_case.ts selon convention Adonis, colonnes et tables snake_case, noms de routes stables core.tenants.switch, fs.tickets.show. Exporter domaine via index.ts, interdire les imports directs core → field_service. Aucun cycle d'import ni accès HTTP dans le domaine.
Contrôleur mince : lire contexte authentifié, valider VineJS, autoriser Bouncer, appeler action, retourner transformer/response. Action : droits métier, transaction, transitions, résultats ; query : projection et scope ; model Lucid pour persistence. Le frontend ne décide ni permissions, ni quota, ni statut.
TypeScript strict, pas de any pour contourner les erreurs, dates et money représentés par types explicites, validateurs pour toutes les frontières externes, secrets non sérialisés. Ne retourner que les champs du transformer (jamais le modèle complet ou le hash d'un secret).
Erreurs métier typées (code stable, message FR, champs) : NOT_FOUND 404, FORBIDDEN 403, CONFLICT 409, VALIDATION 422, QUOTA_EXCEEDED 409, RATE_LIMITED 429, TOO_LARGE 413, UNAUTHENTICATED 401. Pour Inertia navigation/formulaires : redirections et flash/errors adaptés ; garder même sémantique et aucun faux succès. HTTP 500 = message générique avec request_id, pas de stack.
Commits courts conventionnels feat(core):, fix(fs):, test(security): ; branche par tâche, PR incluant IDs de stories/recette, migrations, tests et rollback. Aucun changement de portée, nouveau package critique ou refactor global sans note ADR. Verrouiller le lockfile, examiner licences et vulnérabilités des dépendances.
4.2. Frontend et UX
Pages Inertia pilotées par route serveur, composants de formulaire réutilisables, labels, erreurs et focus visible, modale de confirmation pour actions non réversibles, état loading/disabled et protection double clic (idempotence serveur reste obligatoire). Props partagées limitées à user sûr, tenant courant, capabilities et flash ; aucun token ou private key. Utiliser useForm ou outils du starter ; ne pas multiplier les stores globaux. Les créations/modifications ont validation serveur et version attendue ; conflits affichés avec rechargement. Date Europe/Paris à l'UI, UTC en stockage. Les clients sans rapport ou tickets doivent avoir un état vide.
Mobile : dimensions 360 px, boutons accessibles, photo caméra/galerie, aperçu, retour réseau explicite, formulaires préservés en mémoire tant que page ouverte. Service worker ne met en cache que assets statiques publics versionnés ; API/auth/partage/PDF network-only, Cache-Control no-store. Lors déconnexion ou bascule de tenant, effacer données et état en mémoire, recharger le contexte ; aucun stockage local persistant de données client.
4.3. Tests et qualité
Tests Japa unitaires sur règles, Japa fonctionnels sur routes/transactions et vraie DB PostgreSQL, Playwright sur mobile/bureau et parcours navigateur ; doubles de Stripe, mail et stockage par ports, plus intégration staging. Pas de SQLite pour valider FK/transactions PostgreSQL. Vérifier indépendamment lecture, liste, mutation, fichier, export, job, partage ; contrôles négatifs du document dédié. Toute correction de sécurité ajoute un test de régression. Lancer CI sur chaque PR : installation déterministe, lint, typecheck, tests, build, migrations base vierge. Un test négatif doit réussir parce que l'action interdite est refusée ; ne jamais désactiver le test pour faire passer la CI.
5. Contrats et frontières entre modules
5.1. Interfaces métier (contrats TypeScript indicatifs)
Les snippets définissent la sémantique, non des API déjà codées. Implémenter sous app/core/<module>/contracts.ts et exporter types publics. Les adaptateurs Lucid/Stripe/S3/Queue sont injectés via service provider ; l'action décide de la transaction à transmettre aux services cotransactionnels. À l'intérieur d'un même monolithe, un appel de fonction suffit ; pas de RPC.
type UUID = string
type Role = 'owner' | 'technician'
type Principal = { userId: UUID; verified: boolean }
type TenantContext = Readonly<{
  tenantId: UUID; membershipId: UUID; userId: UUID; role: Role
}>
type SystemContext = Readonly<{
  tenantId: UUID; operation: string; jobId: UUID
}>
type OperationKey = string
type Actor = TenantContext | SystemContext
type FeatureKey = string
type Tx = DbTransaction // type Lucid réel, jamais importé au frontend
interface TenantResolver {
  requireMembership(principal: Principal, tenantId: UUID): Promise<TenantContext>
}
interface Entitlements {
  assertAllowed(ctx: Actor, feature: FeatureKey): Promise<void>
  reserve(ctx: Actor, feature: FeatureKey, amount: number,
          key: OperationKey, tx: Tx): Promise<UUID>
  commit(reservationId: UUID, ctx: Actor, tx: Tx): Promise<void>
  release(reservationId: UUID, ctx: Actor, tx: Tx): Promise<void>
}
interface FileStore {
  putValidated(ctx: Actor, input: ValidatedUpload,
               key: OperationKey): Promise<StoredFileRef>
  openAuthorized(ctx: Actor, fileId: UUID): Promise<ReadableFile>
  deleteUnreferenced(ctx: Actor, fileId: UUID): Promise<void>
}
interface Jobs {
  enqueue(ctx: Actor, job: JobSpec, tx: Tx): Promise<void>
}
interface Mailer {
  send(input: MailMessage, key: OperationKey): Promise<DeliveryResult>
}
interface AuditWriter {
  record(ctx: Actor, event: AuditEvent, tx: Tx): Promise<void>
}
interface BillingGateway {
  createCheckout(tenantId: UUID, requestKey: string): Promise<URL>
  createPortal(tenantId: UUID): Promise<URL>
  verifyWebhook(raw: Buffer, signature: string): VerifiedStripeEvent
  fetchSubscription(providerId: string): Promise<ProviderSubscription>
}
Les opérations ctx sont internes serveur : un JSON entrant ne peut jamais devenir directement un TenantContext ou SystemContext. Un SystemContext est créé uniquement par un handler identifié après relecture de job, tenant et ressource ; permissions limitées à cette opération. Files exige en plus un contrôle de référence métier explicite (pas seulement tenant) avant ouverture par un technicien. Un token de partage est traité par le module reports, qui autorise un seul PDF et ses ressources avant délégation au stockage privé ; pas de route générique openAuthorized publique.
5.2. Dépendances autorisées
Identity → DB/config/mail ; Tenancy → Identity/Audit ; Authorization → Tenancy ; Billing → Stripe/DB + Entitlements (droits, jamais métier) ; Entitlements → DB/config ; Files → Entitlements/Drive/Audit ; Jobs → outbox/Queue ; Notifications → Mail ; Audit → DB sans appeler le produit.
Field_service → Tenancy/Authorization/Entitlements/Files/Jobs/Notifications/Audit ; customers, tickets, interventions et reports communiquent via actions publiques types et IDs, pas via modèles modifiés directement dans un autre module. Toutes les opérations qui traversent plusieurs domaines utilisent une transaction unique lorsque les écritures sont en DB ; aucun appel externe dans une transaction longue.
5.3. Événements et traitement fiable

Événement / clé idempotente
Consommateur / effet
tenant.created:<id>
Entitlements initialise trial, audit et configuration initiale ; idéalement transaction locale.
invitation.send:<id>:<attempt>
Notifications envoie un jeton généré en mémoire ; en cas de renvoi, révoquer précédent avant nouveau ; ne pas mettre secret dans logs/outbox.
report.publish:<versionId>
Reports génère objet PDF privé ; finalise version, quota, audit, révoque ancien lien si correction.
report.email:<deliveryId>
Worker crée lien secret en mémoire et envoie email ; révoque lien sur échec avant nouvelle tentative. Pas de token dans données persistées.
stripe.event:<providerEventId>
Billing relit état canonique Stripe, applique droit transactionnel, journalise et réconcilie.
file.cleanup:<fileId>
Files contrôle absence de références et tenant ; supprime objet et ajuste usage une fois.
export.generate:<exportId>
Export owner scoped, ZIP/CSV privé, expiration et contrôle de téléchargement.
tenant.purge:<tenantId>
Procédure autorisée : vérifie échéance/réactivation/exception, efface en lots contrôlés puis audite, sans toucher autres tenants.

Les événements métier et écritures outbox sont persistés dans la même transaction, y compris réserve quota. Un relay/enqueue lit les lignes dues, acquiert verrou/lease ou mécanisme compatible du package, puis pousse au worker. Livraison au moins une fois ; le handler doit être idempotent (unique key + état source), même après crash après effet externe. Retrys bornés avec backoff, dead-letter/état failed et alerte ; réconciliation des lignes en attente après redémarrage. Pas de promesse exactly-once pour SMTP : afficher « envoyé par le service » et non « reçu ». Les payloads asynchrones ne contiennent ni données client complètes, ni secrets ; les handlers rechargent les objets tenant-scoped.
5.4. Cas critique : publier un rapport
Contrôleur auth/tenant/policy/entitlement → VineJS, contrôle intervention terminée, version attendue et droits de publication.
Transaction : verrouiller le rapport + les compteurs ; refuser si version active incompatible ; réserver first_publication si jamais publié et une marge raisonnable de stockage (taille réconciliée avant commit), snapshot JSON et références photos figées, version generating, outbox publish:reportVersionId, audit demandé. Retour 202 JSON ou redirection vers état génération. L'operationKey est unique, durable et attachée à la version, pas à une nouvelle tentative HTTP.
Worker : recharger tenant, version, statut, photos et auteur ; produire PDFKit à partir du snapshot, polices locales, photos JPEG/PNG normalisées, aucune URL distante. Écrire objet privé avec clé déterministe par version, vérifier hash/taille ; en cas de crash réconcilier file DB/objet. Jamais de PDF instantané modifiable.
Transaction : vérifier réserve et version verrouillées, rendre nouvelle version published, pointer reports.current_published_version_id, convertir réserve en usage réel, révoquer liens précédents, audit publication. S'il s'agit d'une correction, première publication non recomptée. Si stockage définitif/quota échoue : failed et réserve libérée, objet orphelin nettoyé. Retries temporaires conservent le même identifiant et la réserve.
Partage seulement après succès. La nouvelle version ne remplace jamais le PDF de la précédente. Le propriétaire peut consulter les anciennes versions, mais un ancien lien révoqué renvoie 404/410 générique, jamais une version différente.
6. Stratégie multi-tenant et sécurité
6.1. Ordre des middleware et autorisations
Router public : marketing/login, inscription, vérification, reset, acceptation invitation et /share. Actions POST protégées CSRF sauf webhook Stripe signé. Limiter le débit, tokens aléatoires hashés et durées explicites. L'utilisateur non authentifié est redirigé vers login pour HTML ou 401 JSON.
/app : auth + vérification email ; liste uniquement ses organisations actives. /app/:tenantId : auth + verified + TenantResolver (membership actif) + Bouncer + Entitlements si action mutative. Refuser relation croisée même dans body, champs imbriqués (client, ticket, assignee, report, file).
Politique owner : gestion des clients/tickets/interventions, membres, branding, export, abonnement et corrections. Technician : lecture strictement des interventions affectées, des données client/ticket nécessaires, exécution et rapport associé ; aucune création de client, assignation, membre, export global, paramètres ou facturation. La politique de lecture ne doit pas exposer notes internes non nécessaires ; MVP : notes privées de gestionnaire exclues du PDF et des DTO technicien.
App: rôle de propriétaire n'accorde aucun accès opérateur ni à une autre entreprise. Route /ops : accès privé hors interface client, opérateur authentifié par mécanisme d'exploitation avec MFA, aucune lecture des dossiers métier par défaut ; support autorisé et journalisé, procédure plutôt qu'impersonation silencieuse.
6.2. Portée de données obligatoire
Exemple anti-IDOR, illustratif Lucid (noms modèles à adapter) :
const tenant = ctx.tenant             // construit par middleware
const intervention = await Intervention.query()
  .where('tenant_id', tenant.tenantId)
  .where('id', params.id)
  .firstOrFail()
await ctx.bouncer.with(InterventionPolicy).authorize('view', intervention)
// Pour UPDATE : transaction, where tenant + id + version.
Interdiction de Model.find(id) non scopé pour objet tenant et de se fier aux UUID imprévisibles. Les scopes doivent intégrer tenant_id à l'origine de la requête ; aucun filtrage après chargement. Vérifier aussi joins, preload, eager loading, raw SQL, pagination, recherche, dashboards, export, download, worker et purge. Les changements de tenant invalident l'état frontend. Pas de variable globale tenant_id : contexte par requête et par job.
Les FK composites évitent lier une ressource B à A mais ne protègent pas une lecture sans filtre ; tests négatifs bloquants. RLS ultérieur possible (utilisateur DB non propriétaire, pas BYPASSRLS, SET LOCAL dans transaction, policies USING/WITH CHECK, pool/worker testé et restauration complète) ; ne jamais activer partiellement en croyant remplacer Bouncer.
6.3. Routes principales
Générer les routes avec noms et verbes cohérents ; toutes ressources métier utilisent le préfixe T = /app/:tenantId. Les actions sûres GET ne mutent jamais l'état.
/register, /login, /logout, /verify-email, /forgot-password, /reset-password ; /invitations/accept (token), /app (liste), POST /app/tenants, POST /app/tenants/:id/select. Auth et réauthentification pour changement sensible.
T/settings, T/members, T/invitations, T/billing, POST T/billing/checkout et /portal, GET T/dashboard ; toutes mutations owner sauf changement de contexte, propre compte.
GET/POST T/customers ; GET/PATCH T/customers/:id ; POST T/customers/:id/archive et /restore. DELETE logique réservé à procédure d'effacement vérifiée. GET/POST T/tickets ; GET/PATCH T/tickets/:id ; PATCH T/tickets/:id/status. 
GET/POST T/interventions ; GET/PATCH T/interventions/:id ; PATCH T/interventions/:id/status ; POST T/interventions/:id/photos ; DELETE T/interventions/:id/photos/:photoId. PUT T/interventions/:id/report ; POST T/reports/:id/publish ; GET T/reports/:id/versions ; POST T/reports/:id/corrections ; POST T/reports/:id/shares ; DELETE T/shares/:id ; GET T/reports/:id/versions/:versionId/pdf.
GET /share et POST /share/exchange (fragment secret vers cookie limité), GET /share/report et /share/pdf ; révocation/expiration revalidée à chaque requête. Pas de données personnelles dans URL, tracking ou cache. POST /webhooks/stripe hors CSRF exclusivement, anti-rejeu signature, raw body ; autres exemptions interdites.
POST T/exports, GET T/exports/:id/download (ou export sur procédure manuelle au pilote). L'autorisation est revérifiée au download ; limiter taille et dates, CSV neutralise formules. Route santé seulement métriques sans détails sensibles, restreindre accès approfondi à l'exploitation.
6.4. Règles fichiers, liens, sécurité opérationnelle
Session HttpOnly Secure SameSite, rotation au login et expiration serveur, logout révoque session, CSRF Shield sur mutations, rate limiting, CSP, no-referrer pour partage, cookie de partage isolé et court. Jeton aléatoire 32 bytes, hash seulement, expiration 7 jours pour partage, 48 h invitations et 30 min resets (hypothèses configurables) ; usage unique reset/invite. Le lien partagé est une capacité de lecture d'une seule version, non une preuve d'identité ; la révocation doit prendre effet avant toute nouvelle lecture.
JPEG/PNG/WebP input max 10 Mo, 10 photos/rapport, pixels max configurables, validation MIME par contenu + décodage, Sharp strip EXIF et réencodage JPEG/PNG max 1 600 px ; fichiers privés, clés non utilisateur ; quota atomique, cleanup périodique des orphelins. Un original non validé n'est jamais servi. Pas de SSRF dans PDF, pas d'HTML brut utilisateur. Aucun analytics tiers sur pages client protégées.
Sauvegarde DB quotidienne chiffrée hors machine + stratégie sauvegarde/versions stockage ; RPO 24 h/RTO 8 h cibles. Tester restore en staging, réappliquer suppressions. Logs six mois cible à valider, minimiser données ; audit des accès/états avec request_id sans secret. Politique de conservation proposée dans cahier initial : accès lecture/export 30 j, purge prod au plus tard 60 j, backups expirant 30 j après purge sous réserve d'obligations légales. Ne pas traiter des données réelles tant que pilote et DPA/conditions appropriés ne sont pas préparés.
7. Paiement et droits
Stripe Checkout/Customer Portal hébergés, aucun numéro de carte stocké. Un owner ouvre une session depuis le serveur pour un tenant et un price ID configurés ; aucune valeur de montant/prix envoyée par le navigateur ne fait foi. Mémoriser stripe_customer_id et subscription_id uniques ; en cas de retour Checkout attendre la confirmation serveur. Webhook signature sur raw body, secret correct, timestamp et ID externe unique ; accepter livraison en désordre et relire état Stripe de référence (documentation Stripe). Accusé après persistance durable puis outbox. Réconciliation périodique + procédure opérateur ; traiter retries et doublons.

État
Mise à jour / droit
trial
Création tenant après vérification ; 14 j. Mutations autorisées dans quotas essai. Si échéance atteinte sans paiement → read_only.
active
Abonnement valable confirmé serveur ; droits plan. Annulation programmée maintient accès jusqu'à échéance payée.
grace
Incident de paiement confirmé ; tolérance proposée 7 j. Paiement régularisé → active ; délai dépassé → read_only.
read_only
Lecture/export et révocation/demande purge seulement durant 30 j. Pas de nouveau travail, upload, publication, partage ou invitation.
expired
Fin fenêtre lecture ; export encadré si encore conservé. Réactivation avant purge uniquement avec procédure contrôlée.

Les droits lecture/export continuent pendant read_only 30 jours ; bloquer nouveaux partages et modifications, autoriser révocation et demande d'effacement. Réactivation avant purge possible ; expired = accès produit interdit, procédure d'export seulement si données encore conservées. Pas de purge déclenchée par un seul webhook. En grace, accès maintenu 7 jours cible et communication claire. Le tarif, la facturation française et la gestion du délai doivent être validés avant lancement payant ; à défaut pilote gratuit privé.
8. Backlog, jalons et charge MVP
Estimation de planification : 72 h sur quatre semaines, 64 h de travail prévu + 8 h de réserve en S4. Ambitieuse pour un développeur en CDI ; pas une promesse de résultat. Tests et documentation sont inclus dans chaque ticket, pas repoussés en fin de sprint. Priorité P0-S = pilote sécurisé indispensable ; P0-C = commercialisation payante ; P1 = après pilote. Chaque entrée précise tâches et preuve de terminé. Les user stories US et tests NEG sont détaillés dans les deux documents associés.
8.1. Semaine 1 — Socle et accès (18 h)

ID / charge
Tâche / dépendances
Critère d'acceptation
T01 · 2 h
Init starter, Postgres/Compose, env, CI, spike queue. Dép. aucune.
Boot, migration, CI smoke, worker DB fonctionne ou ADR repli.
T02 · 3 h
Identity auth, vérif/reset/session. Dép. T01. US01–02.
Inscription/login/reset, cookies, CSRF, rate limit ; NEG-01/02.
T03 · 4 h
Tenants, memberships, invitations, roles. Dép. T02. US03–05.
Création tenant, invite unique, changement espace, dernier owner protégé ; NEG-03–05.
T04 · 3 h
Tenant middleware, politiques, scope et fixtures A/B. Dép. T03. US03–05.
Tests croisés lecture/écriture/relations, version, 403/404 ; matrice globale.
T05 · 3 h
Paramètres tenant et customers. Dép. T04. US06–07.
CRUD, recherche et archive client, DTO safe ; NEG-06/07.
T06 · 3 h
Shell Inertia mobile, audit et durcissement, test vertical starter. Dép. T01–05. US23/25.
Routes privées, navigation, messages erreurs, exemple isolation sans SAV.

Gate : deux organisations indépendantes, membership et droits actifs, client créé et accès croisés refusés. Spike queue DB (en T01) confirmé ; sinon décider adaptateur de repli.
8.2. Semaine 2 — Métier et terrain (18 h)

ID / charge
Tâche / dépendances
Critère d'acceptation
T07 · 4 h
Tickets, états et liens clients. Dép. T05. US08–09.
Cycle complet, motif/résolution, clôture contrôlée ; NEG-08/09.
T08 · 4 h
Intervention, affectation, transitions, version. Dép. T07. US10/12.
Assignee actif, cohérence ticket/client, horodatage, droits ; NEG-10/12.
T09 · 3 h
Planning en liste et dashboard scoped. Dép. T08. US11/18.
Filtre, mes interventions, indicateurs, pas de fuite ; NEG-11/18.
T10 · 4 h
Files Drive privé et Sharp, limites, nettoyage. Dép. T04, T08. US13.
Photos validées, privées, sans EXIF, taille et accès ; NEG-13 et transversal.
T11 · 3 h
Brouillon report, UI mobile, version optimiste. Dép. T08/10. US13.
Saisie + aperçu depuis appareil ; aucun rapport tant que non terminé.

Gate : owner planifie un ticket ; technicien affecté exécute sa tâche jusqu'au brouillon avec photos. Aucun droit indu.
8.3. Semaine 3 — Publication et PWA (18 h)

ID / charge
Tâche / dépendances
Critère d'acceptation
T12 · 3 h
Entitlements, essai, réservations/quotas atomiques. Dép. T03/10. US21.
Concurrence, borne, réserve/libération, droits ; NEG-21.
T13 · 5 h
PDFKit, snapshots/versioning, outbox/worker. Dép. T11/12. US14–15.
Publication idempotente, correction, aucun secret/notes internes ; NEG-14/15.
T14 · 4 h
Partage sécurisé + download, expiration/révocation. Dép. T13. US16.
Vue client unique, jetons hashés, pas de fuite ; NEG-16.
T15 · 2 h
Emails de partage et état d'envoi. Dép. T14. US17.
Destinataire confirmé, reprise, pas de token dans logs ; NEG-17. Option copie seule si retard.
T16 · 2 h
Manifest, SW statique, réseau, responsive. Dép. T11/14. US20.
Installation selon navigateur, pas de cache privé, erreur réseau ; NEG-20.
T17 · 2 h
Playwright parcours terrain et tests de concurrence P0. Dép. T13–16.
Démarrer→photo→PDF→lien depuis mobile ; isolation et retry, sans faux succès.

Gate : publication depuis smartphone, PDF privé lisible par lien limité, correction non destructive, accessibilité et conflit réseau testés. Quota réservations testé en concurrence.
8.4. Semaine 4 — Commercialisation et recette (18 h)

ID / charge
Tâche / dépendances
Critère d'acceptation
T18 · 4 h
Stripe Checkout/Portal, webhook, réconciliation. P0-C. Dép. T12. US22.
Tests de sandbox, signature, doublon, désordre ; NEG-22. Si retard, pilote gratuit.
T19 · 2 h
Réversibilité/export et procédures purge/incident. Dép. T14. US19.
Export scoped, droits conservés, procédure manuelle au pilote ; NEG-19.
T20 · 2 h
Déploiement staging, monitoring, backup/restore. Dép. T17. US23–24.
Restauration réellement vérifiée, alertes et absence de fuite ; NEG-23/24.
T21 · 2 h
Tag starter + clone test, recette P0, doc et pilote. Dép. T20. US25.
Clone starter sans code SAV ; recette de lancement et README. Gate vente si T18 OK.
T22 · 8 h
Réserve : défauts, tests, imprévus, validation pilote.
Ne pas dépenser sur P1. Si tests bloquants non verts, reporter lancement.

Gate : staging + restauration réelle + tests P0-S ; payant uniquement après tests P0-C, CGV/DPA/facturation validés. Si retard, retirer logo personnalisable, envoi email direct (copie de lien conservée), export automatisé (procédure sécurisée) puis paiements automatiques : pilote privé gratuit. Ne pas retirer isolation, permissions, protection des fichiers, idempotence publication, sauvegarde ou recette critique.
8.5. Post-MVP (P1 / P2)
P1 : agenda visuel simple, équipements, templates, formulaire public de SAV avec anti-spam, relances, générateur gratuit de rapport sans compte, filtres, exports enrichis, capacités d'équipes >3. P2 : offline synchronisé avec conflits et protection locale (ADR dédié), signature probante après analyse juridique, API externe /api/v1 avec scopes et idempotence, intégrations, stocks/facturation, apps natives. Ne pas inclure P1/P2 par défaut dans les PR P0.
9. AGENTS.md — Instructions d'exécution pour Codex et les autres agents IA
Ce bloc est destiné à être copié dans AGENTS.md à la racine du dépôt. Les documents produit forment le référentiel ; conserver dans docs/ une version Markdown datée des stories et des tests avec liens vers les Google Docs. Une tâche doit être atomique et terminée par une preuve de test, pas seulement une démo visuelle.
# AGENTS.md — SaaS Starter / Interventions SAV
## Contexte et limites
- AdonisJS v7 + Node.js 24 + TypeScript strict, React/Inertia,
  Lucid/PostgreSQL. Employer les conventions du starter réel.
- Core réutilisable, field_service séparé. Core ne dépend jamais
  du produit, ni d'un autre SaaS déployé. Pas de microservices.
- P0 seulement ; ne pas étendre le périmètre ni modifier une
  décision d'architecture sans documenter une ADR.
- Suivre Txx (backlog), USxx (story), NEG-xx.yy (recette).
## Avant une modification
1. Lire README, AGENTS.md, docs/architecture.md, story et tests
   concernés, routes, migrations, package.json et code existant.
2. Identifier contrats, permissions, tenant et effets externes.
3. Énoncer un mini-plan ; réutiliser les abstractions existantes.
4. Si un détail mineur manque, choisir l'option la plus simple,
   documenter l'hypothèse ; ne jamais inventer un besoin.
5. Pour conflit irréversible de données, exposer le blocage ;
   ne pas exécuter de migration destructive ou toucher à la prod.
## Règles non négociables
- Toutes les données tenant-scoped : filtre tenant dans la
  requête, Bouncer, FK composite, tests A/B, aucune fuite de DTO.
- Ne jamais faire confiance au tenant_id, rôle, prix ou quota
  reçu d'un navigateur ; vérifier membership actif.
- Refuser toute action hors rôle ou état ; 404 pour hors tenant,
  403 pour interdit connu dans tenant, 409 conflit, 422 invalidité.
- Les mises à jour concurrentes utilisent version/transaction ;
  publier et facturer idempotemment. Aucun secret en clair.
- Cookies HttpOnly, Secure, CSRF ; webhook Stripe signature raw
  body, événement unique et état de référence. S3 privé.
- Upload contrôlé MIME/taille/pixels + réencodage ; jamais
  d'URL publique de fichier ni fetch distant depuis PDF.
- Pas de cache persistant de données privées dans la PWA.
- Aucune désactivation de validation, de test ou de policy.
- Tests avec données fictives, pas de vrais clients ni clés.
- Ne pas modifier partage, facturation réelle ou secrets,
  ne pas déployer sur prod sans autorisation explicite.
- Respecter .gitignore, .env.example, verrouillage des packages.
- Ne pas ajouter de dépendance critique sans justification
  et vérification de maintenabilité/licence/compatibilité.
## Cycle d'une tâche
- Créer/modifier le minimum de fichiers.
- Ajouter migrations réversibles si nécessaire, sans reset de
  données existantes ; vérifier contraintes et indexes.
- Écrire les tests négatifs ET positifs liés à la story.
- Implémenter, lancer tests ciblés, typecheck, lint et build ;
  tester vraie PostgreSQL pour scoping/FK/concurrence.
- Corriger les erreurs, relire git diff, actualiser la doc.
- Rendre compte : ID tâche, comportement, fichiers, commandes
  lancées et résultats réels, limites et décisions prises.
- Ne pas déclarer une tâche terminée si un test échoue ou
  n'a pas été exécuté ; indiquer la raison précisément.
## Git et collaboration
Une branche/PR par tâche ; commits conventionnels.
Ne pas écraser les modifications existantes ou faire de force
push. N'éditer que la portée autorisée. En parallèle, isoler
les tâches et coordonner les migrations/contrats partagés.
Les AGENTS des sous-dossiers complètent ces règles sans
relâcher la sécurité ni les critères de recette.
9.1. Prompt type de tâche à donner à un agent
« Implémente T04 (isolation multi-tenant) selon US03/US05 et NEG-03.*, NEG-05.*. Lis le dépôt et AGENTS.md. Limite-toi à cette tâche, vérifie les conventions Adonis actuelles, ajoute tests d'intégration PostgreSQL A/B et autorisation, lance les scripts existants. N'ajoute pas de dépendance ni n'effectue de déploiement. Termine par synthèse des modifications, tests exécutés et risques. »
9.2. Définition de prêt et de terminé
Prêt : ID story + scénario positif + interdictions + modèle/route identifiés + dépendances terminées + temps estimé. Terminé : migration testée, droits serveur attestés, cas d'erreur, DTO minimal, test positif et négatif, revue, lint/typecheck/build, documentation à jour et risque connu. Une tâche fermée n'autorise pas de déploiement payant : la recette des parcours et la validation contractuelle sont des gates séparés.
10. Exploitation et livrables
Le produit est livré via build Adonis standalone, image multi-stage non-root, application et worker séparés, proxy HTTPS, connexion DB privée et S3 privé, staging distinct, secrets injectés au runtime, migrations contrôlées avant bascule. CI sur PostgreSQL éphémère, sauvegarde et restauration documentées, alertes HTTP/DB/queue/stockage. Objectifs internes du cahier : P95 <500 ms (hors upload, 100 tenants / 10 utilisateurs concurrents test), PDF <30 s nominal, disponibilité 99,5 % sans SLA. Tester avec données fictives et mesurer ; ne pas annoncer un résultat non mesuré.
Livrables : dépôt saas-starter propre et tagué, dépôt SAV, documentation des décisions/contrats, migrations et seeds, catalogue stories et tests négatifs, CI, environnement staging, PWA, PDF exemple, manuels install/déploiement/restore et procédure incident. Les documents sont des spécifications ; les tests ne sont pas encore exécutés.
11. Inventaire des services à provisionner et des services de code
11.1. Services externes et infrastructure (choix proposés)
Services à mettre en place, pas encore souscrits. Prévoir des environnements isolés, des noms de ressources par produit et environnement et des variables validées au démarrage. Toute création/abonnement réel ou changement DNS requiert une action explicitement autorisée. Le budget 30–60 €/mois du cahier initial est une enveloppe hypothétique, non un devis actualisé. Vérifier les prix, quotas, DPA, régions, transferts et réversibilité avant commande.

ID / service / choix
Ressources et paramètres
Validation dédiée
SVC-01 — Exécution
VM EU (Hetzner ou équivalent), Docker Compose, Caddy, images app/worker, staging isolé. SSH clés + MFA compte.
Build propre ; restart app/worker ; HTTPS ; app non-root ; aucun port DB public.
SVC-02 — PostgreSQL
Instance PostgreSQL privée, base/roles distincts dev/staging/prod, rôle migration distinct, sauvegarde DB.
Migration vierge, transactions, FK composées, pool, refus cross-tenant et creds invalides.
SVC-03 — Cloudflare R2
Bucket privé EU si retenu, bucket staging distinct, token scoped par bucket, endpoint S3, pas de domaine public.
Put/get/head/delete, objet privé, credentials refusées, quota/EXIF, réconciliation des orphelins.
SVC-04 — Email transactionnel
Brevo SMTP/API proposé ; Mailpit en local ; domaine d'envoi vérifié SPF/DKIM/DMARC, SMTP TLS, clé dédiée. Évaluer fournisseur avant achat.
Vérification/invite/reset/rapport sur destinataires tests, erreur SMTP, rejeu, absence token/logs, test SPF/DKIM staging.
SVC-05 — Stripe
Compte test/sandbox, produit/price EUR récurrent, Checkout/Portal, webhook secret séparé, clés test/live distinctes.
Paiement sandbox, renouvellement/annulation, doublon / ordre, signature fausse, prix falsifié.
SVC-06 — Worker/queue
@adonisjs/queue driver Postgres figé (spike) + outbox ; worker comme service de même image. Pas de Redis MVP.
Crash/restart, retry/backoff, idempotence, job hors tenant, poison job et réconciliation.
SVC-07 — DNS/TLS
Domaine DNS dédié, Cloudflare DNS optionnel, Caddy TLS, cache privé désactivé ; en-têtes HTTPS et sécurité.
Certificat, redirection HTTPS, no-store app/share/pdf, aucune fuite de cache ou CORS.
SVC-08 — Sauvegardes
Backup DB chiffré, sauvegarde objets séparée (compte/bucket ou fournisseur), accès strict, plan rétention, cron et contrôle restore.
Restauration isolée, cohérence PDF/photos, secrets invalides, rétention/purge, alerte échec.
SVC-09 — Monitoring et CI
GitHub Actions ou CI Git équivalente, health check, monitoring externe et erreurs structurées, alertes email. Aucun outil tiers obligatoire payant au départ.
Build/lint/tests bloquants, détection indisponibilité, aucun secret/PII dans logs, alerte worker.
SVC-10 — PDF et PWA
PDFKit + Sharp + polices embarquées dans app/worker ; manifest, service worker statique, assets privés network-only. Pas d'API externe PDF.
Accents, pages/photos, échec disque, contenu injecté refusé ; cache inspecté, coupure réseau.

11.2. Paramètres R2 et stockage
Créer un bucket d'objets applicatifs privé (ex. sav-prod-private) et un bucket distinct staging, plus sauvegardes séparées avec clés dédiées. Sélectionner la juridiction UE à la création si adaptée et utilisable pour le compte ; une simple préférence de localisation n'est pas une garantie. R2 documente un endpoint spécifique pour la juridiction UE (localisation R2), utiliser region auto, endpoint https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com pour un bucket UE, S3-compatible via Drive/adaptateur AWS SDK si nécessaire. Créer un token Object Read & Write scoped exclusivement au bucket concerné (authentification R2). La clé d'administration Cloudflare n'est jamais présentée à l'application.
Désactiver r2.dev public et domaine public bucket. Clés opaques versionnées, par exemple tenants/<tenantId>/files/<fileId>.<ext>, générées côté serveur. Les clés ne sont pas un contrôle d'accès. FileStore utilise upload multipart serveur, HEAD/GET, suppression idempotente et streaming après contrôle d'accès, sans exposer de lien brut ; les URLs présignées R2 restent porteuses d'un droit jusqu'à expiration (documentation), donc non utilisées pour un lien dont la révocation doit être immédiate. Si un presign est ajouté plus tard, durée courte et analyse du risque. Tester réellement en staging avec objets fictifs, quota et révocation, puis purge du jeu d'essai.
11.3. Services applicatifs à implémenter

Service code
Fonctions et propriété des tests
IdentityService / TokenService
register, verifyEmail, authenticate, reset, rotateSession ; expiration/réutilisation/CSRF, US01–02.
TenantService / MembershipService / InvitationService
create, resolve, invite, accept, disable, transferOwner ; isolation, seat quota, dernier owner, US03–05.
AuthorizationService / policies
allow(ctx, action, resource), query scopes ; matrice de capacités, technicien/owner/public, US03–05/23.
EntitlementService
state, assertAllowed, reserve/commit/release ; essai, lecture seule, concurrents, US21.
BillingService + StripeGateway
checkout/portal/handleWebhook/reconcile ; signature, prix et tenant, doublon/désordre, US22.
FileService + R2FileStore
validate/normalize/put/open/delete ; types, scope, quota, orphan, US06/13/16 ; SVC-03.
JobService + OutboxRelay
enqueue/dispatch/retry/reconcile ; transaction, lease, crash, US14/17/22 ; SVC-06.
NotificationService + MailAdapter
verification/invite/reset/share, idempotence d'envoi, erreur/retry, US01/02/04/17 ; SVC-04.
AuditService / ExportService / RetentionService
trace minimal, export, purge autorisée et restaurations ; US19/23/24.
CustomerService / TicketService / InterventionService
CRUD scoped, archive, affectation, transitions, concurrence ; US07–12.
ReportService + PdfRenderer + ShareService
draft, publish, revise, render, issue/revoke/exchange share ; US13–17, SVC-03/06/10.
DashboardQuery / PlanningQuery
agrégats scoped, date et pagination, US11/18 ; pas de fuite indirecte.
PwaService (frontend)
manifest, asset cache, réseau, purge mémoire ; US20, SVC-07/10.

Chaque service possède des tests unitaires avec adaptateurs fake, puis un ou plusieurs tests fonctionnels avec les vrais composants appropriés (PostgreSQL réel, bucket staging R2, SMTP capture, sandbox Stripe, worker DB). Aucun test automatique ne touche les ressources de production ou ne génère de charge réelle. Le cahier de recette négative détaille les séries SVC-xx et leurs preuves de fonctionnement/échec.
Sources complémentaires : AdonisJS déploiement, Lucid, PostgreSQL RLS, MDN PWA installables. Vérifier les versions au moment de l'implémentation.

