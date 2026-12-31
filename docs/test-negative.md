> Source : Google Drive (dossier ChatGPT), export du 2026-12-31.
> Spécification de référence — PAS une preuve d'implémentation ni d'exécution de tests.
> Ne pas renuméroter les identifiants F/N/R. Toute divergence → ADR daté, jamais d'édition masquée.

---

Cahier de recette — Cas négatifs et tests des services
MVP quatre semaines — Interventions et SAV — Version 1.0, 31 décembre 2026
Ce référentiel définit les actions qui doivent être REFUSÉES, les erreurs contrôlées et les comportements à vérifier en cas de panne, pour les 25 user stories du MVP. Un test négatif doit lui-même RÉUSSIR dans Japa ou Playwright : il affirme que l'action interdite a échoué de la manière attendue et qu'aucun effet non autorisé n'a eu lieu. Il complète le cahier fonctionnel, les stories et l'architecture. Ce document est une spécification de tests à implémenter, non un rapport d'exécution ou une garantie d'exhaustivité de sécurité.
1. Règles d'exécution et jeu de données
Fixture A et B : deux organisations avec noms/clients similaires, ownerA/ownerB ; techA1 affecté à intervention A1, techA2 non affecté, techB ; membre disabledA, userX sans membership, user non vérifié, opérateur authentifié distinct. Ajouter multiMember (actif A et B avec rôles différents), dernier owner, invitation pending/revoked/expired, tenant trial/active/grace/read_only/expired.
Chaque organisation contient clients actifs/archivés, tickets ouverts/en cours/en attente/résolus/clos, interventions draft/planned/in_progress/completed/cancelled, rapports brouillon/generating/published/failed, version v1/v2, photos privées et liens valides/révoqués/expirés. Fixer l'horloge UTC dans tests (limites de mois Europe/Paris et changement d'heure).
Tests Japa fonctionnels sur PostgreSQL réel, transaction/fixtures isolées ; unitaires règles et services ; Playwright bureau/360 px/mobile et cache. Doubles R2/Stripe/mail pour CI ; vrais composants staging sur données fictives uniquement (pas de comptes de production, pas de paiement réel).
Pour chaque refus, comparer avant/après DB, files, usage/quota, outbox, sessions et événements fournisseur pertinents. Aucun effet métier, pas de fuite ni de secret. Audit de sécurité minimal et réponse générique permis. Les erreurs de validation ne doivent pas écho d'un contenu dangereux.
Réponses attendues pour JSON : 401 non connecté ; 403 action interdite dans périmètre connu ; 404 pour identifiant hors tenant/inexistant (éviter oracle), 409 état/version/quota/conflit, 422 validation, 413 fichier trop gros, 429 débit, 5xx générique récupérable. En HTML/Inertia, redirection et retour erreurs correspondant au statut métier, ne pas afficher de succès.
Exécuter séries paramétrées par acteur, action, ressource et état. Un seul test data-driven peut couvrir plusieurs cas ; les lignes ci-dessous sont scénarios, pas autant de fichiers manuels. Les tests de blocage P0 doivent être verts au sprint concerné, les échecs fournisseur simulés ne deviennent pas du « skipped » permanent. Les critères positifs figurent dans les stories ; SVC contient des tests positifs et négatifs dédiés aux services. Les fonctionnalités post-MVP ont leurs propres fichiers de recette.
2. Matrice transversale à appliquer à CHAQUE route et requête

Acteur / contexte
Lecture et liste
Création / mutation / administration
Visiteur non authentifié
Login/marketing seulement ; /share capacité limitée. Routes privées 401/redirect.
Toutes mutations privées 401 ; POST publics seulement avec validation/CSRF/rate-limit.
User vérifié sans membership
Liste de ses propres espaces uniquement ; aucun objet du tenant.
Création tenant autorisée ; toute écriture dans tenant non membre refus.
Technician actif A
Ses tâches, contexte client/ticket nécessaire, propres rapports ; aucun accès global ou données B.
Exécuter/éditer brouillon/publier/partager sa tâche si état/droits ; membres, planification, branding, paiement, export, purge interdits.
Owner actif A
Données et paramètres A ; aucun accès B ni ops.
Actions owner validées A ; refus B, statut illégal, quota, version, injection.
Membre désactivé / email non vérifié
Aucune donnée tenant ; vérification/session compte limitée.
Aucune mutation tenant même via ancienne session, job ou accès direct.
Tenant read_only / expired
Read_only : lecture & export dans fenêtre ; expired : accès produit interdit.
Read_only : nouveaux dossiers, upload, publication, partage, invitation interdits. Révocation et demande purge permises.
Client lien valide / expiré
Une seule version via capacité active ; expiré/révoqué : aucune lecture.
Aucune mutation métier, aucun accès compte/tenant, rééchange hors scope refusé.
Opérateur / système
Metadata/ressource définie par autorisation et tenant ; défaut pas d'accès métier.
Action explicitement autorisée uniquement ; job scoped et idempotent, pas de support global.
Tout acteur — validation
IDs B, query pagination/tri, champs cachés, relation parent : jamais fuite B ou notes privées.
CSRF, mass assignment, ID B/parent B, version obsolète, input invalide, rejeu, race, limites : erreur contrôlée et pas d'effet.

Pour les listes et compteurs, créer mêmes noms/références distincts en A et B ; ne jamais renvoyer les données de B ni les totaux correspondants, même filtrage/recherche/tri/pagination/adresse connue. Pour les lectures d'un objet hors tenant, utiliser un ID valide de B (pas un UUID aléatoire seulement). Les actions GET ne doivent pas muter, sauf log d'accès minimal. Pour les exports, photos et PDF, modifier directement ID/path/headers. Appliquer la matrice en fonction du rôle et de l'état réel autorisé : les tests positifs vérifient qu'un owner peut utiliser son propre espace, un technicien sa tâche et un client son lien valide. Les tests par story ci-après complètent ces combinaisons.
3. Semaine 1 — Socle, identité, organisations, clients
US01 — Inscription et vérification (T02)
NEG-01.01 — Inscription email invalide, vide, mot de passe non conforme ou champs dépassant limites : validation 422, aucun user ni email créé (Japa fonctionnel).
NEG-01.02 — Soumettre deux fois le même email (casse/espaces ou concurrent) : un seul compte, erreur neutre, aucun accès supplémentaire (DB UNIQUE).
NEG-01.03 — Utiliser token vérification falsifié, expiré, consommé ou d'un autre compte : rejet, aucun compte vérifié par erreur.
NEG-01.04 — Compte non vérifié tente POST /app/tenants ou routes tenant : refus jusqu'à confirmation ; aucune organisation créée.
NEG-01.05 — Rejouer inscription/vérification en rafale, CSRF absent, payload de rôle ou tenant injecté : 429/403/422 selon cas ; pas de privilège.
US02 — Connexion, logout et reset (T02)
NEG-02.01 — Mauvais mot de passe, email inconnu, compte inactif : réponse générique sans oracle ni session ; hash/mot de passe/stack absents.
NEG-02.02 — Tentatives login/reset répétées : limitation 429 et journal sans secret ; pas de verrouillage arbitraire d'autres comptes.
NEG-02.03 — Reset avec jeton invalide, expiré, déjà consommé ou révoqué par renvoi : refus, aucun changement de mot de passe.
NEG-02.04 — Fixation de session : ancien identifiant imposé avant login inutilisable après rotation ; cookies Secure/HttpOnly/SameSite vérifiés.
NEG-02.05 — Après logout ou réinitialisation, réutiliser l'ancienne session/API depuis onglet : 401/redirection, aucun accès/cache privé.
NEG-02.06 — Cross-site POST login/logout/reset sans CSRF selon mécanisme : refus ; open redirect URL externe refusée.
US03 — Création/sélection organisation et isolation (T03–04)
NEG-03.01 — userX tente GET/POST /app/:tenantId de A ou B avec ID existant : 404/403 générique ; absence nom du tenant/données.
NEG-03.02 — ownerA place tenant_id=B dans body, query, header ou champs imbriqués : rejet ou ignoré comme autorité, aucune écriture B.
NEG-03.03 — multiMember utilise deux onglets A et B ; mutation route A avec body B : refus/conflit ; permissions d'A ne s'élèvent pas au rôle de B.
NEG-03.04 — membership désactivé après connexion : ancienne session n'autorise plus liste, mutation, fichier ou export de ce tenant.
NEG-03.05 — Création tenant (nom vide/payload excessif) ou échec transaction création owner : aucun tenant orphelin et aucun essai doublé.
NEG-03.06 — IDs valides inter-tenant sur toute relation (client, ticket, assignee, report, file) : FK et action refusent ; vérifier INSERT direct dans transaction test, rollback.
NEG-03.07 — Appeler page/sous-route non déclarée ou requête directe sans passer par UI : même police middleware, aucune élévation.
US04 — Invitation (T03)
NEG-04.01 — Visiteur ou technician tente inviter, révoquer ou renvoyer par route directe : 401/403, aucun email/invitation.
NEG-04.02 — Invitation déjà utilisée, expirée, révoquée ou token incorrect : refus, aucun membership créé.
NEG-04.03 — Personne connectée avec email différent ou non vérifié tente d'accepter : refus, aucun changement.
NEG-04.04 — ownerA révoque une invitation B ; ID/token valide B : 404, aucune mutation B.
NEG-04.05 — Quota membres atteint avec pending réservés, deux invitations concurrentes : nombre actifs+pending valides ≤ limite ; un rejet, aucune double réserve.
NEG-04.06 — Invite duplicate même tenant/email, double acceptation/rejeu d'un token : un membership, un compteur ; ancien lien non réutilisable.
NEG-04.07 — Contenu d'invitation injectant un rôle owner arbitraire, tenant B ou URL de callback externe : rejet ; seul rôle autorisé MVP, aucun privilège.
US05 — Membres et admin (T03–04)
NEG-05.01 — En tant que technician, accéder à T/members, T/invitations, T/settings, T/billing, T/exports, même en appelant les API : 403 ; pas de PII ou données financières.
NEG-05.02 — ownerA tente d'éditer/désactiver membership B ou s'attribuer rôle plateforme : refus ; pas de modification.
NEG-05.03 — Désactivation ou départ du dernier owner (y compris deux demandes concurrentes) : 409, il reste au moins un owner actif.
NEG-05.04 — Change role/transfer ownership sans réauthentification, vers utilisateur non membre ou disabled : refus ; historique inchangé.
NEG-05.05 — technician modifie propre rôle, permissions ou assignee par mass assignment : 403/422, aucune élévation.
NEG-05.06 — Membre désactivé garde session active et appelle toutes les routes tenant : accès immédiatement retiré, aucune nouvelle action job/partage.
US06 — Paramètres et logo (T05)
NEG-06.01 — technician ou userX modifie nom, email, thème, logo ou paramètres tenant : 403/404, profil inchangé.
NEG-06.02 — ownerA référence logo fileId de B : 404/FK refus, aucun lien croisé.
NEG-06.03 — Logo SVG/HTML/exécutable, MIME mensonger, image énorme/corrompue, URL distante : validation refusée, aucun contenu exécuté ni fetch distant.
NEG-06.04 — Nom vide, email mal formé, champs énormes ou HTML actif : validation/échappement, aucune XSS.
NEG-06.05 — Modifier branding après publication : le test affirme que le PDF et son hash de l'ancienne version ne changent PAS.
US07 — Clients (T05)
NEG-07.01 — technician tente POST/PATCH/archive/restore ou liste de tous les clients : 403/404 ; only DTO client lié à sa tâche, pas de notes privées.
NEG-07.02 — ownerA GET/PATCH/archive un customer B connu, ou historique de B : 404, aucune donnée/mutation.
NEG-07.03 — Client vide/type invalide, email/téléphone/adresse trop longs, injection SQL/XSS/requête tri non autorisée : 422/échappement, aucune exécution.
NEG-07.04 — Choisir un client archivé pour créer ticket/intervention : 409/422 ; historique reste accessible aux rôles autorisés.
NEG-07.05 — Archiver deux fois/concurrence modification version obsolète : idempotence ou 409, pas de perte de changements.
NEG-07.06 — Supprimer directement client ayant rapports publiés : pas de cascade destructive ; seule procédure de purge vérifiée.
NEG-07.07 — Chercher nom/adresse identique A/B et manipuler page/limite/tri : aucun B ni compteur B ; page max et tri whitelist.
Gate S1 : NEG-01 à 07 + matrice des routes déjà implémentées + SVC-01/02/04/06/09 smoke. Bloquant : isolation, connexion, rôle, relations, dernier owner, invitations et absence de fuite.
4. Semaine 2 — Tickets, planning, interventions, brouillon
US08 — Ticket SAV création et modification (T07)
NEG-08.01 — technician ou visiteur crée, édite, archive ticket : refus ; ressource et audit métier inchangés.
NEG-08.02 — Ticket customerId d'une autre org, archivé ou inexistant : 404/422 ; aucune ligne croisée.
NEG-08.03 — Objet vide, description trop longue, priorité hors enum, champ status/tenant/reference injecté : 422 ou valeur serveur ; aucun bypass.
NEG-08.04 — ownerA lit ou patch ticket B ; technicianA1 lit ticket A2 non lié à ses tâches : 404/403 ; aucune note privée.
NEG-08.05 — Deux créations concurrentes ou réémission : références uniques, jamais de collision/écrasement ; idempotence si clé même opération.
NEG-08.06 — Patch version obsolète ou tri/recherche non autorisé : 409/422, données et compteurs scoped.
US09 — Statuts SAV (T07)
NEG-09.01 — Passer directement ouvert → clos, ou transition non prévue, ou modifier statut par PATCH générique : 409/422.
NEG-09.02 — Passer en attente sans motif ou résoudre sans résumé : 422, état précédent conservé.
NEG-09.03 — Tenter clôturer un ticket résolu avec intervention active : 409 ; ni clôture ni suppression du travail.
NEG-09.04 — Rejouer transition avec version obsolète, concurrence résolution/réouverture : une transition valide, conflit explicite.
NEG-09.05 — technician tente transition/réouverture, owner A le fait sur B : 403/404, pas d'audit métier.
NEG-09.06 — Publier rapport d'une intervention liée : vérifier que le ticket n'est PAS automatiquement résolu/clos. Réouverture ticket clos sans motif : refus.
US10 — Intervention/affectation (T08)
NEG-10.01 — technician crée intervention, modifie assignee, créneau ou client, ou s'affecte tâche A2 : 403, rien changé.
NEG-10.02 — ownerA clientId B/ticketId B/assignee B : 404/FK composite refus, aucune écriture.
NEG-10.03 — Ticket A appartient à un autre client A : rejet (contrainte client/ticket composite), même si tenant identique.
NEG-10.04 — Assignee désactivé, non membre, rôle invalide : 422/409 ; pas de planification.
NEG-10.05 — Passer planifiée sans date/assignee, fin prévue avant début, titre vide, datetime invalide/ambigu non traité : validation ; reste brouillon.
NEG-10.06 — Modifier statut/champs protégés via payload mass assignment, référence forcée, ID B : rejet. Références uniques en concurrence et version obligatoire.
NEG-10.07 — Affectation concurrente puis désactivation membre : transaction et revalidation ; pas de nouvel accès d'un membership désactivé.
US11 — Planning et recherche (T09)
NEG-11.01 — technicianA1 filtre assignee=A2 ou owner, ou envoie all=true : serveur scope sur autorisation ; pas de tâches des collègues.
NEG-11.02 — ownerA sélectionne tenant/assignee/client B dans filtre ; aucun résultat B, ni totaux/horaires.
NEG-11.03 — Date invalide, plage démesurée, page/limit négatifs ou ordre SQL injecté : validation et borne ; pas de charge excessive.
NEG-11.04 — Brouillon non affecté, annulée non autorisée, modification par GET : invisibilité selon politique ; aucune écriture.
NEG-11.05 — Dates autour de minuit/changement d'heure : aucune intervention de mauvais jour ou tenant ; comparaison UTC correct.
US12 — Exécution et états (T08)
NEG-12.01 — techA2 démarre/termine tâche A1 non assignée ; techB tâche A : 403/404, aucun horodatage.
NEG-12.02 — Démarrage depuis brouillon/annulée/terminée, deuxième démarrage ou terminaison avant démarrage : 409 ou idempotence même opération ; aucun état illégal.
NEG-12.03 — Client HTTP impose actual_start/end ou date incohérente : ignoré/rejeté ; horodatage serveur et fin ≥ début.
NEG-12.04 — technician annule, réouvre, corrige heures ou réaffecte : refus ; owner sans motif de correction/clôture exceptionnelle : 422.
NEG-12.05 — Annulation après démarrage par transition normale : 409 ; clôture exceptionnelle nécessite motif, conserve historique.
NEG-12.06 — Revenir en cours après publication ou modifier ancien snapshot via état générique : refus ; passage par révision.
NEG-12.07 — Démarrage/fin simultanés ou version obsolète (double clic/onglets) : opération unique ou 409 ; pas de double audit/heure écrasée.
US13 — Brouillon et photos (T10–11)
NEG-13.01 — technician non affecté ou owner A accède modifie brouillon/ajoute/supprime photo B/A2 : 403/404, pas de fichier ni compteur.
NEG-13.02 — 11e photo, fichier >10 Mo, quota octets insuffisant, envois parallèles franchissant quota : refus 413/409 avant publication, aucune taille réservée en double.
NEG-13.03 — MIME JPEG déclaré mais HTML/SVG/exécutable, fichier HEIC, image corrompue ou dimensions démesurées : rejet, aucune exécution, stockage privé non publié.
NEG-13.04 — Nom de fichier ../../ ou caractère spécial, ID objet imposé, référence fileId de B : nom opaque serveur, rejet de relation, pas de traversal ni fuite.
NEG-13.05 — Télécharger original non validé, appeler URL brute, donner clé R2 appartenant autre tenant : 403/404, aucun octet privé.
NEG-13.06 — Vérifier que fichiers normalisés n'ont PAS EXIF/GPS et que les images résultantes sont JPEG/PNG, dimensions ≤ limite ; nom d'origine non exposé.
NEG-13.07 — Panne Drive au put/HEAD, réseau interrompu ou conflit version brouillon : aucun faux succès, retry contrôlé, réserve libérée si échec définitif, orphelins nettoyés.
NEG-13.08 — Ajouter/supprimer photos d'une version publiée, brouillon d'intervention annulée, injection HTML ou texte trop long : refus/échappement, ancienne version intacte.
US18 — Dashboard (T09)
NEG-18.01 — technician voit indicateurs financiers, invitations ou compteurs de collègues : aucun de ces champs ; uniquement ses tâches.
NEG-18.02 — owner A avec filtre tenant B ou même nom client B : agrégat A seul, aucun total/nom B.
NEG-18.03 — Tenants sans données/archives : pas de valeur B, compteurs zéro ou scoped, aucun 500 lié au vide.
NEG-18.04 — Compteur et détail ne correspondent pas aux mêmes permissions/filtres : test de cohérence échoue ; l'UI n'invente aucune activité.
Gate S2 : NEG-08 à 13 et 18 ; cas photo/auth et SVC-03. À vérifier : exécution mobile, permissions terrain, états et données de deux tenants.
5. Semaine 3 — PDF, partage, PWA et essai
US14 — Publication PDF (T12–13)
NEG-14.01 — Publier intervention non terminée, annulée, brouillon incomplet, aucune permission, plan inactif : 409/422/403 ; pas de PDF/job/réserve illégitime.
NEG-14.02 — Publier rapport B ou reportId ne correspondant pas à intervention attendue : 404, pas de lecture snapshot.
NEG-14.03 — Double clic, clé d'idempotence rejouée ou jobs concurrents : une version, un fichier logique, un compteur ; aucune émission multiple.
NEG-14.04 — Deux publications au dernier quota disponible : au plus une réservation réussie, compteur ≤ limite. Retry ne recompte pas.
NEG-14.05 — Texte/observation injecte HTML/script ou URL, photo externe, notes internes : PDF rendu de données normalisées, aucun fetch distant, aucune note privée ni donnée B.
NEG-14.06 — Worker crash avant/après put, R2 en erreur, PDFKit erreur, quota stockage réel supérieur : generating puis failed/ retry, pas de published incomplet, réserve libérée si définitif, cleanup objet.
NEG-14.07 — Télécharger version generating/failed ou fichier PDF d'un autre tenant/rapport : 404/403 ; aucune pièce non publiée.
NEG-14.08 — Modifier brouillon/customer/logo après enqueue : snapshot publié ne change PAS, le hash de sortie reste associé à la version et références photos figées.
US15 — Correction et immutabilité (T13)
NEG-15.01 — Technician tente corriger/écraser rapport publié ou appeler UPDATE/DELETE version directement : 403/409.
NEG-15.02 — Owner A corrige version B ou reportId/versionId incompatibles : 404/FK, rien modifié.
NEG-15.03 — Correction sans motif, conflit de révision, double publication : 422/409 ou idempotence, pas de versions incohérentes.
NEG-15.04 — Après correction publiée, ancien lien et session de partage ne donnent plus accès ; PDF ancien inchangé et accès interne autorisé conservé.
NEG-15.05 — Correction échouée : ancienne version/pointeur restent valides, anciens liens non révoqués avant succès ; stockage/réserve cohérents.
NEG-15.06 — Ne pas incrémenter à nouveau first_publication ; stockage additionnel compté, ancien PDF jamais supprimé sans procédure de conservation/purge.
US16 — Partage client (T14)
NEG-16.01 — Visiteur sans token, token aléatoire, expiré et révoqué (y compris après échange session) : 404/410 générique, ni PDF ni métadonnées.
NEG-16.02 — Token valide rapport A tente autre version A, autre report, B, photos brutes, API app, liste/facturation : refus, lecture limitée à une seule version.
NEG-16.03 — Technician non affecté/owner A crée ou révoque partage de rapport B/A2 : 403/404 ; aucun lien.
NEG-16.04 — Créer lien sur draft/generating/failed/non-current ou droits read_only : refus ; pas de token. Révoquer lien déjà révoqué : idempotent.
NEG-16.05 — Secret dans URL query/logs/cache/referrer/analytics : assertions aucun token ni PII dans logs persistants, no-store/noindex/no-referrer ; hash seul DB.
NEG-16.06 — Accès GET direct par clé bucket, URL réutilisée après expiration ou révocation, altération paramètre version : refus ; octets non servis.
NEG-16.07 — Tentatives d'échange en rafale, CSRF/session fixation : limiter 429, cookie de lecture short-lived et non autorisant app ; aucune redirection/exfiltration.
US17 — Emails et retry (T15 ; report possible si copie seule)
NEG-17.01 — Destinataire non confirmé, email malformé, injection CRLF/headers, contenu de note interne : validation ; pas d'email dangereux.
NEG-17.02 — Envoi rapport non accessible, brouillon ou tenant B, après fin de droits : refus, aucun outbox/mailer.
NEG-17.03 — SMTP échec/timeout, retry/coupure worker : état failed/retry, lien abandonné révoqué, pas de faux « reçu ». Secret non journalisé.
NEG-17.04 — Rejouer job même deliveryId, crash après acceptation SMTP : pas de nouvel effet volontaire ; gérer incertitude/trace et ne pas prétendre exactement une livraison.
NEG-17.05 — Email ne contient PAS notes internes, autres rapports, fichier privé attaché par erreur, clé R2 ni secret API. Lien limité et correct.
US20 — PWA et réseau (T16–17)
NEG-20.01 — Hors connexion pendant sauvegarde/upload/publication : aucun 2xx/succès fictif ; erreur/réessai, pas de perte silencieuse ; pas de mutation fantôme au retour.
NEG-20.02 — Inspection CacheStorage, localStorage, IndexedDB et SW : aucun API, session, PDF, photo ou données client privées persistantes.
NEG-20.03 — Logout/bascule tenant et retour navigateur/back : anciennes données privées non affichées, revalidation serveur ; ancien cookie inutilisable.
NEG-20.04 — Réseau revient après membership révoqué ou quota expiré : opération refusée, jamais replay automatique non autorisé.
NEG-20.05 — App mobile iOS/Android sans permission caméra, image HEIC, navigateur sans installation PWA : message/fallback galerie ou web, pas de blocage total.
NEG-20.06 — Mise à jour service worker : assets nouvelle version cohérents, anciens assets publics nettoyés ; pas de cache route privée même via navigation Inertia.
US21 — Essai, quotas et accès (T12)
NEG-21.01 — Expiration essai à l'heure exacte ou modification date JS : serveur passe read_only, aucune action mutative métier.
NEG-21.02 — Modifier plan/limites/price dans payload, forcer entitlement ou créer deuxième essai par requête répétée sur même tenant : valeur ignorée, droits serveur.
NEG-21.03 — Dépassement quota users/report/storage via appels directs, batch, réservations concurrentes : rejet atomique, jamais dépassement. Vérifier période Europe/Paris à minuit/mois.
NEG-21.04 — Double commit/release même réserve, réserve d'autre tenant, amount négatif/overflow : idempotence/refus, usage jamais négatif.
NEG-21.05 — Après read_only : tester POST/PATCH/DELETE métier, upload, publish, share, invite ; tous refusés sauf révocation/demande purge. Lecture et export autorisés selon délai.
NEG-21.06 — État expired ou purge entamée : plus de consultation après fenêtre, réactivation contrôlée seulement si données conservées ; pas d'accès B.
NEG-21.07 — Échec temporaire publication/retry, correction, abandon définitif : ne pas consommer deux fois first_publication, réserver/libérer exactement selon état ; stockage réel compté.
Gate S3 : NEG-14–17, 20–21 + SVC-03/06/07/10. Blocage absolu : report non terminé publié, fuite fichier, duplication quota, secret exposé, ancien lien actif après révocation.
6. Semaine 4 — Paiement, exploitation, réversibilité et template
US19 — Export, suppression et rétention (T19)
NEG-19.01 — Technician, visiteur, ownerA demande export B ou charge exportId B : 403/404, aucun fichier/CSV de B.
NEG-19.02 — Modifier filtre tenant/client, date/colonnes, ZIP path, formule CSV (=,+,-,@ et préfixes whitespace) : validation et neutralisation, aucune injection.
NEG-19.03 — Export avant génération, expiré, membership désactivé, lien direct S3 : refus, accès revérifié.
NEG-19.04 — Purge active sans demande/échéance, tenant réactivé, conservation obligatoire à traiter, purge B par ownerA : refus, pas de suppression.
NEG-19.05 — Interruption purge/restauration : réconciliation, réappliquer suppression et révoquer liens ; ne pas ressusciter données non autorisées ni perdre données d'un autre tenant.
NEG-19.06 — À expiration read_only, export direct hors fenêtre refusé ; support traite demande légitime dans délai de conservation, pas de partage public improvisé.
US22 — Stripe (P0-C, T18)
NEG-22.01 — Technician/non membre appelle checkout/portal, customer_id de B dans requête : 403/404, aucune session Stripe de B.
NEG-22.02 — Prix, currency, plan ou montant du body modifiés, retour URL externe imposée : prix serveur, rejet URL invalide ; pas de charge arbitraire.
NEG-22.03 — Webhook signature incorrecte, raw body altéré, secret mauvaise env, timestamp hors tolérance : rejet 400/401 avant événement/droits.
NEG-22.04 — Webhook valide mais tenant/customer inconnu, price inactif ou état incohérent : quarantaine/reconciliation, aucune activation arbitraire.
NEG-22.05 — Doublon/même eventID, événement ancien arrivé après nouveau, retry worker : une mise à jour logique, relire état Stripe ; aucun downgrade/upgrade périmé.
NEG-22.06 — URL success Checkout ouverte sans paiement ou événement fake navigateur : ne donne PAS active ; état canonique uniquement.
NEG-22.07 — Paiement refusé, annulation immédiate/fin de période et grace écoulée : état correct, pas de purge sur seul webhook, lecture/export autorisés pendant délai.
NEG-22.08 — Stripe indisponible après validation signature, ack avant persistance durable, mismatch test/live : pas de perte silencieuse ; retry/reconcile, aucun droit non confirmé.
US23 — Administration et supervision (T06/20)
NEG-23.01 — Visitor, owner ou technician appelle /ops, paramètres plateforme, métriques détaillées, audit de tous tenants : 401/403/404 ; aucune donnée plateforme.
NEG-23.02 — Opérateur sans MFA ou sans autorisation support tente lire contenu des tickets, PDF, photos : refus et audit de sécurité.
NEG-23.03 — Autorisation support expirée, tenant B au lieu de A, action hors motif/lecture : refus, audit sans secret ; pas d'impersonation silencieuse.
NEG-23.04 — Erreur 500/DB/Stripe/queue : response sans stack, credentials, PII ni token ; logs request_id/code minimal, health public sans détails.
NEG-23.05 — Job malveillant/payload tenant B ou ressource inexistante, membership source désactivé sur opération requérant droits : refus contrôlé, pas d'effet ; worker isole la tâche.
US24 — Sauvegardes et récupération (T20)
NEG-24.01 — User tenant tente accéder aux backups, URL/clé/folder devinée : accès refusé, credentials distincts.
NEG-24.02 — Backup échoué/crédentiel expiré/espace insuffisant : alerte, pas de faux succès ; dernier backup valide préservé.
NEG-24.03 — Restore fichier corrompu, hash ou schéma incompatible : refuser mise en service, log contrôlé, restaurer uniquement staging isolé.
NEG-24.04 — Restore DB sans fichier PDF ou objets versions incohérents : gate échoue, procédures réconciliation lancées.
NEG-24.05 — Après restore, tentative cross-tenant et réapparition donnée supprimée : aucun accès ; réappliquer suppression puis recette, séparation migration/prod.
US25 — Starter / CI / nouvelle instance (T06/21)
NEG-25.01 — Cloner starter sans field_service : aucun import, migration, route ou nom de plan SAV requis ; build échoue si couplage.
NEG-25.02 — Installer instance nouvelle avec secret/table/price/bucket absent ou de prod : env validation bloque démarrage ; aucune réutilisation involontaire d'un autre SaaS.
NEG-25.03 — Un test critique désactivé/skipped par agent, typecheck/lint/build/migration en échec : CI ne publie PAS image/release.
NEG-25.04 — Écrire un module exemple en appelant un repository tenant non scoped : test A/B bloque, aucun contournement du starter.
NEG-25.05 — Migration destructive sans autorisation ou seed démo en prod : runbook/guard interdit ; pas de reset réel.
Gate S4 : NEG-19, 22–25, toutes suites précédentes, SVC-01 à 10. Vente bloquée si signature, droits Stripe, restore, isolation/partage/quota échouent ; pilote gratuit possible uniquement si Stripe non déployé. Aucun résultat n'est considéré vert sans preuves.
7. Tests spécifiques à chaque service (positifs ET négatifs)
Ces cas vérifient les prestataires et les adaptateurs, indépendamment des stories. Les tests d'intégration réels seront lancés dans des ressources de test explicitement isolées. Les checks de production se limitent aux health/lecture appropriés ; jamais une purge ou un paiement réel.
SVC-01 — Exécution Docker, reverse proxy, environnement (S1 puis S4)
SVC-01.01 (positif) — Build depuis clone propre et lockfile, app et worker démarrent non-root ; health répond, redémarrage conserve DB/stockage. Validé Docker/staging.
SVC-01.02 (négatif) — Variables invalides/APP_KEY absent, port occupé, DB inaccessible : échec démarrage contrôlé, pas de mode silencieux insecure ; alerte.
SVC-01.03 (négatif) — Accès réseau public au port DB/worker et SSH mot de passe non autorisé : refus ; vérifier pare-feu, MFA compte et secrets non inclus image.
SVC-01.04 (positif) — Déployer staging, migration compatible, restart et rollback applicatif testé ; aucune donnée de production.
SVC-02 — PostgreSQL / Lucid (S1–S4)
SVC-02.01 (positif) — Migration sur base vierge puis upgrade depuis version antérieure, seed A/B fictif ; indexes/contraintes présentes.
SVC-02.02 (négatif) — INSERT/UPDATE direct cross-tenant (client/ticket/assignee/file/version), unique violé, valeur négative : DB refuse et rollback sans orphelin.
SVC-02.03 (négatif) — Connexions concurrentes réservation membres/quota/publication ; verrou/fail unique maintient les invariants. Test transaction réelle et retry.
SVC-02.04 (négatif) — Rôle applicatif tente DDL, connexion creds faux, DB publique, pool timeout : refus, opération échoue proprement, pas d'accès DB de l'autre produit.
SVC-02.05 (positif) — Query scoped avec joins/pagination, auth dans transaction, test plan/performance de jeu de données de référence.
SVC-03 — Cloudflare R2 / FileStore / Sharp (S2–S3)
SVC-03.01 (positif réel en staging) — Token bucket-scoped + endpoint de juridiction correct, PUT fichier fictif JPEG/PNG, HEAD taille/checksum, GET streaming via autorisation, DELETE et HEAD absent. Pas de client/données réels.
SVC-03.02 (négatif) — Accès direct sans credential via endpoint/domaine public r2.dev non activé ; aucun accès. Token staging vers bucket prod/autre bucket refusé ; token read-only ne peut pas write/delete.
SVC-03.03 (négatif) — Changer storage_key/tenant/fileId, altérer métadonnées MIME, traversal nom ; aucune lecture/suppression autre tenant. Vérifier même sans route UI.
SVC-03.04 (négatif) — Simuler timeout/500 put/get/delete, upload tronqué, crash entre DB/objet ; pas de file ready incohérent, réserve/libération, cleanup/reconciliation idempotents.
SVC-03.05 (négatif) — Exécuter tests MIME/pixels/EXIF, taille/10 photos et concurrence ; pas de fichier non validé public, ni appel URL externe au renderer.
SVC-03.06 (positif) — Restore objet fictif depuis stockage backup, confirmer checksum et droits, purge fixtures ; s'assurer aucun secret R2 ni URL non révocable dans logs/client.
SVC-04 — Email transactionnel / Brevo SMTP proposé, Mailpit dev (S1, S3)
SVC-04.01 (positif) — Mailpit capture emails verification/reset/invite/rapport ; lien correct, destinataire de test, texte lisible mobile, pas de données inutiles. Vérifier SPF/DKIM/DMARC et TLS en staging.
SVC-04.02 (négatif) — SMTP mauvais secret, refus recipient, timeout/rate limit : erreur/retry borné, status non envoyé, aucune fuite de credential.
SVC-04.03 (négatif) — Rejeu job/ancien token, renvoi invitation/reset, erreur delivery : token renouvelé/révoqué, seul hash stocké, adresse validée, pas de mail reconstitué par utilisateur malveillant.
SVC-04.04 (négatif) — Header injection, destinataire B, notes internes, clé bucket ou token dans logs ; aucun effet dangereux. Aucun envoi vers clients réels en CI.
SVC-05 — Stripe sandbox (S4, P0-C)
SVC-05.01 (positif) — Créer Checkout avec prix test, simuler paiement/renouvellement/Portal ; webhook signé confirme active ; annulation différée/grace/read_only testée.
SVC-05.02 (négatif) — Secret signature incorrect, ID inconnu, retour navigateur success sans paiement, price falsifié, compte tenant croisé : jamais de droits induits.
SVC-05.03 (négatif) — Événements duplicate/out-of-order, provider timeout, crash après insert : eventID unique, état canonique réconcilié ; pas d'activation obsolète.
SVC-05.04 (négatif) — Configuration live dans test env ou clé de prod exposée dans bundle/log : CI/env rejettent ; aucune charge réelle.
SVC-06 — Queue DB / outbox / worker (S1, S3, S4)
SVC-06.01 (positif) — Transaction crée outbox, relay dispatch, worker exécute, ACK ; état final cohérent, retry borné et backoff.
SVC-06.02 (négatif) — Rollback DB après création outbox : aucune tâche externe, aucune version ni réserve ; pas de job fantôme.
SVC-06.03 (négatif) — Worker arrêté, crash avant ACK/après effet, double dispatch, reprise lease : handler idempotent, un état final, aucun double quota ; alerte job coincé.
SVC-06.04 (négatif) — Poison job/payload tenant B, ressource supprimée, inconnu : pas d'exécution arbitraire, état failed/dead-letter audité, pas d'autre tenant affecté.
SVC-06.05 (positif) — Spike version figée du package expérimental, redémarrage/migration queue en staging ; documenter fallback stable si incompatibilité.
SVC-07 — DNS, HTTPS, cookies, cache (S3–S4)
SVC-07.01 (positif) — HTTP redirigé HTTPS, certificat valide, même origine Inertia, manifeste et assets publics accessibles.
SVC-07.02 (négatif) — Certificat expiré/mauvais, HTTP session Secure, CORS origine externe ou CSRF absent : refus approprié, aucun fallback insecure.
SVC-07.03 (négatif) — Proxy/CDN cache page app/share/PDF ou session authentifiée : Cache-Control no-store et règles cache bypass, pas d'octets privés au deuxième utilisateur.
SVC-07.04 (négatif) — Referrer/URL/log contient token/PII, header redirect externe, XSS : vérifier CSP/no-referrer/validation, pas de fuite.
SVC-08 — Sauvegarde et restauration (S4)
SVC-08.01 (positif) — Backup DB chiffré + références/objets cohérents, backup horodaté hors machine et credential distinct ; restauration isolée contrôlée.
SVC-08.02 (négatif) — Backup échoué, corrupt, périmé, erreurs d'accès : alerte et gate ; dernier valide conservé, pas de succès mensonger.
SVC-08.03 (négatif) — Credential prod applicatif ne peut pas lire/supprimer les backups ; utilisateur SaaS ne peut jamais lister. Restore staging n'accède pas au bucket prod.
SVC-08.04 (positif + négatif) — Mesurer RPO/RTO, tester PDF/permissions A/B après restore, réappliquer purge légitime ; gate échoue si perte ou fuite.
SVC-09 — Monitoring et CI (S1–S4)
SVC-09.01 (positif) — Git push déclenche lint, typecheck, Japa PostgreSQL, Playwright ciblé, build ; health et métriques/alertes worker/stockage.
SVC-09.02 (négatif) — Test critique fail, erreur SQL, secret dans env insuffisant ou migration non compatible : pipeline/release échoue, pas d'auto prod.
SVC-09.03 (négatif) — Simuler HTTP down, DB down, queue backlog ou espace disque bas : alerte, pas de health green incohérent.
SVC-09.04 (négatif) — Vérifier journaux/trace erreur n'incluent PII, raw webhook, secret/token, corps rapport ni credentials ; rétention conforme politique.
SVC-10 — PDFKit / Sharp / PWA (S2–S3)
SVC-10.01 (positif) — PDF A4 paginé, accents français et 10 photos lisibles, temps nominal cible <30s, document ouvert sur mobile. Hash/versions différents si correction.
SVC-10.02 (négatif) — Données longues, Unicode, image invalide, panne disque/S3, ressource externe dans contenu : overflow contrôlé, fail récupérable, pas de fetch réseau ni secret.
SVC-10.03 (positif) — Installer PWA selon navigateur et capturer galerie/caméra ; changement de version assets ; réseau normal.
SVC-10.04 (négatif) — Coupure pendant upload, logout, renouvellement SW, cache privé : erreurs explicites, aucune persistance privée, reprise autorisée uniquement.
8. Suivi d'exécution et critères de sortie
Pour chaque scénario : ID, story/service, semaine, type (unit / functional / browser / staging), préconditions, action, attendu, statut (non exécuté / réussi / échec / bloqué), preuve de commande/CI et lien ticket de défaut. Par défaut toutes lignes sont non exécutées. Le backlog de 72 h inclut la recette au fil des tâches ; grouper les scénarios en tests paramétrés. Si le délai ne suffit pas, réduire fonctionnalité optionnelle, jamais les contrôles critiques. Une régression d'isolation, de permissions, de fichier partagé, de paiement, de quota ou de sauvegarde bloque la vente et/ou le pilote selon périmètre.
Tests positifs standards à conserver par fonctionnalité : le parcours autorisé réussit réellement avec données A, le rôle autorisé reçoit la projection minimale, l'état final et les effets prévus sont vérifiés une fois ; le cas négatif correspondant protège B ou un acteur non habilité. Aucun test qui échoue pour une autre raison (par ex. 500) ne valide un refus attendu. Le résultat doit être l'erreur précise et contrôlée.
9. Modèle de scénario automatisé (indicatif)
test('NEG-05.01 technician cannot access billing', async ({ client }) => {
  // fixtures: tenantA, techA, ownerA ; active membership
  const before = await snapshotBilling(tenantA.id)
  const response = await client
    .post('/app/' + tenantA.id + '/billing/checkout')
    .loginAs(techA) // helper du starter, à adapter
    .withCsrfToken() // helper si nécessaire selon configuration
  response.assertStatus(403)
  await assertBillingUnchanged(tenantA.id, before)
  assertNoStripeCheckoutCreated()
})
Le pseudo-code ne présume pas que ces méthodes de test existent dans le starter. Adapter au runner et au guard de session réels, et vérifier aussi le chemin HTML. Ne pas bypasser le middleware pour le test fonctionnel de sécurité.

