-- Review existing policies and grants in staging before deployment.
create table if not exists public.user_study_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version integer not null default 1,
  updated_at timestamptz not null default clock_timestamp()
);
-- Run this migration as one transaction. Never rewrite unknown legacy data.
do $check$
declare
  target constant regclass := 'public.user_study_states'::regclass;
  owner_key smallint[];
begin
  select array[attnum] into owner_key from pg_attribute
    where attrelid = target and attname = 'user_id' and not attisdropped;
  if (select count(*) from pg_attribute where attrelid = target
      and not attisdropped and attnotnull and attgenerated = '' and (
        (attname = 'user_id' and atttypid = 'uuid'::regtype) or
        (attname = 'data' and atttypid = 'jsonb'::regtype) or
        (attname = 'schema_version' and atttypid = 'integer'::regtype) or
        (attname = 'updated_at' and atttypid = 'timestamptz'::regtype
          and atttypmod in (-1, 6)))) <> 4
    or exists (select from pg_attribute where attrelid = target and attnum > 0
      and not attisdropped and attnotnull and not atthasdef
      and attidentity = '' and attgenerated = ''
      and attname not in ('user_id','data','schema_version','updated_at'))
    or not exists (select from pg_constraint where conrelid = target
      and contype = 'p' and conkey = owner_key and not condeferrable)
    or not exists (select from pg_constraint where conrelid = target
      and contype = 'f' and conkey = owner_key and convalidated
      and confrelid = 'auth.users'::regclass and confdeltype = 'c'
      and confkey = array[(select attnum from pg_attribute
        where attrelid = 'auth.users'::regclass and attname = 'id')])
  then raise exception 'Incompatible study schema: review keys, cascade and timestamp precision';
  end if;
  if exists (select from pg_trigger where tgrelid = target and not tgisinternal)
    or exists (select from pg_policy where polrelid = target and
      (not polpermissive or polname in ('study_owner_guard', 'study_owner_access')))
    or to_regprocedure('public.stamp_study_version()') is not null
  then raise exception 'Review conflicting study policy, trigger or function';
  end if;
  if exists (select from public.user_study_states where not isfinite(updated_at))
  then raise exception 'Non-finite study version'; end if;
end;
$check$;
alter table public.user_study_states enable row level security;
revoke all on public.user_study_states from anon, public, authenticated;
grant select, insert, update, delete on public.user_study_states to authenticated;

-- Table REVOKE cannot remove privileges inherited from other roles.
do $roles$
declare
  target constant regclass := 'public.user_study_states'::regclass;
begin
  if has_any_column_privilege('anon', target, 'SELECT,INSERT,UPDATE,REFERENCES')
    or has_table_privilege('anon', target, 'DELETE,TRUNCATE,TRIGGER')
    or has_table_privilege('authenticated', target, 'TRUNCATE,TRIGGER')
    or has_any_column_privilege('authenticated', target, 'REFERENCES')
    or exists (select from pg_roles r join pg_class c on c.oid = target
      where r.rolname = 'authenticated' and
      (r.rolsuper or r.rolbypassrls or pg_has_role(r.oid, c.relowner, 'USAGE')))
  then raise exception 'Review inherited study privileges and RLS bypass'; end if;
end;
$roles$;

-- Restrictive guard also applies when an older permissive policy exists.
create policy study_owner_guard on public.user_study_states
  as restrictive for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy study_owner_access on public.user_study_states
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.stamp_study_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  if tg_op = 'UPDATE' and new.updated_at <= old.updated_at then
    new.updated_at := old.updated_at + interval '1 microsecond';
  end if;
  return new;
end;
$$;
create trigger stamp_study_version before insert or update
on public.user_study_states for each row execute function public.stamp_study_version();
