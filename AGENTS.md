<!-- Généré depuis docs/architecture.md §9 (guide IA), export Drive 2026-12-31.
     Les AGENTS.md de sous-dossiers complètent sans relâcher ces règles. -->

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


## Référentiel
- Besoin & recette : `docs/decisions/00-cahier-des-charges.md` (F/N/R)
- Traçabilité : `docs/decisions/01-matrice-tracabilite.md` (+ écarts CF-01→CF-10)
- Stories : `docs/stories.md` · Recette négative : `docs/test-negative.md`
- Architecture complète : `docs/architecture.md`
- Décisions : `docs/decisions/ADR-*.md`. Conflit non résolu → bloquer la tâche, ADR daté.
