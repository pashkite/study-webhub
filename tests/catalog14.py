"""Run from tests/local_postgres.py only, in its disposable cluster."""

from pathlib import Path
import subprocess, io
import psycopg2

fixture = Path("tests/catalog14.sql").read_text()
table = "public.user_study_states"
fn = "public.handle_user_study_states_updated_at()"
trigger = "set_user_study_states_updated_at"


def inspect(c):
    c.execute(f"select * from {table} order by user_id")
    rows = c.fetchall()
    c.execute(f"""select pg_get_functiondef('{fn}'::regprocedure),
 (select array_agg(pg_get_constraintdef(oid) order by oid) from pg_constraint where conrelid='{table}'::regclass),
 (select array_agg(privilege_type order by privilege_type) from information_schema.role_table_grants where table_name='user_study_states' and grantee='service_role'),
 (select array_agg(pg_get_triggerdef(oid) order by oid) from pg_trigger where tgrelid='{table}'::regclass and not tgisinternal),
 (select relacl from pg_class where oid='{table}'::regclass),
 (select array_agg(p::text order by oid) from pg_policy p where polrelid='{table}'::regclass)""")
    return rows, c.fetchone()


def check(db, c, migration, fence, a, b):
    c.execute(fixture)
    c.execute(
        f"""insert into {table}(user_id,data,updated_at) values ('{a}','{{"fixture":1}}','2099-01-01 00:00:00.123456+00'),('{b}','{{"fixture":2}}',now())"""
    )
    db.commit()
    report = Path("audit/catalog14.sql").read_text()
    c.execute(report)
    db.commit()
    before = inspect(c)
    c.execute(
        "select version(),proconfig from pg_proc where oid=%s::regprocedure", (fn,)
    )
    print(c.fetchone())
    c.execute(
        "select polname,pg_get_expr(polqual,polrelid),pg_get_expr(polwithcheck,polrelid) from pg_policy"
    )
    print(c.fetchall())
    baseline = subprocess.check_output(
        [
            "git",
            "show",
            "4b4894a:supabase/migrations/20261224120000_study_state_owner.sql",
        ],
        text=True,
    )
    try:
        c.execute(baseline)
    except Exception as e:
        assert "Review conflicting study policy, trigger or function" in str(e), e
        print("CP11 failed as expected:", str(e).splitlines()[0])
    else:
        raise AssertionError("CP11 unexpectedly accepted the trigger")
    db.rollback()
    assert inspect(c) == before

    db.rollback()

    def rejected(sql, code):
        try:
            c.execute(sql)
        except psycopg2.Error as exc:
            assert exc.pgcode == code, (exc, code)
        else:
            raise AssertionError("unexpected acceptance")
        db.rollback()
        assert inspect(c) == before
        db.rollback()

    # An independent reader must make DDL time out instead of waiting indefinitely.
    reader = psycopg2.connect(db.dsn)
    try:
        reader.cursor().execute(f"select 1 from {table} limit 1")
        rejected(migration, "55P03")
    finally:
        reader.close()
    changes = [
        f"drop trigger {trigger} on {table};create trigger {trigger} before update on {table} for each row execute function {fn[:-2]}('unexpected')",
        f"alter table {table} force row level security",
        f"alter function {fn} stable",
        f"create role outsider;grant select on {table} to outsider",
        f"alter table {table} drop constraint user_study_states_user_id_fkey",
        f"alter table {table} drop constraint user_study_states_pkey",
        f"alter table {table} alter column updated_at type timestamptz(3)",
        f"alter table {table} alter column schema_version set default 2",
        f"grant select(data) on {table} to anon",
        f"alter table {table} disable trigger {trigger}",
        f"drop trigger {trigger} on {table}",
        f"create trigger extra before update on {table} for each row execute function {fn}",
        f"create table public.other(i integer);create trigger other before update on public.other for each row execute function {fn}",
        f"drop trigger {trigger} on {table};create trigger {trigger} before update of data on {table} for each row execute function {fn}",
        f"create or replace function {fn} returns trigger language plpgsql set search_path='' as $$begin new.updated_at := clock_timestamp(); return new; end;$$",
        f"alter function {fn} security definer",
        f"alter function {fn} reset search_path",
        f"create policy extra on {table} using(true)",
        f'alter policy "Users can view their own study state" on {table} using(true)',
        f'alter policy "Users can insert their own study state" on {table} with check(true)',
        f"grant select on {table} to anon",
        f"grant update on {table} to authenticated with grant option",
        f"revoke truncate on {table} from authenticated",
        "alter role authenticated bypassrls",
        "grant service_role to authenticated",
        f"alter table {table} alter column created_at drop default",
        f"alter table {table} drop constraint user_study_states_schema_version_check",
        "create function public.stamp_study_version() returns trigger language plpgsql as $$begin return new;end;$$",
    ]
    for change in changes:
        c.execute(change)
        rejected(migration, "P0001")
    print("Lock timeout and", len(changes), "catalog mismatches rolled back")
    # Force an error after replacement and authorization changes, before commit.
    rejected(migration + fence + "\nselect 1/0;", "22012")
    backup = io.StringIO()
    c.copy_expert(f"copy {table} to stdout", backup)
    for trial in [True, False]:
        c.execute(migration)
        c.execute(fence)
        # Reset search path for the same deparser output as the preflight.
        c.execute("reset search_path")
        rows, meta = inspect(c)
        assert rows == before[0] and meta[:3] == before[1][:3]
        assert len(meta[3]) == 1 and "stamp_study_version" in meta[3][0]
        assert set(before[1][5]).issubset(meta[5])
        if trial:
            db.rollback()
            assert inspect(c) == before
            db.rollback()
        else:
            db.commit()
    c.execute(report)
    db.commit()
    c.execute(
        f"select privilege_type from information_schema.role_table_grants where grantee='authenticated' and table_name='user_study_states'"
    )
    assert {r[0] for r in c.fetchall()} == {"SELECT", "INSERT", "UPDATE", "DELETE"}
    for role, sql, code in [
        ("anon", f"select * from {table}", "42501"),
        ("authenticated", f"truncate {table}", "42501"),
        (
            "authenticated",
            f"update {table} set user_id=gen_random_uuid() where user_id='{a}'",
            "42501",
        ),
        (
            "authenticated",
            f"update {table} set schema_version=0 where user_id='{a}'",
            "23514",
        ),
    ]:
        c.execute(f"set local role {role};set local fixture.uid='{a}'")
        try:
            c.execute(sql)
        except psycopg2.Error as e:
            assert e.pgcode == code, e
        else:
            raise AssertionError(sql)
        db.rollback()
    c.execute(
        f"set local role authenticated;set local fixture.uid='{a}';select user_id from {table}"
    )
    assert c.fetchall() == [(a,)]
    c.execute(f"update {table} set data=data where user_id='{b}'")
    assert c.rowcount == 0
    for micros in [123457, 123458]:
        c.execute(
            f"update {table} set data=data where user_id='{a}' returning created_at,updated_at"
        )
        created, updated = c.fetchone()
        assert (
            created == before[0][0][3]
            and updated.year == 2099
            and updated.microsecond == micros
        )
    db.rollback()
    c.execute(
        f"create temp table recovered14 (like {table} including constraints) on commit drop"
    )
    backup.seek(0)
    c.copy_expert("copy recovered14 from stdin", backup)
    c.execute("select * from recovered14 order by user_id")
    assert c.fetchall() == before[0] == inspect(c)[0]
    db.rollback()
    print(
        "Catalog transition, rollback, ACL, monotonic versions, constraints and COPY comparison passed"
    )
