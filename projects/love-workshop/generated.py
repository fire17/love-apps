"""Seeded differential check for the multi-World ABI and its pure truth rules."""
import ctypes as C,json,random,subprocess,hashlib
from pathlib import Path
from collections import Counter
generator=random.Random(431989)
constructs=Counter()
D=Path("logs")
def encode(value):
    return json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()
def replay(d,scenario):
    values={f['path']:f['value'] for f in scenario['facts']}
    parts={p['path']:p for p in d['parts']}
    def get(path):
        if path in values:return values[path]
        p=parts[path];args=list(map(get,p['inputs']))
        k=p['kind']
        def tf(test):return 'true' if test else 'false'
        if k in ('input','mock'):ret=p['value']
        elif k=='same':ret=tf(args[0]==args[1])
        elif k=='choose':ret=args[1] if args[0]=='true' else args[2]
        elif k=='visible':ret=args[1] if args[0]=='allow' else ''
        elif k=='all':ret=tf(all(a=='true' for a in args))
        elif k=='any':ret=tf(any(a=='true' for a in args))
        elif k=='present':ret=tf(bool(args[0]))
        else:ret=next(filter(bool,args if k=='first' else reversed(args)),'')
        values[path]=ret
        return ret
    return get(d['output'])
def one(n):
    r=generator
    def random_value():return r.choice(['','true','false','allow','deny','A','0','Noor','שלום','🚀',''])
    parts=[];inputs=[];mocks=[]
    sizes={'choose':3,'visible':2,'all':4,'any':3,'same':2,'present':1,'first':3,'last':3}
    for i in range(r.randrange(9,55)):
        k=('mock' if i==2 and n%4==0 else 'input') if i<6 else r.choice(list(sizes))
        deps=r.choices([p['path'] for p in parts],k=sizes[k]) if k in sizes else []
        key='data.'+str(i)
        if k=='input':inputs.append(key)
        if k=='mock':mocks.append(key)
        parts.append(dict(path=key,inputs=deps,kind=k,value='' if deps else random_value()))
        constructs[k]+=1
    out=parts[-1]['path']
    r.shuffle(parts)
    plan=dict(name=str(n),parts=parts,output=out,expected='')
    plan['expected']=replay(plan,dict(facts=[]))
    worlds=[]
    for i in range(14):
        w=dict(name='trial '+str(i),facts=[dict(path=f,value=random_value()) for f in r.sample(inputs,k=r.randint(0,len(inputs)))])
        w['expected']=replay(plan,w) if i!=7 or n%3 else 'incorrect'
        worlds.append(w)
    worlds.extend([dict(name='restore',facts=[],expected=plan['expected']),dict(name='repeat',facts=[],expected=plan['expected'])])
    return dict(vision='Compare all scenarios to a fresh evaluation',plan=plan,worlds=worlds)
data=[one(i) for i in range(192)]
js=Path('wasm.js').read_text()+"""
const fs=require('node:fs')
connect(fs.readFileSync('bin/love-lab.wasm'))
process.stdout.write(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(suite)))
"""
wasm=json.loads(subprocess.check_output(['node','-e',js],input=encode(data)))
lib=C.CDLL(str(Path('bin/love-lab.dylib').resolve()))
fn=lib.love_suite;fn.argtypes=[C.c_char_p,C.c_size_t,C.c_void_p,C.c_size_t];fn.restype=C.c_uint32
buf=C.create_string_buffer(1<<20)
def run(d):
    raw=encode(d);n=fn(raw,len(raw),buf,len(buf))
    assert n>0
    return json.loads(buf.raw[:n])
total=0
for t,d in enumerate(data):
    got=run(d)
    assert got==wasm[t],t
    got2=run({**d,'worlds':d['worlds'][::-1]})
    assert got['ready']==got2['ready']
    x=d['plan']
    assert got['mocks']==[p['path'] for p in x['parts'] if p['kind']=='mock']
    assert len(got['cases'])==17
    for i,test in enumerate([dict(name='Base',facts=[],expected=x['expected']),*d['worlds']]):
        result=replay(x,test)
        case=got['cases'][i]
        assert case['name']==test['name'] and case['result']==result and case['passes']==(result==test['expected'])
        assert got2['cases'][-i if i else 0]['result']==result
        total+=1
    assert not got['cases'][-1]['computed']
    assert got['ready']==(not got['mocks'] and all(t['passes'] for t in got['cases']))
print(json.dumps(dict(seed=431989,designs=len(data),outcomes=total,bindings=constructs,inputs_sha256=hashlib.sha256(encode(data)).hexdigest(),native_wasm=True,independent_evaluator=True,reversed_order=True),indent=2))
