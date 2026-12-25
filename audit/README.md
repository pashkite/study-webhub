# [체크포인트 8 · 국립국어원 일본어 대역 대조](checkpoint8.md)

# 체크포인트 7

현재 빌드는 5차 일영 사전, 6차 추가 자료 및 7차의 검증된 TSV에 의존한다. [판정 범위](../WORDS.md)와 release7.json을 함께 본다. main 병합·운영 배포 보류.

1. 6차 검수표와 비교 원본이 있는 로컬 저장소에서 `python -B scripts/checkpoint7.py`를 실행한다. references7.json의 공개 사본이 없으면 고정 URL에서 내려받아 SHA256을 검증한다. 개인 검수표는 ../audit/lookup-7.csv, cards-7.csv, seven/evidence.csv에 저장한다. 원본과 개인 검수표는 공개 브랜치에 추가하지 않는다.
2. [12월 전체 추출본](https://kaikki.org/kowiktionary/raw-wiktextract-data.jsonl.gz)을 확보한 경우 첫 인수로 gzip 경로를 지정한다. 이 단계는 별도 raw-stats.json, raw-evidence.jsonl, raw-status.csv를 생성한다. 한글 역번역은 별도 후보로만 남긴다. 추출일·파일 해시·개별 권리와 문맥이 확인되기 전에는 원자료 경로가 빌드 결과를 바꾸지 않는다. 이 경로는 12월 전체본에서 미실행이다.
3. 다음 보류 지점은 status7.csv의 en-301, ja-001, 04e0d부터다. 원본 카드의 후속 검토는 release6.json의 next_card 및 context7.csv를 참조한다. 한글 뜻을 확인하지 못한 음 전용 한자도 별도 검토 대상이다.
4. `npm run build`, `npm run lint`, `npm test`, `python -B tests/quarantine.py`, `python -B tests/rights7.py` 후 로컬 미리보기 4180에서 tests/words.py 및 tests/browser.py를 실행한다. tests/update.py는 별도 서버를 띄운다. URL 검사는 주소·도메인·표제어 일치 검사이며 4,657개 외부 페이지의 실시간 응답 검사가 아니다.
# 체크포인트 6

현재 판정은 release6.json, files6.csv 및 각 6차 CSV를 참조한다. 앞 단계 이력은 그대로 보존했다. 운영 배포는 보류한다.

- 5차 로컬 입력, 원본 14개, 고정 비교본, 난이도 패키지와 ../audit/{cards,lookup}-5.csv를 준비한 저장소 루트에서 python scripts/checkpoint6.py로 재현한다. 비교본이 없으면 references6.json의 URL로 받아 SHA256을 검사한다. npm 패키지 등 5차 준비 방법은 아래에 있다.
- 영어 뜻의 판단 근거는 nouns.tsv의 KEngDic ID와 WordNet 3.0 명사 오프셋이다. 다음 의미 검토는 en-1222, 일본어는 ja-002, 한자는 04e01부터다. 기존 en-basic.txt와 ja-n5.txt는 6행, 나머지는 1행부터다. 신규 카드는 release6.json의 next_card를 따른다. 등급, 의미, 예문, 번역과 재배포는 별도 상태다.
- ../audit/lookup-6.csv와 cards-6.csv는 로컬 전용이다. 원본은 변경하지 않고 5차 열 뒤에 이번 결과를 붙인다. 신규 16개 검토는 입력 해시가 바뀌면 재검토한다. 기존 격리 수정본 1,051행은 검색용 파생 자료와 따로 보관한다.
- 빌드와 테스트는 npm run build, npm run lint, npm test, python tests/quarantine.py를 실행한다. Vite preview 4180에서 python tests/words.py 및 python tests/browser.py, 별도 서버로 python tests/update.py를 실행한다. 사전 데이터는 400,000바이트 이하 해시 파일로 나눈다. PWA는 첫 설치 시 전체 사전과 권리 고지를 저장한다. 영어 탭에서는 일본어 파일을 파싱하지 않는다.

# 체크포인트 5 · 일영 검색 필드 복구

현재 빌드 기준은 release.json 및 release-files.csv다. 아래 4차의 HOLD, groups.json, progress.json과 원본행의 미검수는 혼합 자료 전체에 대한 기록이다. 5차는 별도 upstream으로 재구성한 일영 필드에만 적용한다. 운영 배포는 보류한다.

4차 원본과 검수표가 있는 로컬 환경에서 python scripts/fetch-reference.py 후 python scripts/restore.py를 실행한다. 두 ZIP은 GitHub release SHA256, 영어 자료는 고정 커밋의 Git blob과 SHA256을 확인한다. 새로 만든 ../audit/lookup-5.csv 및 cards-5.csv 마지막 열에서 격리본과 실제 빌드를 비교한다. release.json의 next는 검색 보류 사유별 시작점이며 next.csv는 뜻 검토 시작점이다. 체크아웃만으로 앱 빌드와 공개 검증 테스트가 가능하다.

기존 수정은 be523b2와 로컬 격리본 비교 기준 영어 142, 일본어 359, 한자 550행이다. 567a06e의 982행과 4차 69행을 모두 유지했다. 이번 일영 복구는 별도의 필드 대조이므로 이 숫자에 더하지 않는다.

# 단어 검수 체크포인트 4

운영 배포 보류. HOLD는 검수 상태 표시이며 배포 시스템에 걸린 잠금은 아니다.
원본 14개 파일은 ../words에 있고, 원문을 포함한 검수표는 ../audit/review.csv에 보관한다. 공개 저장소에 검수표를 올리지 않는다.

## 판정 범위

- 철자는 정규화한 표제어 등재 여부, 영어 발음은 강세와 장단을 제외한 CMU 음소 비교, 읽기는 JMdict 및 KANJIDIC2 대조다. 일치는 문맥별 정확성을 보증하지 않는다. 미등재 자체도 오류 판정은 아니다.
- 중복은 언어·자료 종류별 NFKC, 소문자화, 공백 정리 후 비교했다. 기존 카드와 겹치는 건은 점검사유에 별도 표시했다. 동의어나 표기 변형은 남을 수 있다.
- 난이도는 비공식 CEFR 및 JLPT 참고 목록과 비교했다. 뜻·예문·번역의 문맥 검토는 reviews.json에 기록한 행에 한한다. 한자 단독 자료의 예문·번역은 해당없음으로 처리했다. 자료 누락은 미검수다.
- 영어 확장 자료의 KEngDic, ipa-dict, AWL 등은 구성 요소별 출처와 이용 조건 확인이 필요하다. 일본어 JMdict에는 CC BY-SA 4.0 표시가 있고 한자 보완에 사용한 KANJIDIC2 사본에는 3.0 표시가 있다. EDRDG-LICENSE.md 참조. 이 정보만으로 한국어 풀이, 원래 한자 자료, 예문, 번역까지 허가됐다고 볼 수 없어 모든 행의 재배포 라이선스를 미검수로 남겼다.

## 이어서 검수하기

next.csv는 파일별로 뜻을 아직 검토하지 않은 첫 ID와 남은 수를 담는다. 리뷰 표의 점검사유와 함께 확인한다. ja-402 번역 수정안은 reviews.json에 있다. 검토한 필드만 언어와 ID 및 checkpoint.csv의 행 해시에 연결하여 reviews.json에 기록한다. 해시가 바뀌면 기존 판정을 재사용하지 않는다. progress.json에는 원본 파일과 압축 체크포인트의 SHA256이 있다.

저장소 루트에서 재계산한다. next.csv는 scripts/register.py에서 다시 만든다.

```sh
python -m pip install --target /tmp/lex jamdict-data==1.5 cmudict==1.1.3
npm install --ignore-scripts --prefix ../audit @polyglot-bundles/ja-jlpt-syllabi@0.1.5 @polyglot-bundles/ko-word-lists@0.6.1 jlpt@1.0.4 cefr-analyzer@0.1.1
node scripts/prepare-words.mjs ../words
PYTHONPATH=/tmp/lex python scripts/audit-words.py ../words ../audit
python scripts/checkpoint.py ../words ../audit
python scripts/register.py
```

필수 로컬 입력은 ../words, ../audit/private/word-fixes.json(567a06e의 scripts/word-fixes.json, SHA256 a9bdd7cde3f4ac875cb8fadaf9df53a6d9a0ec408e272c3f6262fd73eaccb7cc), ../audit/private/library 빈 디렉터리 또는 기존 격리본, ../audit/private/j.zip(WORDS.md 비교본)이다. 공개 체크아웃만으로는 원본 검수를 재현할 수 없다. 로컬 브랜치 local/checkpoint-567a06e에 이전 수정본을 보존했다. 원본은 수정하지 않는다. 원본행SHA256은 원본과 변환 필드를 함께 해시한다.

이번 묶음은 ja-305~329와 ja-3100~3199다. 뜻 수정 69건은 ID별 meaning-fixes.json으로 적용한다. ja-3156은 읽기와 뜻을 재확인해야 한다. 영어 대역은 한국어 번역으로 인정하지 않았다. 예문 판정은 본문 기준이며 별도 exampleReading 검토를 뜻하지 않는다. lookup.csv와 cards.csv는 ../audit에 생성한다. next.csv는 뜻 기준이므로 예문·번역·권리 등은 각 열을 별도로 필터링한다.

검증은 npm run build, python tests/quarantine.py, npm run lint, npm test 순으로 실행한다. 로컬 preview 4180에서 python tests/words.py 및 python tests/browser.py를 실행하고 python tests/update.py로 캐시 갱신을 확인한다. 격리본이 없으면 해당 데이터를 요구하는 단위 테스트는 건너뛴다.
