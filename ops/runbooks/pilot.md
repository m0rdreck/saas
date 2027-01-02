# Préparation et exploitation du pilote privé

## Avant ouverture

Utiliser des données fictives, un hôte de staging dédié et des identifiants distincts de toute production. L’opérateur accède à l’environnement via MFA. Séparer les permissions de migration, application, sauvegarde et restauration. Aucun accès support généraliste aux dossiers. Appliquer [la procédure de confidentialité](privacy.md).

1. Construire avec Node 24 et le verrou npm. Vérifier la CI du commit exact. Sur une copie de build isolée, installer par `npm ci --omit=dev`. Fournir APP_KEY, APP_URL HTTPS, PostgreSQL, SMTP de test et S3 privé via le gestionnaire de secrets. Interdire l’accès public au bucket, aux sauvegardes et au port PostgreSQL.
2. Contrôler les migrations en attente et la compatibilité avec la version déployée. Sauvegarder avant migration. Interdire reset, seed et restauration sur l’instance active. Démarrer l’application avec `node bin/server.js` derrière HTTPS. Vérifier GET /health, la connexion, les attributs des cookies et l’absence de données privées dans les journaux. Ne pas enregistrer les corps de requête, cookies, paramètres sensibles ou en-têtes de signature dans le proxy.
3. Démarrer `node ace queue:work` sous supervision. Planifier `node ace outbox:relay` toutes les cinq secondes et `node ace files:prune` périodiquement. Après un incident, inspecter les compteurs d’échec et les réservations. Reprendre uniquement les tâches dont l’état métier le permet. Pour SMTP incertain, vérifier la révocation du lien et demander une nouvelle confirmation avant renvoi.
4. Appeler `node ace ops:check` toutes les minutes. Raccorder le code de sortie non nul et l’absence de signal à une alerte externe. La commande surveille HTTP, PostgreSQL, les traitements en attente depuis plus de dix minutes, les échecs récents et le disque local sous 10 % libres. Ajouter côté fournisseur une alerte stockage et une sonde HTTPS indépendante. Vérifier la réception des alertes en staging. Voir [ADR-0005](../../docs/decisions/ADR-0005-recette-pilote.md) pour le budget mensuel.
5. Contrôler l’isolation avec deux organisations, la désactivation d’un technicien, l’envoi SMTP de test, la photo, la publication, la révocation et les retours arrière sur les navigateurs de référence. Fermer l’accès en cas de fuite ou de reprise incohérente. Conserver les preuves datées et sans données personnelles.

## Vérifier l’image avant le staging

Depuis la racine d’une copie propre du commit, avec Docker et PostgreSQL 17 Alpine disponible localement, exécuter les deux commandes suivantes.

```sh
docker build -t sav-pilot:local .
bash ops/test-image.sh sav-pilot:local
```

Le test crée un réseau interne sans port publié et une base jetable. Il applique les migrations, démarre le serveur et le worker sans privilèges sur un système de fichiers en lecture seule avec /tmp temporaire, vérifie la connexion du worker et les lectures de la file, l’accueil, son JavaScript et Sharp. Une coupure PostgreSQL doit donner HTTP 503 avec uniquement `{"ok":false}` et sans cache. Les identifiants S3 sont fictifs. Aucun accès au fournisseur ni envoi SMTP n’est testé ici.

Sur un disque sous 10 % libres, le test vérifie que la commande de supervision échoue avec la seule alerte `disk`. Un avertissement interdit d’utiliser cet hôte pour le staging tant que la capacité reste insuffisante. Exécuter de nouveau le contrôle après correction.

L’image utilise la base Node 24 verrouillée par empreinte. Actualiser cette empreinte après revue des mises à jour de sécurité et rejouer les contrôles. Injecter les variables à l’exécution uniquement. Utiliser la même image pour le serveur (commande par défaut) et le worker (`node ace queue:work`) dans deux services distincts. Les migrations restent une opération séparée. Conserver l’image précédente et vérifier sa compatibilité avec le schéma avant toute bascule.

## Stockage privé · SVC-03

Après construction de l’image, lancer `bash ops/test-s3.sh sav-pilot:local`. Le script utilise OpenSSL, Docker et une image SeaweedFS de test verrouillée par empreinte. Il crée un certificat éphémère, deux buckets et des comptes fictifs sur un réseau interne sans port publié. La sonde charge le pilote Drive de l’application et vérifie le transfert HTTPS d’un JPEG, sa taille, son type et son empreinte. Elle vérifie aussi le refus de la lecture anonyme, des mutations par un lecteur et des accès du compte applicatif au bucket de sauvegarde. La copie restaurée doit conserver son empreinte et rester privée. La suppression des deux objets est contrôlée par HEAD.

La migration 0018 vérifie les lignes existantes sans les modifier. Chaque clé doit correspondre aux UUID de l’organisation et du fichier séparés par une barre oblique, sans suffixe pour un JPEG, avec le suffixe `.pdf` pour un PDF. En cas d’incohérence, suspendre la migration et rapprocher les métadonnées des objets privés avant toute correction. Le retour arrière retire seulement la contrainte.

Cette simulation locale ne prouve ni l’isolation des comptes du fournisseur ni la durabilité d’une sauvegarde distante. Refaire la recette en staging avec des données fictives, vérifier la région, les politiques des buckets, le refus des accès publics et les alertes sur erreur. Ne jamais utiliser les identifiants fictifs de cette sonde hors de son réseau temporaire.

## Recette locale du 2 janvier 2027

Révision `381eaa8`, Node 24, PostgreSQL 17 et stockage local. Les essais utilisent exclusivement des données fictives. Les commandes de reproduction figurent dans le [README](../../README.md).

| N-04 · Opération | Mesures | P95 local | Cible |
|---|---:|---:|---:|
| Connexion | 10 | 255 ms | < 500 ms |
| Liste des clients | 100 | 61 ms | < 500 ms |
| Fiche intervention | 100 | 78 ms | < 500 ms |
| Clôture | 10 | 56 ms | < 500 ms |

L’essai couvre 100 organisations, 2 000 clients et 10 sessions concurrentes. Pour la connexion et la clôture, le rang retenu est le maximum des dix mesures. Une publication avec dix photos a pris 7,862 s, délai du relais compris, pour une cible inférieure à 30 s. Refaire les mesures en staging avec HTTPS et stockage privé distant.

SVC-04 a vérifié la réception dans Mailpit de la confirmation du compte, de l’invitation, de la réinitialisation et du lien de rapport. Le lecteur a échangé le lien et téléchargé le PDF privé. La délivrabilité externe et les contrôles TLS, SPF, DKIM et DMARC restent à vérifier en staging.

## Sauvegarde et reprise

Tous les jours, sauvegarder PostgreSQL et les versions d’objets privés cohérentes avec le même point de reprise. Chiffrer avant transfert hors machine, protéger les clés séparément, valider le manifeste et conserver la dernière sauvegarde valide en cas d’échec. Alerter sur l’échec, l’absence ou l’âge supérieur à 24 heures. Restreindre la lecture et la suppression au compte de sauvegarde approprié. Le rôle applicatif ne doit disposer d’aucun droit sur les sauvegardes.

Restaurer dans un réseau isolé sans envoi SMTP, worker, webhook ni accès aux objets de production. Vérifier schéma, empreintes et associations des PDF/photos. Réappliquer le registre indépendant des suppressions et révocations. Invalider les sessions, les liens de partage et les jetons de compte précédents. Révoquer toutes les invitations en attente sur la copie restaurée. Vérifier qu’il ne reste aucune invitation au statut `pending` avant la réouverture. Les propriétaires pourront ensuite réinviter les personnes toujours autorisées. Vérifier les permissions croisées et chronométrer la reprise. En cas d’écart, garder le service fermé et reprendre depuis une copie intègre. Les objectifs de perte maximale de 24 h et de reprise en 8 h restent à mesurer sur l’infrastructure cible.

Le test local `SAV_RESTORE_DRILL=1 bash ops/test-local.sh` utilise pg_dump, pg_restore et une archive locale sur données fictives. Il vérifie l’échec sur PDF absent ou corrompu, la suppression d’une fiche témoin, la conservation de la fiche homonyme et les lectures A/B. Il simule aussi deux invitations annulées après la sauvegarde et vérifie leur révocation après restauration. Il ne valide ni le chiffrement hors machine ni les permissions du fournisseur.

Le contrôle `bash ops/test-local.sh restore-negative` lance volontairement la restauration sans organisations témoins. Le refus explicite et le code de sortie 1 du processus de test sont attendus. Un dépassement de 60 secondes ou un échec du nettoyage de la base fait échouer le contrôle.

## Paiements et vente

Paiements réels interdits au pilote. L’intégration est limitée aux clés de test hors mode production. Sur une sandbox distincte, vérifier le prix côté serveur, Checkout, Portal, invoice.paid, invoice.payment_failed et les événements de création, mise à jour et suppression d’abonnement. Configurer exclusivement POST /webhooks/stripe avec le secret de cet environnement. Vérifier les doublons, le désordre, le refus de paiement, la fin de période et la commande `node ace billing:reconcile`. Examiner les événements en quarantaine avant toute correction. Aucun retour navigateur n’accorde de droits.

La vente exige la recette Stripe distante, la validation comptable, contractuelle et RGPD de CF-08 et une décision explicite de mise en production. Les services distants, clés et contrats restent à vérifier.
