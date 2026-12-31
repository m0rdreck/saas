# ADR-0004 — Contexte tenant par route `/app/:tenantId` (supersède tenant-session)

- Date : 2026-12-31
- Statut : accepté (supersession)
- Réf. : cahier §3 / §9.1 (tenant courant en session) ; architecture D06 ; matrice CF-07

## Contexte
Le cahier fondateur exprimait le tenant courant **en session**, avec rejet de l'ancien onglet après changement d'espace. Ce modèle rend une mutation silencieuse possible depuis un onglet resté sur l'ancien espace.

## Décision
Toutes les routes métier portent le préfixe **`/app/:tenantId/…`**. La session ne mémorise que le **dernier** espace sélectionné et **n'est pas l'autorité**. À chaque requête, l'`:tenantId` de la route est **revalidé contre les memberships actifs** (TenantResolver serveur). Un `tenant_id` dans le corps/formulaire, s'il existe, doit correspondre à la route, sinon rejet.

Cette décision **supersède** le texte historique du cahier §3/§9.1 ; le cahier n'est pas réécrit (règle de la matrice : pas d'édition masquée).

## Conséquences
- Un ancien onglet A reste valide pour A tant que l'utilisateur est membre actif de A ; il n'écrit jamais dans B.
- Une bascule d'espace ne confère pas les droits de la cible ; chaque requête revérifie rôle + entitlements.
- Tests : NEG-03.02/.03/.04, ADD-07 (fixtures A/B, deux onglets). À couvrir en T04.
