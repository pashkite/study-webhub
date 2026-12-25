#!/usr/bin/env bash
# No project credentials or published ports. Run from repository root.
set -euo pipefail
export DOCKER_HOST=unix:///var/run/docker.sock
unset DOCKER_CONTEXT
net="study-fixture-$(openssl rand -hex 6)"
secret=$(openssl rand -hex 32)
pass=$(openssl rand -hex 15)
docker network create --internal "$net" >/dev/null
cleanup() {
  if [[ -n ${build_dir:-} ]]; then rm -rf -- "$build_dir"; fi
  docker rm -fv "$net-bridge" "$net-api" "$net-auth" "$net-db" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null
}
build_dir=
trap cleanup EXIT
run() { docker run --network "$net" --name "$net-$1" --network-alias "$1" -d "${@:2}" >/dev/null; }
sql() { docker exec -i "$net-db" psql "$@" -v ON_ERROR_STOP=1 -U postgres -q; }
run db -e POSTGRES_PASSWORD="$pass" postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325
for i in {1..30}; do docker exec "$net-db" pg_isready -h 127.0.0.1 -U postgres >/dev/null && break; sleep .4; done
sql <<SQL
create schema auth;
create role anon nologin;
create role authenticated nologin;
create role authenticator login noinherit password '$pass';
grant anon, authenticated to authenticator;
create role auth_admin login password '$pass';
alter schema auth owner to auth_admin;
alter role auth_admin set search_path=auth,public;
grant usage on schema auth to authenticated,anon;
SQL
run auth -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL="postgres://auth_admin:$pass@db:5432/postgres?sslmode=disable" \
 -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://auth:9999 \
 -e GOTRUE_SITE_URL=http://localhost -e GOTRUE_JWT_SECRET="$secret" -e GOTRUE_JWT_AUD=authenticated \
 -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_MAILER_AUTOCONFIRM=true -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true supabase/gotrue:v2.177.0@sha256:6a916b47af0386b7e0152ca84f3d45d050bf056e449a75a5460b48742fd67822
ready=false
for i in {1..25}; do
 if docker exec "$net-auth" wget -Y off -T 1 -qO- http://127.0.0.1:9999/health >/dev/null 2>&1; then ready=true; break; fi
 if [[ $(docker inspect -f '{{.State.Running}}' "$net-auth") != true ]]; then docker logs --tail 4 "$net-auth" 2>&1 | sed "s/$pass/[redacted]/g"; exit 1; fi
 sleep .4
done
$ready || { echo "Local Auth not ready"; exit 1; }
if [[ ${1:-fresh} == catalog ]]; then
sql -1 < tests/catalog15.sql
sql <<'SQL'
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000011');
insert into public.user_study_states(user_id,data,updated_at) values
 ('00000000-0000-0000-0000-000000000011','{"fixture":"preserve"}','2026-01-01 00:00:00.123456+00');
SQL
elif [[ ${1:-fresh} == legacy ]]; then
sql <<'SQL'
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000011');
create table public.user_study_states (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null, schema_version integer not null default 1,
 updated_at timestamptz(6) not null
);
insert into public.user_study_states values
 ('00000000-0000-0000-0000-000000000011','{"fixture":"preserve"}',1,'2026-01-01 00:00:00.123456+00');
grant all on public.user_study_states to anon,authenticated;
create policy old_allow on public.user_study_states for all using(true) with check(true);
SQL
fi
sql -1 < supabase/migrations/20261224080000_delete_own_account.sql
if [[ ${1:-fresh} == catalog ]]; then
  python scripts/study_transition.py | sql -X -f -
  python scripts/study_transition.py --commit-script | sql -X -f -
  echo 'History guard, rollback rehearsal and atomic ledger transition passed'
else
  cat supabase/migrations/20261224120000_study_state_owner.sql \
    supabase/migrations/20261226150000_reject_legacy_upsert.sql | sql -1 -f -
fi
run api -e PGRST_DB_URI="postgres://authenticator:$pass@db:5432/postgres" -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET="$secret" postgrest/postgrest:v12.2.12@sha256:5f4ce744539bbba786b4e24dbbd95bdb2a956dcf568c5374995a0ff4a68f5bd2
sleep 1
docker run --rm -i --network "$net" python:3.12-alpine@sha256:3ed2b2d6f92e4b4fce1ae0ea0e6759f05799626387ec288962e947565ab7d3dc python - < tests/local_api.py

if [[ ${1:-fresh} == legacy || ${1:-fresh} == catalog ]]; then
 sql <<'SQL'
do $$begin
 if not exists (select from public.user_study_states where user_id='00000000-0000-0000-0000-000000000011'
   and data='{"fixture":"preserve"}' and schema_version=1 and updated_at='2026-01-01 00:00:00.123456+00')
 then raise exception 'legacy row changed'; end if;
end$$;
SQL
 echo 'Legacy record preserved'
fi

if [[ ${2:-} == ui ]]; then
  build_dir=$(mktemp -d)
  run bridge python:3.12-alpine@sha256:3ed2b2d6f92e4b4fce1ae0ea0e6759f05799626387ec288962e947565ab7d3dc sleep 240
  VITE_SUPABASE_URL=http://127.0.0.1:4193 VITE_SUPABASE_PUBLISHABLE_KEY=local-only \
    node_modules/.bin/vite build --outDir "$build_dir"
  python -u tests/sdk13.py "$net" "$build_dir"
fi
