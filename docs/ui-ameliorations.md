# Améliorations graphiques — backlog UI (pilote)

Relevé du 2 janvier 2027, à partir d'une passe de QA visuelle sur l'app locale
(rôle propriétaire). Objectif : passer d'un rendu « HTML brut » à un design
system cohérent basé sur un template Tailwind. Ne touche pas au back ni aux
contrats ; c'est un chantier front (`inertia/`).

## État après revue T22

Les propositions ci-dessous décrivent le relevé initial. Le projet conserve les composants React et les styles existants. Les quatre commits de la branche `feat/ui-tailwind` incluent aussi les notifications de succès émises par les contrôleurs. La revue a vérifié les parcours Chromium à 360 px et les couleurs calculées des badges et boutons dans les deux thèmes. Le contraste du badge secondaire clair est passé de 4,35 à 12,06 pour 1. La recette sur appareils physiques reste à effectuer.

## Cause racine
L'app n'a **pas de design system**. Les pages utilisent des `<input>`,
`<select>`, `<textarea>`, `<button>` natifs non stylés, avec **deux layouts de
formulaire incohérents** (labels empilés vs. labels inline cassés), aucune
carte/ombre/échelle d'espacement, et un feedback utilisateur partiel. Résultat :
fonctionnel mais « pas beau » et par endroits cassé.

## Template recommandé
Stack = AdonisJS 7 + Inertia + **React** + Tailwind (Vite).

| Option | Pour | Contre | Verdict |
|---|---|---|---|
| **shadcn/ui** (Radix + Tailwind, React) | Gratuit, accessible (aide CF-06), copier-coller, thème light/dark propre, composants Form/Toast/Table/Dialog/Badge | À intégrer composant par composant | **Recommandé (base)** |
| Tailwind Plus · Catalyst (officiel, React) | Très poli, cohérent | Payant | Alternative si budget |
| Tremor (React) | Dashboards/stat tiles/mini-charts | Périmètre dashboard only | **En complément** du dashboard |
| Flowbite / Preline | Riches | HTML-first, moins idiomatique React | Non |

Décision proposée : **shadcn/ui** comme socle (Button, Input, Textarea, Select,
Label, Form, Card, Badge, Table, Dialog, Sonner/Toast, Tabs) + **Tremor** pour
les tuiles et jauges du dashboard. Les deux sont Tailwind, compatibles dark mode
par tokens CSS.

## Bugs visuels à corriger (prioritaires)
- **V1 — Dark mode : boutons primaires cassés.** En thème sombre, `Enregistrer`,
  `Changer l'état`, `Envoyer l'invitation` passent en **gris pâle sur fond
  sombre** (aspect désactivé, contraste insuffisant → échec WCAG / CF-06).
  Cause : mapping de token `primary` non inversé en dark. Correction globale.
- **V2 — Formulaires à labels inline cassés** (fiche ticket « Motif d'attente… »,
  formulaire « Nouvelle intervention » : Titre/Lieu/Équipement/Consignes). Labels
  et champs désalignés, champs étroits flottants. Uniformiser sur le layout à
  **labels empilés** (comme client/settings) via le composant Form.
- **V3 — Contrôles natifs non stylés** partout (selects, checkbox, textarea) :
  remplacer par les composants du template.

## Feedback / notifications (aussi « visuel »)
Le toast existe (région `Notifications (alt+T)`) mais **une seule action le
remplit** (invitation). À câbler un flash `success`/`error` sur **toutes** les
mutations : créer/modifier client, créer ticket, changer d'état, créer org,
enregistrer entreprise, créer brouillon, publier rapport, révoquer lien, etc.
Cible : un `<Toaster>` (Sonner) global lisant le flash Inertia.

## Améliorations par écran

| Écran | À améliorer |
|---|---|
| **Landing `/`** | Petite carte décalée, grand vide. → hero pleine largeur, hiérarchie, CTA contrasté, bloc « features », pied de page. |
| **Register / Login / Verify** | Split 2 colonnes OK mais inputs bruts, panneau droit gris vide, pas d'anneau de focus, pas de toggle mot de passe. → styliser champs + états d'erreur, remplir/retirer le panneau marketing, toggle visibilité, liens secondaires. |
| **Dashboard** | Tuiles = simples boîtes bordées, bouton « Planning » flottant, quotas en texte brut. → grille de stat-tiles (Tremor) avec icônes, **jauges** pour Places / Publications / Stockage, **badge d'essai** (J-xx), CTA planning en tête. |
| **Clients (liste)** | Recherche/filtre/bouton empilés pleine largeur, résultats en texte, « Nouveau client » = `<details>`. → barre d'outils (search + filtre + bouton), **table** de résultats avec lignes cliquables, **empty state**, création en **Dialog/modal** ou page dédiée. |
| **Client (fiche)** | Labels empilés OK mais inputs bruts ; « Archiver » minuscule. → Card + sections, inputs stylés, bouton **destructif** distinct pour Archiver, fil « Tickets récents » en liste. |
| **Ticket (fiche)** | Layout inline cassé (V2), contrôles d'état serrés, historique = liste plate. → corriger les lignes de form, **Badge d'état** (Ouvert/En cours/En attente) et **Badge priorité**, bloc « Changer l'état » en carte, **timeline** pour l'historique. |
| **Intervention (form + fiche)** | Layout inline cassé (V2), champs étroits. → labels empilés, **datetime pickers** pour créneaux (heure de Paris), aperçu des chevauchements, statut en badge. |
| **Équipe** | Liste invitations en texte + petits boutons. → **table/cards** membres avec **pills** de rôle (Propriétaire/Technicien) et statut (Actif/En attente/Désactivé), actions stylées (Renvoyer/Révoquer/Désactiver), confirmation en Dialog. |
| **Mon entreprise / RGPD** | Plat ; « Demander l'effacement » non distinct. → Card paramètres + **« Danger zone »** visuellement séparée pour export/effacement, confirmation explicite. |
| **App shell (header/nav)** | Onglets = liens texte, actif = fin soulignement, logo minuscule. → **app shell** cohérent (top-nav ou sidebar), états actifs nets, **menu utilisateur** (email + déconnexion), fil d'ariane. |
| **États lecture seule / archivé / fin d'essai** | À styliser : bandeau d'info, champs désactivés visibles, CTA masqués. |

## Accessibilité (gate CF-06, à traiter avec la refonte)
- Anneaux `focus-visible` sur tous les contrôles.
- Contraste AA (corriger V1 en priorité).
- Labels liés (`htmlFor`/`id`), messages d'erreur reliés (`aria-describedby`).
- Cibles tactiles ≥ 40 px, vérif 360 px (les formulaires inline cassent en mobile).
- Navigation clavier complète, ordre de tabulation, `aria-live` déjà présent pour les toasts.

## Plan proposé
1. Poser le socle : installer shadcn/ui (tokens light/dark), définir Button /
   Input / Textarea / Select / Label / Card / Badge / Table / Dialog / Toaster,
   corriger **V1** (token primary dark) du même coup.
2. Créer un `<AppShell>` + `<Toaster>` global lisant le flash Inertia ;
   câbler les flash manquants côté contrôleurs.
3. Migrer écran par écran (ordre : dashboard → clients → ticket/intervention →
   équipe → entreprise → auth → landing), en uniformisant les formulaires
   (supprime **V2**).
4. Repasser la recette a11y/mobile CF-06.
