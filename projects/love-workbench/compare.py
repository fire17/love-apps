"""Compare complete sessions, rendered HTML and emitted source between native Love and WebAssembly."""
import ctypes as C,json,hashlib,random,subprocess
from pathlib import Path
lib=C.CDLL(str(Path('bin/desk.dylib').resolve()))
buf=C.create_string_buffer(2<<20)
requests=[];responses=[]
def run(s, op='start', arg='',method='love_workbench'):
    session={**s,'op':op,'arg':arg} if method=='love_workbench' else s
    fn=getattr(lib,method);fn.argtypes=[C.c_char_p,C.c_size_t,C.c_void_p,C.c_size_t];fn.restype=C.c_uint32
    data=json.dumps(session,ensure_ascii=False).encode()
    size=fn(data,len(data),buf,len(buf))
    assert size>0
    reply=json.loads(buf.raw[:size])
    assert 'error' not in reply,reply
    requests.append([method,session]);responses.append(json.loads(buf.raw[:size]))
    return reply
def begin(d):
    return run(dict(design=d,draft='',focus='',world='',selected=[],mode='Hybrid'))['state']
gallery=json.load(open('books.json'))
for book in gallery:
 for rev in book['revisions']:
    s=begin(rev['design'])
    for w in s['design']['worlds']:
        r=run(s,'world',w['name'])
        assert r['state']['world']==w['name']
    for p in s['design']['plan']['parts']:
        run(s,'focus',p['path'])
    review=run(s,'inspect')
    v=begin(review['design'])
    assert not v['selected'] and len(v['design']['worlds'])==7
    r=run(v,'flip')
    assert '6 failed' in r['html']
    proposal=run(s,'suggest')
    after=run(proposal['state'],'apply')
    assert after['state']['design']['worlds']==s['design']['worlds']
    assert after['state']['design']['vision']==s['design']['vision']
for i in range(8):
    s=begin(gallery[0]['revisions'][0]['design'])
    s['selected']=[v for j,v in enumerate(s['selected']) if i & (1 << j)]
    v=run(s,'remove','1')
    result=run(v['state'],'apply')
    assert result['applied']==(i==7)
    if i!=7:assert result['state']['design']==s['design']
for txt in ['Mira','שלום','🤍','</textarea><script>','"quoted"','\\slash','first\nsecond','\t','']:
    d=run(dict(name='Original',vision='Keep user values intact',path='input.name',initial=txt,expected=txt,example='Blank',alternate='',outcome=''),method='love_origin')
    s=begin(d)
    assert not s['selected']
    assert '</textarea><script>' not in run(s,'mode','Code')['html']
rng=random.Random(1701)
for i in range(75):
    d=gallery[rng.randrange(len(gallery))]['revisions'][0]['design']
    s=begin(d)
    orig=s['design']
    for j in range(4):
        op,arg=rng.choice([('all',''),('none',''),('failures',''),('suggest',''),('type','bad'),('reset',''),('flip',''),('remove','0'),('mode','Code'),('apply','')])
        r=run(s,op,arg)
        assert orig['worlds']==r['state']['design']['worlds']
        if not r['applied']:assert s['design']==r['state']['design']
        s=r['state']
raw=json.dumps(requests,ensure_ascii=False).encode()
actual=[json.loads(line) for line in subprocess.check_output(['node','bridge.cjs'],input=raw).decode().splitlines()]
assert len(actual)==len(responses)
for i,(a,b) in enumerate(zip(actual,responses)):
 if a!=b:
    print(i,requests[i][0],str(requests[i][1])[:140])
    for k in a:
        if a[k]==b[k]:continue
        x=str(a[k]);y=str(b[k]);j=next((j for j in range(min(len(x),len(y))) if x[j]!=y[j]),0)
        print(k,x[max(0,j-38):j+70],y[max(0,j-38):j+70])
    raise AssertionError(i)
print('PASS',len(actual),'identical native arm64 and WebAssembly responses')
print('Corpus SHA-256',hashlib.sha256(raw).hexdigest())
print('Covered edited states, inspections, bad syntax, eight repair scopes, input escaping, 75 seeded interaction sequences.')

