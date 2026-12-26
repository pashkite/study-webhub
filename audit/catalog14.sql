-- Metadata only. Review results privately. No table contents or credentials.
begin read only;
set local lock_timeout = '2s';
set local statement_timeout = '5s';
set local search_path = pg_catalog;
select current_setting('server_version'), c.relkind, pg_get_userbyid(c.relowner) as owner,
       c.relrowsecurity, c.relforcerowsecurity, c.relacl
from pg_class c where c.oid = 'public.user_study_states'::regclass;
select a.attname, format_type(a.atttypid,a.atttypmod), a.attnotnull,
       a.attidentity, a.attgenerated, a.attacl, pg_get_expr(d.adbin,d.adrelid) as default_expr
from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
where a.attrelid='public.user_study_states'::regclass and a.attnum>0 and not a.attisdropped
order by a.attnum;
select conname, convalidated, condeferrable, pg_get_constraintdef(oid)
from pg_constraint where conrelid='public.user_study_states'::regclass order by conname;
select polname, polcmd, polpermissive, polroles::regrole[],
       pg_get_expr(polqual,polrelid) as using_expr, pg_get_expr(polwithcheck,polrelid) as check_expr
from pg_policy where polrelid='public.user_study_states'::regclass order by polname;
select tgname,tgenabled,tgtype,tgfoid::regprocedure,pg_get_triggerdef(oid)
from pg_trigger where tgrelid='public.user_study_states'::regclass and not tgisinternal;
select p.oid::regprocedure, pg_get_userbyid(p.proowner), p.proacl, p.prosecdef, p.proconfig,
       (select count(*) from pg_trigger t where t.tgfoid=p.oid) as uses,
       pg_get_functiondef(p.oid)
from pg_proc p where p.pronamespace='public'::regnamespace and p.prokind='f'
 and p.proname in ('handle_user_study_states_updated_at','stamp_study_version');
select r.rolname,r.rolsuper,r.rolbypassrls,
       pg_has_role(r.oid,'postgres','MEMBER') as member_of_owner,
       pg_has_role(r.oid,'service_role','MEMBER') as member_of_service,
       array(select priv from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) priv
             where has_table_privilege(r.oid,'public.user_study_states',priv)) as effective_grants
from pg_roles r where rolname in ('anon','authenticated','service_role');
commit;
