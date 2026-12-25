# 단어 자료 재배포 등록부

[파일별 원본 해시, 필드, 출처 표시와 수량](audit/licenses.csv) · [검수 현황](audit/groups.json) · [재현 방법](audit/README.md)

검색 47,566행 중 1,582행을 카드로도 변환했다. 두 수량을 더하지 않는다. 전부 재배포 미검수다. 원본과 카드, 변환된 사전은 저장소 밖에 격리했다. 기존 카드 400장과 사용자 저장 자료에는 변경이 없다. 이전 공개 커밋의 사본은 이번 삭제로 회수되지 않는다.

## JM

© Electronic Dictionary Research and Development Group (EDRDG), JMdict. Jim Breen이 시작한 프로젝트. [원본](https://www.edrdg.org/jmdict/j_jmdict.html) · [EDRDG 조건](https://www.edrdg.org/edrdg/licence.html) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [변환 배포본](https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261221203755).

제공 파일은 JMdict common 3.6.2 CC BY-SA 4.0을 표시한다. 비교본 jmdict-eng-common-3.6.2+20261221203755.json.zip의 dictDate는 2026-12-21이고 GitHub 자산 SHA256은 scripts/register.py에서 검증한다. 실제 수집 날짜는 미확인이다. [변환 프로젝트](https://github.com/scriptin/jmdict-simplified#license)는 JMdict 권리를 EDRDG에 귀속하고 동일조건을 명시한다. 태그의 LICENSE.txt는 BY-SA 4.0이지만 JMdict에는 별도 EDRDG 조건을 참조한다. 공식 조건 페이지 직접 조회가 403으로 차단되어 최신 문구와 갱신 주기 확인은 미완료다.

jmdictId, term, reading과 해당 표기·읽기에 적용되는 meaningEn 단일 풀이를 원본 기준으로 대조했다. 복합 풀이와 불일치는 미확인으로 유지한다. meaningKo, 난이도 및 다른 가공 필드는 이 대조로 권리가 확인되지 않는다.

재배포 시 사전과 내려받기 자료에 위 권리자·출처·라이선스 링크와 원본 고지, 변경 내역(필드 선별, 형식 변환, 읽기와 풀이 수정)을 함께 제공한다. 파생 사전에도 CC BY-SA 4.0을 적용하고 추가 제한을 두지 않는다. 매 출시 전 최신 배포본과 EDRDG 갱신 조건을 다시 확인하고 날짜·해시·변경분과 재검수 판정을 기록한다. 변경 시 기존 승인은 승계하지 않는다. 이는 프로젝트 검수 절차이며 CC 자체의 갱신 기한으로 해석하지 않는다. 현재 앱에는 신규 사전이 없다.

## EN

- 표제어와 한국어 뜻의 후보인 [KEngDic](https://github.com/garfieldnate/kengdic#license)은 MPL 2.0 또는 LGPL 2.0 이상을 명시한다. 실제 판본·기여자 고지·변환 과정 및 원본 제공 조건 미확인.
- 발음 후보 [ipa-dict](https://github.com/open-dict-data/ipa-dict#license)는 기본 MIT이나 제3자 권리를 유보한다. 미국 영어의 cmudict-ipa 등 계보, 실제 방언·판본·저작권 고지는 미확인.
- AWL 표시는 902행이다. 목록 원본과 허가 미확인. Google 10k의 개별 행 귀속도 확인하지 못했다.

## K

원 한자의 글자·훈음·음독·훈독·획수·등급 출처와 판본은 미확인. KanjiVG 링크는 데이터 허가 근거가 아니며 SVG는 포함하지 않는다. 보완용 jamdict-data 1.5의 KANJIDIC2에는 [EDRDG 구 고지](audit/EDRDG-LICENSE.md)가 있다. 이 사본의 BY-SA 3.0 표시를 최신판 4.0으로 대체하지 않는다. 사본의 실제 사전 날짜와 한국어 훈음 권리는 미확인이다.

## U

나머지 영어 및 일본어 카드 원본은 파일별로 저자·버전·재배포 허가가 확인되지 않았다. exampleSource의 Tatoeba/Tanaka via JMdict 표시는 문장별 ID, 기여자, 라이선스 버전이나 한국어 번역 권리를 증명하지 않는다. 시험 등급도 출처 증명이 아니다.
