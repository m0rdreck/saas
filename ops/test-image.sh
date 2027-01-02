#!/usr/bin/env bash
# Fresh internal network, no published port, no external service credentials.
set -euo pipefail
image=${1:?Indiquer une image locale}
network="sav-smoke-$(openssl rand -hex 8)"
docker network create --internal "$network" >/dev/null
containers=()
cleanup() {
  for id in "${containers[@]}"; do docker rm -fv "$id" >/dev/null || true; done
  docker network rm "$network" >/dev/null
}
trap cleanup EXIT
DB_PASSWORD=$(openssl rand -hex 24)
APP_KEY=$(openssl rand -hex 32)
export DB_PASSWORD APP_KEY
export POSTGRES_PASSWORD=$DB_PASSWORD
pg=$(docker run -d --network "$network" --network-alias postgres -e POSTGRES_PASSWORD \
  -e POSTGRES_DB=smoke -e POSTGRES_USER=smoke postgres:17-alpine)
containers+=("$pg")
for i in {1..30}; do
  if docker exec "$pg" pg_isready -h 127.0.0.1 -U smoke -d smoke >/dev/null; then break; fi
  sleep 1
done
args=(--pull=never --network "$network" --read-only --tmpfs /tmp --cap-drop=ALL
  -e APP_KEY -e APP_URL=http://127.0.0.1:3333 -e SESSION_DRIVER=database -e LOG_LEVEL=info
  -e DB_HOST=postgres -e DB_PORT=5432 -e DB_USER=smoke -e DB_PASSWORD -e DB_DATABASE=smoke
  -e S3_BUCKET=smoke -e S3_REGION=eu-west-1 -e S3_ACCESS_KEY=fake -e S3_SECRET_KEY=fake)
docker run --rm "${args[@]}" "$image" node ace migration:run --force
web=$(docker run -d "${args[@]}" "$image")
containers+=("$web")
worker=$(docker run -d "${args[@]}" "$image" node ace queue:work)
containers+=("$worker")
for i in {1..30}; do
  if docker logs "$worker" 2>&1 | grep -q 'Starting worker for queues' &&
     docker exec "$web" node -e "fetch(process.env.APP_URL+'/health').then(r=>process.exit(Number(!r.ok)))" 2>/dev/null; then break; fi
  sleep 1
done
docker logs "$worker" 2>&1 | grep 'Starting worker for queues'
# Check an actual queue poll from the worker, not just its startup message.
worker_ip=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$worker")
[[ $worker_ip =~ ^[0-9.]+$ ]]
for i in {1..20}; do
  polls=$(docker exec "$pg" psql -U smoke -d smoke -Atc \
    "SELECT sum(seq_scan + idx_scan) FROM pg_stat_user_tables WHERE relname='queue_jobs'
      AND EXISTS (SELECT 1 FROM pg_stat_activity WHERE client_addr='$worker_ip'::inet)")
  if [[ $polls =~ ^[1-9][0-9]*$ ]]; then break; fi
  sleep 1
done
[[ $polls =~ ^[1-9][0-9]*$ ]]
for id in "$web" "$worker"; do
  docker exec "$id" sh -ec 'test "$(id -u)" != 0 && test ! -e .env && test ! -e tests && test ! -e node_modules/eslint'
done
# Verify the real alert on low-disk hosts without treating them as ready for staging.
free=$(docker exec "$web" df -Pk /app | awk 'NR==2 { print int(100*$4/$2) }')
[[ $free =~ ^[0-9]+$ ]]
status=0
report=$(docker exec "$web" node ace ops:check 2>&1) || status=$?
echo "$report"
if (( free < 10 )); then
  [[ $status == 1 && $report == *'Alertes : disk' ]]
  echo "WARNING: Docker filesystem ${free}% free, not ready for staging" >&2
else
  [[ $status == 0 ]]
fi
docker exec "$web" node --input-type=module -e "
  import assert from 'node:assert/strict'
  import sharp from 'sharp'
  await sharp({create:{width:1,height:1,channels:3,background:'white'}}).jpeg().toBuffer()
  const res = await fetch(process.env.APP_URL)
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /data-page|data-inertia/)
  const script = html.match(/src=\x22([^\x22]+\.js)\x22/)
  assert.ok(script)
  const asset = new URL(script[1], res.url)
  assert.equal(asset.origin, process.env.APP_URL)
  const bundle = await fetch(asset)
  assert.equal(bundle.status, 200)
  assert.match(bundle.headers.get('content-type'), /javascript/)
"
docker stop -t 15 "$worker" >/dev/null
docker stop "$pg" >/dev/null
docker exec "$web" node --input-type=module -e "
  import assert from 'node:assert/strict'
  const res = await fetch(process.env.APP_URL+'/health')
  assert.equal(res.status, 503)
  assert.deepEqual(await res.json(), {ok:false})
  assert.equal(res.headers.get('cache-control'), 'no-store')
"
echo 'Image OK: web, worker, PostgreSQL, Sharp, health 503'
