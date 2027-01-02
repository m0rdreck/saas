#!/usr/bin/env bash
# SVC-03: temporary S3-compatible server, private Docker DNS, no host ports.
set -euo pipefail
cd "$(dirname "$0")/.."
image=${1:?Indiquer une image locale de l’application}
store=chrislusf/seaweedfs@sha256:99e4fa17c0e5e449e75faa67957a6216b4c342f9c5ab868474c25d5f028c3aef
network="sav-storage-$(openssl rand -hex 8)"
docker network create --internal "$network" >/dev/null
work=$(mktemp -d)
cleanup() {
  if [[ -n ${client:-} ]]; then docker rm -fv "$client" >/dev/null; fi
  if [[ -n ${server:-} ]]; then docker rm -fv "$server" >/dev/null; fi
  rm -rf -- "$work"
  docker network rm "$network" >/dev/null
}
trap cleanup EXIT
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=storage.test \
  -addext 'subjectAltName=DNS:storage.test,DNS:*.storage.test' \
  -keyout "$work/key.pem" -out "$work/cert.pem" 2>/dev/null
cat > "$work/s3.json" <<'JSON'
{"identities":[
  {"name":"setup","credentials":[{"accessKey":"setup","secretKey":"fake-setup"}],"actions":["Admin","Read","Write","List"]},
  {"name":"pilot","credentials":[{"accessKey":"pilot","secretKey":"fake-pilot"}],"actions":["Read:private","Write:private","List:private"]},
  {"name":"reader","credentials":[{"accessKey":"reader","secretKey":"fake-reader"}],"actions":["Read:private"]}
]}
JSON
server=$(docker create --network "$network" --network-alias storage.test \
  --network-alias private.storage.test --network-alias other.storage.test \
  "$store" server -dir=/data -ip=storage.test -ip.bind=0.0.0.0 -volume.max=20 \
  -master.volumeSizeLimitMB=32 -s3 -s3.domainName=storage.test -s3.port.https=8443 \
  -s3.cert.file=/data/cert.pem -s3.key.file=/data/key.pem -s3.config=/data/s3.json)
docker cp "$work/." "$server:/data"
docker start "$server" >/dev/null
APP_KEY=$(openssl rand -hex 32)
export APP_KEY
client=$(docker create --pull=never --network "$network" --cap-drop=ALL \
  -e NODE_EXTRA_CA_CERTS=/tmp/cert.pem -e APP_KEY -e APP_URL=https://pilot.test \
  -e SESSION_DRIVER=database -e LOG_LEVEL=info -e DB_HOST=localhost -e DB_PORT=5432 \
  -e DB_USER=unused -e DB_DATABASE=unused -e S3_REGION=us-east-1 -e S3_BUCKET=private \
  -e S3_ENDPOINT=https://storage.test:8443 -e S3_ACCESS_KEY=pilot -e S3_SECRET_KEY=fake-pilot \
  "$image" node s3-probe.mjs)
docker cp "$work/cert.pem" "$client:/tmp/cert.pem"
docker cp ops/s3-probe.mjs "$client:/app/s3-probe.mjs"
docker start -a "$client"
[[ $(docker inspect -f '{{.State.ExitCode}}' "$client") == 0 ]]
