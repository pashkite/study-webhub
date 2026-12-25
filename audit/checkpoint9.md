# 9차 검색 어휘 대조 · 2026-12-25

35b9e0d 기준. 첨부 3개를 ../audit/nine/에 두고 python -B scripts/checkpoint9.py 실행. release9.json에 실제 SHA256과 집계를 기록했다. ../audit/lookup-7.csv는 현재 격리본과 표제어·읽기·뜻을 비교했다. 込 읽기의 맨 앞 CSV 보호용 작은따옴표만 차이 난다. be523b2 대비 영어 142, 일본어 359, 한자 550행 수정 유지.

|검색 ID|전체|국립국어원 표면형|Kaikki 짧은 직접 풀이|뜻·품사 일치|현재 뜻에도 포함|검색 추가|
|---|---:|---:|---:|---:|---:|---:|
|영어|21276|9733|4330|1254|667|39|
|일본어|23596|14577|4785|3232|1183|72|
|한자|2694|해당 없음|별도 분기|미검수|미검수|0|

status9.csv의 dot은 이전 PR 후보표의 원자료 존재 표시를 언어·표제어로 연결한 참고값이다. nikl은 현재 영어 표제어를 소문자로 바꾼 뒤 원자료와 정확히 비교하며 대소문자 변형을 전부 합치지 않는다. direct는 7차 필터와 네 품사 제한, reverse는 한국어 역번역 존재만 의미한다. hanja는 명시적 한자 라벨과 unknown 언어 코드·품사 984건으로 훈음 미승인. both는 한국어 문자열과 품사 대응 및 일본어 읽기 일치, current는 기존 뜻을 쉼표·세미콜론·슬래시로 나눈 조각과도 일치한다. prior는 이전 보충 파일에 같은 표제어가 있음을 뜻한다. 일치만으로 의미 전체를 승인하지 않는다.

두 자료에서 각각 한 후보만 남고 현재 뜻이 맞는 명사 중 선별 목록만 검색에 사용했다. 일본어는 기존 JMdict 표기·읽기·ID·명사도 확인했다. 단일 용례에 대한 판정이며 다른 의미·영어 발음은 추가하지 않았다. 다음은 로컬 pool.tsv 631행 중 nikl-dec.tsv의 candidate를 제외한 520행(ja-048 頼む부터)의 복수 뜻·품사 검토. 나머지는 기존 수록, 근거 부족, 복수 대응, 읽기 차이 등을 status9와 스크립트로 구분한다. 신규 1582장과 기존 400장은 cards7.csv와 legacy7.csv 판정 유지. 이번 카드 승인 0장. 예문·번역·등급·음원·외부 권리 예외는 추가하지 않았다.

- 국립국어원 [한국어기초사전](https://krdict.korean.go.kr/dicBatchDownload?seq=226) 12월 19일본의 첨부 대응표에서 선별·ID 연결. 원본 56555건은 첨부 설명 기준이며 원 ZIP을 재검증하지 않았다. 공개 nikl-dec.tsv와 원문 URL은 별도 CC BY-SA 2.0 KR. 고지는 public/rights/index.html 참조.
- 한국어 위키낱말사전 기여자, [Kaikki](https://kaikki.org/kowiktionary/rawdata.html) 12월 1일 기반 덤프. CC BY-SA 4.0/GFDL 중 CC BY-SA 4.0 기준으로 대조. links.tsv의 뜻 ID·페이지 링크는 로컬 유지. 원문 풀이를 신규 배포 파일에 복사하지 않았다.

통과한 검사 — npm run build, npm run lint, npm test 22개, Python tests/{quarantine,rights7,checkpoint8,checkpoint9,words,browser,update}. 로컬 Chromium에서 economist·鉛筆 뜻과 원문 링크 표시를 온라인·오프라인 모두 확인했다. 기존 카드 추가·중복 방지·저장 복구·PWA 갱신도 통과했다. 원문 사이트의 실시간 접속 여부는 검사하지 않았다.
