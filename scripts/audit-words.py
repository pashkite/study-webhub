"""Run from repository root with jamdict-data==1.5 and cmudict==1.1.3."""
from collections import defaultdict, Counter
from pathlib import Path
from importlib.util import find_spec
import csv, json, re, sqlite3, sys, unicodedata

lib = Path('../audit/private/library')
src = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
def read(p):
    return json.loads(p.read_text())
def norm(s):
    return unicodedata.normalize('NFKC',s).strip().lower()
def hira(s):
    return ''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in norm(s))
def package(name):
    return Path(find_spec(name).origin).parent
db=sqlite3.connect(f"file:{package('jamdict_data')}/jamdict.db?mode=ro",uri=True)
jp=defaultdict(set)
for term,kana in db.execute('select k.text,r.text from Kanji k join Kana r using(idseq)'):
    jp[norm(term)].add(hira(kana))
for (kana,) in db.execute('select text from Kana'):
    jp[norm(kana)].add(hira(kana))
strokes=dict(db.execute('select literal,stroke_count from character'))
sounds=defaultdict(list)
for char,value in db.execute("""select literal,value from character c join rm_group g on c.id=g.cid join reading r on r.gid=g.id where r_type in ('ja_on','ja_kun') order by r_type desc,r.rowid"""):
    sounds[char].append(hira(value))
phones=dict(zip('AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(),'ɑ æ ʌ ɔ aʊ aɪ b tʃ d ð ɛ ɝ eɪ f ɡ h ɪ i dʒ k ɫ m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ u v w j z ʒ'.split(),strict=True))
cmu=defaultdict(set)
for line in (package('cmudict')/'data/cmudict.dict').read_text().splitlines():
    term,*parts=line.split('#')[0].split()
    cmu[term.split('(')[0]].add(''.join({'AH0':'ə','ER0':'ɚ'}.get(p,phones[p.rstrip('012')]) for p in parts))
def ipa(s):
    return re.sub("[/ˈˌː. ']",'',s).translate(str.maketrans('grl','ɡɹɫ'))
decks={}
for p in lib.glob('*.txt'):
    for line in p.read_text().splitlines():
        t,r,m,e=line.split('|')
        decks[p.name[:2],norm(t)]=(r,m,e)
total=Counter()
fixes={}
with (out/'audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f)
    writer.writerow(['분류','원본ID','표제어','앱 읽기','앱 뜻','영어 풀이','일괄 카드','읽기 대조','점검 사유','원문 예문','원문 해석'])
    for lang in ['kanji','ja','en']:
        rows=read(lib/f'lookup-{lang}.json')
        files=[src/'ja_kanji_dict.json'] if lang=='kanji' else [p for p in src.glob(lang+'_*.json') if 'kanji' not in p.name]
        raw=[a for p in files for a in read(p)]
        byterm={a.get('char') or a.get('term'):a for a in raw}
        assert len(raw)==len(rows)==len(byterm)
        translations=Counter(r[2] for r in rows)
        for t,r,m,g,label in rows:
            x=byterm[t]
            flags=[]
            card=decks.get((lang,norm(t)))
            if card:
                assert card[:2]==(r,m)
                assert card[2]==x['example'].strip()+' ('+x['exampleKo'].strip()+')'
            if not r:flags.append('읽기 누락')
            if not m or '미확인' in m:flags.append('뜻 누락')
            if m and translations[m]>=5:flags.append('동일 번역 반복')
            if lang=='kanji':
                known=set(sounds[t])
                status='일치' if known and set(map(hira,r.split(' · ')))==known else '차이' if known else '미등재'
                if label!=str(strokes.get(t))+'획': flags.append('획수 차이')
                if x['unicode'].lower()!=format(ord(t),'05x'):flags.append('코드 차이')
                if not r and known:fixes[t]=sounds[t]
            if lang=='ja':
                allowed=jp[norm(t)]
                status='일치' if hira(r) in allowed else '차이' if allowed else '미등재'
                if status=='차이' and r.endswith('する') and hira(r[:-2]) in allowed:flags.append('する 초과')
            if lang=='en':
                allowed=cmu[norm(t)]
                status='일치' if ipa(r) in allowed else '차이' if allowed else '미등재'
            e=x.get('example') or ''
            ko=x.get('exampleKo') or ''
            if e:
                if '[영문 대역]' in ko:flags.append('영문 대역')
                if re.search('핵심어|표현을 사용합니다|단어를 자주|격식체 및 시험|관련 세부 사항',ko):flags.append('정형 예문')
                if norm(t) not in norm(e):flags.append('예문 표제어 확인')
                if not re.search('[가-힣]',ko):flags.append('한국어 해석 없음')
            if 'をつかいます。' in (x.get('exampleReading') or ''):flags.append('상투 읽기')
            total[lang,status]+=1
            total.update(flags)
            writer.writerow([label,x.get('id',x.get('unicode')),t,r,m,g,bool(card),status,' / '.join(flags),e,ko])
print(total)
print('kanji missing with reference',len(fixes))
