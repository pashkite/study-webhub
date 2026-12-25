-- Disposable fixture only. No production rows or credentials.
create role service_role nologin bypassrls;
create table public.user_study_states (
  user_id uuid not null primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version integer not null default 1 check (schema_version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.user_study_states enable row level security;
create policy "Users can view their own study state" on public.user_study_states
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert their own study state" on public.user_study_states
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their own study state" on public.user_study_states
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own study state" on public.user_study_states
  for delete to authenticated using ((select auth.uid()) = user_id);
grant select,insert,update,delete,truncate,trigger,references,maintain on public.user_study_states to authenticated;
grant all on public.user_study_states to service_role;
create function public.handle_user_study_states_updated_at()
returns trigger language plpgsql security invoker set search_path to '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger set_user_study_states_updated_at before update on public.user_study_states
  for each row execute function public.handle_user_study_states_updated_at();
grant execute on function public.handle_user_study_states_updated_at()
  to public, postgres, anon, authenticated, service_role;
-- Model the CLI ledger; only the two historical version IDs were supplied.
create schema supabase_migrations;
create table supabase_migrations.schema_migrations(version text primary key, statements text[], name text);
insert into supabase_migrations.schema_migrations(version) values ('20261222124540'),('20261224080852');
