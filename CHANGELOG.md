# Changelog

Format inspiré de Keep a Changelog. Dates en UTC.

## [Non publié]

### 2027-01-02 — T10 · Stockage privé (US13, SVC-03)

- PostgreSQL refuse les clés incompatibles avec l’organisation, le fichier ou son type MIME. La migration 0018 ne réécrit aucune donnée.
- Une recette S3 locale sur HTTPS vérifie le pilote Drive, les permissions par compte, la restauration d’un JPEG privé et la suppression des objets témoins.

### 2027-01-02 — T20 · Image Docker et panne PostgreSQL (US23, NEG-23.04)

- Image Node 24 en plusieurs étapes, sans compte privilégié à l’exécution. La recette Docker isolée contrôle les migrations, le serveur, le worker, Sharp, les ressources compilées et la supervision.
- Si la session PostgreSQL échoue pendant une sonde de santé, la réponse reste un 503 JSON minimal sans cache.

### 2027-01-02 — T20 · Fermeture après échec de restauration

- Le lanceur de tests ferme AdonisJS même en cas d’erreur dans le nettoyage Japa. La recette négative vérifie que la restauration refuse un jeu incomplet et que le processus rend la main sans intervention.

### 2027-01-02 — T20 · Invitations après restauration (US24, NEG-24.05)

- La reprise locale révoque les invitations en attente sur la copie restaurée et refuse la reprise si une invitation reste active. Deux organisations fictives reproduisent une annulation postérieure à la sauvegarde.

### 2027-01-02 — T22 · Informations publiques du pilote (US21, CF-08)

- L’accueil présente les limites de l’essai et le tarif indicatif depuis la configuration produit. Les rubriques de mentions et de confidentialité restent provisoires. La validation juridique et comptable reste ouverte.

### 2027-01-02 — T14 · Accès au rapport partagé (NEG-16, NEG-21)

- Les pages de lecture et le téléchargement refusent les paramètres de requête avec une réponse 404 sans PDF. Le lien remis au client porte toujours le secret après le signe #.
- Quand un client ouvre un autre lien dans le même onglet, la page remplace le jeton et retire le fragment de la barre d’adresse. Un lien incomplet efface le jeton précédent et masque le bouton de consultation.
- La recette vérifie qu’un lien valide reste consultable durant la lecture seule, que sa révocation est immédiate et que les nouveaux partages et envois sont refusés. À l’expiration de la fenêtre de lecture, la session de consultation ne donne plus accès au PDF.

### 2027-01-02 — T16 · Installation mobile et galerie (US20, NEG-20.05)

- La page Mes organisations explique comment ajouter l’application à l’écran d’accueil sur iPhone, iPad et Android. Les consignes restent facultatives et rappellent que l’enregistrement nécessite une connexion.
- Le formulaire du rapport précise comment choisir une image de la galerie sans caméra et convertir une photo HEIC en JPEG.
- La recette à 360 px vérifie l’ouverture et la fermeture de l’aide au clavier, la largeur de la page et la sélection de fichiers sans caméra imposée. Un autre test vérifie le manifeste, les dimensions des icônes et le retrait ciblé d’un ancien cache à l’activation du service worker. L’installation sur appareil physique reste à vérifier.

### 2027-01-02 — T05 · Logo privé de l’entreprise (US06, NEG-06, NEG-14.08)

- Le propriétaire peut déposer, remplacer ou retirer son logo dans Mon entreprise. Le tableau de bord propriétaire affiche le logo actuel. Le serveur vérifie le contenu et le type déclaré, normalise en JPEG et décompte les octets du quota de stockage.
- Les migrations 0016 et 0017 ajoutent des références facultatives avec clés étrangères composites. Les rapports existants restent sans logo. Une nouvelle version conserve la référence privée choisie à la demande de publication, même si le logo change avant le traitement.
- Un logo remplacé sans utilisation dans une version est supprimé. Un logo référencé reste décompté, y compris si la génération échoue. Le retrait du logo courant ne modifie aucun PDF antérieur.

### 2027-01-02 — T04 · Sélection de l’organisation

- Si l’en-tête X-Tenant-ID est présent, sa valeur doit correspondre exactement à l’organisation de la route. Les tests couvrent les valeurs vides et multiples ainsi que les identifiants imbriqués dans les demandes d’invitation.

### 2027-01-02 — T22 · Contrôle de l’interface

- Sous Firefox, le lien ouvert dans l’onglet de vérification pouvait réafficher le jeton dans la barre d’adresse. Le formulaire le récupère avant la mise à jour de l’historique par Inertia.
- Chaque notification reçoit son propre identifiant pour éviter que la fermeture différée du message précédent masque le suivant.
- La notification distingue le premier démarrage et la réouverture selon l’état verrouillé en transaction. Les tests vérifient les messages de démarrage, de clôture et de réouverture.
- À 360 px, le bouton de transfert de propriété accepte une adresse longue sur plusieurs lignes. Les tests contrôlent la largeur du tableau de bord et du formulaire de transfert ouvert.
- Les badges secondaires utilisent une couleur plus contrastée. L’alerte de quota se déclenche à 90 % sans arrondi préalable.

### 2027-01-02 — UI · upgrade ciblé (branche `feat/ui-tailwind`)

- Notifications : le flash `success` était absent de la plupart des mutations (seules invitation et erreurs en posaient). Ajout d’un flash sur création/mise à jour/archivage client, création/édition/changement d’état ticket, création d’organisation, révocation/acceptation/transfert/désactivation membre, paramètres entreprise, demandes export/effacement, création/planning/état intervention, brouillon et photos de rapport. Le `<Toaster>` sonner existant les affiche ; vérifié en live.
- Formulaires : correction à la racine des labels inline désalignés (ticket « Motif », intervention, publication, partage) via une règle CSS `:has()` qui empile tout `<label>` contenant un `.field__input`, sans toucher les cases à cocher.
- Dashboard : état d’essai en badge et quotas (places, publications, stockage) en jauges avec alerte à ≥ 90 %.
- Arbitrage documenté : pas de rip-and-replace vers shadcn (le CSS maison est un design system cohérent et accessible) ; « V1 boutons dark » retiré (primaire inversé, contraste correct). Backlog UI complet dans `docs/ui-ameliorations.md`.
- Vérifications : `lint`, `typecheck`, `build` et `node ace test` (58/58) verts.

### 2027-01-02 — T18–22 · Recette locale du pilote

- T18 utilise le SDK officiel Stripe 23.4.0, MIT, compatible Node 24, pour signer les essais et vérifier les notifications sur le corps brut. Les événements sont dédupliqués en base puis traités après relecture de l’abonnement. Checkout et Portal ont été testés sur transport simulé.
- T19 ajoute les demandes d’export et d’effacement du propriétaire et la préparation manuelle d’une archive privée par `node ace privacy:export`. La remise et la purge suivent la procédure support.
- T20 ajoute le contrôle `node ace ops:check` et un exercice local de restauration PostgreSQL avec fichiers privés et suppression témoin.
- T21 génère le socle dans un répertoire neuf et vérifie séparément installation, migrations, tests, typage, lint et build.
- T22 remplace l’accueil de démonstration, avertit avant de quitter un compte rendu modifié et mesure les temps HTTP et PDF. Voir ADR-0005 et le guide du pilote pour les validations restantes.

### 2027-01-01 — T13–17 · Rapports, consultation privée et mobile

- PDFKit 0.22 produit une version figée à partir des données et photos privées. La correction conserve le PDF antérieur et invalide ses liens quand la nouvelle version est publiée.
- Démarrer `node ace queue:work` et planifier `node ace outbox:relay` toutes les cinq secondes. Après quatre distributions sans résultat et expiration du dernier délai de cinq minutes, le relais déclenche le traitement d’échec et libère les réservations de publication. Examiner les envois incertains avant toute nouvelle demande.
- Le lecteur échange le secret du fragment contre une session de quinze minutes. Chaque lecture vérifie la version, le lien et son expiration. Les essais de courriel utilisent un transport simulé.
- Le service worker limite son cache aux ressources statiques compilées. Le parcours Chromium à 360 px couvre la perte de réseau, la reprise, la photo, le PDF, la révocation et le retour arrière après déconnexion. Installation HTTPS sur appareil physique à vérifier.

### 2027-01-01 — T12 · Droits et quotas

- Droits relus sous verrou, passage en lecture seule à la fin de l’essai puis fin de consultation après 30 jours. Les invitations peuvent être révoquées en lecture seule.
- Le tableau de bord propriétaire affiche les places, les publications et les octets consommés ou réservés. Réservations PostgreSQL par opération, attribution de la dernière unité et changement de mois à Paris testés.

### 2027-01-01 — T10–11 · Photos privées et brouillons

- Sauvegarde avec version attendue, aperçu du texte, ajout, réordonnancement et retrait des photos. Les fichiers sont servis après contrôle d’accès à l’intervention, avec vérification de leur empreinte.
- Drive 4 (MIT, AdonisJS 7), SDK S3 3 et Sharp 0.35 (Apache 2.0) verrouillés pour Node 24. Stockage local privé pour les tests, S3 privé requis en production. Plafond de décodage retenu de 40 mégapixels, JPEG de sortie de 1 600 pixels maximum.
- Exécuter périodiquement `node ace files:prune` pour reprendre les suppressions et libérer les réservations des transferts abandonnés depuis plus d’une heure. Intégration S3 distante à vérifier en staging.

### 2027-01-01 — T08–09 · Interventions et planning

- Affectation, créneaux saisis en heure de Paris, détection des heures ambiguës et des chevauchements. Contrôle du client et du ticket par clés composites, transitions et corrections auditées.
- Planning par date et compteurs calculés sur la portée autorisée. Un technicien ne voit que ses affectations visibles. Le test Chromium couvre le parcours mobile de la fiche client au brouillon avec photo.

### 2027-01-01 — T07 · Tickets

- Création idempotente avec empreinte initiale, références locales sérialisées sous verrou, historique et transitions motivées. La clôture est refusée tant qu’une intervention reste active. Une réouverture motivée revient à l’état ouvert.

### 2026-12-31 — T06 · Navigation et sécurité

- Affichage de l’organisation active, navigation mobile et erreurs de formulaire. Politique CSP, en-tête no-referrer, contrôle PostgreSQL minimal sur GET /health et règle ESLint sur les imports du socle.
- Exemple sans SAV sur les invitations avec test A/B. Validation du clone complet en T21 et exploitation externe en T20.

### 2026-12-31 — T05 · Entreprise et clients

- Paramètres réservés au propriétaire, recherche paginée littérale, fiche, archivage et restauration. Versions contrôlées en transaction, audit sans coordonnées, tests de concurrence et parcours mobile Chromium.
- Logo facultatif différé au service de fichiers. Historique enrichi avec les tickets et interventions en T07 et T08.

### 2026-12-31 — T04 · Isolation des organisations

- Rejet des identifiants tenant dans le corps et la query, y compris imbriqués. Vérification des rôles entre onglets, révocation immédiate et clés étrangères composites des invitations et de l’audit.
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
