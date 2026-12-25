"""From repo root, after checkpoint.py. Private inputs live outside the app."""
import csv, hashlib, json, zipfile
from pathlib import Path
from collections import Counter

work = Path('../audit')
out = Path('audit')
progress = json.loads((out/'progress.json').read_text())
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

archive = work/'private/j.zip'
assert sha(archive) == '74edd55f6802bdec2d32c54b780746399fcfbac75881cb7f9c24725b79c5cca0'
with zipfile.ZipFile(archive) as z:
    jm = json.loads(z.read(z.namelist()[0]))
index = {w['id']:w for w in jm['words']}
def applies(items, value):
    return '*' in items or value in items

def compare(x):
    w = index.get(str(x['jmdictId']))
    if not w:
        return 'ID 미확인'
    t, r = x['term'], x['reading']
    if not any(k['text']==r and (t==r or
            (any(j['text']==t for j in w['kanji']) and applies(k['appliesToKanji'], t)))
            for k in w['kana']):
        return '표기·읽기 조합 미확인'
    for s in w['sense']:
        if applies(s['appliesToKanji'],t) and applies(s['appliesToKana'],r):
            if any(g['text']==x['meaningEn'] for g in s['gloss']):
                return '원본 표기·읽기·단일 영문 뜻 일치'
    return '원본 표기·읽기 일치, 영문 뜻 미확인'

def save(p, header, rows):
    with p.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(header)
        w.writerows(rows)

with (work/'review.csv').open(encoding='utf-8-sig') as f:
    rows=list(csv.DictReader(f))
cards=[r for r in rows if r['앱일괄카드']=='True']
assert len(rows)==47566 and len(cards)==1582
registry=[]
matches={}
for name,digest in progress['input_sha256'].items():
    p=Path('../words')/name
    assert sha(p)==digest
    data=json.loads(p.read_text())
    fields=sorted(set().union(*(x.keys() for x in data)))
    sources=Counter(x.get('source','미확인') + ' | 예문 ' + str(x.get('exampleSource','미확인')) for x in data)
    if name=='ja_dictionary_ext.json':
        matches={x['id']:compare(x) for x in data}
    code={'ja_dictionary_ext.json':'JM','ja_kanji_dict.json':'K','en_dictionary_ext.json':'EN'}.get(name,'U')
    registry.append([name,digest,len(data),sum(r['파일']==name for r in cards),code,
                     json.dumps(sources,ensure_ascii=False),' '.join(fields),'미검수','격리'])
save(out/'licenses.csv',['파일','SHA256','검색','신규카드','근거코드','원본 출처 표시','원본 필드','재배포','상태'],registry)
save(out/'jmdict.csv',['ID','비교 결과'],matches.items())
summary={'release':'HOLD','reference':dict(Counter(matches.values()))}
cursors=[]
for kind,group in [('lookup',rows),('cards',cards)]:
    summary[kind]={'rows':len(group),'released':0,**{k:dict(Counter(r[k] for r in group))
        for k in list(rows[0])[10:19]}}
    for name in sorted(set(r['파일'] for r in group)):
        left=[r for r in group if r['파일']==name and r['뜻']=='미검수']
        if left:
            cursors.append([kind,name,left[0]['ID'],len(left)])
    save(work/(kind+'.csv'),[*rows[0],'JMdict 원본 대조','빌드'],
         [[*r.values(),matches.get(r['ID'],'해당없음'),'제외'] for r in group])
save(out/'next.csv',['구분','파일','다음ID','뜻 미검수'],cursors)
(out/'groups.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
