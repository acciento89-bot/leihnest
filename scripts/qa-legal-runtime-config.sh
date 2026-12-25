#!/usr/bin/env bash
# No network, real provider credentials, DB, or host production path.
set -Eeuo pipefail
image="${1:?runner image required}"
umask 077
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
mkdir -m700 "$d/out"
cat > "$d/runtime.env" <<'ENV'
LEGAL_SMTP_HOST=smtp.example.invalid
LEGAL_SMTP_PORT=587
LEGAL_SMTP_USER=sender@example.invalid
LEGAL_SMTP_PASSWORD=synthetic # $ " ' \ literal
LEGAL_SMTP_FROM=LeihNest <sender@example.invalid>
LEGAL_SMTP_SECURE=false
LEGAL_OPERATOR_EMAIL=operator@example.invalid
LEGAL_WORKER_SECRET=synthetic-worker-only-012345678901234567890123
ENV
chmod 600 "$d/runtime.env"
docker run --rm --network none --user 0:0 --mount "type=bind,source=$d/runtime.env,target=/input,readonly" --mount "type=bind,source=$d/out,target=/output" --entrypoint node "$image" scripts/provision-legal-runtime-config.mjs /input /output
for role in web worker; do
  file="$d/out/consumer-$role.json"
  test "$(stat -c '%u:%a' "$file")" = '1001:400'
  docker run --rm --network none --mount "type=bind,source=$file,target=/run/secrets/leihnest-consumer.json,readonly" -e LEIHNEST_LEGAL_ROLE="$role" --entrypoint node "$image" --import ./scripts/legal-runtime-config-preload.mjs -e 'const a=require("node:assert/strict");a.equal(process.getuid(),1001);a.equal(process.env.LEGAL_WORKER_SECRET,"synthetic-worker-only-012345678901234567890123");if(process.env.LEIHNEST_LEGAL_ROLE==="web"){a.ok(process.env.LEGAL_SMTP_PASSWORD.includes("# $"));}else{a.equal(process.env.LEGAL_SMTP_PASSWORD,undefined);}console.log("nonroot_role_file_read=PASS")'
done
if docker run --rm --network none -e LEIHNEST_LEGAL_ROLE=web --entrypoint node "$image" --import ./scripts/legal-runtime-config-preload.mjs -e 'process.exit(0)'; then echo 'missing config incorrectly accepted'; exit 1; else echo 'missing_config_refuses_start=PASS'; fi
