"""One fixed, matched workload. Complete replay includes JSON decode, simulation, checks and JSON encode."""
import hashlib,ctypes as C,sys,os,json,random,statistics,platform,struct,subprocess,time,csv
from pathlib import Path
read=lambda f:json.loads(Path(f).read_text())
def digest(b):return hashlib.sha256(b).hexdigest()
def native_text(path):
 b=path.read_bytes();assert struct.unpack_from('<I',b)[0]==0xfeedfacf
 n=struct.unpack_from('<I',b,16)[0];offset=32
 for _ in range(n):
  cmd,length=struct.unpack_from('<II',b,offset)
  if cmd==25:
   nsects=struct.unpack_from('<I',b,offset+64)[0]
   for i in range(nsects):
    name,seg,addr,size,at=struct.unpack_from('<16s16sQQI',b,offset+72+i*80)
    if seg.rstrip(b'\0')==b'__TEXT' and name.rstrip(b'\0')==b'__text':
     assert len(b[at:at+size])==size and size>0
     return digest(b[at:at+size])
  offset+=length
 raise RuntimeError('No native section')
def encode(d):return json.dumps(d,ensure_ascii=False,separators=(',',':')).encode()
cases=read('privacy.json')
calls=[('love_timeline',dict(design=r['design'],timeline=cases['timeline'])) for r in cases['revisions']]
calls.extend(('love_stations',read(n+'.commands.json')) for n in ['session','recovery','unseen'])
for name in ['stock','fork']:
 lib=Path('bin',name,'lab.dylib')
 print(name,'native',digest(lib.read_bytes()),'code section',native_text(lib))
 print(name,'WASM',digest(lib.with_suffix('.wasm').read_bytes()))
class Runner:
 def __init__(self,name):
  self.lib=C.CDLL(str(Path('bin',name,'lab.dylib').resolve()))
  self.buf=C.create_string_buffer(1<<20)
  self.work=[]
  for method,case in calls:
   f=getattr(self.lib,method);f.argtypes=[C.c_char_p,C.c_size_t,C.c_void_p,C.c_size_t];f.restype=C.c_uint32
   data=encode(case);self.work.append((f,data,len(data),self.buf,len(self.buf)))
 def one(self):
  results=[]
  for f,p,n,q,cap in self.work:
   k=f(p,n,q,cap);assert 0<k<=cap
   results.append(C.string_at(q,k))
  return results
stock=Runner('stock');fork=Runner('fork')
assert C.cast(stock.lib.love_timeline,C.c_void_p).value!=C.cast(fork.lib.love_timeline,C.c_void_p).value
expected=stock.one()
assert expected==fork.one()
answers=[json.loads(x) for x in expected]
assert [r['ready'] for r in answers[:4]]==[True,False,True,True]
assert [r[-1]['generation'] for r in answers[4:]]==[3,3,3]
for name in ['stock','fork']:
 program=Path('bridge.cjs').read_text().replace("read('lab')","read('"+name+"/lab')")
 result=subprocess.check_output(['node','-e',program],input=encode(calls))
 assert [json.loads(x) for x in result.splitlines()]==answers
print('4 releases + 3 command logs, native and WASM agree. Workload SHA-256',digest(encode(calls)))
print('Data SHA-256',digest(b''.join(expected)))
if '--verify' in sys.argv:sys.exit(0)
print('Host',platform.machine(),platform.mac_ver()[0],'starting load',os.getloadavg())
pairs=['stock','fork']*10
random.Random(70991).shuffle(pairs)
for _ in range(2):
 for runner in [stock,fork]:assert runner.one()==expected
rows=[]
for i,first in enumerate(pairs,1):
 row={'pair':i,'first':first}
 order=[('stock',stock),('fork',fork)]
 if first=='fork':order.reverse()
 for name,r in order:
  before=time.perf_counter_ns()
  measurements=[r.one() for _ in range(3)]
  elapsed=time.perf_counter_ns()-before
  assert all(item==expected for item in measurements)
  row[name+'_ns']=elapsed
 rows.append(row)
with open('logs/pairs.csv','w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=rows[0].keys());w.writeheader();w.writerows(rows)
ratios=[r['fork_ns']/r['stock_ns'] for r in rows]
print('20 balanced pairs, 3 complete passes each. No exclusions. End load',os.getloadavg())
print('Median milliseconds per pass',*(name+' '+str(round(statistics.median(r[name+'_ns'] for r in rows)/3e6,3)) for name in ['stock','fork']))
print('Paired Love / stock duration ratio median',round(statistics.median(ratios),4),'quartiles',[round(x,4) for x in statistics.quantiles(ratios,n=4)],'range',min(ratios),max(ratios))

