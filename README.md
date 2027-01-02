# Interventions SAV

Application AdonisJS 7, React/Inertia et PostgreSQL 17 pour gérer des organisations, clients, tickets, interventions et rapports PDF privés. Le pilote reste réservé aux données fictives. Les prérequis de lancement figurent dans [le guide d’exploitation](ops/runbooks/pilot.md).

## Développement

Prérequis locaux sous Linux avec Node 24, npm, Docker Compose, OpenSSL, zip et unzip. Utiliser une base dédiée au développement. Ne jamais diriger le lanceur de tests vers une base contenant des données utiles.

```sh
npm ci
docker compose -f ops/compose.yml up -d --wait postgres mailpit
cp -n .env.example .env
```

Sur une installation neuve, configurer uniquement les identifiants PostgreSQL locaux dans .env à partir du conteneur de développement. Générer la clé une seule fois avec `node ace generate:key`. Vérifier APP_URL et le port de Mailpit. Exécuter `node ace codegen`, `node ace migration:run`, puis `npm run dev`. Ouvrir http://localhost:3333 et consulter les mails de test sur http://localhost:8025.

Laisser `node ace queue:work` actif dans un autre terminal. Exécuter `node ace outbox:relay` pour transférer les publications et les envois au worker. Pour le parcours complet, faire tourner le relais toutes les cinq secondes. Voir le guide d’exploitation pour le nettoyage et les alertes.

## Vérification reproductible

```sh
npx playwright install --only-shell chromium
npm run typecheck
npm run lint
SAV_RESTORE_DRILL=1 bash ops/test-local.sh
bash ops/test-local.sh restore-negative
SAV_PERFORMANCE=1 bash ops/test-local.sh
bash ops/test-local.sh mailpit
bash ops/test-local.sh starter
npm run build
```

Pour la recette multi-navigateur, installer les moteurs et leurs bibliothèques système sur une plateforme prise en charge par Playwright, puis exécuter les suites séparément.

```sh
npx playwright install firefox webkit
bash ops/test-local.sh firefox
bash ops/test-local.sh webkit
```

Le scénario `mailpit` démarre un conteneur temporaire sur deux ports locaux libres et vérifie les liens reçus pour la confirmation du compte, l’invitation, la réinitialisation et le rapport privé.

Chaque exécution du script crée exclusivement sa propre base PostgreSQL puis la retire. La restauration utilise une deuxième base et les objets privés fictifs créés par la suite complète. L’essai de charge utilise 100 organisations, 2 000 clients et 10 sessions. Le code du starter est copié dans un répertoire neuf et testé après une installation indépendante.

## Réutilisation

`bash ops/starter/create.sh ../saas-starter` crée un nouveau répertoire sans migrations, routes, pages ni contrôleurs du produit. Le répertoire cible doit être absent. La procédure de configuration et de mise à niveau est dans [le guide du starter](ops/starter/README.md).

## Références

- [Architecture et lots T01–T22](docs/architecture.md)
- [Décisions et limites de recette](docs/decisions/README.md)
- [Scénarios négatifs](docs/test-negative.md)
- [Demandes d’export et d’effacement](ops/runbooks/privacy.md)
