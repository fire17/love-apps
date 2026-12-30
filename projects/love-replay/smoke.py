from pathlib import Path
import subprocess,json,os,tempfile,shlex,select
def commands():
 for line in Path('REPRODUCE.md').read_text().splitlines():
  if line.startswith('python3 live.py '):
   yield shlex.split(line)
with tempfile.TemporaryDirectory(dir='/tmp',prefix='trial-') as root:
 os.chmod(root,0o700)
 address=root+'/replay.sock'
 s=subprocess.Popen(['bin/love-relay',address],stdout=subprocess.PIPE,text=True)
 try:
  assert select.select([s.stdout],[],[],20)[0] and s.stdout.readline().strip()=='ready'
  data=[]
  for c in commands():
   c[2]=address
   r=json.loads(subprocess.check_output(c))
   print(c[4],r['answer'])
   assert r['ok']
   data.append(r)
  assert data[-3]['generation']==3 and data[-3]['answer']=='Ada'
  assert data[-2]['answer']=='search.preview'
  assert s.wait(timeout=8)==0
 finally:
  if s.poll() is None:s.terminate();s.wait(timeout=10)

