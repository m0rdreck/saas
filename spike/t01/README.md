# Spike T01 — Validation file d'attente / outbox (ADR-0003)

> Branche : `spike/t01-queue`. Jetable. Aucune donnée réelle, aucun secret.
> Base **locale unique à chaque exécution** : `spike_t01_<16 hex>` (jamais
> `sav_dev` / `sav_test`, jamais réutilisée). Création exclusive, nettoyage par
> trap uniquement après création réussie.
> Restrictions : pas de worker produit, pas de prod, pas de secrets en dur, pas
> de DROP de base/schéma préexistant, pas de push, pas de T02.

## 1. Critères de repli — FIXÉS AVANT ESSAI

Le spike doit passer **tous** les faits ci-dessous sur **3 exécutions**. Un seul
fait observé déclenche le repli (outbox-poller PostgreSQL derrière le port `Jobs`,
jamais une queue artisanale complexe).

| #  | Fait observé → repli                                             | Mappe         |
|----|------------------------------------------------------------------|---------------|
| F1 | Job rejoué (même operation_key) → **second effet métier**        | R-05          |
| F2 | Rollback de la transaction d'enqueue → **job dispatché fantôme** | SVC-06.02     |
| F3 | Crash **après effet** puis reprise → effet **doublé** ou **perdu**| SVC-06.03     |
| F4 | Job de **tenant B** exécuté en contexte A → **fuite isolation**  | R-02/SVC-06.04|
| F5 | Perte de jobs au **restart** / lease non repris (driver)         | SVC-06.03     |
| F6 | API 0.8.0 exige un hack instable entre deux `npm ci`             | ADR-0003      |

- **Zéro fait** → adopter `@adonisjs/queue@0.8.0` épinglé (`--save-exact`).
- **F1/F2/F3/F4/F5** → repli outbox-poller Postgres, même port `Jobs`.
- **Hard stop** : si **ni** package **ni** repli ne passent **F2** et **F4**,
  bloquer T13+ (publication). R-02/R-05 sont bloquants pilote + vente.

## 2. Reproduction locale

Utiliser Node 24, Volta, OpenSSL, les dépendances du starter et le service
PostgreSQL 17 de `ops/compose.yml` sur localhost:5433. Fournir `PGPASSWORD`
dans l'environnement local si nécessaire. Depuis la racine du dépôt, lancer

```sh
npm ci --prefix spike/t01/probe --ignore-scripts
bash spike/t01/run.sh
```

Le script crée exclusivement une base aléatoire et arme le nettoyage après
création. Le banc outbox refuse un nom différent de `spike_t01_<16 hex>`
ou un hôte non local (code 2 sous Node). Le pilote utilise 127.0.0.1.
Les tests ont refusé `sav_dev` et `example.invalid` avant connexion.

## 3. Résultats locaux du 31 décembre 2026

Trois passages réussis sur bases distinctes, avec réinstallation depuis le
verrou entre les deux premiers. Node 24.24.0, Core 7.7.3, Lucid 22.7.0,
queue 0.8.0 (MIT, expérimental) et adaptateur @boringnode/queue 0.10.1.
Le paquet privé de test isole les dépendances du starter.

| Scénario | Observation par passage |
|---|---|
| F1, F2, F4 et concurrence, outbox pg | 5/5. Rejeu après effet durable, rollback sans job, refus A sur ligne B puis succès B, 1 gagnant sur 8 consommateurs et 1 insertion sur 6 |
| F3 et F5, worker réel | SIGKILL avant puis après écriture durable, avant ACK. Deux exécutions et un effet final pour chaque job. Reprise automatique sans modification manuelle des lignes |
| F4, handler du worker | B ne trouve pas la ressource de A. Un refus enregistré, aucun effet et acquittement sans nouvelle tentative |
| Erreur temporaire persistante | 3 tentatives puis failed, zéro effet. Délai fixe de 400 ms, intervalles observés de 459/449, 435/427 et 446/434 ms |
| Envois concurrents | 60 jobs distribués pour 30 clés, 60 exécutions et 30 effets |
| F6 | Même API et mêmes assertions après deux installations npm ci avec verrou identique |

`probe/check.mjs` utilise le vrai Worker et drivers.database() avec Lucid.
Un conteneur minimal fournit lucid.db. Le schéma est créé via le service
Knex de la dépendance du pilote. Le démarrage complet via Ace, le relais
outbox vers queue, les policies métier, le multi-nœud et SMTP restent hors
du banc. La contrainte unique garantit ici l'unicité de l'effet SQL.
Aucune garantie de livraison unique d'un email.

## 4. Contre-épreuve et décision

Le modèle PostgreSQL indépendant de Claude a réussi 5/5 contrôles sur chacun
des trois passages. Il récupère explicitement les jobs après SIGKILL et
calcule les délais sans les attendre. Il classe le refus A/B en échec
définitif. Les deux approches empêchent l'effet interdit. Le modèle a été
écarté après comparaison pour éviter de maintenir une seconde file.
Les 11 essais externes rapportés ne sont pas comptés dans ces résultats.
La panne complète de PostgreSQL n'a pas été reproduite localement.

Retenir la version 0.8.0 figée derrière Jobs conformément à ADR-0003.
Réexécuter le banc à chaque changement de version. L'intégration au starter
reste distincte de cette preuve isolée.
