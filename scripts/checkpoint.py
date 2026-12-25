"""Build reproducible, resumable audit evidence. Run audit-words.py first."""
import csv, gzip, hashlib, json, re, sys, unicodedata
from collections import Counter,defaultdict
from pathlib import Path

src, work=map(Path,sys.argv[1:3])
deps=work/'node_modules'
out=Path('audit')
def read(p):
    return json.loads(p.read_text())
def key(s):
    return ' '.join(unicodedata.normalize('NFKC',s).lower().split())
def fingerprint(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
fields='철자 발음 읽기 뜻 예문 번역 난이도 중복 재배포라이선스'.split()
unknown='미검수'
na='해당없음'
sources={}
meta={}
levels=defaultdict(set)
pairs=defaultdict(set)
def traverse(node):
    if node.get('type')=='vocabularyItem':
        levels['ja',key(node['word'])].add(node['category'].upper())
    for child in node.get('children',[]):traverse(child)
traverse(read(deps/'@polyglot-bundles/ja-jlpt-syllabi/src/generated/jlpt-syllabus.json'))
cefr=(deps/'cefr-analyzer/src/vocabulary/dict.ts').read_text()
for w in json.loads(cefr[cefr.index('['):cefr.rindex(']')+1]):
    if not w.get("cefr"):continue
    levels['en',key(w['word'])].add(w['cefr'].upper())
for p in (deps/'jlpt/src').glob('n*.json'):
    for x in read(p):levels['kanji',x['kanji']].add(p.stem.upper())
for p in (deps/'@polyglot-bundles/ko-word-lists/src/json').rglob('*.json'):
    for x in read(p).get('words',[]):
        if not isinstance(x.get("translation"),str) or not x.get("word"):continue
        for english in re.split('[,;/]',x['translation']):
            if english.strip():pairs[key(english).removeprefix('to ')].add(key(x['word']))
legacy=set()
for p in Path('src/decks/data').glob('*.txt'):
    for line in p.read_text().splitlines():legacy.add((p.stem[:2],key(line.split('|')[0])))
for p in sorted(src.glob('*.json')):
    if p.stem.endswith('_data'):continue
    sources[p.name]=fingerprint(p)
    for x in read(p):
        lang='kanji' if 'char' in x else x['lang']
        ident=x.get('id',x.get('unicode'))
        assert (lang,ident) not in meta
        meta[lang,ident]=(p.name,x)
assert len(meta)==47566
with (work/'audit.csv').open(encoding='utf-8-sig') as f: rows=list(csv.reader(f))[1:]
assert len(rows)==len(meta)
def language(row):
    return row[1][:2] if row[1].startswith(('ja-','en-')) else 'kanji'
counts=Counter((language(row),key(row[2])) for row in rows)
examples=Counter(key(row[9]) for row in rows if row[9])
summary={f:Counter() for f in fields}
issues=Counter()
headers=['언어','ID','파일','앱일괄카드','원본행SHA256']+fields+['원본등급','비교등급','출처단서','점검사유','완료']
report=[headers]
detail=[headers[:4]+['표제어','앱읽기','앱뜻','영어풀이','원본예문','원본번역']+headers[5:]]
reviews=read(out/'reviews.json')
seen=set()
kanji_fix=read(Path("../audit/private/word-fixes.json"))["kanji"]
for row in rows:
    label,ident,t,r,m,g,card,match,flags,e,ko=row
    lang=language(row)
    name,x=meta[lang,ident]
    assert t==(x.get('term') or x['char']).strip() and (lang,ident) not in seen
    seen.add((lang,ident))
    digest=hashlib.sha256(json.dumps([x,t,r,m,g,label],sort_keys=True,ensure_ascii=False).encode()).hexdigest()
    reasons=flags.split(' / ') if flags else []
    k=key(t)
    level=x.get('level') or ('N'+str(x['jlpt']) if x.get('jlpt') else '')
    refs=sorted(levels[lang,k])
    if refs and level and not any(level in z.split('-') for z in refs):reasons.append('등급 차이')
    if examples[key(e)]>1:reasons.append('예문 반복')
    if counts[lang,k]>1:reasons.append('표제어 중복')
    if (lang,k) in legacy:reasons.append('기존 카드 겹침')
    if match!='일치':reasons.append('사전 '+match)
    if lang=='en':english=[k]
    else:english=[key(v).removeprefix('to ') for v in re.split('[,;]',g)] if g else []
    if any(key(s) in pairs.get(v,()) for v in english for s in re.split('[,/·]',m)):
        reasons.append('한영 일부 뜻 일치')
    if not r:reasons.append('발음 자료 없음')
    if e and ko and not re.search('[가-힣]',ko):reasons.append('번역 언어 확인')
    if not e and lang!='kanji':reasons.append('예문 미제공')
    if not level:reasons.append('등급 미제공')
    if lang=='ja' and re.fullmatch('ja_n[1-5].json',name) and name[3:5].upper()!=level:reasons.append('파일 등급 불일치')
    origin=x.get('source') or x.get('exampleSource') or '세부 출처 미확인'
    if lang=='kanji':origin+=' / 보완 KANJIDIC2' if t in kanji_fix else ''
    status=[
      '표제어 등재' if match!='미등재' else unknown,
      ('음소 대조 일치' if match=='일치' else unknown) if lang=='en' else na,
      ('읽기 대조 일치' if match=='일치' else unknown) if lang!='en' else na,
      unknown,
      na if lang=='kanji' else unknown,
      na if lang=='kanji' else unknown,
      '비공식 목록 일치' if refs==[level] else unknown,
      '중복' if counts[lang,k]>1 else '고유',
      unknown]
    review=reviews.get(lang+':'+ident)
    if review and review['hash']==digest:
        for field,verdict in review['fields'].items():
            status[fields.index(field)]=verdict
    elif review:reasons.append('변경 후 재검수 필요')
    for f,v in zip(fields,status,strict=True):summary[f][v]+=1
    issues.update(reasons)
    done=all(v in ('검토 완료',na,'고유') for v in status)
    record=[lang,ident,name,card,digest]+status+[level,'/'.join(refs),origin,' / '.join(reasons),'완료' if done else '미완료']
    report.append(record)
    detail.append(record[:4]+[t,r,m,g,e,ko]+record[5:])
def safe(s):
    return "'"+s if s.startswith(('=','+','-','@','\t','\r')) else s
def save(path,records):
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        csv.writer(f).writerows([safe(s) for s in row] for row in records)
save(work/'review.csv',detail)
save(work/'checkpoint.csv',report)
(out/'checkpoint.csv.gz').write_bytes(gzip.compress((work/'checkpoint.csv').read_bytes(),mtime=0))
result=dict(rows=len(rows),complete=sum(r[-1]=='완료' for r in report[1:]),release='HOLD',fields=summary,flags=issues,input_sha256=sources,checkpoint_sha256=fingerprint(out/'checkpoint.csv.gz'))
(out/'progress.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(summary,issues)
