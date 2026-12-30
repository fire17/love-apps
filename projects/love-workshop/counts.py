"""Measure work, without using elapsed time or skipping failures."""
import contextlib,io,collections,json,runpy
from pathlib import Path
with contextlib.redirect_stdout(io.StringIO()):
    m=runpy.run_path('generated.py')
data=m['data']
c=collections.Counter()
def closure(plan):
    table={p['path']:p for p in plan['parts']}
    keys=set()
    def visit(k):
        if k in keys:return
        keys.add(k)
        for a in table[k]['inputs']:visit(a)
    visit(plan['output'])
    return {k for k in keys if table[k]['kind'] not in ('input','mock')}
for d,report in zip(data,m['wasm']):
    plan=d['plan'];needed=closure(plan);n=len(needed)
    base={p['path']:p['value'] for p in plan['parts'] if p['kind']=='input'}
    last=None
    for i,(w,r) in enumerate(zip([dict(facts=[])]+d['worlds'],report['cases'])):
        now={**base,**{f['path']:f['value'] for f in w['facts']}}
        group='initial' if last is None else ('same' if last==now else 'changed')
        if last is None:assert n==r['computed']
        if group=='same':assert r['computed']==0
        assert 0<=r['computed']<=n
        for k in [group,'all']:
            c[k+' cases']+=1
            c[k+' fresh formulas']+=n
            c[k+' incremental formulas']+=r['computed']
        last=now
print(json.dumps(dict(corpus='generated.py, seed 431989, all states including failed expectations',metrics=c),indent=2))
