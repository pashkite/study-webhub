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
-- The ledger shape is a prerequisite. Do not retrieve statement or user data.
select a.attname,format_type(a.atttypid,a.atttypmod),a.attnotnull,a.atthasdef
from pg_attribute a where a.attrelid='supabase_migrations.schema_migrations'::regclass
 and a.attnum>0 and not a.attisdropped order by a.attnum;
select c.relkind,c.relrowsecurity,c.relhasrules,
 (select count(*) from pg_trigger where tgrelid=c.oid and not tgisinternal) as custom_triggers,
 (select pg_get_constraintdef(oid) from pg_constraint where conrelid=c.oid and contype='p') as pk
from pg_class c where c.oid='supabase_migrations.schema_migrations'::regclass;
select version from supabase_migrations.schema_migrations order by version;
select x.grantor::regrole, x.grantee::regrole, x.privilege_type, x.is_grantable
from pg_class c cross join lateral aclexplode(c.relacl) x
where c.oid='public.user_study_states'::regclass order by 2,3;
select x.grantor::regrole, case when x.grantee=0 then 'PUBLIC' else x.grantee::regrole::text end as grantee,
 x.privilege_type,x.is_grantable,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.prosupport
from pg_proc p cross join lateral aclexplode(p.proacl) x
where p.oid='public.handle_user_study_states_updated_at()'::regprocedure order by 2;
select rolname,pg_has_role(oid,'pg_maintain','MEMBER') as maintain_membership,
 has_any_column_privilege(oid,'public.user_study_states','REFERENCES') as any_references
from pg_roles where rolname in ('anon','authenticated');
commit;
