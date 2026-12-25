# 체크포인트 8 · 일본어 대역 한 배치

기준 커밋 6b0f8fe. [검수표](status8.csv), [판정 통계와 원본 메타데이터](release8.json), [빌드 자료](../public/rights/nikl-ja.tsv).

## 범위와 한계

Library 파일 3개는 작업 공간에 없고 libfile ID를 읽는 도구가 연결되지 않았다. 국립국어원 seq=226과 Kaikki raw JSONL.gz 직접 요청도 HTTP 403이었다. 12월 원본 해시와 제보된 대조 수치는 이번 판정에 쓰지 않았다.

7차에 고정한 [공개 사본](references7.json)의 ko.sqlite 중 국립국어원 한국어기초사전 seq=217(2026-09-19) 대역과 jlpt.json의 한국어 위키낱말사전 풀이를 대조했다. DB 메타데이터에 기록된 원본 해시와 실제 검사한 사본 해시는 구분한다. 배포 파일은 국립국어원 자료를 선별해 CC BY-SA 2.0 KR로 별도 제공한다. 위키 풀이는 일치 비교에만 사용했다. 뜻 번호 및 원문 URL을 유지했고 카드 자동 추가, 음원, 예문과 등급은 제외했다.

현재 ID 23,596행 중 표기·읽기 일치 6,320행, 단일 뜻 번호·짧은 한국어 표제어 및 원문 URL 통과 3,899행, 위키의 읽기·풀이까지 일치 121행, 기존 수정본과 일치 19행이다. 기존 한국어 수록분·다의·용법 제한을 제외해 13행의 검색 결과에 한국어 뜻을 추가했다. 검색 표제어 총수는 그대로다. 전수 의미 검토는 아니다. 다음 비교는 ja-815부터이며 12월 원본 확보 후 판본별로 다시 대조한다.

한자 lang=한자, lang_code=unknown, pos=unknown 조합은 단일 한자일 때만 원시 자료의 비공개 후보로 남긴다. 시험 입력으로 분기와 미승인 처리를 확인했다. 실제 12월 한자 수량은 미확인이다.

## 재현

기존 로컬 lookup-7.csv와 seven/ko.sqlite, seven/jlpt.json을 보존한 환경에서 python scripts/checkpoint8.py 실행. 원본 1,051개 수정분(영어 142, 일본어 359, 한자 550) 보존 확인. 기존·신규 카드 의미, 예문, 번역과 난이도 판정은 변경하지 않았다.

npm run build, npm run lint, npm test(22건), tests/rights7.py, tests/checkpoint8.py, tests/quarantine.py(52개 프리캐시), tests/words.py, tests/browser.py, tests/update.py 통과. 임시 Chromium에서 도서관 뜻과 원문 링크, 오프라인 검색, 카드 추가·중복 방지, 저장·복구와 캐시 갱신을 확인했다. 원문 링크 형식을 검사했으며 외부 페이지 응답은 검증하지 못했다.
