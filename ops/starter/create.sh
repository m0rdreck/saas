#!/usr/bin/env bash
# Export the reusable source only. Never copy a working database, secrets or generated registries.
set -euo pipefail
cd "$(dirname "$0")/../.."
dest=${1:?Indiquer un nouveau répertoire de destination}
mkdir -- "$dest"
cp --parents -r .editorconfig .gitignore .prettierignore .env.example .github/workflows/ci.yml \
  ace.js adonisrc.ts eslint.config.js package{,-lock}.json tsconfig*.json vite.config.ts \
  app/{core,exceptions,jobs,middleware,models,transformers,modules/example} \
  app/controllers/{billing,identity,new_account,session,settings,tenancy}_controller.ts \
  app/validators/{settings,tenancy,user}.ts bin commands/{check_operations,prune_files,reconcile_billing,relay}.ts \
  config/*.ts database/schema_rules.ts inertia/*.{tsx,ts,json} inertia/{css,hooks,layouts} \
  inertia/components/{flash_toasts,logo,nav_link,network_status,page,section,theme_toggle}.tsx \
  inertia/pages/{auth,errors,accept.tsx,dashboard.tsx,home.tsx,members.tsx,settings.tsx} \
  providers public/{icons,manifest.webmanifest,sw.js} resources/views/inertia_layout.edge \
  start/*.ts start/routes/core.ts tests/bootstrap.ts tests/helpers tests/unit/billing.spec.ts \
  tests/browser/{identity_chromium,team}.spec.ts \
  tests/functional/core/{identity,identity_links,ownership,queue,stripe_reconcile,stripe_webhook,tenancy}.spec.ts \
  tests/functional/security/{platform,starter}.spec.ts "$dest"
for migration in database/migrations/*.ts; do
  [[ $migration == *_field_service_* ]] || cp --parents "$migration" "$dest"
done
mkdir "$dest/app/product"
cp ops/starter/product.tpl "$dest/config/product.ts"
cp ops/starter/workspace.tpl "$dest/inertia/pages/workspace.tsx"
cp ops/starter/routes.tpl "$dest/start/routes/product.ts"
cp ops/starter/README.md "$dest/"
cat >"$dest/app/product/jobs.ts" <<'TS'
export async function executeProduct(_event: unknown): Promise<void> {
  throw new Error('Unsupported event')
}
export const failProduct = executeProduct
TS
cat >"$dest/app/product/prune.ts" <<'TS'
export async function pruneProduct(_tenantId: string) {
  return 0
}
TS
cat >"$dest/app/product/form_page.ts" <<'TS'
import type { HttpContext } from '@adonisjs/core/http'
export function formPage(ctx: HttpContext) {
  if (!ctx.membership) return '/app'
  const root = '/app/' + ctx.membership.tenantId
  return (
    root +
    (ctx.route?.pattern.includes('/members') || ctx.route?.pattern.includes('/invitations')
      ? '/members'
      : '/settings')
  )
}
TS
sed -i 's/Interventions SAV/Starter/' "$dest/config/saas.ts"
sed -i 's/sav_dev/starter_dev/' "$dest/.env.example"
sed -i 's/sav_test/starter_test/g' "$dest/.github/workflows/ci.yml"
sed -i 's/Interventions SAV/Starter/g;s/Interventions/Starter/g' "$dest/public/manifest.webmanifest"
sed -i 's/sav-static/starter-static/g' "$dest/public/sw.js"
