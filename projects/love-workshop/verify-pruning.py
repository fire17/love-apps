"""Each formula should run once exactly when its direct input vector differs."""
import ctypes as C,sys,hashlib,collections,json,random
from pathlib import Path
p=Path('generated.py').read_text()
p=p[:p.index('data=[one(')].replace("return get(d['output'])","get(d['output'])\n    return values").replace("plan['expected']=replay(plan,dict(facts=[]))","plan['expected']=replay(plan,dict(facts=[]))[out]").replace("replay(plan,w) if","replay(plan,w)[out] if")
exec(p)
def connect(path):
    lib=C.CDLL(str(Path(path).resolve()))
    fn=lib.love_suite
    fn.argtypes=[C.c_char_p,C.c_size_t,C.c_void_p,C.c_size_t]
    fn.restype=C.c_uint32
    buf=C.create_string_buffer(1<<20)
    def run(data):
        raw=encode(data);n=fn(raw,len(raw),buf,len(buf))
        assert n>0
        result=json.loads(buf.raw[:n]);assert 'error' not in result,result
        return result
    return run
a=connect('bin/baseline.dylib')
b=connect(sys.argv[1])
for seed,count in [(431989,192),(831553,384)]:
    generator=random.Random(seed)
    counters=collections.Counter()
    digest=hashlib.sha256()
    for i in range(count):
        data=one(i);digest.update(encode(data))
        baseline,candidate=a(data),b(data)
        assert baseline['mocks']==candidate['mocks'] and baseline['ready']==candidate['ready']
        plan=data['plan']
        keys={p['path']:p for p in plan['parts']}
        last=None
        for j,(w,before,after) in enumerate(zip([dict(facts=[])]+data['worlds'],baseline['cases'],candidate['cases'])):
            values=replay(plan,w)
            pairs={key:tuple(values[name] for name in keys[key]['inputs']) for key in values if keys[key]['inputs']}
            expected=sum(last is None or args!=last[k] for k,args in pairs.items())
            prior=before.pop('computed');actual=after.pop('computed')
            assert before==after and after['result']==values[plan['output']],(seed,i,j,after)
            assert expected==actual and actual<=prior,(seed,i,j,expected,actual,prior)
            counters.update(cases=1,prior=prior,candidate=actual,skipped=prior-actual,improved_cases=int(actual<prior))
            last=pairs
    print(json.dumps(dict(seed=seed,designs=count,sha256=digest.hexdigest(),**counters)))
