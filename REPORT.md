# 공부방 안정성 개선 및 기능 확장 보고서

기준은 main의 961c482입니다. 작업 브랜치는 improve/study-resilience입니다. 기존 과목과 블록 구조, 방 배치 엔진, 학습 잔디, 보상 키, Supabase 조건부 저장 및 설치 흐름을 유지하며 확장했습니다.

## 비교

| 영역 | 기존 동작 및 문제 | 변경 |
|---|---|---|
| 로컬 | 데이터와 동기화 정보가 별도 저장되고 실패가 무시됨 | IndexedDB 트랜잭션, 탭별 버전 비교, 저장 실패 표시와 긴급 JSON 내보내기 |
| 계정 | 마지막 사용자 캐시가 인증 전 열릴 수 있고 명시적 불러오기가 편집과 경합 | 인증 후 소유자별 로드, 세션 세대 검사, 충돌 수량·시각 표시, 재접속과 지수 백오프 |
| 복원 | 날짜 형식과 일부 타입만 검사 | 실제 날짜, 참조, 중복, 정수와 시험 상태 검사, v1/v2 지원, 직전 3개 복구 |
| PWA | 즉시 활성화와 네트워크 우선 화면이 다른 빌드와 섞일 위험 | 현재 버전 앱 셸, 대기 버전 안내, 탭 종료 후 교체 |
| 복습 | 새 카드 세 평가 모두 1일 | 10분·1일·3일, 이후 최대 90일, 직전 상태 전체 취소로 코인·통계 동시 복구 |
| 문제 | 블록별 마지막 점수 중심 | 선택 이력, 오답·숙달, 제한 시간과 순서 섞기, 시험 이어 풀기, CSV·XLSX 워커 |
| 통계 | 일별 보상 활동과 잔디 | 기간 비교, 최장 연속, 정답률·취약 단원, 점수 그래프, 복습 예정량, 완료 세션과 복수 시험 목표 |
| 방 | 구매 및 배치 | 배치 미리보기와 프리셋, 일괄 보관, 퀘스트, 업적과 계절 가구, 활동 기반 확장과 휴식하는 SVG 토끼 |
| 사용성 | 기본 화면, 마우스 중심 | 통합 검색, 세 가지 테마, 카드 단축키, 터치 영역, 동작 줄이기, 한 번 알림, 100개 단위 목록, 방 페이지 지연 로드 |

## 이전과 복구

계정별 IndexedDB 행을 우선하며 없으면 localStorage v1 원본을 읽습니다. 다음 저장이 성공하면 IndexedDB에서 이어집니다. 기존 날짜 전용 복습 값은 현지 날짜로 계속 읽고 분 단위 복습만 절대 시각 dueAt을 추가합니다. 수동 이전과 실행 방법은 README에 있습니다. 실제 사용자 데이터, 운영 DB, 배포 환경은 변경하지 않았습니다.

## 검증 기록

- npm run build, npm run lint 통과. 기존 린트 경고 7개를 해소했습니다. npm test는 4개 파일 15개 통과입니다.
- tests/browser.py 통과. 신규 로컬 시작, 과목 추가·수정·삭제, 카드 가져오기·수정·삭제·복습과 취소, XLSX 퀴즈, 새로고침 후 시험 재개와 오답 재시험, JSON 다운로드·복원·자동 백업 재복구, 가구 미리보기·구매·배치·보관, 탭 전파, 저장 공간 오류 경고, 오프라인 학습과 재접속을 확인했습니다. 375, 768, 1024, 1440px에서 홈·통계·방·설정·퀴즈의 가로 넘침을 검사했습니다.
- tests/large.py 통과. 기존 코인 123개가 있는 시험용 v1 데이터를 읽고 2만 장을 등록해 다시 열었습니다. 탭 알림을 끈 오래된 탭에서 쓰기를 시도하면 경고가 표시됐습니다. Chromium에서 미리보기의 등록 버튼 클릭부터 IndexedDB 재조회까지 한 실행에서 184ms였습니다. 파일 분석은 제외합니다.
- tests/update.py 통과. 별도 로컬 서버에서 캐시 식별자를 달리하여 서비스 워커 대기, 활성화, 캐시 정리와 목표 유지를 확인했습니다.
- 계정 전환, 로그아웃 이벤트, 클라우드 충돌, 불러오기 중 편집은 모의 Supabase로 검증했습니다. 별도 임시 PGlite DB에 auth 모형과 SQL 두 개를 적용해 타인 행 조회·수정 차단과 계정 삭제 시 연쇄 삭제를 확인했습니다.

### 성능 참고값

Node 24에서 생성한 데이터로 측정한 단일 실행입니다. 직렬화는 카드와 문제를 각각 표의 수량만큼 넣은 JSON 비교용 측정입니다. IndexedDB 저장 시간과 구별합니다.

| 각 자료 수 | 만기 카드 필터 | 두 배열 JSON 직렬화 | UTF-8 바이트 |
|---|---:|---:|---:|
| 1,000 | 0.84ms | 10.13ms | 306,585 |
| 10,000 | 1.52ms | 63.54ms | 3,105,585 |
| 20,000 | 1.69ms | 182.69ms | 6,255,585 |

## 남은 확인 사항

운영 배포는 보류합니다. 실기기 설치와 독립 실행, iOS·Android 알림 및 절전, 실제 Supabase Auth와 다중 기기 네트워크 장애는 미검증입니다. 테스트 프로젝트에서 기존 정책과 스키마가 SQL과 호환되는지 확인해야 합니다. 개인정보처리방침 운영자 정보는 비어 있습니다.

- 과목과 단원은 현재 연 퀴즈 블록 기준입니다. 한 시험에 여러 단원을 섞지 않습니다. 시험별 남은 문제 수는 수동 입력입니다.
- 하루 활동량과 연속 기록은 기존 보상 활동을 기준으로 합니다. 통계에 없는 과거 풀이나 집중 시간을 생성하지 않습니다. 집중 타이머는 홈에서만 유지됩니다.
- 큰 기록은 여전히 소유자별 전체 스냅숏으로 저장합니다. 저사양 기기 장기 편집, 20MB를 넘는 백업 복원, 동시 편집 자동 병합은 지원 범위를 추가 검토해야 합니다. IndexedDB가 없는 환경의 localStorage 대체 경로는 원자적 탭 경합 방지를 보장하지 않습니다.
- 취소·재실행은 한 단계입니다. 토끼는 빈 바닥 한 칸에서 쉬며 공간이 없으면 숨습니다. 읽기 쉬운 대비와 터치 동작은 실제 기기에서 추가 확인이 필요합니다.

## 변경 파일

- README.md
- REPORT.md
- package-lock.json
- package.json
- pwa/sw.js
- src/App.tsx
- src/blocks/flashcard/AddCardModal.tsx
- src/blocks/flashcard/BulkAddModal.tsx
- src/blocks/flashcard/FlashcardBlock.tsx
- src/blocks/markdown-note/MarkdownNoteBlock.tsx
- src/blocks/quiz/AddQuestionModal.tsx
- src/blocks/quiz/ExamPanel.tsx
- src/blocks/quiz/QuizBlock.tsx
- src/components/Import.tsx
- src/components/Insights.tsx
- src/components/Preferences.tsx
- src/components/auth/AuthModal.tsx
- src/components/auth/DeleteAccountModal.tsx
- src/components/auth/PasswordModal.tsx
- src/components/dashboard/FocusTimerCard.tsx
- src/components/dashboard/Modals.tsx
- src/components/dashboard/RecentNotesList.tsx
- src/components/dashboard/RoomPreviewCard.tsx
- src/components/dashboard/StudyHeatmapCard.tsx
- src/components/dashboard/SubjectModulesGrid.tsx
- src/components/dashboard/TodayReviewCard.tsx
- src/components/layout/AppShell.tsx
- src/components/layout/MobileTabBar.tsx
- src/components/layout/Sidebar.tsx
- src/components/settings/BackupSection.tsx
- src/components/ui/ConfirmDialog.tsx
- src/core/exam.ts
- src/core/srs.ts
- src/core/types.ts
- src/core/useClock.ts
- src/index.css
- src/lib/backup.ts
- src/lib/durable.ts
- src/lib/import.worker.ts
- src/lib/install.ts
- src/lib/repository.ts
- src/lib/rows.ts
- src/pages/HomePage.tsx
- src/pages/ReviewSessionPage.tsx
- src/pages/RoomPage.tsx
- src/pages/SettingsPage.tsx
- src/pages/StatsPage.tsx
- src/pages/StudyBlockPage.tsx
- src/room/IsometricRoom.tsx
- src/room/Pet.tsx
- src/room/RoomExtras.tsx
- src/room/furnitureCatalog.ts
- src/room/furnitureModels.ts
- src/store/AppContext.tsx
- src/store/useApp.ts
- src/store/useStudySync.ts
- src/subjects/BlockRenderer.tsx
- supabase/migrations/20261224120000_study_state_owner.sql
- tests/browser.py
- tests/exam.test.ts
- tests/large.py
- tests/srs.test.ts
- tests/storage.test.ts
- tests/sync.test.tsx
- tests/update.py
