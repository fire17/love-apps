"""Cross-check direct native bindings for two equivalent toolchains, plus Wasm."""
import ctypes as C, json, sys, subprocess, random
from pathlib import Path
I=C.c_int32
P=C.POINTER(I)
N=C.c_size_t
A=I*21
def lib(which):
    a=C.CDLL(str(Path('bin',which,'canvas.dylib').resolve()))
    for name in ('input','motion','contact','valid','react','install'):
        f=getattr(a,'love_'+name)
        f.restype=C.c_uint32
        f.argtypes=[P,N]+([I,I,I] if name=='react' else [P,N,P,N] if name=='install' else [])
    return a
def run(a,w):
    r=w['rules']
    s=A(w['kind'],0,1810,0,4360,1200,-1,37,0,0,-1,1800,*r[:4],0,-100,*r[4:])
    for j in range(720):
        s[10]=-1 if j<180 else (j*17)%3601
        assert a.love_input(s,21) and a.love_motion(s,21)
        r=a.love_contact(s,21)
        if r>1 and w['hook'][0]:a.love_react(s,21,*w['hook'])
        assert r and a.love_valid(s,21)
    t=A(*s)
    old=list(t)
    for n in [0,1,12,20]:
        assert not a.love_install(t,21,s,n,A(),21) and list(t)==old
    return old

rng=random.Random(2027)
worlds=json.loads(Path('worlds.json').read_text())
for j in range(96):
    w=worlds[j%3].copy()
    w['rules']=[rng.randint(a,b) for a,b in [(1,65),(0,98),(20,100),(100,600),(0,2),(0,1),(1,10)]]
    dest=rng.choice([14,15,20])
    w['hook']=[rng.choice([0,2,3]),dest,{14:67,15:420,20:9}[dest]]
    worlds.append(w)
js="""const {check}=require('./engine.js'),fs=require('fs')
const mod=new WebAssembly.Module(fs.readFileSync('bin/'+process.argv[1]+'/canvas.wasm'))
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(w=>check(w,mod))))"""
out=[]
for name in ['stock','fork']:
    a=lib(name)
    out.append([run(a,w) for w in worlds])
    out.append(json.loads(subprocess.check_output(['node','-e',js,name],input=json.dumps(worlds).encode())))
assert out[0]==out[1]==out[2]==out[3]
print('PASS',len(worlds),'worlds x 720 ticks. Final 21-word states matched across Blood and Love, native and Wasm. Native rejected all truncated candidates.')
