"""Independent arithmetic and delivery oracle plus paired native measurements."""
from pathlib import Path
import ctypes as C, json, subprocess, random, sys, os, platform, time, hashlib, statistics
def encode(x):return json.dumps(x,separators=(',',':')).encode()
def native(which):
    api=C.CDLL(str(Path('bin',which,'flow.dylib').resolve()))
    out=C.create_string_buffer(1048576)
    for f in [api.love_plan,api.love_deliver]:
        f.argtypes=[C.c_void_p,C.c_size_t,C.c_void_p,C.c_size_t]
        f.restype=C.c_uint32
    def call(body,plan=False):
        n=(api.love_plan if plan else api.love_deliver)(body,len(body),out,len(out))
        assert 0<n<=len(out)
        return out[:n]
    return call
plans=[p.read_text() for p in sorted(Path('examples').glob('*.love'))]
rng=random.Random(12973)
messages=[]
expected=[]
def term(x,kind,name,line):return dict(kind=kind,name=name,value=x,line=line)
for i in range(768):
    value=rng.randint(-600,600)
    baseline=rng.randint(-250,250)
    factor=rng.randint(-70,70)
    divisor=rng.randint(1,20)*rng.choice([-1,1])
    cutoff=rng.randint(-200,200)
    op=rng.choice(['%','/'])
    steps=[dict(line=6,kind='let',name='raw',terms=['x.total','+','value','*',str(factor)]),
           dict(line=7,kind='set',name='x.total',terms=['raw',op,str(divisor)]),
           dict(line=8,kind='when',name='',terms=['x.total','>=',str(cutoff)]),
           dict(line=9,kind='emit',name='out',terms=['x.total','-','value'])]
    service=dict(name='stage',process='A',trigger='go',mock=False,line=5,steps=steps)
    messages.append(dict(service=service,states=[dict(name='x.total',value=baseline)],event=dict(name='go',value=value)))
    raw=baseline+factor*value
    quot=int(raw/divisor)
    n=quot if op=='/' else raw-divisor*quot
    effects=[term(raw,'let','raw',6),term(n,'set' if baseline!=n else 'same','x.total',7),term(int(n>=cutoff),'when','',8)]
    if n>=cutoff:effects.append(term(n-value,'emit','out',9))
    expected.append(dict(effects=effects,stopped=n<cutoff))
script="""const {kernel}=require('./runtime'),fs=require('node:fs')
const call=kernel(fs.readFileSync('bin/'+process.argv[1]+'/flow.wasm'))
const [ps,ds]=JSON.parse(fs.readFileSync(0,'utf8'))
process.stdout.write(JSON.stringify([ps.map(s=>call('love_plan',s)),ds.map(q=>call('love_deliver',q))]))"""
bodies=[encode(q) for q in messages]
drivers={}
ref=None
for label in ['stock','fork']:
    ps,res=json.loads(subprocess.check_output(['node','-e',script,label],input=encode([plans,messages])))
    assert res==expected
    if ref is not None:assert ref==ps
    ref=ps
    if '--wasm' not in sys.argv:
        call=native(label)
        drivers[label]=call
        assert [json.loads(call(s.encode(),True)) for s in plans]==ps
        assert [json.loads(call(b)) for b in bodies]==expected
    print('PASS',label,len(plans),'plans,',len(messages),'independent receipts','WebAssembly' if '--wasm' in sys.argv else 'native and WebAssembly',flush=True)
if '--measure' not in sys.argv:sys.exit(0)
assert len(drivers)==2
results=dict(seed=12973,host=platform.platform(),load=os.getloadavg(),count=len(messages),pairs=[],
             native_hashes={label:hashlib.sha256(Path('bin',label,'flow.dylib').read_bytes()).hexdigest() for label in drivers})
for i in range(16):
    order=list(drivers)[::1 if i%2==0 else -1]
    ids=list(range(len(messages)));rng.shuffle(ids)
    inputs=[bodies[j] for j in ids]
    row=dict(order=order)
    for label in order:
        run=drivers[label]
        start=time.perf_counter_ns()
        answers=[run(b) for b in inputs]
        row[label]=time.perf_counter_ns()-start
        assert all(json.loads(v)==expected[j] for j,v in zip(ids,answers))
        del answers
    results['pairs'].append(row)
results['median_batch_us_per_receipt']={label:round(statistics.median(row[label] for row in results['pairs'])/1000/len(messages),3) for label in drivers}
print('16 pairs',results['median_batch_us_per_receipt'],'identical binary',len(set(results['native_hashes'].values()))==1)
Path('pairs.json').write_text(json.dumps(results,indent=2)+'\n')
