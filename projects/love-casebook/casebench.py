"""Paired replay of the four complete recordings through the native library ABI.
Run on Apple arm64 from the kit. The raw data includes warmups."""
from oracle import ptr,array
from pathlib import Path
import hashlib,ctypes as ct,time,json,platform,statistics

paths=sorted(Path('cases').glob('*.love.json'))
def digest(b):return hashlib.sha256(b).hexdigest()
def load(name):
    f=Path('bin',name,'canvas.dylib').resolve()
    lib=ct.CDLL(str(f))
    fn=lib.love_rehearse;fn.argtypes=[ct.POINTER(ct.c_int32),ct.c_size_t]*5;fn.restype=ct.c_uint32
    jobs=[]
    for p in paths:
        c=json.loads(p.read_text())
        n=len(c['actions'])+1
        seed=array(c['seed'])
        tape=array([a for op in c['actions'] for a in ([-2]+op if type(op)==list else [op])])
        tests=array(sum(c['checks'],[]))
        for alt in [False,True]:
            draft=array([c['from']]+c['profile'] if alt else [])
            out=(ct.c_int32*(n*28))()
            args=ptr(seed)+ptr(tape)+ptr(draft)+ptr(tests)+ptr(out)
            assert fn(*args)==n
            jobs.append((args,digest(bytes(out))))
    def batch():
        count=0
        start=time.perf_counter_ns()
        for _ in range(100):
            for args,_ in jobs:count+=fn(*args)
        elapsed=time.perf_counter_ns()-start
        assert count==100*sum(len(args[-2])//28 for args,_ in jobs)
        assert all(digest(bytes(args[-2]))==h for args,h in jobs)
        return elapsed/(100*len(jobs))
    return batch,digest(f.read_bytes()),[h for _,h in jobs]

def main():
    modes=['stock','fork']
    variants={k:load(k) for k in modes}
    assert variants['stock'][2]==variants['fork'][2]
    trials=[]
    for i in range(30):
        sequence=modes if i%2==0 else modes[::-1]
        trials.append(dict(warmup=i<6,order=sequence,ns_per_trace={k:variants[k][0]() for k in sequence}))
    medians={k:statistics.median(t['ns_per_trace'][k] for t in trials[6:]) for k in modes}
    report=dict(machine=platform.machine(),macOS=platform.mac_ver()[0],python=platform.python_version(),medians=medians,artifacts={k:v[1] for k,v in variants.items()},inputs={p.name:digest(p.read_bytes()) for p in paths},output=variants['stock'][2],trials=trials)
    Path('replay-results.json').write_text(json.dumps(report,indent=2))
    print(medians)
if __name__=='__main__':main()
