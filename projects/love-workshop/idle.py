from pathlib import Path
import socket,subprocess,tempfile,time,json,sys
with tempfile.TemporaryDirectory(dir='/tmp') as d:
    path=d+'/relay'
    p=subprocess.Popen([sys.argv[1],path],stdout=subprocess.PIPE,text=True)
    try:
        assert p.stdout.readline().strip()=='ready'
        observations=[]
        t=time.monotonic()
        for pause in (0,3,4,3):
            time.sleep(pause)
            cpu,stat=subprocess.check_output(['/bin/ps','-p',str(p.pid),'-o','time=,state='],text=True).strip().split()
            observations.append([round(time.monotonic()-t,3),cpu,stat])
        def query(op):
            with socket.socket(socket.AF_UNIX) as s:
                s.settimeout(10);s.connect(path)
                s.sendall(json.dumps(dict(op=op,arg='owner',ticket=0)).encode()+b'\n')
                return json.loads(s.makefile('rb').readline())
        assert query('ask')['answer']=='Mira'
        assert query('stop')['ok']
        assert p.wait(timeout=6)==0
        print(json.dumps(dict(samples_elapsed_s_cpu_time_state=observations,wake_read=True,shutdown=True)))
    finally:
        if p.poll() is None:p.terminate();p.wait(timeout=5)
