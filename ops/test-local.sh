#!/usr/bin/env bash
# Suite PostgreSQL et restauration isolée.
# Base locale UNIQUE à cette exécution : test_sav_<16 hex>, création exclusive,
# jamais réutilisée, nettoyée par trap UNIQUEMENT après création réussie.
# Ne touche AUCUNE base existante, aucun DROP préalable. Données fictives.
# Node 24. Le conteneur de développement fournit les identifiants locaux.
set -euo pipefail
cd "$(dirname "$0")/.."

COMPOSE="docker compose -f ops/compose.yml"
DB="test_sav_$(openssl rand -hex 8)" # 8 octets = 16 hex

echo "== Postgres déjà up (ops/compose.yml, 5433) — vérification"
$COMPOSE exec -T postgres pg_isready -U app

echo "== Création EXCLUSIVE de la base dédiée $DB (aucune base existante touchée)"
$COMPOSE exec -T postgres psql -U app -d postgres -v ON_ERROR_STOP=1 \
  -c "CREATE DATABASE \"$DB\" OWNER app"

# Nettoyage armé SEULEMENT maintenant (création réussie par cette exécution).
cleanup() {
  $COMPOSE exec -T postgres psql -U app -d postgres \
    -c "DROP DATABASE IF EXISTS \"$DB\"" || { echo "Échec nettoyage $DB" >&2; exit 1; }
}
trap cleanup EXIT

export DB_DATABASE="${DB:?}" DB_HOST=127.0.0.1 DB_PORT=5433 NODE_ENV=test HOST=127.0.0.1
export DB_USER=app PORT=3333 APP_URL=http://127.0.0.1:3333 SESSION_DRIVER=database LOG_LEVEL=info
DB_PASSWORD=$($COMPOSE exec -T postgres printenv POSTGRES_PASSWORD)
export DB_PASSWORD
if [[ ${1:-} == starter ]]; then
  bash ops/starter/check.sh
  exit
fi
node ace migration:run --force
if [[ ${1:-} == restore-negative ]]; then
  # The unit suite creates no organisations. Reject the drill and still close the DB pool.
  status=0
  output=$(SAV_RESTORE_DRILL=1 timeout 60s node ace test unit 2>&1) || status=$?
  printf '%s\n' "$output"
  [[ $status == 1 && $output == *'Restore refused: two fixture organisations required'* ]]
elif [[ ${1:-} =~ ^(chromium|firefox|webkit)$ ]]; then
  SAV_BROWSER="$1" node ace test browser --browser="$1"
elif [[ ${1:-} == mailpit ]]; then
  bash ops/mailpit-test.sh
elif [[ ${SAV_PERFORMANCE:-} == 1 ]]; then
  node ace test performance
else
  npm test
fi
