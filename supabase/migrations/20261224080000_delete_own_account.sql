-- 로그인한 사용자가 자신의 계정을 삭제합니다.
-- user_study_states는 auth.users를 참조하는 외래 키(on delete cascade)로 함께 삭제됩니다.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
