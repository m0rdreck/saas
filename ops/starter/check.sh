#!/usr/bin/env bash
# Run only against an empty, disposable PostgreSQL test database.
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ ${NODE_ENV:-} == test && ${DB_DATABASE:-} =~ ^(starter_test|test_sav_[a-f0-9]{16})$ ]]
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
bash ops/starter/create.sh "$work/instance"
cd "$work/instance"
test ! -e app/modules/field_service
test ! -e .env
test ! -e .env.test
export APP_KEY=$(openssl rand -hex 32)
npm ci --no-audit --no-fund
node ace codegen
node ace migration:run --force
if grep -Eq 'ReportVersionSchema|InterventionSchema|TicketSchema|CustomerSchema' database/schema.ts; then
  echo 'Schéma produit détecté dans le starter' >&2
  exit 1
fi
npm run typecheck
npm run lint
npm test
npm run build
