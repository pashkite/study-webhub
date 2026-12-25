# CP15 · PostgreSQL 17 학습 기록 전환

기준 5645e8a. 이 문서가 CP14의 전환 절차를 대체한다. 사용자가 제공한 카탈로그를 [별도 합성 DB](../tests/catalog15.sql)에 구현했다. 운영과 스테이징에 접속하지 않았다. 실제 이력은 버전 두 값만 제공됐으며 이력 테이블의 나머지 구조와 쓰기 권한은 미확인이다.

## 로컬 검증

- PostgreSQL 17.12에서 CP14 원본은 정책 검사에서 실패했다. 정책 비교식만 수정해 다시 실행하자 7권한 가정으로 ACL 검사에서 실패했다. 양쪽 모두 롤백했다.
- [수정 SQL](../supabase/migrations/20261224120000_study_state_owner.sql)은 네 정책의 USING·WITH CHECK 중 값이 있는 다섯 위치에서 정확히 `(( SELECT auth.uid() AS uid) = user_id)`를 요구한다. 기존 직접 호출식도 거부한다. 역할별 권한, 부여자, 재부여 가능 여부는 pg_catalog.aclexplode로 대조했다. information_schema.role_table_grants만으로는 이 환경에서 MAINTAIN을 확인할 수 없었다.
- 43개 불일치와 잠금 경합을 차단했다. 함수 권한·소유자, 직접 권한과 상속 권한 변형, pg_maintain 간접 멤버십을 포함한다. 기존 함수를 수정하지 않고 알려진 트리거만 교체했다. 기존 두 합성 행 전체와 제약·정책·함수·service_role ACL 보존, 미래 시각에서도 두 차례 1µs 증가, created_at 불변, 빈 임시 테이블로 COPY 복원 대조를 통과했다.
- 두 번째 이력 INSERT를 강제로 실패시켜 첫 번째 이력과 DDL까지 취소되는 것을 확인했다. 이력 PK 누락·부분 적용·재실행도 거부했다. 정상 커밋 시 이력 네 건과 새 두 파일의 이름·SQL 원문이 일치했다.
- Docker 내부의 GoTrue, JWT, PostgREST와 Chromium 앱 SDK에서 구버전 병합 거부 및 버전 보존, 사용자 격리, 저장·새로고침·계정 전환·두 탭·API 중단·재연결·충돌 해결과 자동 백업 복구를 확인했다. 빌드·린트·Vitest 27개 및 quarantine, words, browser, update, decks12, cards11, rights7, checkpoint8~10 통과. 307장과 출처·기존 검수 결과를 보존하고 원본 1,982장은 계속 제외했다.

저장소 루트에서 CP11의 로컬 PostgreSQL 도구와 psycopg2, CP13의 Docker·Playwright 환경을 사용한다. 과거 SQL 재현에는 Git 객체 4b4894a와 5645e8a가 필요하다.

```sh
python -B tests/local_postgres.py
bash tests/local_supabase.sh catalog ui
```

## 별도 승인 후 전환 계획

1. **사전 비교.** [읽기 전용 조회문](catalog15.sql) 결과를 비공개로 보관한다. PostgreSQL 17.12, postgres 소유·RLS 활성·강제 아님, 5개 열과 기본값 및 시각 정밀도, PK·FK 연쇄·CHECK, 정책 역할·이름·식, 활성 트리거 1개와 함수 본문·설정·의존 수를 대조한다. 기존 핸들러는 postgres 소유, PUBLIC·postgres·anon·authenticated·service_role의 EXECUTE 5건이어야 한다.
2. **이력 확인.** 최초 이력은 20261222124540과 20261224080852 두 건만 허용한다. version text PK, name text, statements text[] 및 추가 열·권한·RLS·규칙·트리거를 검토한다. 실행기는 일반 테이블과 사용자 트리거·규칙·RLS 없음, 전체 SQL 파일 하나를 배열 한 요소로 기록하는 형태를 전제한다. 실제 관리 도구가 이 형태나 직접 이력 기록을 지원하지 않으면 중단하고 승인된 방식으로 별도 리허설한다. 기존 이력 명칭이나 내용은 추정하지 않는다. 특히 로컬 20261224080000 파일을 원격 20261224080852로 간주하거나 재실행하지 않는다.
3. **복구 준비.** 승인된 백업·PITR 시점과 별도 복원 검증을 확보하고 기존 DDL·권한을 보관한다. 구버전·오프라인 사용자의 미동기화 기록 백업을 안내한다. 쓰기 및 다른 배포를 중지하고 장기 쿼리와 잠금 대기를 점검한다.
4. **단일 실행.** [오프라인 생성기](../scripts/study_transition.py)는 연결하지 않고 SQL만 출력한다. 기본 출력은 ROLLBACK, `--commit-script` 출력은 COMMIT이다. 동일 커밋에서 두 파일을 생성하고 마지막 문장 외 차이가 없는지 검토한다. 복원한 격리 DB에서 먼저 검증한다. 운영은 별도 승인 후 전용 직접 연결과 psql의 `-X -v ON_ERROR_STOP=1 -f`로 검토된 COMMIT 파일 하나만 실행하는 계획이다. 중첩 트랜잭션 옵션은 쓰지 않는다. 이력 잠금 후 학습 테이블 ACCESS EXCLUSIVE 잠금을 얻고 20261224120000 및 20261226150000을 순서대로 적용하며 각 이력을 동일 트랜잭션에 기록한다. 잠금 3초·문장당 20초·트랜잭션 유휴 30초 제한이다. 실제 전환은 무한 시각 검사 때문에 데이터 스캔이 가능하다. 메타데이터 조회 승인으로 실행하면 안 된다.
5. **사후 비교.** 동일 조회문으로 기존 이력과 새 이력 두 건, 정책 4→7개, 활성 stamp_study_version 하나, 원래 핸들러 ACL 불변을 확인한다. 테이블 ACL은 24→20건이다. postgres와 service_role은 각 8개 그대로, authenticated는 CRUD만, anon은 없음. 모두 부여자 postgres, 재부여 불가다. anon과 authenticated에서 상속을 포함해 MAINTAIN·TRUNCATE·TRIGGER·REFERENCES가 없어야 한다. 승인된 테스트 계정으로 JWT 격리·구버전 거부·조건부 저장을 확인한 뒤 쓰기를 재개한다.
6. **장애 대응.** 커밋 전 오류는 즉시 롤백한다. 연결이 끊기면 이력과 객체를 확인하기 전 재시도하지 않는다. 커밋 후에는 쓰기 차단을 유지하고 변경분을 보존한다. 별도 복원본과 비교한 뒤 승인된 후속 보정 이력을 사용한다. 임의로 이력을 지우거나 repair, 일괄 db push, 구버전 무조건 저장 재허용, 전체 기록 덮어쓰기를 하지 않는다.

**사용자 안내 예시** — 점검 중 잠시 조회와 저장이 지연될 수 있습니다. 동기화되지 않은 기기에서는 먼저 설정에서 파일로 백업하세요. 백업 전에 로그아웃하거나 사이트 데이터를 지우지 마세요. 점검 후 앱을 최신 버전으로 다시 열고 기록이 다르면 두 기록을 비교한 뒤 복원하세요.

### SQL 파일 검토용 생성

다음 명령은 접속 없이 SQL 텍스트만 생성한다. 이번 검증에서 두 출력은 마지막 ROLLBACK과 COMMIT만 달랐다. 기본 출력도 DB에서 실행하면 잠금·DDL·데이터 유효성 검사를 수행하므로 읽기 전용 조회에는 위 카탈로그 SQL만 사용한다.

```sh
python scripts/study_transition.py > /tmp/cp15-rehearse.sql
python scripts/study_transition.py --commit-script > /tmp/cp15-transition.sql
diff -u /tmp/cp15-rehearse.sql /tmp/cp15-transition.sql
```
