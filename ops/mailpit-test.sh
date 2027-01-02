#!/usr/bin/env bash
# Called only by test-local.sh after exclusive database creation.
set -euo pipefail
[[ ${NODE_ENV:-} == test && ${DB_DATABASE:-} =~ ^test_sav_[a-f0-9]{16}$ ]]
sink=$(docker run -d --rm -p 127.0.0.1::1025 -p 127.0.0.1::8025 axllent/mailpit:latest)
trap 'docker stop --time 2 "$sink" >/dev/null' EXIT
smtp=$(docker port "$sink" 1025/tcp)
api=$(docker port "$sink" 8025/tcp)
[[ $api == 127.0.0.1:* && $smtp == 127.0.0.1:* ]]
export SMTP_HOST=127.0.0.1 SMTP_PORT="${smtp##*:}" SMTP_FROM=sender@example.test SAV_MAILPIT="http://$api"
curl -fsS --retry 5 --retry-all-errors --max-time 3 --retry-delay 1 "$SAV_MAILPIT/api/v1/messages" -o /dev/null
node ace test functional --files=publication
