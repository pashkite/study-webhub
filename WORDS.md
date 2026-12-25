# 단어 자료와 재배포 조건 · 체크포인트 5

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
