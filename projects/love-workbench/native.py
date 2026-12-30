from pathlib import Path
import json,subprocess
p=Path('native')
d=json.load(open('history.love.json'))['revisions'][-1]['design']
body=Path('hybrid.blood').read_text()
assert Path('visual.blood').read_text()==Path('code.blood').read_text()==body
assert body==(p/'paper/main.blood').read_text()
tests=[dict(name='Base',expected=d['plan']['expected'],facts=[])]+d['worlds']
data='namespace cases\n\n'
for i,w in enumerate(tests):
    code=body.split('namespace paper\n\n')[1]
    for f in w['facts']:
        base=next(part['value'] for part in d['plan']['parts'] if part['path']==f['path'])
        old='put xo.'+f['path']+'('+json.dumps(base,ensure_ascii=False)+')?'
        assert code.count(old)==1
        code=code.replace(old,'put xo.'+f['path']+'('+json.dumps(f['value'],ensure_ascii=False)+')?')
    lines=code.split('provide { std.sys.Host } {')[1].split('std.sys.Stdio.write_out')[0]
    data+=f'priv fn example_{i}() -> str fails {{ love.Error }} {{'+lines+'std.json.encode(answer)\n}\n\n'
data+='pub fn main() fails { std.sys.IoError, love.Error } {\n    provide { std.sys.Host } {\n'
for i in range(len(tests)):data+=f'        std.sys.Stdio.write_out(example_{i}()?)?\n        std.sys.Stdio.write_out("\\n")?\n'
data+='    }\n}\n'
(p/'cases').mkdir(exist_ok=True)
(p/'cases/main.blood').write_text(data)
(p/'cases/package.blood').write_text((p/'paper/package.blood').read_text().replace('paper','cases'))
(p/'workspace.blood').write_text('Workspace { members: ["core", "memory", "lab", "paper", "cases"] }\n')
subprocess.run(['lovec','build','--dev','cases.main','-o',str(Path('bin/cases').resolve())],cwd=p,check=True)
ans=subprocess.check_output(['bin/cases']).decode().splitlines()
assert len(ans)==len(tests)
for w,a in zip(tests,ans):
 assert json.loads(a)==w['expected'],(w,a)
 print('PASS',w['name'],a)
