"""Independent example generator and outcome oracle. No third-party packages."""
from pathlib import Path
import ctypes as C, random, json, sys, subprocess, hashlib
r=random.Random(90271)
def sample(number):
    table={};ancestors={};parts=[]
    for j in range(r.randrange(4,49)):
        name='state.'+str(j)
        kind='input' if j<2 else r.choice(['input','mock','first','last','visible','first','last'])
        value='';edges=[]
        if kind in ['input','mock']:
            value=r.choice(['','allow','deny','Mira','Noor','🌿','לשנות','é','é\n👩‍💻','𠜎'])
            result=value
            touched=set()
        else:
            edges=r.choices(list(table),k=2 if kind=='visible' else r.randrange(1,7))
            values=[table[k] for k in edges]
            touched=set.union({name},*(ancestors[k] for k in edges))
            if kind=='visible': result=values[1] if values[0]=='allow' else ''
            else:
                opts=list(filter(bool,values))
                result=(opts[0] if kind=='first' else opts[-1]) if opts else ''
        ancestors[name]=touched
        table[name]=result
        parts.append(dict(path=name,kind=kind,inputs=edges,value=value))
    r.shuffle(parts)
    key=r.choice(list(table))
    expected=table[key] if number%3 else 'intentional mismatch'
    return [dict(name='case-'+str(number),parts=parts,output=key,expected=expected),table[key],len(ancestors[key])]
enc=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
fixtures=[sample(n) for n in range(384)]
lib=C.CDLL(str(Path('bin/love-lab.dylib').resolve()))
fn=lib.love_plan;fn.argtypes=[C.c_char_p,C.c_size_t,C.c_void_p,C.c_size_t];fn.restype=C.c_uint32
out=C.create_string_buffer(1048576)
wasm=json.loads(subprocess.check_output(['node','worlds.cjs'], input=enc([f[0] for f in fixtures])))
digest=hashlib.sha256()
for j,(p,answer,count) in enumerate(fixtures):
    blob=enc(p);digest.update(blob)
    n=fn(blob,len(blob),out,len(out));assert n>0
    v=json.loads(out.raw[:n]);assert v==wasm[j],j
    assert v['result']==answer and v['passes']==(p['expected']==answer) and v['computed']==count,(j,p['output'],answer,count,v)
    assert v['mocks']==[a['path'] for a in p['parts'] if a['kind']=='mock']
    assert {a['path']:a['inputs'] for a in p['parts']}=={a['path']:a['inputs'] for a in v['graph']}
print(json.dumps({'seed':90271,'plans':len(wasm),'parts':sum(len(f[0]['parts']) for f in fixtures),'input_digest':digest.hexdigest(),'native_wasm_agree':True,'oracle_checks':['value','verdict','execution count','mock inventory','wiring']},indent=2))
