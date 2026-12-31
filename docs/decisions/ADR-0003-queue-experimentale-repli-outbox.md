# ADR-0003 — File d'attente expérimentale + repli outbox PostgreSQL

- Date : 2026-12-31
- Statut : accepté (spike T01 favorable sur banc isolé)
- Réf. : cahier §6.1 / §12.2 ; architecture D08, SVC-06

## Contexte
Le traitement asynchrone (PDF, emails, webhooks Stripe, cleanup, purge) exige idempotence et fiabilité « au moins une fois ». Le package officiel **`@adonisjs/queue` est expérimental** (API susceptible de casser entre minors — confirmé sur docs.adonisjs.com), driver PostgreSQL possible. Pas de Redis au MVP.

## Décision
1. Installer `@adonisjs/queue` **en version figée** (pin exact + lockfile), driver DB PostgreSQL.
2. Interposer un **port `Jobs`** (`enqueue(ctx, job, tx)`) + une table **`outbox_events`** écrite dans la même transaction que l'effet métier. Les handlers sont idempotents (unique key + état source).
3. **Spike obligatoire en T01** : crash/restart, retry/backoff, idempotence, job hors tenant. Critère de repli écrit **avant** de commencer.
4. Si le driver DB échoue le spike → repli sur une implémentation outbox PostgreSQL éprouvée derrière le même port `Jobs`. **Interdiction** d'une queue artisanale complexe.

## Conséquences
- Le worker reste remplaçable sans toucher au métier.
- Pas de promesse exactly-once (SMTP) : statut « envoyé par le service », jamais « reçu ».

## Vérification T01 du 31 décembre 2026

Les trois passages du [banc PostgreSQL](../../spike/t01/README.md) confirment la reprise du worker après SIGKILL avant et après effet, les tentatives bornées et le refus hors tenant dans le handler de test. Conserver @adonisjs/queue 0.8.0 en version exacte. Le verrou du spike est isolé du starter.

## Intégration au starter

Le starter épingle également la version 0.8.0. Le seul pilote accepté est
`database` (valeur par défaut de `QUEUE_DRIVER`). Après `node ace migration:run`,
lancer `node ace queue:work` dans un processus séparé. La migration Lucid
emploie le service de schéma du paquet pour créer les tables de jobs et de
planification. Les trois nouvelles tentatives par défaut utilisent un délai
exponentiel. Ne jamais annuler cette migration sur une file contenant des jobs
à conserver.

Sur la base de test, `npm test` démarre le worker Ace sur une file unique et
vérifie un succès et un échec définitif. Le job de contrôle est chargé uniquement
en environnement de test. L'outbox et le port Jobs seront raccordés aux flux
métier lors de T13, après mise en place des tenants.
