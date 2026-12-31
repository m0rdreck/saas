> Source : Google Drive (dossier ChatGPT), export du 2026-12-31.
> Spécification de référence — PAS une preuve d'implémentation ni d'exécution de tests.
> Ne pas renuméroter les identifiants F/N/R. Toute divergence → ADR daté, jamais d'édition masquée.

---

Cahier des charges — Interventions et SAV
Version 1.0 — 31 décembre 2026 — Document de conception — à valider
Cible : TPE et indépendants de plusieurs métiers, en France. Livraison : MVP PWA en quatre semaines. Architecture : AdonisJS, React et PostgreSQL. Porteur : développeur indépendant, en parallèle de son activité salariée.
1. Vision et positionnement
1.1. Problème à résoudre
Les petites entreprises qui interviennent chez leurs clients utilisent fréquemment plusieurs outils : papier, messagerie, tableur, photos sur téléphone. Elles perdent du temps à retrouver les interventions, documenter le travail effectué et suivre les demandes de SAV.
Le produit centralise les demandes, leur affectation, l'exécution terrain et l'envoi d'un compte rendu professionnel. Sa promesse : « De la demande client au rapport d'intervention, depuis votre téléphone ou votre ordinateur. »
Cibles : installateurs, artisans, réparateurs, sociétés de maintenance, prestataires de services techniques et indépendants. Taille visée : 1 à 10 collaborateurs.
Le produit est multi-métiers dès sa conception, sans imposer de terminologie métier ou de champs spécifiques. Pour la prospection initiale, privilégier les installateurs et petites entreprises de maintenance ; les autres segments servent à vérifier la transversalité.
Acheteur : dirigeant, responsable d'équipe ou indépendant. Utilisateurs : gestionnaire et technicien. Destinataire externe : client de l'entreprise, sans compte dans le MVP.
Différenciation à tester : simplicité mobile, faible coût d'entrée, rapport illustré immédiatement partageable, historique client et SAV reliés. Ce ne sont pas des avantages concurrentiels démontrés.
1.2. Demande observée et acquisition
Données issues de Google Keyword Planner consulté le 31/12/2026, paramétré sur la France, le français, Google et les douze derniers mois. Les volumes sont des fourchettes mensuelles, non des mesures exactes ; les variantes peuvent se recouper et ne doivent pas être additionnées.
Mot-clé
Recherches/mois
Concurrence publicitaire
logiciel gestion SAV
100–1 000
Moyenne
gestion SAV
100–1 000
Faible
logiciel SAV
100–1 000
Faible
rapport intervention
100–1 000
Faible
logiciel rapport d’intervention
100–1 000
Moyenne
logiciel suivi interventions
100–1 000
Élevée
bon intervention pdf
10–100
Non consolidée
 
La concurrence publicitaire ne mesure pas la difficulté du référencement naturel. Les volumes montrent une intention potentielle, pas des ventes garanties. Canaux : prospection directe de 10 à 20 professionnels, pages SEO ciblant SAV et rapports d'intervention, démonstration vidéo, essai gratuit. Reporter le générateur gratuit de rapport PDF sans compte après le MVP : il pourra servir d'acquisition, avec traitement local ou suppression immédiate des données saisies.
1.3. Objectifs et indicateurs du pilote
Obtenir cinq entreprises pilotes, dont au moins trois utilisent le produit deux fois par semaine après deux semaines de test.
Permettre de créer un premier rapport depuis un smartphone en moins de cinq minutes, hors durée du travail effectué ; mesurer sur un test guidé puis autonome.
Recueillir au moins trois intentions de paiement ou abonnements effectifs ; distinguer ces deux mesures.
Ne tolérer aucune fuite de données entre organisations ; aucun défaut bloquant le parcours principal avant ouverture publique.
2. Périmètre du MVP et modèle commercial
2.1. Priorités
Priorité
Fonctionnalités
P0 — indispensable
Compte, organisation, invitations, rôles, clients, tickets SAV, interventions, affectation et planning en liste, photos, rapport PDF, partage sécurisé, PWA en ligne, export, sécurité, sauvegardes.
P0 commercial
Essai, abonnement unique, quotas, Stripe Checkout/Portal, webhooks, état des droits, pages publiques et documents contractuels. Si non terminé, pilote privé gratuit uniquement.
P1 — après validation
Agenda visuel, fiches équipements, filtres avancés, modèles de rapport, relances, export enrichi, générateur gratuit, formulaire public de demande SAV.
P2 — hors MVP
Hors connexion avec synchronisation, signature électronique probante, application native, SMS, stocks, devis/factures, intégrations, webhooks client, automatisations, géolocalisation et optimisation de tournée.
 
Le MVP n'est ni un ERP, ni un logiciel de comptabilité, ni un dispositif d'expertise juridique. Il ne statue pas sur une garantie, une conformité ou une responsabilité. Le suivi des garanties peut être ajouté ultérieurement comme renseignement déclaratif.
2.2. Offre proposée (hypothèse à tester)
Paramètre
Proposition de lancement
Essai
14 jours, sans carte, 3 utilisateurs, 10 rapports publiés au total, 500 Mo.
Offre unique
19,90 € HT/mois, 3 utilisateurs actifs, 100 premiers rapports publiés par mois civil (Europe/Paris), 2 Go de stockage privé.
Limites
Brouillons autorisés ; blocage explicite d'une publication ou d'un ajout au-delà du quota. Aucune suppression automatique des documents existants.
Fin de droits
Consultation, export et suppression autorisés pendant 30 jours ; création, modification métier, invitations et nouveaux partages bloqués. Réactivation possible avant effacement.
 
L'offre initiale vise les équipes de 1 à 3 personnes ; les équipes de 4 à 10 pourront être étudiées pendant le pilote pour une capacité supérieure. Ne pas compter deux fois une nouvelle tentative de publication ou une correction du même rapport. Une transaction réserve le quota avant la génération ; libération en cas d'échec définitif. Les invitations en attente réservent temporairement une place. Les limites sont configurables dans le socle, jamais codées en dur dans l'interface.
Scénarios de chiffre d'affaires mensuel récurrent HT : 10 clients = 199 €, 50 = 995 €, 100 = 1 990 €. Il s'agit de scénarios bruts, avant frais, charges, fiscalité et désabonnements, non de prévisions de revenu. Budget d'infrastructure initial de travail : 30–60 €/mois hors commissions, domaine et support ; vérifier les devis réels et ajuster au volume des photos.
3. Utilisateurs et habilitations (F-01 à F-04)
Une organisation représente une entreprise cliente du SaaS. Un même compte peut appartenir à plusieurs organisations. L'espace courant doit être explicitement affiché et changé via un sélecteur. Toutes les autorisations sont vérifiées côté serveur. Un formulaire ouvert avant un changement d'espace est rejeté si son identifiant d'organisation attendu ne correspond plus à la session.
Action
Propriétaire / gestionnaire
Technicien
Paramètres, abonnement, invitations
Oui
Non
Clients et tickets
Créer, modifier, consulter, archiver
Consulter les clients/tickets liés à ses interventions
Interventions
Toutes, affectation et correction
Seulement les siennes ; exécution, rapport brouillon
Rapports
Publier, corriger, partager, exporter
Publier et partager ses rapports, créer un brouillon
Archives et export global
Oui
Non
 
F-01 : inscription, vérification d'adresse email, création d'organisation, connexion, déconnexion, mot de passe oublié. Emails d'invitation à durée limitée, utilisables une fois, adressés au compte prévu.
F-02 : invite et désactive un technicien, renvoie une invitation, liste les membres. Impossible de retirer le dernier propriétaire. Le transfert de propriété requiert une action explicite et une réauthentification ; peut être traité manuellement au pilote.
F-03 : le technicien dispose d'un écran « Mes interventions ». Il ne peut ni changer le propriétaire de l'organisation, ni accéder aux finances, ni s'affecter un travail qui ne lui appartient pas.
F-04 : opérateur SaaS distinct des clients ; accès aux métadonnées techniques uniquement par défaut. Toute intervention de support sur les données métier exige une autorisation, un périmètre et une durée documentés, avec traçabilité. MFA pour les accès d'exploitation.
4. Fonctionnalités métier
4.1. Clients (F-05)
Création, édition, recherche, liste paginée, archivage réversible. Champs : type (particulier/professionnel), nom ou raison sociale, email et téléphone facultatifs, adresse d'intervention facultative, notes internes. Nom obligatoire. Recherche par nom, contact et ville. Historique des tickets et interventions sur une fiche.
Un client archivé ne peut pas être sélectionné dans une nouvelle demande. Ses anciens documents restent accessibles. Le propriétaire peut demander l'effacement d'un client ; la procédure traite aussi les pièces, partages, exports et références, dans le respect des obligations de conservation applicables.
4.2. Gestion SAV (F-06)
Un ticket représente une demande, indépendante d'une intervention. Création manuelle par le gestionnaire : client, objet, description, priorité (normale/haute), contact facultatif, date d'ouverture automatique. Historique horodaté des changements. Un ticket peut avoir zéro, une ou plusieurs interventions.
État
Action autorisée
Ouvert
Qualifier, modifier, créer une intervention ; passer en cours ou en attente.
En cours
Planifier et suivre les interventions ; passer en attente ou résolu.
En attente
Saisir un motif (client, pièce, autre) ; reprendre ou résoudre.
Résolu
Résumé de résolution obligatoire ; clôture ou réouverture possible.
Clos
Consultation ; réouverture motivée par le gestionnaire.
 
Un rapport publié ne résout pas automatiquement son ticket. Le gestionnaire décide explicitement de la résolution. Un ticket avec intervention non terminée peut rester ouvert ; clôture interdite tant qu'une intervention active subsiste. Les états sont contrôlés par des services métier et chaque transition est auditée.
4.3. Interventions et planning (F-07 à F-09)
F-07 : création depuis un client ou un ticket, numéro lisible unique dans l'organisation, titre, description, lieu (copie de l'adresse si choisie), date et créneau facultatifs, technicien, équipement/référence en texte libre et observations internes. Le client et le ticket liés appartiennent à la même organisation et correspondent entre eux.
F-08 : liste par date, statut, client et intervenant ; filtres « Aujourd'hui », « À planifier », « En cours », « Terminées ». Planning en liste groupée par date, sans moteur de réservation. Signalement d'un chevauchement simple pour un technicien, sans planification automatique.
F-09 : le technicien démarre puis termine l'intervention, renseigne le travail effectué, les observations destinées au client et les suites recommandées. Horodatage réel de démarrage et de fin, distinct du créneau prévu. Modification des heures seulement par le gestionnaire, avec motif.
État
Règles
Brouillon
Modification libre par le gestionnaire ; non visible au technicien avant affectation et planification.
Planifiée
Date et technicien obligatoires ; déplacement possible.
En cours
Démarrage journalisé ; technicien autorisé à saisir le compte rendu.
Terminée
Fin journalisée ; compte rendu prêt pour publication, détails historiques stables après publication.
Annulée
Motif obligatoire ; uniquement avant démarrage. Aucun rapport publié.
 
Une intervention non planifiée reste en brouillon. Une intervention commencée ne peut être annulée silencieusement : la clôture exceptionnelle nécessite un motif gestionnaire et un historique. Une intervention terminée peut revenir en cours avant publication, par le gestionnaire et avec motif. Après publication, toute correction passe par les révisions du rapport.
4.4. Rapports d'intervention (F-10 à F-12)
F-10 : formulaire mobile : résumé, actions réalisées, observations, recommandations, photos annotées facultatives (avant/après/autre). Le client et les coordonnées de l'entreprise sont préremplis. Un seul rapport logique par intervention ; plusieurs versions si correction.
F-11 : aperçu, confirmation de publication, PDF A4 avec identité et logo de l'entreprise, référence, client, date, technicien, actions, observations, recommandations et photos sélectionnées. Pied de page paginé et version du rapport. Ne jamais inclure les notes internes. PDF généré côté serveur à partir d'un instantané figé.
F-12 : téléchargement, envoi d'un lien de consultation par email au client ou copie du lien, date de création et état d'envoi. Le PDF demeure privé ; affichage client sans création de compte. Ne pas prétendre prouver la réception, la conformité ou l'accord du client.
Cycle des versions : brouillon → génération → publiée ; erreur → nouvelle tentative. Publication réservée à l'intervention terminée, contenu valide et quota disponible. La publication réussie est idempotente et verrouille l'instantané. Correction : nouvelle version, motif, date et auteur ; ancienne version conservée, anciens liens révoqués lors de la publication de la correction. Le lien désigne une version unique. Une tentative échouée ne rend pas le document accessible. Un PDF généré ne doit jamais être modifié en place.
4.5. Tableau de bord et export (F-13 à F-14)
F-13 : indicateurs simples à périmètre autorisé : interventions à venir, tickets ouverts/en attente, rapports à publier. Liste d'accès rapide ; aucun graphique complexe au MVP. Vue technicien sur son seul portefeuille.
F-14 : export propriétaire des clients, tickets, interventions et rapports au format CSV/ZIP (PDF et métadonnées) avec génération asynchrone ou procédure manuelle sécurisée au pilote. L'export est disponible sur demande même après fin d'accès commercial ; une intervention support ne contourne pas l'isolation. Protection contre l'injection de formules CSV, lien d'export privé expirant.
5. Parcours, écrans et PWA
5.1. Parcours principaux
Dirigeant : découvre le site → crée un compte → vérifie son email → crée son organisation → renseigne le logo et les coordonnées → crée un client et un ticket → planifie une intervention.
Technicien : accepte l'invitation → ouvre « Mes interventions » → sélectionne la tâche → démarre → note les actions → prend des photos → termine → vérifie l'aperçu → publie → copie ou envoie le lien.
Client final : clique sur le lien reçu → consulte uniquement son rapport → télécharge le PDF. Pas de compte, pas de suivi des autres demandes.
Dirigeant : consulte le rapport et le ticket → résout puis clôture le SAV → s'abonne à la fin de l'essai si nécessaire.
5.2. Inventaire des écrans
Zone
Écrans essentiels
Public
Accueil, tarifs, connexion, inscription, récupération, mentions et politique de confidentialité.
Gestion
Tableau de bord, liste/fiche client, liste/fiche ticket, interventions/planning en liste, formulaire et aperçu rapport, paramètres entreprise, membres, facturation.
Terrain
Mes interventions, fiche intervention et boutons de statut, formulaire rapport, ajout de photos, aperçu et partage.
Client
Page de rapport public protégée par jeton, PDF, état lien invalide/expiré.
 
Priorité au mobile : actions principales à portée du pouce, champs avec labels, erreurs près des champs, états vide/en cours/erreur, confirmation des actions irréversibles, navigation clavier et contraste lisible. Optimiser pour écran de 360 px et bureau. Un rapport publié doit rester accessible sans dépendre de l'interface de saisie.
5.3. PWA (F-15)
Manifest avec nom, couleurs, icônes adaptées, mode standalone et URL de démarrage ; HTTPS ; service worker avec cache versionné des ressources statiques publiques uniquement. L'expérience d'installation varie selon navigateur et OS (MDN, critères d'installation). Proposer une aide d'installation sur iOS et Android, sans imposer un prompt.
Accès caméra via sélection de fichier/capture, alternative galerie. Prévisualisation et compression des images. Interface responsive. Indicateur de réseau et retour clair en cas d'échec d'enregistrement. Le MVP exige une connexion : pas de synchronisation offline, de cache de données client, d'API ou de PDF privés ni de stockage local durable des rapports. Une perte de réseau garde la saisie en mémoire tant que la page reste ouverte, grise les actions qui exigent le serveur et permet de réessayer ; avertir avant de quitter une saisie non sauvegardée.
Recette sur Chrome Android, Safari/iOS, Chrome/Firefox bureau : connexion, ajout de deux photos, publication, consultation du PDF, perte et retour de connexion, comportement après déconnexion.
6. Architecture technique recommandée
6.1. Choix de stack
Couche
Technologie recommandée
Raison
Backend
AdonisJS v7 + Node.js 24 LTS + TypeScript
Framework full-stack, cohérence avec les compétences Node et TypeScript.
Frontend
React + Inertia.js + Vite
Starter kit officiel, navigation fluide, routes et sécurité au serveur, une seule application à livrer.
UI / site public
Tailwind CSS, composants shadcn/ui adaptés ; Edge pour pages marketing
Réutilisation des composants ; HTML public indexable côté serveur.
Données
PostgreSQL, Lucid ORM, migrations
Transactions, contraintes relationnelles, isolation des organisations.
Sécurité
Auth/Session, Shield, Bouncer, VineJS, limiter
Sessions, CSRF, politiques d'accès et validation serveur.
Fichiers et rapports
AdonisJS Drive, stockage S3 privé, Sharp, PDFKit
Image normalisée côté serveur ; génération PDF sans navigateur headless ni contenu distant.
Tâches
Interface Jobs, @adonisjs/queue en version figée, driver PostgreSQL
Un worker, retries et pas de Redis au démarrage. Package encore expérimental : test de compatibilité et remplacement derrière l'interface si nécessaire.
Services externes
Stripe Checkout et Customer Portal, SMTP transactionnel
Paiement hébergé et emails, sans gérer les cartes bancaires.
Tests / exploitation
Japa, Playwright, Docker Compose, Caddy ou Nginx
Tests intégrés, parcours mobiles, déploiement reproductible.
 
Utiliser les versions compatibles au démarrage, figer le lockfile et appliquer les correctifs de sécurité. AdonisJS v7 exige Node.js 24 ou supérieur ; vérifier les versions des packages au sprint 1. L'option Inertia avec le starter React officiel évite de maintenir deux routeurs et deux déploiements. Préparer des actions métier indépendantes du transport : une API REST pour intégrations pourra être exposée plus tard, sans la construire en double au MVP. Hasura, GraphQL, microservices, Redis et SSE ne sont pas nécessaires pour ce besoin initial.
6.2. Déploiement et flux
Navigateur / PWA → HTTPS / reverse proxy → application AdonisJS (routes Edge, Inertia et endpoints JSON ciblés) → PostgreSQL + stockage objet S3 privé.
Le processus worker est déployé à partir de la même image que l'application. Il génère les rapports, envoie les emails et exécute les nettoyages. Les événements Stripe arrivent sur un endpoint dédié ; aucun accès direct aux données métier depuis le navigateur. Les services tiers sont appelés côté serveur. Une tâche contient les identifiants tenant, objet métier et opération, pas le contenu complet du client.
Le MVP demeure un monolithe modulaire. Un processus applicatif, un worker, une base, un bucket et un service email suffisent. Hébergement européen à privilégier ; environnements développement, staging et production séparés, données de test fictives.
6.3. Socle SaaS réutilisable
Le socle doit être un template Git autonome, pas un SaaS central partagé entre tous les projets. Construire la première version en même temps que le produit, isoler les frontières et extraire en packages seulement lorsqu'un deuxième projet confirme les besoins.
Module du socle
Responsabilité / contrat
identity
Authentification, vérification, reset, UserContext ; aucune notion de SAV.
tenancy
Organisation, membres, invitations, TenantContext ; vérification d'appartenance.
authorization
Rôles, permissions, Bouncer ; le produit déclare ses actions.
billing
Abonnements et événements Stripe, états de paiement ; ne décide pas des actions métier.
entitlements
can(tenant, feature), reserveQuota(), releaseQuota() ; limites fournies par config produit.
files
put(), openAuthorized(), delete() ; clé privée isolée par tenant et contrôle d'accès produit.
jobs / notifications
Enqueue et email transactionnel ; adaptateurs interchangeables.
audit
Record(action, actor, tenant, resource) sans payload sensible.
UI / PWA / ops
Layouts, design tokens, formulaires, manifest, CI, Docker, monitoring, documentation.
 
Le module métier « field-service » dépend du socle ; le socle ne dépend jamais du métier. Ajouter des interfaces uniquement pour les frontières changeantes : paiement, stockage, tâches et notifications. Adopter les conventions AdonisJS et des répertoires par domaine, sans framework interne généraliste.
Organisation proposée : app/core/{identity, tenancy, authorization, billing, entitlements, files, jobs, notifications, audit} ; app/modules/field_service/{customers, tickets, interventions, reports} ; inertia/{pages, components, layouts} ; start/routes ; database/migrations ; tests/{unit, functional, browser} ; config ; public.
Livrable distinct : dépôt privé « saas-starter » sans aucune donnée ou règle de SAV, exemple de module métier minimal, documentation de démarrage, configuration d'une nouvelle marque/domaine/plan, tests de base et migrations du socle séparées. Chaque nouveau produit possède sa propre base, ses propres secrets, plans Stripe et environnement. Pas de SSO multi-produit ni de base commune au lancement.
7. Modèle de données
Identifiants UUID, dates en UTC avec affichage en Europe/Paris. Toute entité métier et ses fichiers portent tenant_id. Les montants des abonnements sont gérés en centimes et devise explicite ; les références lisibles sont distinctes des identifiants publics.
Entité
Attributs essentiels / contraintes
users
id, email unique normalisé, password_hash, verified_at.
tenants
id, name, legal_name, contact, logo_file_id, timezone, status.
memberships
user_id, tenant_id, role, status ; unicité couple.
invitations
tenant_id, email, role, token_hash, expires_at, used_at.
customers
tenant_id, name, type, contact, address, notes, archived_at.
tickets
tenant_id, customer_id, reference, subject, description, priority, status, waiting_reason, resolution, version.
interventions
tenant_id, customer_id, ticket_id nullable, assignee_id, reference, title, equipment_label, address_snapshot, planned_start/end, actual_start/end, status, version.
reports
tenant_id, intervention_id unique par tenant, current_published_version_id, draft data et état.
report_versions
tenant_id, report_id, revision, immutable_snapshot, pdf_file_id, published_at, author_id, correction_reason ; unicité report/révision.
files
tenant_id, storage_key unique, MIME, bytes, checksum, state, created_by ; liaison explicite par photo ou version.
report_photos
tenant_id, report_id/version_id, file_id, type, caption, position.
share_links
tenant_id, report_version_id, token_hash unique, expires_at, revoked_at.
subscriptions
tenant_id unique, stripe_customer_id, stripe_subscription_id, state, trial_end, period_end, access_until.
quota_usage
tenant_id, feature, period, used, reserved ; unique tenant/feature/période.
webhook_events / jobs
Identifiant externe unique ou clé de job ; type, statut, tentatives, horodatage.
audit_events
tenant_id, actor_id, action, resource_type/id, timestamp, request_id ; métadonnées minimales.
 
Cardinalités : organisation 1–N clients, tickets et interventions ; client 1–N tickets et interventions ; ticket 0–N interventions ; intervention 0–1 rapport ; rapport 1–N versions ; version 0–N liens. Les membres sont N–N entre utilisateurs et organisations.
Contraintes : clefs étrangères composites (tenant_id, id) entre objets d'un même tenant, y compris affectation via membership ; index tenant_id + statut/date, tenant_id + customer_id, recherche paginée. Transactions sur changement de statut, publication, compteurs et invitation. Verrouillage optimiste (version) contre les modifications concurrentes ; conflit explicite avec rechargement. Interdire la suppression en cascade non maîtrisée des rapports publiés. Migration initiale et seed de démonstration sans données réelles.
8. Interfaces et règles d'intégration
Routes AdonisJS sous /app et /share, vues Inertia pour les écrans, opérations métier exécutées par services. Les endpoints JSON restent limités aux actions qui gagnent à fonctionner sans navigation. Prévoir un préfixe /api/v1 si une API externe est créée après le MVP.
Route contractuelle indicative
Opération
GET /app/customers ; POST /app/customers
Liste filtrée ; création.
POST /app/tickets ; PATCH /app/tickets/:id/status
Création ; transition contrôlée.
GET /app/interventions ; POST /app/interventions
Planning/liste ; création et affectation.
PATCH /app/interventions/:id/status
Démarrer, terminer, annuler suivant les règles.
POST /app/interventions/:id/photos
Upload multipart autorisé, validation et quota.
PUT /app/interventions/:id/report
Sauvegarde du brouillon avec version.
POST /app/reports/:id/publish
Réservation quota ; génération idempotente.
POST /app/reports/:id/shares
Créer un lien ; envoi optionnel.
DELETE /app/shares/:id
Révoquer un lien.
GET /share ; POST /share/exchange
Page publique ; échange du jeton contre session de lecture limitée.
POST /app/billing/checkout ; POST /app/billing/portal
Session Stripe côté serveur, propriétaire uniquement.
POST /webhooks/stripe
Réception signée, idempotente, traitement asynchrone.
 
Toutes les entrées sont validées avec VineJS, y compris tri, pagination, identifiants, tailles et statuts. Ne jamais accepter tenant_id fourni dans le corps comme autorité. Les routes mutatives utilisent les protections de formulaire/CSRF ; exception ciblée pour le webhook signé. Réponses JSON : 401 non connecté ; 403 action interdite ; 404 objet introuvable dans le tenant ; 409 conflit ; 422 validation ; 429 débit limité. Pour Inertia, utiliser redirections et erreurs de formulaire. Aucun message ne confirme l'existence d'une ressource d'une autre organisation. Les opérations sensibles utilisent des clés d'idempotence et des contraintes uniques.
9. Sécurité, fichiers, abonnement et conformité
9.1. Isolation et authentification (N-01)
Chaque requête authentifiée résout un TenantContext serveur depuis la session et une adhésion active. Tous les services et requêtes Lucid appliquent un filtre tenant obligatoire ; les contraintes composites constituent une défense supplémentaire, pas un remplacement des tests. Les objets imbriqués, listes, exportations, jobs et accès fichiers obéissent à la même règle. Tester les tentatives de traversée d'organisation avec IDs valides.
Cookie de session HttpOnly, Secure, SameSite adapté, rotation après connexion, protection CSRF via Shield, hashing des mots de passe par le framework, limitation des tentatives, expiration des invitations et resets à jeton haché. Pas de JWT ni de données sensibles dans localStorage. Secrets en variables protégées, HTTPS obligatoire, en-têtes CSP, protection contre l'injection et échappement des données. MFA pour l'exploitation. Ne jamais journaliser mots de passe, jetons, liens complets, corps de rapports ou détails bancaires.
9.2. Photos, fichiers et partage (N-02)
JPEG, PNG, WebP seulement au MVP ; HEIC et autres formats avec message d'erreur compréhensible. Maximum 10 Mo par fichier source et 10 photos par rapport ; plafonner dimensions/pixels à la lecture, détecter réellement le type, réencoder avec Sharp en JPEG ou PNG, compatibles PDFKit (dimension max cible 1 600 px), retirer les métadonnées EXIF, générer des noms opaques. Ne pas exposer les originaux ni les fichiers non validés. Quota selon taille réellement stockée ; nettoyage des fichiers orphelins et échecs d'upload.
Bucket S3 privé, aucun accès public ni liste d'objets. Les téléchargements passent par une route autorisée qui revalide l'appartenance et l'état ; le chemin de stockage n'est pas une autorisation. PDF rendu depuis texte et images internes, pas de chargement distant déclenché par le contenu utilisateur.
Lien client : secret aléatoire de 256 bits, seul le hash stocké, expiration par défaut 7 jours, révocation immédiate. Secret placé dans le fragment URL, échangé par POST pour une session de lecture de courte durée sur une seule version ; chaque consultation et téléchargement revérifie expiration/révocation. Pas de données personnelles dans l'URL, de trackers tiers sur /share, ni de cache ; noindex, no-store et Referrer-Policy no-referrer. Les emails contiennent le lien, pas les notes internes, et sont envoyés à l'adresse confirmée par l'utilisateur. Pour l'envoi asynchrone, le worker crée le secret en mémoire et ne stocke que son hash ; en cas d'échec, il révoque le lien avant une nouvelle tentative.
9.3. Abonnements (F-16)
Période d'essai interne démarrée à création de l'organisation après vérification. Stripe Checkout pour le paiement et Customer Portal pour la gestion de l'abonnement. Aucun numéro de carte stocké. L'entitlement applicatif est distinct de l'état du prestataire.
États applicatifs : trial → active → grace (incident de paiement, proposé 7 jours) → read_only → expired. Annulation en fin de période payée, accès conservé jusqu'à l'échéance ; période d'essai terminée sans paiement → read_only. Messages et CTA explicites ; ne jamais supprimer les données suite à un seul événement de paiement. Le propriétaire retrouve l'état réel après retour de Checkout.
Webhook sur corps brut avec vérification de signature Stripe, stockage de l'identifiant d'événement unique, accusé de réception après persistance durable puis traitement. Stripe pouvant envoyer des doublons ou livrer dans le désordre (documentation des webhooks), relire l'état de référence de l'abonnement, comparer et effectuer une mise à jour transactionnelle. Échec journalisé, retries et commande de réconciliation. Aucun droit basé sur le seul callback navigateur. Tester renouvellement, annulation, essais, paiement échoué, retour désordonné et doublons dans l'environnement de test.
9.4. Données personnelles et cadre contractuel (N-03)
L'entreprise utilisatrice est en principe responsable du traitement de ses données client, le SaaS sous-traitant pour les traitements réalisés sur ses instructions. L'éditeur est responsable de ses propres traitements (gestion de compte, facturation, support selon leur finalité). Les rôles exacts et bases légales doivent être confirmés avant commercialisation (CNIL, identifier son rôle).
À préparer : mentions légales, CGV B2B, politique de confidentialité, accord de sous-traitance conforme à l'article 28 du RGPD, liste des sous-traitants, lieux de traitement, registre interne, procédure de demande de droits et procédure d'incident. Hébergeur et prestataires choisis avec garanties contractuelles et gestion des éventuels transferts hors EEE. Éviter la collecte d'informations de santé, bancaires et autres données sensibles dans les champs libres. Cookies strictement nécessaires ; mesure d'audience facultative seulement après vérification du cadre approprié.
Conservation proposée à valider : données actives selon contrat et instructions client ; en fin de service, export et lecture 30 jours, purge production au plus tard à 60 jours, extinction des sauvegardes dans les 30 jours suivant purge ; exceptions documentées si obligation légale ou demande licite. Journaux de sécurité : cible initiale six mois, à adapter à la finalité (CNIL, journalisation). Prévoir restauration suivie de réapplication des demandes de suppression. Chiffrer les sauvegardes, contrôler leur accès, vérifier les restaurations. Informer le client sans retard indu d'une violation et documenter les mesures.
Le produit n'interprète pas les garanties légales ou contractuelles ; celles-ci restent à la charge du professionnel. Il ne génère ni attestation réglementaire, ni signature à valeur probante. Les factures d'abonnement de l'éditeur doivent être vérifiées avec un professionnel compétent (TVA, mentions et obligations de facturation électronique applicables) avant la vente. Stripe ne garantit pas seul la conformité fiscale française. Ce document est une conception produit, pas une validation juridique.
10. Exploitation et qualité
Exigence
Cible de recette initiale
N-04 Performances
P95 inférieur à 500 ms pour opérations habituelles sans upload sur jeu d'essai de 100 tenants et 10 utilisateurs concurrents. PDF avec 10 photos disponible en moins de 30 s en conditions nominales.
N-05 Disponibilité
Objectif interne 99,5 % mensuel, sans engagement SLA au MVP ; monitoring HTTP, DB, stockage, worker et jobs en erreur.
N-06 Sauvegarde
Sauvegarde quotidienne chiffrée hors machine principale, stockage privé protégé, RPO 24 h et RTO 8 h cibles ; test de restauration avant pilote.
N-07 Accessibilité
Contraste, labels, redimensionnement, focus visible, clavier, états et erreurs explicites ; vérifier les écrans principaux.
N-08 Observabilité
Logs structurés avec request_id, tenant pseudonymisé si utile, action et statut, métriques d'erreurs ; alertes sur indisponibilité, espace et jobs bloqués.
 
CI : installation avec lockfile, typecheck, lint, tests Japa et build. Tests Playwright sur chemin principal et tailles mobile/bureau ; base PostgreSQL éphémère. Image multi-stage : compilation avec node ace build ; démarrage serveur et worker comme processus séparés, utilisateur non privilégié. Migrations contrôlées avant bascule, sauvegarde préalable si destructives, procédure de retour version et vérification de la compatibilité des schémas.
Infrastructure : reverse proxy HTTPS automatique, conteneurs applicatifs isolés, PostgreSQL protégé du public, stockage objet et SMTP externe, staging distinct, variables/clefs séparées. Documentation d'installation, d'exploitation, de sauvegarde/restauration, de rotation des secrets et de traitement des incidents. Vérifier la réversibilité de l'hébergement.
11. Recette fonctionnelle et technique
ID
Critère d'acceptation obligatoire
R-01
Un nouveau compte vérifie son email, crée son espace, invite un technicien ; le technicien accepte une seule fois et voit uniquement son affectation.
R-02
Deux organisations A/B avec données identiques : tenter lecture, mutation, changement d'état, fichier, export, partage, job et relation croisée de B par A est refusé sans fuite de contenu.
R-03
Un gestionnaire crée un client puis un ticket, planifie deux interventions, suit les états et clôture le ticket après résolution ; clôture bloquée si travail actif.
R-04
Sur mobile, le technicien démarre, saisit les actions et ajoute deux photos ; termine, prévisualise, publie ; le PDF contient les seules données client autorisées.
R-05
Deux publications simultanées ne créent qu'une version ni double quota ; échec simulé du stockage donne une erreur récupérable et libère la réservation en cas d'échec définitif.
R-06
Après correction, nouvelle version immuable et ancienne version conservée ; ancien lien révoqué. Jeton expiré ou révoqué ne donne accès ni page ni fichier.
R-07
Photos invalides/trop grandes refusées, quotas appliqués côté serveur, métadonnées supprimées, fichiers orphelins nettoyés.
R-08
Coupure réseau pendant saisie : aucun faux succès ; reprise manuelle, pas de contenu privé dans le cache du service worker ; déconnexion purge tout état privé en mémoire.
R-09
Essai, paiement réussi, incident, annulation et doublon/rejeu webhook donnent les bons droits ; accès en lecture et export conservés pendant le délai prévu.
R-10
Restauration réelle en staging depuis sauvegarde, PDF lisibles, accès tenant inchangé ; test de procédure d'incident, suppression et export.
R-11
Clonage du template SaaS sur une nouvelle instance : inscription, organisation, invitation, contrôle d'accès et configuration plan fonctionnent sans module SAV.
 
Définition de terminé : code relu, validation serveur, autorisations, migration, tests automatisés correspondant aux risques, test manuel sur mobile, erreurs traitées et documentation minimale. Aucune mise en production payante si R-02, R-05, R-06, R-09 ou R-10 échouent. Pour le pilote gratuit, R-09 peut être reporté si paiement absent et accès limité manuellement ; les autres garde-fous demeurent impératifs.
12. Plan de réalisation en quatre semaines
Hypothèse : un seul développeur déjà à l'aise avec TypeScript/React et AdonisJS, 16–20 heures par semaine (64–80 h) ; cible de planification de 72 h, dont 8 h de réserve. Le délai est ambitieux, particulièrement avec un CDI. Si seulement 10–15 h par semaine sont disponibles, viser un pilote gratuit plutôt qu'une commercialisation complète.
Semaine
Charge cible
Livrable et condition de passage
S1 — fondations
18 h
Starter React/Inertia, environnement, Postgres, auth, tenant/membres, politiques, clients, premiers tests inter-tenant. Gate : accès croisé refusé.
S2 — métier
18 h
Tickets, interventions, affectation, statuts, listes mobiles, formulaire rapport, stockage photos. Gate : parcours terrain complet jusqu'au brouillon.
S3 — documents
18 h
Génération PDF, versionnement, partage sécurisé, email, PWA statique, restrictions de quota. Gate : rapport publié et consulté depuis un téléphone.
S4 — lancement
18 h
Stripe et essai, export minimal, tests, restauration, staging/prod, pilote, isoler le template ; inclut 8 h de réserve. Gate : recette P0 et documents contractuels pour vente.
 
Le chemin critique est identité/isolation → intervention → rapport → partage → recette. Développer une tranche de bout en bout le plus tôt possible. Ne pas sacrifier l'isolation, la sécurité fichier, la sauvegarde, le contrôle d'accès, ni les tests critiques. En cas de retard : retirer logo personnalisable, envoi email direct (copie du lien conservée), export automatisé (procédure sécurisée sur demande), puis abonnement automatisé (pilote privé sans facturation) ; jamais le parcours intervention–rapport. L'agenda visuel et les fiches équipements restent P1.
12.1. Backlog post-MVP
Premier mois : corriger les frictions du pilote, optimiser saisie et PDF, agenda visuel simple, enrichir modèles et personnalisation.
Ensuite : équipements et historique, formulaire client de demande, notifications et relances, générateur gratuit, exports enrichis. Prioriser à partir des usages et demandes réelles, pas du nombre de fonctions.
À n'envisager qu'après validation : offline synchronisé (conflits, chiffrement et rétention locale), signature formalisée après étude juridique, intégrations comptables et API publique, applications natives et automatisations.
12.2. Décisions et risques à valider
Risque ou hypothèse
Réduction du risque
Multi-métiers trop générique
Prospecter un segment précis tout en gardant un modèle flexible ; tester avec un second métier.
Temps de développement insuffisant
Limiter P0 et le nombre de plans, réutiliser le starter kit ; pilote gratuit si billing en retard.
Photos volumineuses ou réseau terrain médiocre
Compression, stockage privé, limites, retour réseau clair ; aucune promesse offline.
Erreur multi-tenant, paiement ou PDF
Tests adverses, transactions, idempotence, revue et recette bloquante.
Queue expérimentale
Version figée, test du worker en S1, interface Jobs ; basculer vers une implémentation PostgreSQL éprouvée si nécessaire.
Prix et demande non validés
Entretiens, cinq pilotes, mesure de renouvellement ; revoir l'offre au vu des usages.
Socle qui devient un projet à lui seul
Copie de template, interfaces minimales ; extraction différée jusqu'au deuxième usage réel.
 
Décisions restant à confirmer : nom et identité visuelle, domaine, segment de prospection initial, durée disponible réelle, tarif et quotas définitifs, hébergeur et gestion des sous-traitants, conservation contractuelle, validation des CGV/facturation, format de PDF souhaité par les pilotes.
12.3. Livrables attendus
Dépôt produit avec historique Git ; template SaaS documenté ; migrations, tests et CI ; application déployée et HTTPS ; PWA installable lorsque le navigateur le permet ; rapport PDF d'exemple ; procédure de sauvegarde et restauration ; guide prise en main utilisateur ; checklist recette signée ; documents contractuels validés avant vente. Ce cahier des charges est le référentiel initial : toute évolution de portée doit être chiffrée ou repoussée.
13. Références de conception
Consultées au 31 décembre 2026 ; vérifier les versions, prix et obligations applicables avant lancement.
AdonisJS — Installation et starter kits ; Choix de stack ; Migration v6 vers v7 et Node.js ; Déploiement.
AdonisJS — Lucid ; Queues (statut expérimental et driver DB) ; Drive.
MDN — PWA installables.
Stripe — événements webhook ; Checkout ; Customer Portal.
CNIL — identifier les rôles RGPD ; responsable et sous-traitant ; RGPD chapitre IV.
CNIL — sécurité des données ; sauvegardes ; journalisation.
Service Public — garantie légale de conformité ; CGV.
Google Keyword Planner : données de compte consultées pour ce projet, configuration décrite en section 1.2 ; fourchettes non cumulables.

