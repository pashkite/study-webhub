# [12차 · 대체 카드 307장과 격리 Auth·REST 테스트](audit/checkpoint12.md)

# [11차 검수 · 카드 배포 제외 및 로컬 DB 검사](audit/checkpoint11.md)

# [10차 검수 및 출시 차단 사유](audit/checkpoint10.md)

[9차](audit/checkpoint9.md)의 111건을 유지하고 영어 47개, 일본어 102개의 한국어 뜻과 한자 47자의 훈을 추가했습니다. 검색용이며 카드 승인은 별도입니다.

# [8차 검수 · 국립국어원 한국어기초사전 2026-09-19 공개 사본](audit/checkpoint8.md)

한국어 뜻 13개를 별도 CC BY-SA 2.0 KR 자료로 추가했다. 아래 7차 기록은 당시 기준이다.

# 단어 검수 7차 · 공개 사본 전수 대조

[필드별 결과](audit/release7.json) · [47,566행 판정](audit/status7.csv) · [다운로드 URL과 SHA256](audit/references7.json) · [표시·라이선스](public/rights/index.html)

**범위.** 47,566개 후보를 고정된 공개 부분 사본과 대조했다. 12월 한국어 위키낱말사전 전체 JSONL.gz는 네트워크 정책으로 확보하지 못했다. 이번 숫자는 전체 덤프의 뜻 개수나 수동 검수 완료 개수가 아니다. 미등재는 이 사본의 해당 대조 키가 없다는 뜻이다. 아래 6차 이전 기록은 당시 기준이다.

## 입력과 검증

- 영어는 [tinyrack-net v2026.12.21.18](https://github.com/tinyrack-net/dictionary/releases/tag/v2026.12.21.18)의 한국어 위키낱말사전 영어 부분이다. manifest와 배포자 고지가 명시한 덤프는 2026-12-01, Kaikki 추출은 12-19다. [배포자 고지](public/rights/wiktionary-upstream.md)를 보존했다. 실제 해시는 내려받은 StarDict ZIP 및 manifest의 해시다. 원본 JSONL.gz의 해시로 대체하지 않는다. 한국어 직접 풀이 ol과 영어 위키낱말사전 번역 ul을 분리했다. StarDict 전체 색인의 고유 문자열 수와 읽은 풀이 수에는 후보가 아닌 행도 포함된다.
- 직접 풀이 11,690개 표제어 중 품사별 단일 풀이, 동일 원어·품사·뜻을 갖는 Sisico 한국어 Wiktextract 사본의 고유 뜻 ID, KEngDic 또는 영어 위키낱말사전 동품사 번역과의 일치를 요구했다. Sisico의 원 추출일은 미확인이다. 한국어 사본끼리의 일치는 독립 검증으로 세지 않는다. KEngDic과 영어 위키는 대조용이며 계보상 독립을 보장하지 않는다. 수록한 한국어는 직접 풀이에서 온다. 기존 KEngDic 134개는 유지했다. 신규 1,072개에는 검증되지 않은 IPA를 붙이지 않았다. 5,502개 우선군에서 추가된 항목은 308개다.
- 일본어는 [Kanjiyomi](https://github.com/kut7728/Kanjiyomi/tree/f0c284fbe7eee508d69771cf7bf75334035d4fc4)의 2026-10-15 빌드에 기록된 10월 1일 한국어 위키낱말사전 자료 중 wiktionary 행만 읽었다. DB 메타데이터의 덤프 해시와 직접 확인한 DB 해시는 구분한다. 원어·읽기 4,851개가 일치했다. 단일 사본 ID·짧은 한글 풀이, JMdict 일치와 적용 가능한 단일 뜻 묶음, 품사와 영어 대역을 통한 한영 대조를 거쳐 1,313개를 추가했다. 품사는 JMdict에서 왔고 #번호는 사본의 뜻 키로 위키의 영구 버전 ID가 아니다. JLPT-2-의 뜻은 단순 비교용이다.
- 한자는 12월 위키 한자 자료 미확보로 [libhangul](https://github.com/libhangul/libhangul/blob/7aa71a1477093f8e26598e702bb74a08d880bf51/data/hanja/hanja.txt), Unihan kHangul, KANJIDIC2 korean_h를 대조했다. 세 자료의 공통 한글 음이 하나인 경우만 추가했다. 새 2,272개 중 328개는 libhangul 훈이 Unihan kDefinition과 KANJIDIC2의 공통 영어 대역을 거친 한국어 어휘와 일치했다. 나머지 1,944개는 음만 표시한다. 이독·훈 전체를 보증하지 않는다. 기존 65개는 변경하지 않았다.

## 권리와 표시

영어와 일본어 한국어 풀이를 별도 TSV에 저장했다. 원문과 사본의 뜻 ID, 가공 방식, 출처와 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 함께 유지한다. 카드는 사용자가 선택해 추가할 때만 뜻과 출처를 함께 복사한다. 공유 시 원문과 라이선스, 변경 고지를 유지해야 한다. 음원·예문·인용·별도 권리 고지 필드는 복제하지 않는다. 빈 뜻·활용형·불완전 표제어·복수 후보·외부 권리 표지 등을 필터링했다. 가공본이 제거한 원문 주석이나 개별 문서 이력은 확인할 수 없어 모든 외부 권리 예외를 확인했다고 볼 수 없다.

[Wikimedia 약관 7절](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use#7._Licensing_of_Content)의 페이지 링크 기여자 표시 방식은 닷이 제공한 확인 내용에 근거했다. 공식 약관과 Kaikki, 한국어기초사전 페이지 직접 연결은 403으로 차단됐다. 공개 배포 명세에 국립국어원 일괄 내려받기 주소가 있으나 현재 비로그인 이용 가능 여부는 미확인이다. 키·로그인을 요청하지 않았고 해당 자료를 앱에 가져오지 않았다.

## 카드와 잔여

기존 [400장](audit/legacy7.csv)과 [신규 1,582장](audit/cards7.csv)을 구분했다. 뜻 일부 일치는 각각 62장과 59장이다. 차이 5장과 3장은 [문맥 판정](audit/context7.csv)에 기록했다. 뜻·품사 차이는 기존 예문을 덮어쓰는 근거가 아니다. 예문과 번역·난이도·배포 권리는 자동 승격하지 않았다. 기존 카드는 그대로 두고 신규 묶음은 계속 보류한다. 새 검색 항목에서 선택하는 카드에는 예문과 난이도가 없다.

# 단어 자료와 재배포 조건 · 체크포인트 6

[파일별 현황](audit/files6.csv) · [잔여 사유와 후속 ID](audit/release6.json) · [수정 가능한 데이터와 권리 고지](public/rights/index.html) · [고정 자료 URL과 해시](audit/references6.json)

신규 검색 47,566행 중 25,578행에서 확인된 필드만 사용한다. 추가 카드는 1,582장 모두 보류했다. 아래 5차 기록은 당시 상태다.

## 영어 21,276행

- 5차의 5,502건은 문자열 대조 결과다. 우선 대조군에서 22개, 나머지에서 112개를 선별했다. KEngDic에는 apple에 야구공, onion에 양파냄새처럼 대표 뜻으로 부적합한 조합도 있다. 각각 다른 행의 과일 사과와 채소 양파를 골랐다. 다의어는 뜻별로 분리했다. 모든 뜻을 망라하거나 빈도순을 판정하지 않았다.
- [Joe Speigle 및 기여자, KEngDic](https://github.com/garfieldnate/kengdic/tree/793de2369c9a98b944154eb4695d26854d2de59b)의 실제 파일 kengdic.tsv 사용. README의 예전 파일명과 구별한다. MPL 2.0 선택. 관사·대소문자 정리 후 원본 행 ID와 Princeton WordNet 3.0 data.noun의 의미 번호를 연결했다. [선별표](audit/nouns.tsv)는 영어 정의를 읽고 한국어 대응어를 검토한 137개 조합이다. 뜻 근거가 확보된 명사만 노출한다. WordNet은 영문 의미 확인용이며 한국어 번역의 출처는 KEngDic이다.
- [변경 자료 전체](public/rights/kengdic.tsv)는 수정 가능한 소스 그대로 앱이 읽는다. 소스 링크와 [MPL 전문](public/rights/MPL-2.0.md)을 무료로 제공한다. IPA, 일영 자료와 별도 파일로 관리한다. 이 TSV를 다시 배포할 때 고지와 MPL 적용을 유지한다.
- [ipa-dict](https://github.com/open-dict-data/ipa-dict/tree/972cd67dd5f96bc5660e28070cde26e3928abcd7) en_US.txt에서 CMUdict 음소열과 대응하는 한 가지를 선택했다. 강세 위치는 비교에서 제외했다. AH는 ə, ER은 ɝ로 매핑해 비교한다. 같은 계보여서 독립 발음 사전 검증은 아니다. ipa-dict가 사용한 전이 의존성의 당시 정확한 리비전은 미상이다. references6.json의 cmudict, cmudict-ipa, syllabify 커밋은 이번 대조와 고지 확인을 위한 고정본이다. 원문 고지와 MIT·CMU 조건은 public/rights에 보관했다.
- [판정표](audit/english6.csv)의 보류 사유는 첫 미통과 단계다. 음소 확인 필요 634, 정규화한 한영 대응 후보 없음 3,470, 의미 미검수 17,038행이다. 후보가 있어도 선별표에 없으면 노출하지 않는다.

## 일영 자료 및 한자

JMdict 3.6.2+20261221203755 영문 전체판으로 5차 잔여 1,165건을 대조했다. 정확한 표기·읽기, 적용 가능한 영어 뜻, 단일 ID 조건으로 321개를 복구했다. 검색 전용 표기는 제외했다. [799개 미확인 및 45개 복수 후보](audit/ja6.csv)는 보류한다. 권리 고지는 아래의 일영 자료와 같다.

한자 2,694개는 Unicode 17.0.0 Unihan kHangul과 KANJIDIC2 korean_h를 대조했다. 두 한글 독음이 겹치고 kDefinition 뜻을 확인한 [65개](audit/hanja.tsv)에만 별도 한국어 번역과 음을 붙였다. 목(木)은 나무로 확인했다. 전통 훈음 전체나 모든 이독을 싣지 않는다. 대조 자료 간 상호 참조 가능성은 있다. [나머지](audit/hanja6.csv)는 뜻 미검수 2,323개 및 독음 대조 보류 306개다. Unicode License V3 원문을 동봉했다.

## 기존 자료 및 신규 카드

기존 400장의 파일 해시와 PR #11 이력은 확인했으나 개별 원저작자·허가 미검수다. 10장의 뜻·예문·번역을 읽고 대조했다. 기존 내용은 변경하지 않았다. 비공식 난이도 후보는 364장에 있다. [기존](audit/legacy6.csv)과 [신규](audit/cards6.csv)를 별도 기록했다. 신규 16장의 문맥을 추가 검토했다. en-305, 307, 311, 316은 원래 A1과 참고 등급이 달랐다. 일본어 8장은 참고 범위 N5–N4다. 공식 난이도를 확정하지 않았다.

# 단어 자료와 재배포 조건 · 체크포인트 5 (이전 기록)

[원본별 등록부](audit/licenses.csv) · [파일별 복구·보류](audit/release-files.csv) · [대조 결과와 다음 ID](audit/release.json) · [재현 방법](audit/README.md)

신규 검색 47,566행 중 25,123행에서 일영 필드만 별도 재구성했다. 신규 카드 1,582장은 검색 후보의 부분집합이다. 한국어 번역·예문·등급은 이번 일영 자료에 포함하지 않았다. 원본 전체에 대한 허가·검수 기록과 이번 필드 단위 판정은 구분한다. 이전 공개 커밋에 포함된 사본은 현재 브랜치에서 파일을 삭제해도 이력에 남는다.

## 일영 자료 저작권 고지

[verified.txt](src/decks/verified.txt)의 사전 데이터는 © James William BREEN 및 Electronic Dictionary Research and Development Group (EDRDG). [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) 및 [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project)를 [EDRDG 조건](https://www.edrdg.org/edrdg/licence.html)에 따라 사용한다. 위 사전과 이 파생 사전은 [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/)로 제공한다. 무보증이며 원저작자가 앱을 보증하지 않는다. 재배포 시 고지·링크·변경 사항을 유지하고 파생 사전에 동일조건을 적용한다.

- [scriptin 변환본 3.6.2+20261221203755](https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261221203755), 사전 날짜 2026-12-21. [해당 태그의 이용 조건](https://github.com/scriptin/jmdict-simplified/blob/3.6.2%2B20261221203755/README.md#license) 및 배포 ZIP SHA256을 확인했다. JMdict 일영 부분의 조건은 닷이 12/25 공식 페이지를 확인해 제공한 내용에 근거한다. 이 환경에서는 해당 페이지가 403이었다. 다른 언어 번역의 권리는 별도다.
- JMdict eng-common에서 표기·읽기의 연결과 각 의미의 적용 범위를 확인하고 영어 풀이, 품사·용법 등 태그와 ID를 선별해 배열로 변환했다. 원래 혼합 파일의 수집 시점은 미확인이다. [행별 결과](audit/jm-fields.csv)의 일치는 원본 영어 풀이가 적용 가능한 뜻의 순서대로 처음부터 완전한 풀이 단위로 일치한다는 의미다. 앱은 원본에서 적용 가능한 전체 영어 풀이를 다시 가져온다. 검색 전용 표기(sK/sk)는 제외했다.
- KANJIDIC2 en, fileVersion 4, databaseVersion 2026-355에서 문자와 유니코드를 확인해 일본어 음독·훈독, 영어 뜻과 첫 획수를 추출했다. [한자 대조](audit/kanji-fields.csv)는 최초 원본과 비교한다. 과거 jamdict-data 1.5 보완본과 구 3.0 고지는 검수 이력에만 남고 현행 검색 데이터의 입력으로 사용하지 않는다.
- 갱신 시 최신 EDRDG 조건과 릴리스 날짜를 확인하고 scripts/fetch-reference.py와 scripts/restore.py의 태그·다이제스트를 함께 바꾼다. 변경·삭제된 행과 제한을 다시 대조하고 자료 고지와 UI 날짜, 검수표 및 테스트를 갱신한다. 배포 전 새 빌드의 해시와 오프라인 캐시 교체를 확인한다. 갱신 주기에 관한 별도 수치 조건은 추정하지 않았다.

## 영어 및 카드

[영어 21,276행](audit/en-fields.csv)은 대소문자를 정규화하고 한글 독음 괄호를 제외한 미국식 발음과 한영 표제어·뜻 쌍을 각각 완전 일치로 대조했다.

- [ipa-dict 972cd67](https://github.com/open-dict-data/ipa-dict/tree/972cd67dd5f96bc5660e28070cde26e3928abcd7) data/en_US.txt. © 2016 dohliam, 기본 MIT, 제3자 자료의 원 조건 유지. 미국 영어는 cmudict-ipa 등을 변환했다.
- [KEngDic 793de23](https://github.com/garfieldnate/kengdic/tree/793de2369c9a98b944154eb4695d26854d2de59b) kengdic.tsv의 gloss와 surface를 대조했다. MPL 2.0 또는 LGPL 2.0 이상. 정확한 원 수집판·기여자 고지 및 재배포 형태 미확인. 역방향 단어 쌍의 일치만으로 대표 뜻이나 품사를 확정하지 않는다.
- AWL 표시 902행과 Google 10k 출처, 개별 예문과 한국어 번역의 권리 등은 미확인이다. Tatoeba/Tanaka via JMdict 표시만으로 문장 ID나 기여자를 확인할 수 없다. 신규 카드 1,582장은 모두 보류했다.

## 기존 자료

기존 8개 파일 400장은 main의 961c482(PR #11)에서 도입된 별도 자료다. 원저자와 재배포 권리는 미검수다. [파일별 해시·행별 대조](audit/legacy.csv)에서 260행의 일본어 표기·읽기 또는 미국식 IPA가 일치했다. 일영 검색과 표기·읽기가 겹치는 243행은 검색용이며 기존 카드에 자동 추가하지 않는다. 사용자 저장·복구 형식은 바꾸지 않았다.
