# Préparation et exploitation du pilote privé

## Avant ouverture

Utiliser des données fictives, un hôte de staging dédié et des identifiants distincts de toute production. L’opérateur accède à l’environnement via MFA. Séparer les permissions de migration, application, sauvegarde et restauration. Aucun accès support généraliste aux dossiers. Appliquer [la procédure de confidentialité](privacy.md).

1. Construire avec Node 24 et le verrou npm. Vérifier la CI du commit exact. Sur une copie de build isolée, installer par `npm ci --omit=dev`. Fournir APP_KEY, APP_URL HTTPS, PostgreSQL, SMTP de test et S3 privé via le gestionnaire de secrets. Interdire l’accès public au bucket, aux sauvegardes et au port PostgreSQL.
2. Contrôler les migrations en attente et la compatibilité avec la version déployée. Sauvegarder avant migration. Interdire reset, seed et restauration sur l’instance active. Démarrer l’application avec `node bin/server.js` derrière HTTPS. Vérifier GET /health, la connexion, les attributs des cookies et l’absence de données privées dans les journaux. Ne pas enregistrer les corps de requête, cookies, paramètres sensibles ou en-têtes de signature dans le proxy.
3. Démarrer `node ace queue:work` sous supervision. Planifier `node ace outbox:relay` toutes les cinq secondes et `node ace files:prune` périodiquement. Après un incident, inspecter les compteurs d’échec et les réservations. Reprendre uniquement les tâches dont l’état métier le permet. Pour SMTP incertain, vérifier la révocation du lien et demander une nouvelle confirmation avant renvoi.
4. Appeler `node ace ops:check` toutes les minutes. Raccorder le code de sortie non nul et l’absence de signal à une alerte externe. La commande surveille HTTP, PostgreSQL, les traitements en attente depuis plus de dix minutes, les échecs récents et le disque local sous 10 % libres. Ajouter côté fournisseur une alerte stockage et une sonde HTTPS indépendante. Vérifier la réception des alertes en staging. Voir [ADR-0005](../../docs/decisions/ADR-0005-recette-pilote.md) pour le budget mensuel.
5. Contrôler l’isolation avec deux organisations, la désactivation d’un technicien, l’envoi SMTP de test, la photo, la publication, la révocation et les retours arrière sur les navigateurs de référence. Fermer l’accès en cas de fuite ou de reprise incohérente. Conserver les preuves datées et sans données personnelles.

## Sauvegarde et reprise

Tous les jours, sauvegarder PostgreSQL et les versions d’objets privés cohérentes avec le même point de reprise. Chiffrer avant transfert hors machine, protéger les clés séparément, valider le manifeste et conserver la dernière sauvegarde valide en cas d’échec. Alerter sur l’échec, l’absence ou l’âge supérieur à 24 heures. Restreindre la lecture et la suppression au compte de sauvegarde approprié. Le rôle applicatif ne doit disposer d’aucun droit sur les sauvegardes.

Restaurer dans un réseau isolé sans envoi SMTP, worker, webhook ni accès aux objets de production. Vérifier schéma, empreintes et associations des PDF/photos. Réappliquer le registre indépendant des suppressions et révocations. Invalider les sessions et liens précédents, vérifier les permissions croisées et chronométrer la reprise. En cas d’écart, garder le service fermé et reprendre depuis une copie intègre. Les objectifs de perte maximale de 24 h et de reprise en 8 h restent à mesurer sur l’infrastructure cible.

Le test local `SAV_RESTORE_DRILL=1 bash ops/test-local.sh` utilise pg_dump, pg_restore et une archive locale sur données fictives. Il vérifie l’échec sur PDF absent ou corrompu, la suppression d’une fiche témoin, la conservation de la fiche homonyme et les lectures A/B. Il ne valide ni le chiffrement hors machine ni les permissions du fournisseur.

## Paiements et vente

Paiements réels interdits au pilote. L’intégration est limitée aux clés de test hors mode production. Sur une sandbox distincte, vérifier le prix côté serveur, Checkout, Portal, invoice.paid, invoice.payment_failed et les événements de création, mise à jour et suppression d’abonnement. Configurer exclusivement POST /webhooks/stripe avec le secret de cet environnement. Vérifier les doublons, le désordre, le refus de paiement, la fin de période et la commande `node ace billing:reconcile`. Examiner les événements en quarantaine avant toute correction. Aucun retour navigateur n’accorde de droits.

La vente exige la recette Stripe distante, la validation comptable, contractuelle et RGPD de CF-08 et une décision explicite de mise en production. Les services distants, clés et contrats restent à vérifier.
