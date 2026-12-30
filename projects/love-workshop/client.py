"""Outside-process test of the built native reader. Uses a private path and synthetic state."""
import os,sys,socket,json,tempfile,subprocess,time,select,threading,concurrent.futures
exe=os.path.abspath(sys.argv[1])
with tempfile.TemporaryDirectory(dir='/tmp',prefix='run-') as tmp:
    os.chmod(tmp,0o700)
    addr=os.path.join(tmp,'worker.sock')
    proc=subprocess.Popen([exe,addr],stderr=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    try:
        assert select.select([proc.stdout],[],[],15)[0], 'no startup'
        if proc.stdout.readline().strip()!='ready':
            print(proc.stderr.read()[:680]);raise RuntimeError('no listener')
        def connect():
            conn=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
            conn.settimeout(5)
            conn.connect(addr)
            return conn
        def command(op,arg='',ticket=0,ok=True,split=False):
            with connect() as c:
                req=(json.dumps(dict(op=op,arg=arg,ticket=ticket),ensure_ascii=False)+'\n').encode()
                if split:
                    c.sendall(req[:9]);time.sleep(.02);c.sendall(req[9:])
                else:c.sendall(req)
                response=json.loads(c.makefile('rb').readline())
                assert response['ok']==ok, (op,response)
                return response
        with connect() as partial:
            partial.sendall(b'{"op":"ask",')
            time.sleep(.05)
            assert command('ask','owner')['answer']=='Mira'
            partial.sendall(b'"arg":"owner","ticket":0}\n')
            assert json.loads(partial.makefile('rb').readline())['answer']=='Mira'
        with connect() as oversized:
            oversized.sendall(b'x'*16385)
            assert oversized.recv(1)==b''
        before=command('inspect')
        assert len(before['graph'])==3 and before['revision']==0
        with connect() as c:
            c.sendall(b'{not-json}\n')
            assert not json.loads(c.makefile('rb').readline())['ok']
        with connect() as c:
            c.sendall(b'{"op": "forget"')
        assert command('ask','owner')['answer']=='Mira'
        assert command('ask','project.owner')['answer']=='Unknown'
        assert command('stage','mock',ok=False)['answer']=='simulation only'
        ticket=command('stage','frozen')['ticket']
        command('promote',ticket=ticket,ok=False)
        command('review','local',ticket)
        command('correct','Noor',split=True)
        assert command('promote',ticket=ticket,ok=False)['answer']=='live contract failed'
        assert command('ask','owner')['answer']=='Noor'
        ticket=command('stage','linked')['ticket']
        command('review','local',ticket)
        command('pin')
        command('promote',ticket=ticket,ok=False)
        command('unpin')
        assert command('promote',ticket=ticket)['generation']==2
        assert command('ask','project.owner')['answer']=='Noor'
        command('correct','נועם')
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            out=list(pool.map(lambda _:command('ask','project.owner')['answer'],range(32)))
        assert out==['נועם']*32
        command('forget')
        assert command('ask','project.owner')['answer']=='Unknown'
        assert command('rollback')['generation']==3
        assert command('ask','owner')['answer']=='Unknown'
        assert command('inspect')['revision']==3
        command('correct','Mira')
        ticket=command('stage','frozen')['ticket']
        command('review','reviewer',ticket)
        command('promote',ticket=ticket)
        command('correct','Noor')
        assert command('ask','project.owner',ok=False)['answer']=='live contract failed'
        command('rollback')
        assert command('ask','owner')['answer']=='Noor'
        command('stop')
        assert proc.wait(timeout=4)==0
        assert not os.path.exists(addr)
        print('PASS overlapping partial request, oversized frame, post-promotion stale refusal, 32 concurrent client requests, malformed and split frames, late correction, mock refusal, live switch, pin, Unicode, deletion, rollback and clean stop')
    finally:
        if proc.poll() is None: proc.terminate();proc.wait(timeout=6)
