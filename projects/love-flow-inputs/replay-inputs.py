"""Independently check the browser capture against both multi-process builds."""
from pathlib import Path
import os, subprocess, json, hashlib
os.chdir(Path(__file__).resolve().parent)
data=json.loads(Path('print-session.json').read_text())
def example(id):return Path('examples',id+'.love').read_text()
assert data['initial']==example('print')
assert len(data['actions'])==4
release=data['actions'][2]
assert release['source']==example('print-v2')
assert release['review']=={'count':2,'differences':0,'first':None,'accepted':False}
jobs=[(6,3),(5,2),None,(4,1)]
last=None
for build in ['fork','stock']:
    env={**os.environ,'LOVE_TARGET':build}
    payload=subprocess.check_output(['node','processes.cjs','print-session.json'],env=env)
    Path('logs',build+'-process.json').write_bytes(payload)
    replay=json.loads(payload)
    assert len(set(replay.pop('pids').values()))==4
    assert len(replay['checks'])==4 and all(t['pass'] for t in replay['checks'])
    state=0
    for n,(job,entry) in enumerate(zip(jobs,replay['actions'],strict=True)):
        if job is None:
            assert state==28 and entry['states']==[{'name':'xo.printed','value':state}]
            assert len(entry['checks'])==4 and all(t['pass'] for t in entry['checks'])
            continue
        pages,sets=job
        assert entry['event']=={'name':'job','value':{'pages':pages,'sets':sets}}
        amount=pages*sets
        state+=amount
        assert [t['service'] for t in entry['trace']]==['estimate','feed','flag','board']
        assert [t['parent'] for t in entry['trace']]==[-1,0,0,1]
        msg={'pages':pages,'total':amount}
        if n>2:msg['sheets']=amount
        for r in entry['trace'][1:3]:
            assert r['event']=={'name':'ticket','value':msg}
        assert entry['states']==[{'name':'xo.printed','value':state}]
        assert entry['outputs']==[{'name':'counter','value':state}]
    assert replay['states']==data['final']==[{'name':'xo.printed','value':32}]
    if last:assert last==replay
    last=replay
    print('PASS',build,hashlib.sha256(Path('bin',build,'flow.wasm').read_bytes()).hexdigest(),'four process roles, input and ticket fields, causal order, state 18, 28, 28, 32')
print('PASS full results match excluding PIDs')
