#!/usr/bin/env bash
# Spike T01 — exécution une-commande des bancs outbox et pilote.
# Base locale UNIQUE à cette exécution : spike_t01_<16 hex>, création exclusive,
# jamais réutilisée, nettoyée par trap UNIQUEMENT après création réussie.
# Ne touche AUCUNE base existante, aucun DROP préalable. Données fictives.
# Node 24 via Volta. Aucun mot de passe en dur : si la base en exige un, fournir
# PGPASSWORD dans l'environnement de l'appelant (jamais stocké dans le dépôt).
set -euo pipefail
cd "$(dirname "$0")/../.."

COMPOSE="docker compose -f ops/compose.yml"
DB="spike_t01_$(openssl rand -hex 8)" # 8 octets = 16 hex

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

echo "== Banc outbox (F1, F2, F4, concurrence) sous Node 24"
PGHOST=localhost PGPORT=5433 PGUSER=app PGDATABASE="$DB" \
  volta run --node 24.24.0 -- node spike/t01/outbox_bench.mjs

echo "== Worker PostgreSQL @adonisjs/queue 0.8.0"
PGDATABASE="$DB" volta run --node 24.24.0 -- node spike/t01/probe/check.mjs
