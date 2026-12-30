"""Rehearse the saved designs, then compare the same commands with a local Love service."""
from pathlib import Path
from copy import deepcopy
from live import request,compact
import ctypes as C,os,json,select,subprocess,tempfile,hashlib,random
from collections import Counter
book=json.loads(Path('privacy.json').read_text())
history=json.loads(Path('session.commands.json').read_text())
lib=C.CDLL(str(Path('bin/lab.dylib').resolve()))
buf=C.create_string_buffer(1<<20)
requests=[];replies=[]
def native(proc,data):
    fn=getattr(lib,proc)
    fn.argtypes=[C.c_char_p,C.c_size_t,C.c_void_p,C.c_size_t];fn.restype=C.c_uint32
    raw=compact(data).encode()
    length=fn(raw,len(raw),buf,len(buf))
    assert length>0
    obj=json.loads(buf.raw[:length])
    requests.append([proc,deepcopy(data)]);replies.append(obj)
    return obj
def trial(i):
    return dict(design=deepcopy(book['revisions'][i]['design']),timeline=deepcopy(book['timeline']))
for i in range(4):
    r=native('love_timeline',trial(i))
    assert r['suite']['ready'] and len(r['suite']['cases'])==9
    assert sum(len(m['mismatches']) for m in r['moments'])==[0,4,0,0][i]
    assert r['ready']==(i!=1)
    assert r['moments'][-1]['computed']==0
    Path(f'logs/v{i+1}.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print('PASS v1 → v2 → v3 → v4, 9 passing Worlds each, 21 → 17 → 21 → 21 matching output assertions')
additional=json.loads(Path('missing-index.replay.json').read_text())
assert [r['design'] for r in book['revisions']]==[r['design'] for r in additional['revisions']]
for i,r in enumerate(additional['revisions']):
    result=native('love_timeline',dict(design=r['design'],timeline=additional['timeline']))
    assert result['suite']['ready'] and result['ready']==(i in [0,2])
    if i==3:
        assert set(result['moments'][1]['mismatches'])=={'search.preview','search.found'}
        Path('logs/expanded.json').write_text(json.dumps(result,indent=2))
        print('PASS permanent missing-index regression, same designs, v4 now blocked before activation')
def fact(k,v):return dict(path=k,value=v)
def write(**values):return [fact(k,v) for k,v in values.items()]
gen=random.Random(12052027)
inputs=['facts.owner','index.owner','policy.read']
ports=['view.owner','search.preview','search.found']
possible=[['','Mira','Noor',' Alex ','נועם','東京','∆','<em>','a\nb','false'],['','stale','Mira'],['allow','deny','','other']]
counts=Counter()
for n in range(150):
    i=n%3
    case=trial(i)
    state={}
    rows=[];expected=[]
    for j in range(12):
        delta={k:gen.choice(vals) for k,vals in zip(inputs,possible) if j==0 or gen.random()<.45}
        state.update(delta)
        val=state['facts.owner']
        visible=val if state['policy.read']=='allow' else ''
        values=[visible,visible,'true' if visible else 'false']
        preview=val if i==1 else visible
        expected.append([visible,preview,'true' if preview else 'false'])
        goals=write(**dict(zip(ports,values)))
        gen.shuffle(goals)
        rows.append(dict(name='Frame '+str(j),writes=write(**delta),expected=goals))
    case['timeline']['frames']=rows
    proof=native('love_timeline',case)
    assert 'error' not in proof
    for m,want,f in zip(proof['moments'],expected,rows):
        got={v['path']:v['value'] for v in m['actual']}
        assert [got[k] for k in ports]==want,(n,m,want)
        miss={v['path'] for v in f['expected'] if got[v['path']]!=v['value']}
        assert set(m['mismatches'])==miss
        if not f['writes']:assert m['computed']==0
        counts['frames']+=1;counts['assertions']+=len(want);counts['mismatches']+=len(miss)
    assert proof['ready']==all(not m['mismatches'] for m in proof['moments'])
print('PASS independent reference for 150 seeded histories',dict(counts))
for key in ['missing initial','duplicate write','missing port','wrong type','partial assertion','repeated name','undeclared input','unknown producer','duplicate port','too many frames']:
    t=trial(0);timeline=t['timeline'];f=timeline['frames']
    if key=='missing initial':f[0]['writes'].pop()
    if key=='duplicate write':f[1]['writes']*=2
    if key=='missing port':timeline['ports'].pop(0)
    if key=='wrong type':timeline['ports'][-1]['kind']='text'
    if key=='partial assertion':f[1]['expected'].pop()
    if key=='repeated name':f[2]['name']=f[1]['name']
    if key=='undeclared input':f[1]['writes'][0]['path']='search.preview'
    if key=='unknown producer':t['design']['plan']['parts'][-1]['inputs']=['none']
    if key=='duplicate port':timeline['ports'].append(timeline['ports'][0])
    if key=='too many frames':timeline['frames']*=10
    assert 'error' in native('love_timeline',t),key
print('PASS ten malformed trial classes')
def cmd(op,arg='',ticket=0,env='strict'):
    return dict(env=env,op=op,arg=arg if isinstance(arg,str) else compact(arg),ticket=ticket)
def obs(path):return cmd('observe',path)
def send_run(tape):
    expected=native('love_stations',tape)
    got=[]
    for c in tape:
        ans=request(address,c['env'],c['op'],c['arg'],c['ticket'])
        got.append(ans)
    assert len(expected)==len(got)
    for i,(a,b) in enumerate(zip(expected,got)):assert a==b,(i,a,b)
    return got
with tempfile.TemporaryDirectory(prefix='tl-',dir='/tmp') as td:
    os.chmod(td,0o700);address=td+'/reader.sock'
    server=subprocess.Popen([str(Path('bin/love-relay').resolve()),address],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    try:
        assert select.select([server.stdout],[],[],30)[0] and server.stdout.readline().strip()=='ready'
        outcome=send_run(history)
        assert [i for i,r in enumerate(outcome) if not r['ok']]==[3]
        assert outcome[-1]['answer']=='' and outcome[-1]['generation']==3
        print('PASS',len(history),'actual browser commands reproduced through the native socket, including refusal and rollback')
        again=json.loads(Path('recovery.commands.json').read_text())
        for c in again:c['env']='recovery-room'
        restored=send_run(again)
        assert restored[-1]['generation']==3 and restored[-1]['answer']=='New owner'
        assert restored[-2]['generation']==2
        print('PASS',len(again),'browser recovery commands reproduced by native relay')
        baseline=trial(0);candidate=trial(3)['design']
        assert native('love_timeline',dict(design=candidate,timeline=baseline['timeline']))['ready']
        blank=write(**{'index.owner':''});restored=write(**{'index.owner':'ok'})
        tape=[cmd('stage_checked',baseline),cmd('review','reviewer',1),cmd('promote','',1),
            cmd('stage',candidate),cmd('review','reviewer',2),cmd('put',blank),
            cmd('promote','',2),obs('view.owner'),obs('search.preview'),obs('search.found'),obs('facts.owner'),
            cmd('put',restored),cmd('promote','',2),cmd('pin'),cmd('put',blank),cmd('unpin'),
            cmd('stage',trial(2)['design']),cmd('review','new reviewer',3),
            cmd('put',write(**{'index.owner':'','facts.owner':'Ada'})),obs('view.owner'),obs('search.preview'),
            obs('search.found'),cmd('recovery'),cmd('promote','',3),cmd('rollback','',3),
            cmd('stage_checked',trial(2)),cmd('stage',trial(1)['design']),obs('search.preview')]
        result=send_run(tape)
        assert [i for i,r in enumerate(result) if not r['ok']]==[6,10,14,23,24,25,26],result
        assert result[6]['computed']==result[5]['computed']
        assert [result[i]['answer'] for i in [7,8,9,18,19,20,21,22,27]]==['Mira','Mira','true','Ada','Ada','Ada','true','search.preview','Ada']
        assert [result[i]['generation'] for i in [6,12,14,18]]==[1,2,2,3]
        assert result[14]['computed']==result[13]['computed'] and result[14]['revision']==result[13]['revision']==2
        assert result[18]['revision']==3
        Path('unseen.commands.json').write_text(json.dumps(tape,indent=2)+'\n')
        Path('logs/unseen.json').write_text(json.dumps(result,indent=2)+'\n')
        print('PASS live divergence veto, hidden path refused, pinned input unchanged, automatic fallback, stale approval cleared')
        request(address,'','stop')
        assert server.wait(timeout=12)==0
    finally:
        if server.poll() is None:server.terminate();server.wait(timeout=12)
raw=compact(requests).encode()
observed=[json.loads(r) for r in subprocess.check_output(['node','bridge.cjs'],input=raw).decode().split('\n') if r]
assert len(observed)==len(replies)
for i,(x,y) in enumerate(zip(replies,observed)):assert x==y,i
print('PASS',len(observed),'matching WebAssembly and native responses')
print('Request digest',hashlib.sha256(raw).hexdigest())

