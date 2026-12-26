"""Disposable cluster, private Unix socket only. No Supabase client or remote DSN."""

import os, subprocess, tempfile, io
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
import psycopg2

migration = next(Path("supabase/migrations").glob("*study_state_owner.sql")).read_text()
fence = next(Path("supabase/migrations").glob("*reject_legacy_upsert.sql")).read_text()
delete = next(Path("supabase/migrations").glob("*delete_own_account.sql")).read_text()
a, b = ["00000000-0000-0000-0000-00000000000" + x for x in ("1", "2")]
table = "public.user_study_states"
legacy = f"""create table {table}(user_id uuid primary key references auth.users(id) on delete cascade,
data jsonb not null,schema_version integer not null default 1,updated_at timestamptz not null);
insert into {table} values ('{a}','{{"cards":[7]}}',1,'2099-01-01 00:00:00.123456+00');
grant all on {table} to authenticated,anon;
create policy old_allow on {table} for all using (true) with check (true);"""


def denied(c, sql, code="42501"):
    c.execute("savepoint expected")
    try:
        c.execute(sql)
    except psycopg2.Error as exc:
        assert exc.pgcode == code, (exc, code)
    else:
        raise AssertionError(sql)
    c.execute("rollback to expected")


def suite(sock):
    def connect():
        return psycopg2.connect(
            host=sock, port=5432, user="postgres", dbname="postgres"
        )

    db = connect()
    c = db.cursor()
    c.execute(f"""create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('{a}'),('{b}');
 create function auth.uid() returns uuid language sql stable as
 $$ select current_setting('fixture.uid',true)::uuid $$;
 grant usage on schema auth to authenticated,anon;""")
    c.execute(delete)
    db.commit()
    for bad in [
        legacy
        + f"alter table {table} add column mandatory text;update {table} set mandatory='x';alter table {table} alter column mandatory set not null;",
        legacy + "alter role authenticated bypassrls;",
        legacy
        + f"create role inherited_access;grant select on {table} to inherited_access;grant inherited_access to anon;",
        legacy.replace("primary key", ""),
        legacy.replace("on delete cascade", ""),
        legacy.replace("timestamptz", "timestamptz(3)"),
        legacy + "create policy study_owner_guard on " + table + " using(true);",
        legacy
        + "create function public.stamp_study_version() returns trigger language plpgsql as $$begin return new;end;$$;",
        legacy
        + "create function public.old_stamp() returns trigger language plpgsql as $$begin return new;end;$$;create trigger other before update on "
        + table
        + " for each row execute function public.old_stamp();",
    ]:
        c.execute(bad)
        denied(c, migration, "P0001")
        c.execute("select data from " + table)
        assert c.fetchall() == [({"cards": [7]},)]
        db.rollback()
    print("9 incompatible schema/collision cases blocked")
    for existing in [False, True]:
        if existing:
            c.execute(legacy)
        c.execute("savepoint before_migration")
        c.execute(migration)
        c.execute("rollback to before_migration")
        c.execute(
            "select to_regclass('public.user_study_states'),to_regprocedure('public.stamp_study_version()')"
        )
        exists, fn = c.fetchone()
        assert bool(exists) == existing and fn is None
        if existing:
            c.execute("select * from " + table)
            original = c.fetchall()
        c.execute(migration)
        if existing:
            c.execute("select * from " + table)
            assert c.fetchall() == original
        c.execute("set local role anon")
        denied(c, "select * from " + table)
        c.execute("reset role;set local role authenticated")
        denied(c, "truncate " + table)
        c.execute(f"set local fixture.uid='{a}'")

        def insert(uid):
            return f"insert into {table}(user_id,data,schema_version,updated_at) values ('{uid}','{{}}',1,'2000-01-01') returning updated_at"

        if not existing:
            c.execute(insert(a))
            assert c.fetchone()[0].year != 2000
        denied(c, insert(a), "23505")
        denied(c, insert(b))
        denied(c, f"update {table} set user_id='{b}'")
        c.execute(f"set local fixture.uid='{b}'")
        c.execute(insert(b))
        c.execute("select user_id from " + table)
        assert c.fetchall() == [(b,)]
        for cmd in ["delete from", "update"]:
            assignment = " set data='{}'" if cmd == "update" else ""
            c.execute(f"{cmd} {table}{assignment} where user_id='{a}'")
            assert c.rowcount == 0
        c.execute(f"set local fixture.uid='{a}'; select updated_at from {table}")
        version = c.fetchone()[0]
        db.commit()
        barrier = Barrier(2)

        def writer(number):
            conn = connect()
            try:
                with conn:
                    cur = conn.cursor()
                    cur.execute(
                        f"set local role authenticated;set local fixture.uid='{a}'"
                    )
                    barrier.wait(timeout=5)
                    cur.execute(
                        f"update {table} set data=%s,schema_version=1,user_id=%s,updated_at='2000-01-01' where user_id=%s and updated_at=%s returning updated_at",
                        (str(number), a, a, version),
                    )
                    return cur.fetchone()
            finally:
                conn.close()

        with ThreadPoolExecutor(2) as workers:
            wins = [r[0] for r in workers.map(writer, [1, 2]) if r]
        assert len(wins) == 1 and wins[0] > version
        if existing:
            assert wins[0].microsecond == 123457
        c.execute("select * from " + table + " order by user_id")
        snapshot = c.fetchall()
        # Reproduce 20aeca5 without committing the stale synthetic payload.
        legacy_sql = f"""insert into {table} (user_id,data,schema_version)
          values ('{a}', '{{"stale":true}}',1)
          on conflict(user_id) do update set data=excluded.data,
          schema_version=excluded.schema_version returning data"""
        rest_role = f"set local role authenticated;set local fixture.uid='{a}';set local request.method='POST'"
        c.execute(rest_role)
        c.execute(legacy_sql)
        assert c.fetchone()[0] == {"stale": True}
        db.rollback()
        c.execute(fence)
        c.execute(rest_role)
        denied(c, legacy_sql)
        c.execute(f"select data,updated_at from {table} where user_id='{a}'")
        assert c.fetchone() == (snapshot[0][1], wins[0])
        db.rollback()
        print("Legacy upsert reproduced and rolled back; guarded write rejected")
        c.execute(
            f"set local role authenticated;set local fixture.uid='{a}';select public.delete_own_account();reset role;select user_id from {table}"
        )
        assert c.fetchall() == [(b,)]
        db.rollback()
        c.execute("select * from " + table + " order by user_id")
        assert c.fetchall() == snapshot
        # Restore a data-only backup into a separate empty table without triggers.
        backup = io.StringIO()
        c.copy_expert(f"copy {table} to stdout", backup)
        c.execute(
            f"create temp table recovered (like {table} including constraints) on commit drop"
        )
        backup.seek(0)
        c.copy_expert("copy recovered from stdin", backup)
        c.execute("select * from recovered order by user_id")
        assert c.fetchall() == snapshot
        c.execute(f"drop table {table};drop function public.stamp_study_version()")
        db.commit()
        print(
            "legacy" if existing else "fresh",
            "PK, RLS, permissions, two writers, cascade and rollback passed",
        )
    from catalog15 import check

    check(db, c, migration, fence, a, b)
    db.close()


if __name__ == "__main__":
    for key in list(os.environ):
        if key.startswith("PG"):
            del os.environ[key]
    with tempfile.TemporaryDirectory(dir="/tmp") as sock:
        data = sock + "/data"

        def run(*args):
            subprocess.run(args, check=True, stdout=subprocess.DEVNULL)

        run(
            "initdb",
            "-D",
            data,
            "-A",
            "trust",
            "-U",
            "postgres",
            "--locale=C",
            "-E",
            "UTF8",
        )
        run(
            "pg_ctl",
            "-D",
            data,
            "-l",
            sock + "/log",
            "-o",
            f"-c listen_addresses='' -k {sock} -p 5432",
            "-w",
            "start",
        )
        try:
            suite(sock)
        finally:
            run("pg_ctl", "-D", data, "-m", "fast", "-w", "stop")
