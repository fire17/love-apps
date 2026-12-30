"""Verify saved histories, evidence, native execution and equality of all three exports."""
import json,subprocess,sys
from pathlib import Path
def read(name):return json.loads(Path(name).read_text())
for name,counts,expected in [('history',[6,9],0),('distinction',[3,3,4],0),('experiment',[2,3,3],1)]:
    raw=Path(name+'.love.json').read_bytes()
    report=read('logs/'+name+'.json')
    if sys.platform=='darwin':
        proc=subprocess.run(['bin/love-rehearse'],input=raw,stdout=subprocess.PIPE)
        assert proc.returncode==expected
        assert json.loads(proc.stdout)==report
    assert [sum(c['passes'] for c in x['evidence']['cases']) for x in report]==counts
    assert report[-1]['evidence']['ready']==(expected==0)
    print('PASS',name,counts,'ready',report[-1]['evidence']['ready'])
assert read('logs/experiment.json')[-1]['evidence']['mocks']==['future.owner']
program=Path('native/paper/main.blood').read_bytes()
for mode in ('hybrid','code','visual'):
    assert program==Path(mode+'.blood').read_bytes()
if sys.platform=='darwin':
    assert json.loads(subprocess.check_output(['bin/example']))=='Mira'
    replies=[json.loads(line) for line in subprocess.check_output(['bin/cases']).decode().splitlines()]
    assert replies==[c['result'] for c in read('logs/history.json')[-1]['evidence']['cases']]
    print('PASS native program and nine compiled fixtures match the approved simulation')
print('PASS three identical exports')

