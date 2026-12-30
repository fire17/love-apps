from pathlib import Path
from live import request
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
import json,tempfile,subprocess,sys,select,socket,os
def design(name):
    return json.loads(Path('love/lab/designs/'+name+'.json').read_text())['revisions']
memory=design('memory')
base=memory[-1]['design']
new=deepcopy(base)
new['plan']['name']='Verify index is available'
new['plan']['parts'][-1]['inputs'][1]='confirmed'
new['plan']['parts'].extend([dict(path='available',kind='present',inputs=['index.owner'],value=''),
                             dict(path='confirmed',kind='choose',inputs=['available','wiki.lookup','index.owner'],value='')])
bad=deepcopy(memory[-2]['design'])
for w in bad['worlds']:
    if w['name']=='Deletion':w['expected']='Mira'
def fact(path,value):return dict(path=path,value=value)
with tempfile.TemporaryDirectory(dir='/tmp') as tmp:
    os.chmod(tmp,0o700)
    addr=tmp+'/host.sock'
    server=subprocess.Popen([sys.argv[1],addr],stdout=subprocess.PIPE,text=True)
    try:
        assert select.select([server.stdout],[],[],25)[0] and server.stdout.readline().strip()=='ready'
        def query(op,arg='',ticket=0,env='staging',ok=True):
            r=request(addr,env,op,arg,ticket)
            assert r['ok']==ok,(op,r)
            return r
        def deploy(env,d):
            t=query('stage',d,env=env)['ticket']
            query('review','dev',t,env)
            return query('promote','',t,env)
        assert deploy('staging',base)['generation']==1
        assert deploy('beta',base)['generation']==1
        assert deploy('second',design('checkout')[-1]['design'])['generation']==1
        assert query('read',env='second')['answer']=='Reserve'
        query('stage',memory[0]['design'],ok=False)
        query('stage',bad,ok=False)
        assert query('read')['answer']=='Mira'
        print('PASS original deletion contract defeats rewritten expected result, mocks rejected')
        broken=[fact('facts.owner','leak'),fact('view.owner','lie')]
        query('put',broken,ok=False)
        query('put',[broken[0]]*2,ok=False)
        assert query('read')['revision']==0 and query('read')['answer']=='Mira'
        stale=query('stage',new)['ticket']
        current=query('stage',new)['ticket']
        query('review','dev',stale,ok=False)
        query('promote','',current,ok=False)
        query('review','dev',current)
        query('pin')
        query('promote','',current,ok=False)
        query('unpin')
        edit=query('put',[fact('index.owner',''),fact('facts.owner','נועם')])
        assert edit['answer']=='נועם'
        query('promote','',current,ok=False)
        assert query('read')['generation']==1
        assert query('read')['computed']==edit['computed']
        assert query('read',env='beta')['answer']=='Mira'
        print('PASS invalid batches atomic, stale ticket, approval, pin, live divergence veto, cached reads and isolated beta')
        query('put',[fact('index.owner','Mira')])
        with ThreadPoolExecutor(max_workers=6) as pool:
            jobs=[pool.submit(query,'read') for _ in range(20)]
            change=pool.submit(query,'promote','',current)
            jobs.extend(pool.submit(query,'read') for _ in range(20))
            assert change.result()['generation']==2
            replies=[j.result() for j in jobs]
            assert all(r['answer']=='נועם' and r['generation'] in [1,2] for r in replies)
            print('PASS 40 reads around activation, generations observed',sorted(set(r['generation'] for r in replies)))
        assert query('put',[fact('index.owner','')])['answer']==''
        query('rollback',ticket=2,ok=False)
        assert query('put',[fact('facts.owner',''),fact('index.owner','old')])['answer']==''
        query('rollback',ticket=1,ok=False)
        assert query('rollback',ticket=2)['generation']==3
        assert query('read')['answer']==''
        assert query('put',[fact('facts.owner','Ada'),fact('index.owner','')])['answer']=='Ada'
        query('rollback',ticket=3,ok=False)
        print('PASS changed behavior, refused unsafe rollback, preserved deletion and restored behavior')
        for i in range(5):deploy(str(i),base)
        query('stage',base,env='ninth',ok=False)
        assert query('read',env='second')['answer']=='Reserve'
        query('stop');assert server.wait(timeout=7)==0 and not Path(addr).exists()
        print('PASS 8 named environments, bounded capacity and clean stop')
    finally:
        if server.poll() is None:server.terminate();server.wait(timeout=6)
