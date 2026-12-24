-- Review existing policies and grants in staging before deployment.
create table if not exists public.user_study_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version integer not null default 1,
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.user_study_states enable row level security;
revoke all on public.user_study_states from anon, public;
grant select, insert, update, delete on public.user_study_states to authenticated;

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
  if tg_op = 'UPDATE' and new.updated_at = old.updated_at then
    new.updated_at := old.updated_at + interval '1 microsecond';
  end if;
  return new;
end;
$$;
create trigger stamp_study_version before insert or update
on public.user_study_states for each row execute function public.stamp_study_version();
