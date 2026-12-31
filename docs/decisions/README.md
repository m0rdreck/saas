# Journal de décisions (ADR) & écarts

## ADR
- `ADR-0001` — Stack & monolithe modulaire (D01/D02)
- `ADR-0002` — Clés primaires UUIDv7
- `ADR-0003` — File d'attente `@adonisjs/queue` (expérimental) + repli outbox PostgreSQL (D08)
- `ADR-0004` — Contexte tenant par route `/app/:tenantId` supersède le tenant-session du cahier (D06 / CF-07)

## Écarts à trancher (issus de `01-matrice-tracabilite.md`)
Statut au 2026-12-31 : à décider avant la tâche indiquée. Un écart non résolu **bloque** sa tâche.

| Écart | Sujet | Décision attendue avant | Statut |
|---|---|---|---|
| CF-01 | Rôle autorisé à envoyer le rapport (US17 « owner seul » vs cahier « intervenant autorisé ») | T15/T17 | ouvert |
| CF-02 | Brouillon pendant `in_progress` vs T11 « aucun rapport tant que non terminé » | T11/T13 | ouvert |
| CF-03 | Révocation des anciens liens dans la transaction de correction + contenu PDF | T13/T14 | ouvert |
| CF-04 | Contact facultatif du ticket : référentiel client ou champ propre | **T07** | ouvert |
| CF-05 | État de destination d'une clôture exceptionnelle d'intervention (ADR machine à états) | **T08** | ouvert |
| CF-06 | Matrice navigateurs + recette accessibilité clavier/contraste + avertissement saisie non sauvée | T16/T17 | ouvert |
| CF-07 | Tenant de route vs session | tranché → **ADR-0004** | résolu |
| CF-08 | Checklist contractuelle/RGPD rattachée aux tâches (gate vente) | T19/T21 | ouvert |
| CF-09 | Protocole de mesure N-04 (P95, PDF) | T17/T20 | ouvert |
| CF-10 | Protocole de mesure N-05 (disponibilité) | T20 | ouvert |

Chaque résolution → un ADR daté (`ADR-00xx`) et mise à jour de ce tableau. Ne jamais éditer le cahier historique pour masquer une divergence.
