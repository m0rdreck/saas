> Source : Google Drive (dossier ChatGPT), export du 2026-12-31.
> Spécification de référence — PAS une preuve d'implémentation ni d'exécution de tests.
> Ne pas renuméroter les identifiants F/N/R. Toute divergence → ADR daté, jamais d'édition masquée.

---

Interventions & SAV — User stories
Catalogue MVP — Version 1.0 — 31 décembre 2026
Ce document décline le périmètre du cahier des charges en stories exploitables dans un backlog. Les règles d'implémentation sont détaillées dans l'architecture du SaaS Starter et les refus attendus dans le cahier de recette négative. Chaque story est une capacité vérifiable, pas une preuve d'implémentation. P0-S = pilote sécurisé ; P0-C = mise en vente ; P1 = après pilote. Chaque critère est obligatoire pour la story, sauf variante de repli explicitement indiquée.
1. Acteurs, périmètre et vocabulaire
Visiteur : non connecté ; peut consulter marketing, créer son compte, se connecter, réinitialiser son mot de passe, accepter une invitation ou consulter un rapport via lien valide.
Owner (dirigeant/gestionnaire) : admin de SON organisation seulement, utilisateur actif, email vérifié. Peut réaliser ses propres interventions. N'est jamais administrateur de la plateforme.
Technician : membre actif d'une organisation ; accès aux interventions qui lui sont affectées, avec les données nécessaires et leur rapport. Ni clients/tickets globaux, ni membres, facturation, export, settings.
Client final : destinataire d'un rapport, sans compte dans le MVP. Un lien expiré/révoqué ne donne aucun accès.
Opérateur : exploitation distincte du SaaS et des tenants, MFA ; métadonnées techniques uniquement par défaut ; autorisation de support limitée/auditée.
Système : worker et tâches serveur à périmètre explicite. N'acquiert jamais de permissions générales sur les tenants.
Règle globale (G-01) : authentification, email vérifié, membership actif, tenant de route résolu côté serveur et politique serveur vérifiée pour chaque action. Les listes, agrégats, DTO, fichiers et jobs respectent la même portée. Les mutations refusées n'ont pas d'effet sur la DB, les quotas, le stockage, les messages ou le paiement, hors audit de sécurité minimal. Les formulations « Étant donné / Quand / Alors » sont des critères de recette ; le document NEG détaille les cas adverses.
2. Socle SaaS réutilisable
US01 — Créer et vérifier son compte (P0-S, T02, F-01)
En tant que visiteur professionnel, je veux m'inscrire et vérifier mon adresse email afin de créer mon espace en sécurité.
Étant donné un email disponible et un mot de passe conforme, quand je valide l'inscription, alors le compte est créé, le secret hashé et un email de vérification est envoyé ; la session peut être ouverte mais aucune route tenant n'est accessible avant vérification.
Quand je clique un lien correct non expiré, alors l'adresse est confirmée, le jeton consommé et je suis dirigé vers l'onboarding. Un renvoi génère un nouveau lien validé et invalide l'ancien selon le mécanisme retenu.
Les erreurs de saisie sont assistées ; un email déjà inscrit n'ouvre pas un second compte. L'interface limite la divulgation de l'existence de comptes.
Recette négative : NEG-01.*.
US02 — Se connecter, se déconnecter et récupérer l'accès (P0-S, T02, F-01)
En tant qu'utilisateur, je veux retrouver mon compte et fermer ma session afin de protéger mes informations.
Étant donné un compte vérifié et des identifiants valides, quand je me connecte, alors le serveur renouvelle la session cookie et affiche la liste des organisations actives.
Quand je me déconnecte, alors la session est invalidée côté serveur et les données de navigation privées sont évacuées de la PWA.
Si j'ai oublié mon mot de passe, quand je demande un reset, alors la réponse est neutre ; un lien à usage unique et à durée limitée est envoyé à l'adresse appropriée. Après changement, les sessions précédentes sont révoquées.
Recette négative : NEG-02.*.
US03 — Créer, sélectionner et changer d'organisation (P0-S, T03–04, F-02)
En tant que professionnel, je veux avoir un espace par entreprise et passer de l'un à l'autre afin de séparer mes données.
Étant donné un compte vérifié, quand je crée un espace avec un nom valide, alors une organisation et mon membership owner actif sont créés atomiquement, avec paramètres initiaux, période d'essai et audit.
Si je suis membre actif de deux organisations A et B, lorsque je sélectionne B, alors le tableau de bord, les routes, les ressources et les droits correspondent uniquement à B. La route /app/:tenantId fixe le contexte ; un ancien onglet A ne fait pas une mutation dans B.
Le serveur vérifie l'adhésion active à chaque requête, indépendamment de la session/du body. Aucun accès à une troisième organisation non autorisée.
Recette négative : NEG-03.*.
US04 — Inviter et accueillir un membre (P0-S, T03, F-02)
En tant qu'owner, je veux inviter un technicien par email afin de lui affecter des interventions.
Étant donné une place disponible et un email valide, quand j'envoie une invitation, alors une réservation de place est créée et l'invitation expire (proposition 48 h). L'email contient un secret individuel, pas les autres données de l'organisation.
Quand le destinataire vérifié correspond exactement à l'adresse invitée et accepte avant expiration, alors le membership technician est activé une seule fois, la place devient occupée et le lien est consommé.
L'owner voit pending/accepted/expired/revoked ; renvoi/révocation libère ou garde la réservation selon état et remplace l'ancien token. Les invitations en attente valides comptent dans le quota.
Recette négative : NEG-04.*.
US05 — Gérer les membres et les autorisations (P0-S, T03–04, F-02/03)
En tant qu'owner, je veux désactiver les collaborateurs et gérer les accès afin que seuls les membres autorisés travaillent dans mon entreprise.
Quand je désactive un technicien, alors ses futures requêtes tenant sont refusées immédiatement ; les dossiers historiques gardent l'identité de l'intervenant et les interventions non terminées sont signalées à réaffecter. Autorisations serveur même si un onglet est ouvert.
Le dernier owner actif est protégé. Transfert de propriété explicite avec réauthentification, transaction et destinataire membre actif ; procédure manuelle auditée autorisée au pilote.
Un technicien peut consulter son propre profil et ses tâches, pas la gestion d'équipe, les droits ou les finances. Aucun utilisateur tenant ne peut accéder aux outils d'exploitation.
Recette négative : NEG-05.*.
US06 — Personnaliser les informations de l'entreprise (P0-S, T05, F-11)
En tant qu'owner, je veux définir le nom, les coordonnées et le logo afin que mes rapports présentent mon identité professionnelle.
Quand je modifie les informations dans les limites validées, alors elles sont utilisées dans les futurs rapports et la marque de l'espace sans modifier les snapshots passés.
Logo facultatif : image validée et normalisée via FileService privé ; pas de URL externe. En cas de retrait de personnalisation au pilote, nom et coordonnées suffisent.
Toute modification appartient au tenant courant et est auditée. Le technicien n'a pas accès à l'administration de marque.
Recette négative : NEG-06.*.
3. Clients, SAV et interventions
US07 — Gérer les clients et leur historique (P0-S, T05, F-05)
En tant qu'owner, je veux créer, retrouver, modifier et archiver mes clients afin de consulter tout leur historique.
Étant donné un nom obligatoire et un type valide, quand j'enregistre un client, alors le serveur valide coordonnées facultatives, crée son identifiant et l'affiche dans la liste paginée filtrable par nom/contact/ville.
La fiche affiche les tickets et interventions du seul client du tenant courant. Quand je modifie ses coordonnées, alors les rapports publiés ne changent pas.
Quand j'archive un client, alors il est masqué des nouveaux choix mais son historique reste lisible. Restauration explicite. Effacement complet traité par US19.
Technicien : seul le contexte client nécessaire à une intervention affectée est accessible, pas toutes les fiches ou notes privées.
Recette négative : NEG-07.*.
US08 — Enregistrer une demande SAV (P0-S, T07, F-06)
En tant qu'owner, je veux créer un ticket pour chaque demande afin de ne pas perdre de réclamation.
Étant donné un client actif de mon entreprise, quand je saisis objet/description et priorité valide, alors le ticket reçoit référence unique, statut ouvert, date d'ouverture et historique.
Un ticket peut exister sans intervention et accueillir plusieurs interventions du même client. La liste est paginée, filtrable par statut/client/date/priorité.
La modification respecte version attendue ; aucune demande existante n'est écrasée silencieusement. Un technicien ne crée ni modifie le ticket global.
Recette négative : NEG-08.*.
US09 — Suivre et clôturer un ticket (P0-S, T07, F-06)
En tant qu'owner, je veux suivre l'état et documenter la résolution afin de connaître les demandes encore ouvertes.
Quand je passe un ticket ouvert → en cours ou en attente, alors sa transition est horodatée. En attente requiert motif ; reprise → en cours, résolution → résolu avec résumé.
Un ticket résolu peut être clos si aucune intervention associée ne reste active (brouillon, planifiée ou en cours). Une clôture n'est pas automatique à la publication d'un rapport.
Réouverture motivée owner → ouvert/en cours selon règle choisie ; conserver historique. Les transitions illégales et conflits de version sont rejetés.
Recette négative : NEG-09.*.
US10 — Créer, affecter et planifier une intervention (P0-S, T08, F-07)
En tant qu'owner, je veux transformer une demande en intervention planifiée afin de distribuer les travaux.
Quand je crée une intervention liée à un client actif, et facultativement un ticket du même client, alors référence unique, titre, lieu et description sont enregistrés en brouillon. Une intervention directe sans ticket est valide.
Quand j'affecte un membre actif (technician ou moi-même) et une date/créneau valide, alors l'intervention devient planifiée et apparaît dans sa liste. Les changements de planning sont historisés.
Une intervention non planifiée reste brouillon, une affectation conflictuelle est signalée ; chevauchement simple = avertissement, non blocage automatique. Fin du créneau ne précède pas début. Relation équipement en texte libre au MVP.
Recette négative : NEG-10.*.
US11 — Afficher le planning et les tâches attribuées (P0-S, T09, F-08)
En tant que gestionnaire ou technicien, je veux voir les interventions à réaliser afin d'organiser ma journée.
Owner : liste de l'organisation groupée par date, filtres aujourd'hui/à planifier/en cours/terminées, intervenant et client ; recherche paginée stable.
Technicien : uniquement ses interventions planifiées, en cours ou terminées selon règles d'accès ; brouillons non affectés/annulés invisibles ou état autorisé sans détail privé. Le serveur applique scope avant pagination et agrégat.
Affichage date Europe/Paris, heures prévues distinctes des heures réelles, état vide et erreur explicite. Aucun glisser-déposer avancé au MVP.
Recette négative : NEG-11.*.
US12 — Exécuter et terminer mon intervention (P0-S, T08, F-09)
En tant que technicien affecté, je veux démarrer, documenter et terminer mon travail afin de rendre compte de l'intervention.
Étant donné mon intervention planifiée, quand je démarre, alors statut en cours et actual_start sont générés serveur, une action unique et auditée. Quand je termine, actual_end ≥ actual_start, statut terminée.
Owner peut annuler avant démarrage avec motif ; une clôture exceptionnelle après démarrage nécessite motif et historique. Correction des heures par owner seulement, motif obligatoire ; avant publication, réouverture en cours possible avec motif.
Après publication, la correction passe par US15 et ne réécrit pas le snapshot. Le ticket reste indépendant. Les manipulations simultanées d'une version attendue produisent conflit explicite.
Recette négative : NEG-12.*.
4. Rapports, fichiers et partage
US13 — Rédiger un rapport et joindre des photos (P0-S, T10–11, F-10)
En tant que technicien affecté, je veux compléter le compte rendu sur mon téléphone afin de documenter ce que j'ai réalisé.
Quand j'ouvre la fiche autorisée, alors le client, le lieu et l'organisation sont préremplis. Je saisis résumé/actions, observations visibles client et recommandations ; notes internes séparées.
Je sauvegarde un brouillon unique par intervention, avec version attendue. Je peux reprendre après rechargement si enregistré, supprimer/réordonner mes photos brouillon autorisées et afficher aperçu. Un brouillon non publié n'est jamais public.
Quand je joins une photo caméra/galerie JPEG/PNG/WebP ≤10 Mo (max 10 photos/rapport), alors la photo est validée, redimensionnée, réencodée et nettoyée EXIF, stockée en privé, quota contrôlé. HEIC/autres formats non supportés avec message exploitable.
Une erreur de réseau ou stockage montre échec et permet nouvelle tentative sans double quota ; aucune sauvegarde fantôme.
Recette négative : NEG-13.*.
US14 — Publier et télécharger un rapport PDF (P0-S, T12–13, F-11)
En tant qu'intervenant autorisé, je veux publier le compte rendu d'une intervention terminée afin d'obtenir un PDF professionnel.
Étant donné intervention terminée, brouillon valide et droits/quotas disponibles, quand je confirme, alors la publication est réservée atomiquement, snapshot et job durable créés, état génération visible.
Si le worker réussit, alors version publiée immuable, référence/date/client/technicien/actions/recommandations/photos sélectionnées présentes, notes internes exclues, PDF A4 paginé, pointeur courant mis à jour. L'utilisateur habilité peut télécharger.
Si la génération échoue, alors erreur claire et retry de la même opération ; réservation libérée seulement si échec définitif. Un double clic ou replay ne crée pas deux versions ni double quota. Le document partiel reste inaccessible.
Recette négative : NEG-14.*.
US15 — Corriger un rapport publié sans altérer l'original (P0-S, T13, F-11)
En tant qu'owner, je veux corriger un compte rendu publié afin de conserver une traçabilité fiable.
Étant donné une version publiée, quand je saisis un motif et crée puis publie une correction, alors une nouvelle révision et un nouvel instantané/PDF sont générés ; l'ancienne version reste intacte pour les utilisateurs habilités.
Au succès de la correction, tous les anciens liens associés à une version remplacée sont révoqués ; un nouvel envoi est possible sur la version courante. Une correction échouée ne perturbe pas la version courante.
La correction ne compte pas comme un nouveau premier rapport, mais fichiers supplémentaires occupent du stockage. Le technicien ne modifie pas une version publiée.
Recette négative : NEG-15.*.
US16 — Partager un rapport privé avec le client (P0-S, T14, F-12)
En tant qu'intervenant autorisé, je veux créer un lien limité afin que mon client consulte et télécharge sans compte.
Quand je demande un lien pour une version publiée courante de mon intervention autorisée, alors un secret aléatoire unique est émis (hash seul persistant, expiration 7 j proposée), avec option copie.
Étant donné lien valide, quand le client l'ouvre, alors il accède à une session restreinte et seulement à cette version PDF ; aucune donnée interne, historique global ou autre dossier.
Quand l'owner ou le technicien autorisé révoque le lien (ou expiration), alors toute lecture future, y compris via une session de lecture déjà obtenue, est refusée. La révocation ne peut pas retirer une copie déjà téléchargée.
Recette négative : NEG-16.*.
US17 — Envoyer le lien par email et connaître son état (P0-S facultatif si copie conservée, T15, F-12)
En tant qu'intervenant autorisé, je veux transmettre un lien au client afin d'éviter l'envoi manuel de pièce jointe.
Je valide explicitement le destinataire et la version. Quand j'envoie, alors une demande d'envoi est identifiée, worker génère lien et email avec lien seul ; statut queued/sent/failed.
En cas d'échec, le système présente une action de retry contrôlée, révoque le lien en échec avant nouvelle tentative et ne logge pas son secret.
Le statut envoyé indique que le service a accepté l'envoi, pas que le destinataire a reçu ou approuvé. Si fonctionnalité retardée, copier le lien reste possible.
Recette négative : NEG-17.*.
5. Tableau de bord, réversibilité et mobile
US18 — Obtenir une synthèse de l'activité (P0-S, T09, F-13)
En tant qu'owner, je veux voir les interventions à venir, tickets ouverts/en attente et rapports à publier afin de prioriser mon activité.
Les compteurs et listes sont calculés dans la même portée que leurs pages détaillées et à la date courante. Cliquer ouvre le filtre correspondant.
Un technicien voit uniquement une synthèse de ses affectations et rapports, sans information financière, autres clients ni compteurs de collègues. État zéro quand aucun dossier.
Recette négative : NEG-18.*.
US19 — Exporter ou demander l'effacement des données (P0-S, T19, F-14)
En tant qu'owner, je veux récupérer les données de mon organisation et demander leur effacement afin de pouvoir quitter le service.
Quand je demande un export, alors CSV clients/tickets/interventions et ZIP des rapports/métadonnées sont générés (ou procédure de support sécurisée au pilote) dans mon périmètre. Formules CSV neutralisées, téléchargement privé expirant, contrôle d'accès répété.
En fin d'accès commercial, période lecture/export 30 j proposée ; demander effacement/retrait d'une donnée via procédure documentée, traçable, incluant pièces, liens et sauvegardes selon conservation légitime.
La purge différée est contrôlée et ne supprime pas d'autres tenants. Réactivation avant effacement possible selon contrat. Les dates indicatives sont validées avant vente.
Recette négative : NEG-19.*.
US20 — Utiliser l'application PWA en intervention (P0-S, T16–17, F-15)
En tant que technicien, je veux ouvrir l'application sur mon smartphone afin de travailler sans application native.
PWA HTTPS avec manifest/icônes et installation selon navigateur. L'application est responsive à 360 px, saisie/photo/aperçu lisibles, boutons et erreurs accessibles.
Quand le réseau se coupe, alors les actions serveur sont désactivées ou signalent échec, saisie gardée en mémoire seulement si page ouverte, retry possible. Pas de mode hors connexion promise, aucun cache de donnée, PDF ou API privés.
Quand je me déconnecte/change d'espace, l'état privé en mémoire est purgé ; cache uniquement assets publics versionnés. Reprise réseau reteste la session et permissions.
Recette négative : NEG-20.*.
6. Commercialisation
US21 — Disposer d'un essai et de limites lisibles (P0-S, T12, F-16)
En tant que dirigeant, je veux essayer le service sans carte avant de m'abonner afin d'évaluer sa valeur.
Création tenant vérifié → essai 14 j proposé ; droits visibles (3 membres, 10 premiers rapports, 500 Mo). Les limites réelles sont vérifiées par le serveur.
Plan actif hypothèse unique 19,90 € HT/mois, 3 utilisateurs, 100 premiers rapports/mois civil Europe/Paris, 2 Go de stockage privé. Les drafts restent possibles ; blocage explicite d'ajout ou de publication si limite dépassée.
Réservation atomique sur publication/stockage et places, libération à l'échec définitif, même action rejouée sans double consommation. Correction ne recompte pas la première publication. En read_only, lecture/export/révocation et demande d'effacement seulement.
Recette négative : NEG-21.*.
US22 — Souscrire, renouveler et résilier l'abonnement (P0-C, T18, F-16)
En tant qu'owner, je veux gérer mon abonnement dans un portail sécurisé afin de payer ou arrêter le SaaS.
Checkout et Customer Portal Stripe ouverts uniquement sur droits owner, montant/price ID déterminés serveur, aucun numéro de carte dans l'app. Le retour navigateur ne donne pas les droits.
Webhooks signés et persistés : paiement réussi active, retard de paiement grace 7 j proposée, annulation à fin de période, puis read_only/expired. Événements dupliqués/dans le désordre réconciliés via état Stripe.
Réactivation autorisée avant purge selon état. Les autres tenants et les membres sans droit finances ne sont pas affectés.
Gate vente : environnement test validé, facturation/TVA/CGV et DPA à confirmer. Si non terminé, pilote privé sans paiement réel.
Recette négative : NEG-22.*.
7. Exploitation et réutilisation
US23 — Exploiter le service sans accès abusif aux clients (P0-S, T06/20, F-04 / N-08)
En tant qu'opérateur SaaS, je veux surveiller erreurs, disponibilité et état des tâches afin de corriger les incidents sans consulter les dossiers clients.
Accès exploitation séparé, authentification MFA, permissions minimales, health et métriques neutres, logs structurés sans PII inutile ni secret. Les owners/techniciens ne peuvent jamais y accéder.
Une demande de support autorisée définit tenant, périmètre, durée et motif ; audit de toute action, pas de compte admin global en navigation standard. Pas de lecture métier par défaut.
Alerte sur job échoué/délai, espace disque et indisponibilité ; runbook et réconciliation. Aucun outil de support ne contourne les règles d'isolation.
Recette négative : NEG-23.*.
US24 — Sauvegarder et restaurer sans fuite (P0-S, T20, N-06)
En tant qu'exploitant, je veux sauvegarder et restaurer le service afin de limiter les pertes de données.
Sauvegarde DB quotidienne chiffrée hors machine principale, stockage privé des objets sauvegardés, compte et clés distincts, politique de rétention. Cibles RPO 24 h et RTO 8 h non garanties.
Dans staging isolé, restaurer une sauvegarde réelle et un jeu de PDF/photos cohérent ; vérifier données et permissions A/B, appliquer les demandes de suppression. Les sauvegardes ne sont jamais accessibles aux clients.
Détecter backup raté, corruption, panne de stockage, révoquer credential compromise et documenter la procédure. Pas de restauration en production sans autorisation et sauvegarde.
Recette négative : NEG-24.*, SVC-08.
US25 — Réutiliser le starter sur un autre SaaS (P0-S, T06/21, R-11)
En tant que développeur, je veux cloner le socle technique afin de lancer rapidement un autre produit indépendant.
Dépôt saas-starter autonome avec configuration marque/plan, migrations et exemple générique, identité, tenancy, droits, fichiers, notifications, billing, quotas et tests de base.
Quand je clone et configure une nouvelle instance, alors démarrage, inscription, deux tenants, invitations et isolation fonctionnent sans module ou données SAV, sans connexion à une base ou compte Stripe d'un autre produit.
Les changements core restent indépendants du produit ; un template versionné et procédure d'upgrade documentés. Les tests de CI bloquent un import core→field_service.
Recette négative : NEG-25.*, tests de services associés.
8. Stories différées — ne pas implémenter au MVP
US26 (P1) — Agenda visuel : owner déplace les créneaux selon disponibilités, serveur valide la période et signale les chevauchements.
US27 (P1) — Équipements : owner associe plusieurs équipements au client et consulte l'historique, sans changer le schéma historique des rapports.
US28 (P1) — Modèles et relances : owner configure modèles et rappels, technicien complète les champs ; relances avec droits et consentements applicables.
US29 (P1) — Formulaire public SAV : client soumet demande et suit une référence limitée, anti-spam, confidentialité, validation des données.
US30 (P1) — Générateur gratuit : visiteur crée un rapport PDF sans compte, sans stocker durablement ses données ; passerelle vers essai.
US31 (P2) — Offline synchronisé : technicien traite une intervention hors connexion, données locales protégées, conflits et suppression résolus. Étude préalable.
US32 (P2) — Signature formalisée : parcours distinct après étude juridique et technique ; ne pas présenter une simple case cochée comme signature probante.
US33 (P2) — API publique / intégrations : scopes, rotation tokens, quotas, webhooks idempotents, consentements et contrats.
Ces stories sont des hypothèses de roadmap ; elles nécessiteront des critères et tests dédiés avant mise en œuvre.
9. Conditions de livraison
Parcours critique : US01 → US03 → US04/05 → US07 → US08/09 → US10/11/12 → US13 → US14 → US16 → US18. PWA et essai complètent l'utilisation réelle. R-02, R-05, R-06, R-09 et R-10 du cahier initial sont bloquants ; R-09 peut être reporté uniquement en pilote privé gratuit sans Stripe, jamais en offre payante. Les critères de recette négative sont une condition de terminé pour chacune des stories. Les tests sont à écrire et exécuter au développement ; aucun statut de réussite n'est présumé.

