# CP13 · 로컬 앱 동기화와 구버전 저장 위험

기준 8a58f5a. 운영·스테이징 접근 없이 합성 계정과 일회용 DB만 사용했다. 운영 적용 승인은 별도다.

## 재현과 관찰

CP12의 Linux Docker, OpenSSL, 프로젝트 의존성에 Python Playwright와 /usr/bin/chromium이 필요하다. 4193 포트를 비우고 루트에서 순서대로 실행한다.

```sh
bash tests/local_supabase.sh fresh ui
bash tests/local_supabase.sh legacy ui
```

두 경로 모두 통과했다. [실행기](../tests/local_supabase.sh)는 내부 Docker 네트워크에 PostgreSQL 17, GoTrue, PostgREST를 띄우고 임시 Vite 빌드에 로컬 주소와 테스트 키만 넣는다. [UI 검사](../tests/sdk13.py)는 루프백에서 앱을 제공하고 SDK 요청을 Docker 내부 서비스로 중계한다. 호스팅 게이트웨이의 키 검사나 외부 메일 발송은 검증하지 않는다. 계정 생성은 API로 하고 로그인부터 Chromium 화면을 사용한다.

- 학습자 이름을 바꾸어 실제 SDK 저장·새로고침, A→B→A 전환과 계정별 값, 같은 브라우저 두 탭 사이의 전파를 확인했다. 새 DB에서는 비로그인 기록 분리도 확인하고 로그인 안내의 잘못된 자동 이전 설명을 고쳤다.
- 로컬 PostgREST를 중지해 중계기가 503을 반환하도록 했다. 오류 표시 후 새로고침해도 미저장 값이 남았고 서비스 재시작 후 재시도가 성공했다. 별도로 브라우저 오프라인 편집 후 재연결하고 다른 프로필에서 같은 값을 읽었다. PostgreSQL 자체 장애나 누락된 운영 테이블을 직접 시험한 것은 아니다.
- 같은 계정의 두 브라우저 프로필에서 순차적으로 충돌을 만들었다. 낡은 조건부 PATCH가 원격 값을 바꾸지 못했다. 사용자가 서버본을 선택하는 경로와 오프라인 자동 백업 복구를 확인했다. 복구본을 서버에 강제 업로드하지 않았다. 실제 병렬 쓰기는 CP11 PostgreSQL 테스트로 별도 확인했다.
- SDK 포함 빌드의 693 kB 메인 청크를 분리했다. 최종 새 DB 실행에서 메인 474 kB, SDK 219 kB였다. 기존 스키마 모사본 UI는 분리 전 통과했다.

## 구버전과 출시 순서

[로컬 PostgreSQL](../tests/local_postgres.py)에서 20aeca5의 무조건 upsert에 해당하는 SQL이 더 최신인 합성 값을 바꾸는 것을 확인하고 즉시 롤백했다. [추가 정책](../supabase/migrations/20261226150000_reject_legacy_upsert.sql)은 authenticated 역할의 POST·PUT으로 기존 행이 갱신되는 것을 막는다. 실제 REST POST 병합은 403/42501로 거부되고 버전이 유지됐다. 신규 POST와 현행 조건부 PATCH는 통과했다. 이 정책은 request.method가 없는 직접 SQL이나 조건 없는 PATCH를 막지 않으며 모든 버전의 동시성 보장을 대신하지 않는다.

출시 전 확인할 최소 항목은 다음과 같다. 현재 외부 환경에서는 모두 미확인이다.

1. 백업 복원 리허설 후 사용자 UUID 단일 PK, auth.users 삭제 연쇄, 필수 열과 timestamptz 마이크로초, 기존 RLS·권한 상속·트리거·함수·정책 충돌을 확인한다.
2. 쓰기 전환 중 구버전 기기에는 로컬 백업과 업데이트를 안내한다. 이전 클라이언트는 갱신이 거절되므로 미동기화 기록을 지우거나 로그아웃하도록 유도하지 않는다. 기존 소유자 정책 다음에 새 정책을 트랜잭션으로 검증한다.
3. 실제 게이트웨이의 JWT 역할·sub, request.method 전달, 병합 거부와 조건부 갱신, 계정 간 격리 및 PWA 교체를 확인한 뒤 새 쓰기 경로를 연다. 실패 시 쓰기를 중지하고 차단 정책을 무작정 해제하지 않는다. 구버전 롤백 전에 미저장 데이터와 서버 버전을 대조한다.

## 회귀와 자료

빌드·린트·Vitest 27개와 Python quarantine, words, browser, update, decks12, cards11, rights7, checkpoint8~10 통과. CP11 DB 검사도 재실행했다. 307장 유지, 원본 1,982장 격리 유지. [후보표](candidates13.csv)는 scripts/checkpoint13.py로 재생성한다. 기존 뜻 일치 1,850건은 여러 품사를 포함한다. CP11 보류 371건에서 중복 제외 후 양쪽 추출 후보가 하나인 명사 122건을 분류하고 亜鉛·塩素·海王星·菊의 읽기와 JMdict 풀이를 추가 확인했다. 원문별 예외 확인 전 신규 승인 0건이다.
