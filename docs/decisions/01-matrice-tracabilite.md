> Source : Google Drive (dossier ChatGPT), export du 2026-12-31.
> Spécification de référence — PAS une preuve d'implémentation ni d'exécution de tests.
> Ne pas renuméroter les identifiants F/N/R. Toute divergence → ADR daté, jamais d'édition masquée.

---

Matrice de traçabilité — SaaS Interventions et SAV
Référentiel de contrôle documentaire — MVP 4 semaines — v1.0
Le document fondateur du 31/12/2026 est retrouvé et lisible. Il contient exactement F-01…F-16, N-01…N-08 et R-01…R-11. Ce document relie les 35 identifiants à leurs sources, stories, tâches, tests existants dans les spécifications et compléments de recette à écrire. Une correspondance documentaire n’est pas une preuve d’implémentation, ni de passage des tests. La date de version du cahier n'est pas une date de validation.
Sources : Cahier fondateur v1.0 ; architecture et backlog ; stories ; recette négative et services ; index des fiches.
1. Politique de référence et statuts
Cahier initial = référence historique du besoin (F/N) et de la recette (R). D01 à D09 = décisions techniques ultérieures, notamment D06 route tenant. US01–25 = décomposition opérationnelle ; NEG-01.* à NEG-25.* = cas adverses ; SVC-01…10 = tests de services. T01–22 = tâches, pas exigences du cahier. R-01…11 sont critères de recette transversaux, pas une liste exhaustive du besoin.
Couvert = une correspondance explicite a été identifiée dans les documents ; partiel = précision, test ou décision manque. Conflit = dispositions incompatibles ou ambiguës à résoudre. Aucun statut « testé » ou « conforme » à ce stade. R-02, R-05, R-06, R-10 bloquent le pilote et la vente, R-09 bloque la vente ; R-09 peut être reporté en pilote privé gratuit sans Stripe, accès limité manuellement. Tous les autres critères applicables P0 restent à valider avant clôture, même s’ils ne font pas partie de cette liste critique.
Les bornes d'identifiants (p. ex. NEG-13.*) désignent tous les scénarios du groupe, les suffixes .xx après même préfixe désignent les cas correspondants. REC-R-xx et ADD-xx sont de nouveaux identifiants proposés pour traçabilité et tests à écrire, pas des tests existants. P0-S / P0-C inchangés. Aucun effort supplémentaire ne doit être présumé couvert par les 72 h ; utiliser réserve/replanifier en conservant gates.
Dans Git, copier le cahier original dans docs/decisions/00-cahier-des-charges.md, cette matrice dans docs/decisions/01-matrice-tracabilite.md. Ne jamais renuméroter F/N/R. Pour tout conflit non résolu, bloquer la tâche concernée ; décision motivée dans ADR, dates et impact sur tests. Ne pas modifier le cahier historique pour masquer une divergence.
2. Fonctionnalités F : correspondances
F-01 — Compte, vérification, connexion, récupération, création organisation, invitation à usage unique
Source : cahier §3. Stories : US01, US02, US03, US04. Backlog : T02–04.
Recette associée : NEG-01.* / 02.* / 03.* / 04.* ; SVC-04, SVC-07.
État documentaire : Correspondance directe ; US03 et US04 doivent aussi référencer F-01, en plus de F-02.
F-02 — Gestion des membres, invitation/renvoi/désactivation, dernier owner, transfert réauthentifié
Source : cahier §3. Stories : US03, US04, US05. Backlog : T03–04.
Recette associée : NEG-03.* / 04.* / 05.* ; SVC-02.03, SVC-04.03.
État documentaire : Couvert ; procédure manuelle auditée pour transfert au pilote.
F-03 — Mes interventions, pas d’auto-affectation, finances ou gestion des droits
Source : cahier §3. Stories : US05, US10, US11, US12, US18. Backlog : T03–04, T08–09.
Recette associée : NEG-05.* / 10.01 / 11.* / 12.01 / 18.01.
État documentaire : Couvert ; US11 et US10 doivent référencer F-03 en plus de F-08/F-07.
F-04 — Exploitation séparée, MFA, support autorisé et audité
Source : cahier §3. Stories : US23. Backlog : T06, T20.
Recette associée : NEG-23.* ; SVC-01.03, SVC-09.03–04.
État documentaire : Couvert.
F-05 — CRUD client, recherche nom/contact/ville, archive/restauration, historique et effacement
Source : cahier §4.1. Stories : US07, US19. Backlog : T05, T19.
Recette associée : NEG-07.* / 19.04–06 ; SVC-02.02/.05.
État documentaire : Couvert ; effacement doit traiter un client individuel, pas seulement organisation.
F-06 — Ticket indépendant, client, priorité, contact, historique et transitions motivées
Source : cahier §4.2. Stories : US08, US09, US07, US10. Backlog : T05, T07–08.
Recette associée : NEG-08.* / 09.* / 10.03 ; SVC-02.02.
État documentaire : Partiel : contact facultatif du ticket non explicité dans le schéma/US08. CF-04.
F-07 — Intervention directe ou liée au ticket, référence, adresse, assignation active et cohérence client
Source : cahier §4.3. Stories : US10, US11. Backlog : T08–09.
Recette associée : NEG-10.* / 11.* ; SVC-02.02/.03.
État documentaire : Couvert ; chevauchement simple = avertissement, non blocage.
F-08 — Planning en liste, filtres, tâches affectées et signalement chevauchement
Source : cahier §4.3. Stories : US10, US11, US18. Backlog : T08–09.
Recette associée : NEG-10.* / 11.* / 18.* ; SVC-02.05.
État documentaire : Couvert ; agenda glisser-déposer post-MVP P01.
F-09 — Exécution terrain, temps réels, correction owner motivée, transitions et historique
Source : cahier §4.3. Stories : US12, US13, US15. Backlog : T08, T11, T13.
Recette associée : NEG-12.* / 13.08 / 15.01 ; SVC-02.03.
État documentaire : Couvert, mais transition exceptionnelle à formaliser dans contrat. CF-05.
F-10 — Brouillon unique, résumé/actions/observations/recommandations, photos annotées
Source : cahier §4.4. Stories : US13, US14, US20. Backlog : T10–11, T13, T16.
Recette associée : NEG-13.* / 14.01 / 14.05 / 20.* ; SVC-03, SVC-10.
État documentaire : Attention : brouillon avant fin autorisé ; publication seulement après fin. CF-02.
F-11 — Aperçu, publication PDF A4, identité, version, photos, snapshot, correction immuable
Source : cahier §4.4. Stories : US06, US13, US14, US15. Backlog : T05, T11–13.
Recette associée : NEG-06.03–05 / 13.08 / 14.* / 15.* ; SVC-10.01–02.
État documentaire : Couvert ; vérifier pied de page, coordonnées/version, anciens liens révoqués. CF-01/03.
F-12 — PDF privé, lien copiable, email optionnel, accès limité, révocation, état d’envoi
Source : cahier §4.4. Stories : US14, US15, US16, US17. Backlog : T13–15.
Recette associée : NEG-14.07 / 15.04–05 / 16.* / 17.* ; SVC-03, SVC-04, SVC-07.
État documentaire : Conflit de rôle dans fiche US17 (owner seul), source et story : intervenant autorisé. CF-01.
F-13 — Dashboard scoped, à venir, tickets ouverts/en attente, rapports à publier
Source : cahier §4.5. Stories : US11, US18. Backlog : T09.
Recette associée : NEG-11.* / 18.* ; SVC-02.05.
État documentaire : Couvert.
F-14 — CSV clients/tickets/interventions, ZIP PDF/métadonnées, export fin d’accès, purge
Source : cahier §4.5. Stories : US19, US21, US24. Backlog : T19–20.
Recette associée : NEG-19.* / 21.05–06 / 24.05 ; SVC-03, SVC-08.
État documentaire : Couvert ; export manuel sécurisé acceptable en pilote.
F-15 — PWA en ligne, manifest/HTTPS, galerie, responsive, coupure, aucun cache privé
Source : cahier §5.3. Stories : US02, US13, US20. Backlog : T16–17.
Recette associée : NEG-02.05 / 13.07 / 20.* ; SVC-07, SVC-10.03–04.
État documentaire : Partiel : avertir avant de quitter saisie non enregistrée et matrice navigateurs à tester explicitement. CF-06.
F-16 — Essai sans carte, offre unique, quotas, Stripe, droits serveur, expiration
Source : cahier §9.3 et §2.2. Stories : US03, US04, US21, US22. Backlog : T03, T12, T18.
Recette associée : NEG-03.05 / 04.05 / 21.* / 22.* ; SVC-02.03, SVC-05.
État documentaire : Couvert ; P0-C Stripe conditionnel au lancement payant ; vérifier date d’essai, mois Europe/Paris.
3. Exigences non fonctionnelles N
N-01 — Isolation et authentification, sessions, CSRF, tenant, Bouncer, FK composite, secrets/logs
Source : cahier §9.1. Stories : US01, US02, US03, US04, US05, US07, US08, US09, US10, US11, US12, US13, US14, US15, US16, US17, US18, US19, US21, US22, US23, US24, US25. Backlog : T02–04, T06–21.
Recette associée : NEG-01–25 (cas applicables) ; SVC-02.02–04, SVC-07.02–04, SVC-09.04.
État documentaire : D06 précise le tenant de route plutôt que session ; conserver sécurité, voir CF-07.
N-02 — Fichiers privés, JPEG/PNG/WebP ≤10 Mo, 10 photos, EXIF supprimées, jeton 256 bits + révocation
Source : cahier §9.2. Stories : US06, US13, US14, US15, US16, US17, US19. Backlog : T05, T10–11, T13–15, T19.
Recette associée : NEG-06.02–03 / 13.* / 14.05–08 / 15.* / 16.* / 17.* / 19.03 ; SVC-03, SVC-04, SVC-07, SVC-10.
État documentaire : Couvert.
N-03 — Données personnelles, rétention, droits, contrats/sous-traitants, incidents, purge
Source : cahier §9.4. Stories : US19, US22, US23, US24. Backlog : T18–21.
Recette associée : NEG-19.* / 22.07–08 / 23.* / 24.05 ; SVC-08.04, SVC-09.04.
État documentaire : Partiel : liste contractuelle, pages publiques et preuve d’exercice des droits à rattacher à gate de vente. CF-08.
N-04 — P95 <500 ms (hors upload, 100 tenants / 10 utilisateurs concurrents) ; PDF 10 photos <30 s nominal
Source : cahier §10. Stories : US11, US13, US14, US18, US23. Backlog : T09–10, T13, T17, T20–22.
Recette associée : SVC-02.05, SVC-10.01 ; NEG-11.03.
État documentaire : Partiel : P95 explicitement défini dans architecture mais protocole/seuil de mesure non identifié par cas. CF-09.
N-05 — Objectif interne 99,5 % mensuel sans SLA, monitoring HTTP/DB/stockage/worker/jobs
Source : cahier §10. Stories : US23, US24. Backlog : T20–21.
Recette associée : NEG-23.04–05 / 24.02 ; SVC-09.01/.03.
État documentaire : Partiel : alerte documentée, calcul disponibilité et période de mesure à formaliser. CF-10.
N-06 — Backup chiffré quotidien hors machine, RPO 24 h/RTO 8 h cibles, restore réel avant pilote
Source : cahier §10. Stories : US24, US19. Backlog : T19–20.
Recette associée : NEG-24.* / 19.05 ; SVC-03.06, SVC-08.*.
État documentaire : Couvert ; exécution réelle indispensable.
N-07 — Accessibilité : contrastes, labels, clavier, focus, redimensionnement, erreurs
Source : cahier §10. Stories : US01, US02, US07, US08, US10, US11, US13, US14, US16, US20. Backlog : T06, T16–17, T21.
Recette associée : NEG-20.05 ; SVC-10.03–04 ; critère accessibilité gate S3.
État documentaire : Partiel : pas de recette clavier/contraste dédiée avec cas test distincts. CF-06.
N-08 — Logs structurés, request_id, minimisation, alertes erreurs/jobs/espace/indisponibilité
Source : cahier §10. Stories : US23, US24. Backlog : T06, T20.
Recette associée : NEG-23.* / 24.02 ; SVC-06.03–04, SVC-09.03–04.
État documentaire : Couvert ; rétention initiale proposée six mois à valider.
4. Recette R : critères originaux et scénario de bout en bout
R-01 — Couvert
Critère original (cahier §11) : Un nouveau compte vérifie son email, crée son espace, invite un technicien ; le technicien accepte une seule fois et voit uniquement son affectation.
Stories : US01, US03, US04, US05, US10, US11. Backlog : T02–04, T08–09, T17.
Tests de référence : NEG-01.* / 03.* / 04.* / 05.* / 10.01 / 11.01 ; SVC-04.01/.03.
REC-R-01 (à créer et exécuter) : Créer compte vérifié, tenant, inviter technicien, accepter une fois, affecter tâche A1 ; vérifier seconde acceptation refusée, seules tâches de A1 visibles.
R-02 — Couvert ; bloquant pilote et vente
Critère original (cahier §11) : Deux organisations A/B avec données identiques : tenter lecture, mutation, changement d'état, fichier, export, partage, job et relation croisée de B par A est refusé sans fuite de contenu.
Stories : US03, US05, US07, US08, US09, US10, US11, US13, US14, US15, US16, US17, US18, US19, US21, US22, US23, US24, US25. Backlog : T04 puis T05–21.
Tests de référence : NEG-03.01–04/.06–07 / 07.02 / 08.02/.04 / 09.05 / 10.02–03 / 11.02 / 13.01/.04–05 / 14.02/.07 / 15.02 / 16.02–03 / 17.02 / 18.02 / 19.01 / 22.01 / 23.03/.05 / 24.05 ; SVC-02.02, SVC-03.03, SVC-06.04.
REC-R-02 (à créer et exécuter) : Fixtures A/B identiques. Appeler toutes routes/actions avec IDs B depuis A, vérifier lecture, liste, agrégat, mutation, statut, fichiers, export, partage, jobs et INSERT direct FK ; DB/fichiers/quotas/outbox inchangés.
R-03 — Couvert ; test E2E combiné à créer
Critère original (cahier §11) : Un gestionnaire crée un client puis un ticket, planifie deux interventions, suit les états et clôture le ticket après résolution ; clôture bloquée si travail actif.
Stories : US07, US08, US09, US10, US11, US12, US14. Backlog : T05, T07–09, T17.
Tests de référence : NEG-07.04 / 08.02–05 / 09.* / 10.* / 12.*.
REC-R-03 (à créer et exécuter) : Owner crée client, ticket, DEUX interventions. Démarre/termine une seulement, résout, tente clôturer alors qu’une autre active : 409. Terminer l’autre, clôturer ; vérifier historique et publication sans résolution automatique.
R-04 — Couvert ; CF-01/02/03/06
Critère original (cahier §11) : Sur mobile, le technicien démarre, saisit les actions et ajoute deux photos ; termine, prévisualise, publie ; le PDF contient les seules données client autorisées.
Stories : US06, US10, US12, US13, US14, US16, US20. Backlog : T05, T08, T10–11, T13–14, T16–17.
Tests de référence : NEG-12.* / 13.* / 14.* / 16.02–03 / 20.* ; SVC-03.01/.05, SVC-10.01/.03.
REC-R-04 (à créer et exécuter) : À 360 px et sur appareils test, technicien affecté démarre, saisit actions, joint 2 photos, termine, prévisualise, publie, télécharge et partage ; PDF contient identité, version, pagination, données client autorisées et exclut notes internes.
R-05 — Couvert ; bloquant pilote et vente
Critère original (cahier §11) : Deux publications simultanées ne créent qu'une version ni double quota ; échec simulé du stockage donne une erreur récupérable et libère la réservation en cas d'échec définitif.
Stories : US13, US14, US15, US21. Backlog : T10, T12–13, T17.
Tests de référence : NEG-13.07 / 14.03–04/.06 / 15.03/.05–06 / 21.03–04/.07 ; SVC-02.03, SVC-03.04, SVC-06.02–03.
REC-R-05 (à créer et exécuter) : Deux connexions réelles publient simultanément même rapport et dernière capacité : une version, un fichier logique, compteur correct. R2 panne définitive puis retry : aucune version accessible ni double quota, réservation libérée.
R-06 — Couvert ; bloquant pilote et vente ; CF-03
Critère original (cahier §11) : Après correction, nouvelle version immuable et ancienne version conservée ; ancien lien révoqué. Jeton expiré ou révoqué ne donne accès ni page ni fichier.
Stories : US14, US15, US16, US17. Backlog : T13–15, T17.
Tests de référence : NEG-14.07–08 / 15.* / 16.* / 17.03 ; SVC-03.03/.06, SVC-07.03–04, SVC-10.01.
REC-R-06 (à créer et exécuter) : Publier v1, obtenir lien/session, correction v2 réussie : v1 hash inchangé et interne accessible, lien/session v1 refusés page et PDF ; échec correction conserve v1/lien jusqu’au succès. Tester expiration.
R-07 — Couvert
Critère original (cahier §11) : Photos invalides/trop grandes refusées, quotas appliqués côté serveur, métadonnées supprimées, fichiers orphelins nettoyés.
Stories : US06, US13, US14, US21. Backlog : T05, T10, T12–13.
Tests de référence : NEG-06.03 / 13.02–07 / 14.05–06 / 21.03–04 ; SVC-03.04–05, SVC-10.02.
REC-R-07 (à créer et exécuter) : Uploader JPEG/PNG valides avec EXIF, vérifier réencodage, dimensions/absence GPS. Refuser faux MIME, HEIC, fichier >10 Mo, 11e photo et dépassement concurrent ; simuler crash et cleanup.
R-08 — Couvert avec complément CF-06
Critère original (cahier §11) : Coupure réseau pendant saisie : aucun faux succès ; reprise manuelle, pas de contenu privé dans le cache du service worker ; déconnexion purge tout état privé en mémoire.
Stories : US02, US03, US13, US20. Backlog : T04, T10–11, T16–17.
Tests de référence : NEG-02.05 / 03.03–04 / 13.07 / 20.* ; SVC-07.03, SVC-10.04.
REC-R-08 (à créer et exécuter) : Couper réseau durant saisie/upload, aucun faux succès ni queue cachée ; saisie en mémoire, avertissement fermeture, retry manuel après revalidation. Inspecter SW/cache/localStorage/IndexedDB, logout et compte B.
R-09 — Couvert ; bloquant vente, report permis seulement pilote privé gratuit sans Stripe
Critère original (cahier §11) : Essai, paiement réussi, incident, annulation et doublon/rejeu webhook donnent les bons droits ; accès en lecture et export conservés pendant le délai prévu.
Stories : US03, US04, US19, US21, US22. Backlog : T03, T12, T18–19, T21.
Tests de référence : NEG-04.05 / 19.06 / 21.* / 22.* ; SVC-02.03, SVC-05.*.
REC-R-09 (à créer et exécuter) : Cloner tenant essai ; multiplier paiements/renouvellements/annulation/grace/expiration dans Stripe test, rejouer événement signé et désordonné, falsifier retour navigateur. Vérifier read_only 30 j et export, réactivation avant purge.
R-10 — Couvert ; bloquant pilote et vente
Critère original (cahier §11) : Restauration réelle en staging depuis sauvegarde, PDF lisibles, accès tenant inchangé ; test de procédure d'incident, suppression et export.
Stories : US19, US23, US24. Backlog : T19–21.
Tests de référence : NEG-19.* / 23.02–05 / 24.* ; SVC-03.06, SVC-08.*, SVC-09.03–04.
REC-R-10 (à créer et exécuter) : Réaliser backup chiffré DB/objets, restore staging isolé, chronométrer RPO/RTO, vérifier PDF/checksum et accès A/B, réappliquer suppressions/révocations ; simuler demande export et incident avec runbook.
R-11 — Couvert
Critère original (cahier §11) : Clonage du template SaaS sur une nouvelle instance : inscription, organisation, invitation, contrôle d'accès et configuration plan fonctionnent sans module SAV.
Stories : US01, US03, US04, US05, US21, US25. Backlog : T01–04, T06, T12, T21.
Tests de référence : NEG-25.* / 03.06 / 04.06 / 21.02 ; SVC-01.01–04, SVC-02.01–04, SVC-09.01–02.
REC-R-11 (à créer et exécuter) : Cloner starter vierge sans field_service ; installer, migrer, démarrer ; créer 2 tenants, invitation, droits et plan fictif ; aucun import SAV ni secret/base/bucket d’un autre projet ; CI passe.
5. Écarts et compléments à traiter
Les rapprochements ci-dessous exposent des lacunes et divergences, même si les identifiants sont tous résolus. Trois clarifications (CF-01/02/03) correspondent aux prescriptions déjà présentes dans le cahier et les stories. CF-07 constitue un raffinement D06 déjà consigné ; les autres décisions restent à confirmer et les nouveaux tests à écrire.
CF-01 — Autorisation d’envoi du rapport (F-12, R-04)
Constat : Le cahier §3 et §5.1 autorise le technicien affecté à publier et partager ses rapports ; US17 dit intervenant autorisé, mais la fiche US17, §2, indique « Owner seul ».
Règle ou décision : Aligner la fiche sur le cahier : owner du tenant OU technician assigné actif, rapport de l'intervention autorisée et version courante publiée, autorisation et entitlement revérifiés au moment de créer l'envoi et au worker. Ne pas élargir aux collègues, membres désactivés ou autre tenant. Copie seule en repli pilote.
Recette complémentaire : ADD-01 : POS-17 tech assigné + owner, NEG-17 tech non assigné, désactivé après enqueue, lien non-current, droits read_only ; vérifier zéro email/job invalide. T15/T17.
CF-02 — Brouillon et publication (F-10, R-04)
Constat : T11 dit « aucun rapport tant que non terminé », contraire à US13 et au parcours technicien qui rédige pendant in_progress.
Règle ou décision : Clarifier : brouillon unique enregistrable pendant intervention affectée en cours, ou terminée avant publication ; preview autorisé, aucun PDF publié/partage avant completed. Ne pas confondre rapport logique, brouillon et version publiée. Cas planned selon politique validée, pas de publication.
Recette complémentaire : ADD-02 : sauvegarde brouillon in_progress, relecture après reload, publish refusé en cours puis autorisé completed. NEG-14.01 ; T11/T13/T17.
CF-03 — Révocation à la correction et contenu du PDF (F-11/F-12, R-06)
Constat : La fiche US15, §2, parle de lien précédent « défini explicitement ». Cahier §4.4, US15 et NEG-15.04 imposent la révocation des anciens liens au succès de la correction. Le contenu PDF original impose aussi la version, l'identité et la pagination.
Règle ou décision : Préciser que la même transaction de publication révoque les liens des versions remplacées ; sessions déjà échangées sont invalidées à chaque lecture ; en cas d'échec, v1/lien v1 restent valides jusqu'à succès. Conserver PDF v1 immuable côté interne. Tester identité/coordonnées, version et pied de page.
Recette complémentaire : ADD-03 : test transaction v1→v2, session de lecture v1 et téléchargement direct refusés ; comparer hash v1, vérifier le numéro de version/pagination, notes internes exclues. T13–14.
CF-04 — Contact facultatif de ticket (F-06)
Constat : Le cahier §4.2 exige contact facultatif, mais US08 et schéma tickets du complément ne le définissent pas. Pas de preuve qu'il s'agit du contact client ou d'un contact spécifique au ticket.
Règle ou décision : Décision à faire avant migration T07 : clarifier contact facultatif comme référentiel client ou donnée propre au ticket (proposition champ contact libellé et coordonnées optionnelles validées, minimisées, accessibles owner/technicien lié selon nécessité). Ne pas ajouter de champ obligatoire ni répliquer des données sans finalité.
Recette complémentaire : ADD-04 : crée ticket avec/sans contact ; format/taille invalide refusé ; pas de fuite du contact B ou du ticket non assigné ; valider DTO. T07.
CF-05 — Clôture exceptionnelle intervention en cours (F-09, R-03/R-04)
Constat : US12 prévoit clôture exceptionnelle avec motif gestionnaire, mais l'état de destination et incidence sur rapport/quota ne sont pas explicitement décidés. Le cahier interdit annulation normale après démarrage.
Règle ou décision : Formaliser ADR de machine à états avant T08 ; proposition d'une clôture exceptionnelle par owner avec motif et audit, conserver heures réelles et historique ; définir destination et si PDF autorisé, ne pas inventer une transition par PATCH générique. Test NEG-12.05 maintenu.
Recette complémentaire : ADD-05 : owner sans motif refus; tech interdit ; owner avec motif selon ADR, audit et transitions idempotentes ; aucune disparition de travail. T08.
CF-06 — PWA, accessibilité et navigateurs (F-15, N-07, R-08)
Constat : Le cahier §5.3 exige avertissement fermeture de saisie non sauvée, Chrome Android, Safari iOS et Firefox/Chrome bureau ; US20/NEG proposent perte réseau, mémoire, purge, mais pas de test distinct avertissement et accessibilité clavier/contraste.
Règle ou décision : Ajouter matrice de recette appareils et tests navigation clavier/focus, labels/erreurs, contrastes et viewport 360 px, fermeture saisie non enregistrée (limites navigateur documentées), alternative galerie/installation web. Pas de stockage privé persistant.
Recette complémentaire : ADD-06A : Playwright clavier/zoom/labels/focus et outil contraste ; ADD-06B : revue manuelle iOS/Android, Chrome/Firefox ; ADD-06C : avant départ saisie non sauvegardée, avertissement ou limitation documentée et absence cache. T16–17.
CF-07 — Tenant de route vs session (N-01, F-01/03, R-02)
Constat : Cahier §3/§9.1 exprime tenant courant en session et rejet ancien onglet après changement. D06 de l'architecture remplace explicitement cette autorité par route /app/:tenantId et membership validé à chaque requête.
Règle ou décision : Conserver le choix D06, déjà explicité. Ne jamais écrire dans B depuis formulaire A. Ancien onglet valide pour A s'il reste membre actif, corps discordant refusé, bascule ne donne pas les droits de B. Inscrire D06 comme ADR de supersession, pas modification silencieuse du texte historique.
Recette complémentaire : ADD-07 : deux onglets A/B, user owner A/technician B ; former A et B, route A+body B refusée, opération route A autorisée seulement dans A, droits de B distincts ; après revoke A, tout accès refusé. NEG-03.03/.04 ; T04.
CF-08 — Prérequis commerciaux et protection des données (N-03, F-16)
Constat : Le cahier §9.4 et §5.2 prévoit pages accueil/tarifs/mentions/privacy, CGV B2B, DPA, liste sous-traitants, registre, droits, incident et validation facturation ; US22 et T21 citent gate vente, mais pas de checklist complète assignée aux tâches.
Règle ou décision : Ajouter un lot de recette documentaire T19 (droits, export, effacement, incident) et T21 (pages, politique, contrats, fournisseurs, facturation et validation compétente) ; tant que non validé, pas de vente. Ne pas considérer les modèles/mentions comme validation juridique.
Recette complémentaire : ADD-08A : pages publiques accessibles sans session et sans données privées ; ADD-08B : procédure droit/incident simulée avec preuve ; ADD-08C : checklist revue par responsable compétent, version/date, aucun abonnement réel si non validée. T19/T21.
CF-09 — Mesure N-04
Constat : Architecture reprend P95 500 ms et PDF 30 s ; SVC-02.05 prévoit plan/performance de jeu de données et SVC-10.01 PDF. Manque protocole HTTP mesurable et critère formel.
Règle ou décision : Spécifier jeu fictif 100 tenants, 10 utilisateurs concurrents, scénario listes/clôture/GET détail/login hors upload, timestamps/percentile, warmup séparé, environnement et dataset décrits ; p95 <500 ms en conditions fixées, PDF 10 photos <30 s nominal (mesurer délai demande→published). Si non atteint, résultat non conforme ; pas de promesse.
Recette complémentaire : ADD-09A : rapport benchmark P95 + distribution, charge et taux d'erreurs ; ADD-09B : PDF 10 photos, chrono/état, 30 s cible ; T17/T20/T22.
CF-10 — Mesure N-05
Constat : Objectif de disponibilité 99,5 % mensuel sans SLA et alertes existent, pas de test dédié au calcul et budget d'erreurs.
Règle ou décision : Définir sonde HTTP externe, période, méthode disponibilité observée = sondes OK / sondes attendues, distinguer panne/maintenance selon règle écrite ; mesurer sur mois réel seulement, pas simuler un mois de disponibilité. Alerter composants et état inconnu, noter absence d'historique au pilote.
Recette complémentaire : ADD-10 : simulation indisponibilité HTTP/DB/R2/worker, sondes et alertes, calcul fixture mixte ; rapport mensuel après observation. T20.
6. Traçabilité inverse par story
US01 — Créer et vérifier son compte (P0-S, T02, F-01) : F-01, N-01, N-07, R-01, R-11 ; NEG-01.*. POS-01.* dans la fiche individuelle.
US02 — Se connecter, se déconnecter et récupérer l'accès (P0-S, T02, F-01) : F-01, F-15, N-01, N-07, R-08 ; NEG-02.*. POS-02.* dans la fiche individuelle.
US03 — Créer, sélectionner et changer d'organisation (P0-S, T03–04, F-02) : F-01, F-02, F-16, N-01, R-01, R-02, R-08, R-09, R-11 ; NEG-03.*. POS-03.* dans la fiche individuelle.
US04 — Inviter et accueillir un membre (P0-S, T03, F-02) : F-01, F-02, F-16, N-01, R-01, R-09, R-11 ; NEG-04.*. POS-04.* dans la fiche individuelle.
US05 — Gérer les membres et les autorisations (P0-S, T03–04, F-02/03) : F-02, F-03, N-01, R-01, R-02, R-11 ; NEG-05.*. POS-05.* dans la fiche individuelle.
US06 — Personnaliser les informations de l'entreprise (P0-S, T05, F-11) : F-11, N-02, R-04, R-07 ; NEG-06.*. POS-06.* dans la fiche individuelle.
US07 — Gérer les clients et leur historique (P0-S, T05, F-05) : F-05, F-06, N-01, N-07, R-02, R-03 ; NEG-07.*. POS-07.* dans la fiche individuelle.
US08 — Enregistrer une demande SAV (P0-S, T07, F-06) : F-06, N-01, N-07, R-02, R-03 ; NEG-08.*. POS-08.* dans la fiche individuelle.
US09 — Suivre et clôturer un ticket (P0-S, T07, F-06) : F-06, N-01, R-02, R-03 ; NEG-09.*. POS-09.* dans la fiche individuelle.
US10 — Créer, affecter et planifier une intervention (P0-S, T08, F-07) : F-03, F-06, F-07, F-08, N-01, N-07, R-01, R-02, R-03, R-04 ; NEG-10.*. POS-10.* dans la fiche individuelle.
US11 — Afficher le planning et les tâches attribuées (P0-S, T09, F-08) : F-03, F-07, F-08, F-13, N-01, N-04, N-07, R-01, R-02, R-03 ; NEG-11.*. POS-11.* dans la fiche individuelle.
US12 — Exécuter et terminer mon intervention (P0-S, T08, F-09) : F-03, F-09, N-01, R-03, R-04 ; NEG-12.*. POS-12.* dans la fiche individuelle.
US13 — Rédiger un rapport et joindre des photos (P0-S, T10–11, F-10) : F-09, F-10, F-11, F-15, N-01, N-02, N-04, N-07, R-02, R-04, R-05, R-07, R-08 ; NEG-13.*. POS-13.* dans la fiche individuelle.
US14 — Publier et télécharger un rapport PDF (P0-S, T12–13, F-11) : F-10, F-11, F-12, N-01, N-02, N-04, N-07, R-02, R-03, R-04, R-05, R-06, R-07 ; NEG-14.*. POS-14.* dans la fiche individuelle.
US15 — Corriger un rapport publié sans altérer l'original (P0-S, T13, F-11) : F-09, F-11, F-12, N-01, N-02, R-02, R-05, R-06 ; NEG-15.*. POS-15.* dans la fiche individuelle.
US16 — Partager un rapport privé avec le client (P0-S, T14, F-12) : F-12, N-01, N-02, N-07, R-02, R-04, R-06 ; NEG-16.*. POS-16.* dans la fiche individuelle.
US17 — Envoyer le lien par email et connaître son état (P0-S facultatif si copie conservée, T15, F-12) : F-12, N-01, N-02, R-02, R-06 ; NEG-17.*. POS-17.* dans la fiche individuelle.
US18 — Obtenir une synthèse de l'activité (P0-S, T09, F-13) : F-03, F-08, F-13, N-01, N-04, R-02 ; NEG-18.*. POS-18.* dans la fiche individuelle.
US19 — Exporter ou demander l'effacement des données (P0-S, T19, F-14) : F-05, F-14, N-01, N-02, N-03, N-06, R-02, R-09, R-10 ; NEG-19.*. POS-19.* dans la fiche individuelle.
US20 — Utiliser l'application PWA en intervention (P0-S, T16–17, F-15) : F-10, F-15, N-07, R-04, R-08 ; NEG-20.*. POS-20.* dans la fiche individuelle.
US21 — Disposer d'un essai et de limites lisibles (P0-S, T12, F-16) : F-14, F-16, N-01, R-02, R-05, R-07, R-09, R-11 ; NEG-21.*. POS-21.* dans la fiche individuelle.
US22 — Souscrire, renouveler et résilier l'abonnement (P0-C, T18, F-16) : F-16, N-01, N-03, R-02, R-09 ; NEG-22.*. POS-22.* dans la fiche individuelle.
US23 — Exploiter le service sans accès abusif aux clients (P0-S, T06/20, F-04 / N-08) : F-04, N-01, N-03, N-04, N-05, N-08, R-02, R-10 ; NEG-23.*. POS-23.* dans la fiche individuelle.
US24 — Sauvegarder et restaurer sans fuite (P0-S, T20, N-06) : F-14, N-01, N-03, N-05, N-06, N-08, R-02, R-10 ; NEG-24.*. POS-24.* dans la fiche individuelle.
US25 — Réutiliser le starter sur un autre SaaS (P0-S, T06/21, R-11) : N-01, R-02, R-11 ; NEG-25.*. POS-25.* dans la fiche individuelle.
7. Gates et contrôle par les agents
Avant PR, relever le ou les F/N/R dans la matrice, l’US, T, NEG/POS, SVC (si dépendance externe) ; tout code ou test doit être justifié par une source. Vérifier la réciproque : aucune exigence non attribuée ou cas critique absent. Si un test ne s’applique pas, justifier explicitement, pas de skip implicite.
Après PR : artifact CI avec commandes et résultats réels, jeu A/B, tests négatifs et positifs, preuve R-xx (futur REC-R-xx), résultats staging pour dépendances ; vérifier aucun effet non autorisé dans DB, quotas, objets, outbox, paiement. Les mesures N-04 à N-08 sont documentées et doivent être réellement réalisées selon critères.
Avant pilote : R-01–08, R-10–11 applicables vérifiés, restauration réelle, aucun défaut bloquant. Avant vente : R-09 + checklist N-03 et F-16 validée. Les éventuels replis du cahier sont explicites (logo, email direct, export automatisé, paiement).
T01 et T06 contrôlent le socle et N-01/N-05/N-08 ; T17 est recette mobile/transverse ; T20–21 livrent exploitation et validation ; T22 réserve uniquement pour imprévus et tests, pas nouvelles fonctionnalités. Planifier explicitement les ADD et REC dans ces tâches sans promettre de capacité.
Indépendamment des IDs F/N/R, contrôler les autres exigences littérales du cahier : budget indicatif 30–60 €/mois hors commissions/domaine/support (devis à vérifier ; pas une dépense engagée), objectif cinq pilotes dont trois actifs deux fois/semaine après deux semaines, premier rapport en moins de cinq minutes, trois intentions de paiement/abonnements distingués, site public et livrables doc. Elles ne deviennent pas magiquement couvertes par les 35 IDs. Reporter leur mesure ou décision dans recette produit et journal de suivi.
Bilan : 35/35 identifiants fondateurs résolus, aucun identifiant orphelin au niveau du référentiel ; dix écarts/compléments identifiés (dont D06 déjà arbitré). 11 scénarios REC-R proposés et compléments ADD, pas d’exécution. Documentation seulement.

