from pathlib import Path
import json,base64
def code(path):return base64.b64encode(Path('bin',path).read_bytes()).decode()
book=json.loads(Path('privacy.json').read_text())
s=Path('replay.html').read_text()
for key,val in [('CSS',Path('replay.css').read_text()),('JS',Path('engine.js').read_text()+'\n'+Path('host.js').read_text()),('TOOLS',code('workbench.wasm')),('LAB',code('lab.wasm')),('BOOK',json.dumps(book,ensure_ascii=False).replace('<','\\u003c'))]:
 assert s.count('/*'+key+'*/')==1
 s=s.replace('/*'+key+'*/',val)
Path('Love-Replay.html').write_text(s)

