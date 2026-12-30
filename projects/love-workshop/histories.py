"""Reference state machine for one-input, identity-equivalent releases."""
from live import request,compact
from pathlib import Path
import json,random,subprocess,tempfile,collections,select,hashlib
rng=random.Random(78043)
counts=collections.Counter()
tapes=[]
def design(seed,kind):
    return dict(vision='Always return the input',plan=dict(name='echo',expected=seed,output='out',parts=[
       dict(kind='input',path='value',value=seed,inputs=[]),
       dict(kind=kind,path='out',value='',inputs=['value'])
    ]),worlds=[dict(name='Empty',facts=[dict(path='value',value='')],expected='')])
def run(path):
    states={}
    commands=[];responses=[]
    for step in range(96):
        env=rng.choice(['staging','beta','lab'])
        s=states.setdefault(env,dict(value=None,gen=0,ticket=0,pinned=False,pending=None,rev=0,review=False,prev=False))
        op=rng.choice(['stage','stage','review','review','promote','promote','pin','unpin','put','put','read','rollback'])
        if not s['gen'] and step<20:op='stage' if s['pending'] is None else ('review' if not s['review'] else 'promote')
        arg=''
        ticket=s['gen'] if op=='rollback' else s['ticket']
        if rng.randrange(7)==0:ticket+=1
        ok=s['ticket']!=0
        value=rng.choice(['','abc','אור','東京','🌱',str(step)])
        if op=='stage':
            kind=rng.choice(['first','last','last','mock'])
            arg=compact(design(value,kind))
            ok=kind!='mock'
            if ok:s.update(ticket=s['ticket']+1,pending=value,review=False)
        if op=='review':
            arg=rng.choice(['developer','  ','person'])
            ok=s['pending'] is not None and ticket==s['ticket'] and bool(arg.strip())
            if ok:s['review']=True
        if op=='promote':
            ok=s['review'] and s['pending'] is not None and ticket==s['ticket'] and not s['pinned']
            if ok:
                if s['gen']==0:s['value']=s['pending']
                s.update(prev=s['gen']>0,gen=s['gen']+1,pending=None,review=False)
        if op in ('pin','unpin') and ok:s['pinned']=op=='pin'
        if op=='rollback':
            ok=s['prev'] and ticket==s['gen'] and not s['pinned']
            if ok:s.update(gen=s['gen']+1,prev=False,pending=None,review=False)
        if op=='put':
            key='out' if rng.randrange(5)==0 else 'value'
            arg=compact([dict(path=key,value=value)])
            ok=bool(s['gen']) and key=='value'
            if ok:s.update(value=value,rev=s['rev']+1)
        if op=='read':ok=bool(s['gen'])
        counts[op+' '+str(ok)]+=1
        c=dict(env=env,op=op,arg=arg,ticket=ticket)
        r=request(path,**c)
        assert (r['ok'],r['generation'],r['revision'],r['ticket'])==(ok,s['gen'],s['rev'],s['ticket']),(s,c,r)
        if ok and op in ('put','read'):assert r['answer']==s['value'],(s,c,r)
        commands.append(c);responses.append(r)
    tapes.append([commands,responses])
for _ in range(12):
    with tempfile.TemporaryDirectory(dir='/tmp') as tmp:
        addr=tmp+'/sock'
        proc=subprocess.Popen(['bin/love-relay',addr],stdout=subprocess.PIPE,text=True)
        try:
            assert select.select([proc.stdout],[],[],15)[0] and proc.stdout.readline().strip()=='ready'
            run(addr)
            request(addr,'','stop')
            assert proc.wait(timeout=12)==0
        finally:
            if proc.poll() is None:proc.terminate();proc.wait(timeout=6)
data=compact(tapes)
Path('histories.json').write_text(data)
print(json.dumps(dict(seed=78043,traces=len(tapes),decisions=sum(counts.values()),counts=counts,transcript_sha256=hashlib.sha256(data.encode()).hexdigest()),indent=2))
