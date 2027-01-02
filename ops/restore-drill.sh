#!/usr/bin/env bash
# Local PG17 only. Called before rollback by the opt-in test hook.
set -euo pipefail
umask 077
[[ ${NODE_ENV:-} == test && ${DB_DATABASE:-} =~ ^test_sav_[a-f0-9]{16}$ && ${DB_HOST:-} == 127.0.0.1 && ${DB_PORT:-} == 5433 ]]
source_db=$DB_DATABASE
target="restore_sav_$(openssl rand -hex 8)"
pg() { docker compose -f ops/compose.yml exec -T postgres "$@"; }
query() { pg psql -X -U app -d "$1" -v ON_ERROR_STOP=1 -At -c "$2"; }
work=$(mktemp -d)
created=0
objects="tmp/private/$target"
mkdir -p tmp/private
mkdir "$objects"
cleanup() {
  if [[ $created == 1 ]]; then pg dropdb -U app "$target"; fi
  rm -rf -- "$work" "$objects"
}
trap cleanup EXIT
# Two synthetic customers with identical labels. Only the first is erased after backup.
query "$source_db" "INSERT INTO customers (id,tenant_id,type,name,normalized_name)
  SELECT gen_random_uuid(),id,'individual','Restore fixture','restore fixture'
  FROM tenants WHERE status='active' ORDER BY id LIMIT 2" >/dev/null
fixture="SELECT tenant_id || '|' || id FROM customers WHERE normalized_name='restore fixture' ORDER BY tenant_id"
query "$source_db" "$fixture" > "$work/fixtures"
if [[ $(wc -l < "$work/fixtures") != 2 ]]; then
  echo 'Restore refused: two fixture organisations required' >&2
  exit 1
fi
head -1 "$work/fixtures" > "$work/erased"
tail -1 "$work/fixtures" > "$work/kept"
apply_erasure() {
  local tenant customer
  IFS='|' read -r tenant customer < "$work/erased"
  [[ $tenant =~ ^[0-9a-f-]{36}$ && $customer =~ ^[0-9a-f-]{36}$ ]]
  query "$1" "DELETE FROM customers WHERE tenant_id='$tenant' AND id='$customer' AND normalized_name='restore fixture'" >/dev/null
  query "$1" "$fixture" > "$work/remaining"
  cmp "$work/kept" "$work/remaining"
}
# A cancelled invitation must not regain access when replaying an older dump.
query "$source_db" "INSERT INTO invitations (id,tenant_id,email_normalized,token_hash,invited_by_membership_id,expires_at)
  SELECT gen_random_uuid(),tenant_id,'restore-invite@example.test',encode(sha256(gen_random_uuid()::text::bytea),'hex'),id,now()+interval '1 day'
  FROM (SELECT DISTINCT ON (tenant_id) tenant_id,id FROM memberships
    WHERE role='owner' AND status='active' ORDER BY tenant_id,id LIMIT 2) owners" >/dev/null
pending="SELECT count(*) FROM invitations WHERE email_normalized='restore-invite@example.test' AND status='pending'"
[[ $(query "$source_db" "$pending") == 2 ]]
pg pg_dump -U app -Fc "$source_db" > "$work/db.dump"
tar -C "tmp/private/$source_db" -cf "$work/files.tar" .
(cd "$work" && sha256sum db.dump files.tar > manifest && sha256sum --check manifest)
apply_erasure "$source_db"
query "$source_db" "UPDATE invitations SET status='revoked' WHERE email_normalized='restore-invite@example.test' AND status='pending'" >/dev/null
[[ $(query "$source_db" "$pending") == 0 ]]
pg createdb -U app "$target"
created=1
pg pg_restore --exit-on-error --single-transaction -U app -d "$target" < "$work/db.dump"
tar -xf "$work/files.tar" -C "$objects"
query "$target" "$fixture" > "$work/before"
cmp "$work/fixtures" "$work/before"
apply_erasure "$target"
apply_erasure "$target"
[[ $(query "$target" "$pending") == 2 ]]
query "$target" "BEGIN; DELETE FROM sessions; DELETE FROM share_sessions;
  UPDATE invitations SET status='revoked' WHERE status='pending';
  UPDATE share_links SET revoked_at=now() WHERE revoked_at IS NULL;
  UPDATE auth_tokens SET used_at=now() WHERE used_at IS NULL; COMMIT" >/dev/null
[[ $(query "$target" "SELECT count(*) FROM share_links WHERE revoked_at IS NULL") == 0 ]]
if [[ $(query "$target" "SELECT count(*) FROM invitations WHERE status='pending'") != 0 ]]; then
  echo 'Restore refused: pending invitations' >&2
  exit 1
fi
schema='SELECT name FROM adonis_schema ORDER BY name'
query "$source_db" "$schema" > "$work/source"
query "$target" "$schema" > "$work/restored"
test -s "$work/source"
cmp "$work/source" "$work/restored"
[[ $(query "$target" 'SELECT count(*) FROM tenants') -ge 2 ]]
[[ $(query "$target" "SELECT count(*) FROM report_versions v LEFT JOIN files f ON f.tenant_id=v.tenant_id AND f.id=v.pdf_file_id AND f.state='ready' AND f.checksum=v.checksum WHERE v.status='published' AND f.id IS NULL") == 0 ]]
[[ $(query "$target" "SELECT count(*) FROM report_version_photos p LEFT JOIN files f ON f.tenant_id=p.tenant_id AND f.id=p.file_id AND f.state='ready' WHERE f.id IS NULL") == 0 ]]
query "$target" "SELECT checksum || '  ' || storage_key FROM files WHERE state='ready' ORDER BY storage_key" > "$work/objects.sha"
grep -Eq '\.pdf$' "$work/objects.sha"
grep -Eq '/[0-9a-f-]{36}$' "$work/objects.sha"
verify_objects() { (cd "$objects" && sha256sum --strict --quiet --check "$work/objects.sha"); }
verify_objects
sample=$(awk '/\.pdf$/{print $2;exit}' "$work/objects.sha")
[[ $sample =~ ^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$ ]]
mv "$objects/$sample" "$work/sample"
if verify_objects &>/dev/null; then exit 1; fi
printf 'corrupt' > "$objects/$sample"
if verify_objects &>/dev/null; then exit 1; fi
mv "$work/sample" "$objects/$sample"
verify_objects
DB_DATABASE="$target" node ace restore:check
echo "Restore OK: $(wc -l < "$work/restored") migrations, $(wc -l < "$work/objects.sha") private objects, restored invitations revoked, missing and corrupt PDF rejected"
