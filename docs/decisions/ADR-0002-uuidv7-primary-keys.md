# ADR-0002 — Clés primaires UUIDv7

- Date : 2026-12-31
- Statut : accepté
- Réf. : cahier §7 (« Identifiants UUID ») ; architecture §3.1 (laissait le choix ouvert)

## Contexte
Le cahier et l'architecture imposent des PK UUID, mais ne tranchent pas la version. Le schéma repose massivement sur des **FK composites `(tenant_id, id)`** et de nombreux index `(tenant_id, …)`. Des UUID v4 (aléatoires) comme PK provoquent une fragmentation des index B-tree PostgreSQL et une amplification d'écriture notables à l'insertion.

## Décision
Utiliser **UUIDv7** (ordonnés dans le temps) pour toutes les PK, générés côté application (package `uuidv7`). Convention unique sur tout le projet.

## Conséquences
- Insertions quasi séquentielles → index plus compacts, meilleures perfs d'écriture et de pagination par `(date, id)`.
- Les UUID restent non devinables en pratique ; **ne jamais** s'appuyer sur l'imprévisibilité d'un UUID comme contrôle d'accès (le filtre `tenant_id` + Bouncer reste obligatoire — cf. N-01).
- Un helper de modèle de base génère la PK avant insert ; à mettre en place en T02 avec la première migration.
