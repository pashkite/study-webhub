"""Render reviewed SQL offline. No DB client or connection. Default ends with ROLLBACK."""

import argparse
from pathlib import Path

FILES = (
    "20261224120000_study_state_owner",
    "20261226150000_reject_legacy_upsert",
)

PREFIX = """
begin;
set local lock_timeout = '3s';
set local statement_timeout = '20s';
set local idle_in_transaction_session_timeout = '30s';
set local search_path = pg_catalog;
lock table supabase_migrations.schema_migrations in share row exclusive mode;
lock table public.user_study_states in access exclusive mode;
do $guard$
begin
  if (select array_agg(version::text order by version) from supabase_migrations.schema_migrations)
     is distinct from array['20261222124540','20261224080852']
  then raise exception 'Unexpected migration history'; end if;
  if (select count(*) from pg_attribute
      where attrelid='supabase_migrations.schema_migrations'::regclass and not attisdropped
        and ((attname in ('version','name') and atttypid='text'::regtype)
          or (attname='statements' and atttypid='text[]'::regtype))) <> 3
    or not exists (select from pg_constraint k join pg_attribute a
      on k.conrelid=a.attrelid and k.conkey=array[a.attnum]
      where k.conrelid='supabase_migrations.schema_migrations'::regclass
        and k.contype='p' and a.attname='version')
    or exists (select from pg_trigger where tgrelid='supabase_migrations.schema_migrations'::regclass
      and not tgisinternal)
    or exists (select from pg_class where oid='supabase_migrations.schema_migrations'::regclass
      and (relkind <> 'r' or relrowsecurity or relhasrules))
  then raise exception 'Review migration ledger layout'; end if;
  if to_regprocedure('public.handle_user_study_states_updated_at()') is null
  then raise exception 'Missing catalog handler'; end if;
end;
$guard$;
"""
POST = """
do $post$
declare
  target constant regclass := 'public.user_study_states'::regclass;
begin
  if (select array_agg(version::text order by version) from supabase_migrations.schema_migrations)
    is distinct from array['20261222124540','20261224080852','20261224120000','20261226150000']
  then raise exception 'Incomplete migration history'; end if;
  if not (select count(*)=20 and count(distinct (x.grantee,x.privilege_type))=20
      and bool_and(x.grantor='postgres'::regrole and not x.is_grantable and
       (x.grantee in ('postgres'::regrole,'service_role'::regrole) or
        (x.grantee='authenticated'::regrole and x.privilege_type in ('SELECT','INSERT','UPDATE','DELETE'))))
    from pg_class c, lateral aclexplode(c.relacl) x where c.oid=target)
    or (select count(*) from pg_policy where polrelid=target) <> 7
    or not exists (select from pg_trigger where tgrelid=target and not tgisinternal
         and tgname='stamp_study_version' and tgtype=23 and tgenabled='O'
         and tgfoid='public.stamp_study_version()'::regprocedure)
  then raise exception 'Unexpected post-transition state'; end if;
end;
$post$;
"""


def render(commit=False):
    sql = [PREFIX]
    for stem in FILES:
        source = Path("supabase/migrations", stem + ".sql").read_text()
        if "$cp15_source$" in source or any(
            line.lstrip().startswith("\\") for line in source.splitlines()
        ):
            raise ValueError("source delimiter collision")
        version, name = stem.split("_", 1)
        sql.append(source)
        # Retain the exact file, including PL/pgSQL bodies, as one array element.
        sql.append(f"""insert into supabase_migrations.schema_migrations(version,name,statements)
values ('{version}','{name}',array[$cp15_source${source}$cp15_source$]);""")
    return "\n".join([*sql, POST, "commit;" if commit else "rollback;"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--commit-script",
        action="store_true",
        help="emit SQL ending in COMMIT instead of ROLLBACK",
    )
    print(render(parser.parse_args().commit_script))
