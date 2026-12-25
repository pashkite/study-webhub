-- Require one transaction for this file and the following upsert fence.
set local lock_timeout = '3s';
set local statement_timeout = '20s';
set local search_path = pg_catalog;
create table if not exists public.user_study_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version integer not null default 1,
  updated_at timestamptz not null default clock_timestamp()
);
-- The catalog transition is opt-in by exact shape. Never replace the old
-- function: other dependencies and its ownership/ACL must remain untouched.
lock table public.user_study_states in access exclusive mode;
do $legacy$
declare
  target constant regclass := 'public.user_study_states'::regclass;
  handler constant regprocedure := to_regprocedure('public.handle_user_study_states_updated_at()');
  auth_role constant oid := 'authenticated'::regrole;
  predicate constant text := '(( SELECT auth.uid() AS uid) = user_id)';
  owner_role constant oid := 'postgres'::regrole;
begin
  if not exists (select from pg_locks where pid = pg_backend_pid()
        and locktype = 'relation' and relation = target
        and mode = 'AccessExclusiveLock' and granted)
  then raise exception 'Run the complete study transition in a single transaction'; end if;

  if handler is null and not exists (
    select from pg_attribute where attrelid = target and attname = 'created_at' and not attisdropped
  ) then return; end if;

  if current_setting('server_version_num')::int / 10000 <> 17
    or not exists (
      select from pg_proc p where p.oid = handler and p.proowner = owner_role
        and (select count(*) = 5 and count(distinct x.grantee) = 5
               and bool_and(x.grantor = owner_role and not x.is_grantable
                 and x.privilege_type = 'EXECUTE'
                 and x.grantee in (0,owner_role,'anon'::regrole,auth_role,'service_role'::regrole))
             from aclexplode(p.proacl) x)
    )
  then raise exception 'Unexpected legacy handler owner, ACL or server version'; end if;

  if (select count(*) from pg_trigger where tgrelid = target and not tgisinternal) <> 1
    or (select count(*) from pg_trigger where tgfoid = handler) <> 1
    or not exists (
      select from pg_trigger t join pg_proc p on p.oid = t.tgfoid
      where t.tgrelid = target and t.tgfoid = handler
        and t.tgname = 'set_user_study_states_updated_at'
        and not t.tgisinternal and t.tgenabled = 'O'
        and t.tgtype = 19 -- ROW | BEFORE | UPDATE
        and t.tgnargs = 0 and t.tgqual is null and t.tgattr = ''::int2vector
        and t.tgconstraint = 0 and t.tgparentid = 0
        and p.prokind = 'f' and p.pronargs = 0 and not p.proretset
        and p.prorettype = 'trigger'::regtype and not p.prosecdef
        and p.prolang = (select oid from pg_language where lanname = 'plpgsql')
        and p.proconfig = array['search_path=""']
        and p.provolatile = 'v' and not p.proisstrict and not p.proleakproof
        and p.proparallel = 'u' and p.prosupport = 0
        and p.prosrc ~* '^[[:space:]]*begin[[:space:]]+new[.]updated_at[[:space:]]*:=[[:space:]]*now[(][)];[[:space:]]*return[[:space:]]+new;[[:space:]]*end;[[:space:]]*$'
    )
  then raise exception 'Unexpected legacy study trigger or handler'; end if;

  if not exists (select from pg_class where oid = target and relowner = 'postgres'::regrole
       and relkind = 'r' and relrowsecurity and not relforcerowsecurity)
    or (select count(*) from pg_attribute where attrelid = target and attnum > 0 and not attisdropped) <> 5
    or (select count(*) from pg_attrdef where adrelid = target) <> 3
    or (select count(*) from pg_constraint where conrelid = target and contype in ('p','f','c')) <> 3
    or (select count(*) from pg_attrdef d join pg_attribute a
        on a.attrelid = d.adrelid and a.attnum = d.adnum
        where d.adrelid = target and (
          (a.attname in ('created_at','updated_at') and a.atttypid = 'timestamptz'::regtype
            and a.attnotnull and a.atttypmod in (-1,6) and pg_get_expr(d.adbin,d.adrelid) = 'now()')
          or (a.attname = 'schema_version' and pg_get_expr(d.adbin,d.adrelid) = '1')
        )) <> 3
    or not exists (select from pg_constraint where conrelid = target and contype = 'c'
        and convalidated and pg_get_expr(conbin,conrelid) = '(schema_version >= 1)')
  then raise exception 'Unexpected legacy study table'; end if;

  if (select count(*) from pg_policy where polrelid = target) <> 4
    or (select count(*) from pg_policy p
        join (values ('r','view'), ('a','insert'), ('w','update'), ('d','delete')) v(cmd,verb)
          on p.polcmd::text = v.cmd and p.polname = 'Users can ' || v.verb || ' their own study state'
        where p.polrelid = target and p.polpermissive and p.polroles = array[auth_role]
          and pg_get_expr(p.polqual, target) is not distinct from
            (case when v.cmd <> 'a' then predicate end)
          and pg_get_expr(p.polwithcheck, target) is not distinct from
            (case when v.cmd in ('a','w') then predicate end)) <> 4
  then raise exception 'Unexpected legacy study policies'; end if;

  if exists (select from pg_attribute where attrelid = target and attacl is not null and not attisdropped)
    -- Require every distinct role/privilege pair, not just a total row count.
    or not (select count(*) = 24 and count(distinct (x.grantee,x.privilege_type)) = 24
              and bool_and(x.grantor = owner_role and not x.is_grantable
                and x.grantee in (owner_role,auth_role,'service_role'::regrole)
                and x.privilege_type in ('SELECT','INSERT','UPDATE','DELETE',
                                         'TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'))
            from pg_class c, lateral aclexplode(c.relacl) x where c.oid = target)
    or not exists (select from pg_roles where rolname = 'service_role' and rolbypassrls)
    or exists (select from pg_roles where rolname in ('anon','authenticated') and
       (rolbypassrls or rolsuper or pg_has_role(oid,'postgres','MEMBER')
         or pg_has_role(oid,'service_role','MEMBER')))
  then raise exception 'Unexpected legacy study privileges'; end if;

  drop trigger set_user_study_states_updated_at on public.user_study_states;
end;
$legacy$;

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
    or has_table_privilege('anon', target, 'DELETE,TRUNCATE,TRIGGER,MAINTAIN')
    or has_table_privilege('authenticated', target, 'TRUNCATE,TRIGGER,MAINTAIN')
    or has_any_column_privilege('authenticated', target, 'REFERENCES')
    or exists (select from pg_roles where rolname in ('anon','authenticated')
               and pg_has_role(oid,'pg_maintain','MEMBER'))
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
