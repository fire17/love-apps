"""Reproduce a promotion with two separately compiled engines. No timing claims."""
from pathlib import Path
import json, os, subprocess, hashlib
here=Path(__file__).resolve().parent
os.chdir(here)
def read(name):return Path("examples/"+name+".love").read_text()
def stimulus(q):return {"event":{"name":"crates","value":q}}
before=[4,9,4]
after=[4,12,1]
expected=sum(q for q in before+after if 6*q<=50)
tr={"format":"love.trace/1","initial":read("freight"),
    "actions":[*map(stimulus,before),{"source":read("freight-next")},*map(stimulus,after)],
    "final":[{"name":"xo.loaded","value":expected}]}
Path('freight.json').write_text(json.dumps(tr,indent=2)+'\n')
baseline=None
for flavor in ['fork','stock']:
    raw=subprocess.check_output(['node','processes.cjs','freight.json'],env={**os.environ,'LOVE_TARGET':flavor})
    got=json.loads(raw)
    Path('logs',flavor+'-replay.json').write_bytes(raw)
    pids=got.pop('pids')
    assert len(set(pids.values()))==len(pids)==5
    assert all(t['pass'] for t in got['checks'])
    total=0
    for i,(item,action) in enumerate(zip(tr['actions'],got['actions'],strict=True)):
        if 'source' in item:
            assert len(action['checks'])==6 and all(x['pass'] for x in action['checks'])
            assert action['states']==[{"name":"xo.loaded","value":total}]
            continue
        qty=item['event']['value']
        weight=6*qty
        load={'count':qty,'kg':weight}
        if i>len(before):load['cost']=qty*3
        effects=action['trace'][0]['effects']
        assert len(effects)==1 and effects[0]['value']==load
        readers=[t for t in action['trace'] if t['depth']==2]
        assert {r['service'] for r in readers}==({'route','alert','quote'} if i>len(before) else {'route','alert'})
        assert all(r['parent']==0 and r['event']=={'name':'load','value':load} for r in readers)
        result={}
        if weight<=50:
            total+=qty
            result['xo.loaded']=total
            result['shown']=weight+qty
        else:
            result['overload']=weight-50
        if i>len(before):result['quoteTotal']=qty*3
        assert len(action['outputs'])==len(result)
        assert {x['name']:x['value'] for x in action['outputs']}==result
        assert action['states']==[{"name":"xo.loaded","value":total}]
    assert got['states']==tr['final']
    if baseline is None:baseline=got
    else:assert got==baseline
    print('PASS',flavor,hashlib.sha256(Path('bin',flavor,'flow.wasm').read_bytes()).hexdigest(),len(pids),'processes. Total',total)
print('PASS independent state, consumer and terminal event checks. Full replays match after excluding PIDs.')
