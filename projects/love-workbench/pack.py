from pathlib import Path
import json,base64
here=Path(__file__).resolve().parent
import sys,subprocess
out=here/'../../outputs'
lab=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else (out/'Love/love').resolve()
out=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else out
subprocess.run([sys.executable,'pack.py',str(lab/'lab')],cwd=here/'room',check=True)
room=base64.b64encode((here/'room/Love-Workshop.html').read_bytes()).decode()
def load(name):
 return json.loads((lab/'lab/designs'/f'{name}.json').read_text())
def book(d):
 return dict(format='love.workshop/1',title=d['plan']['name'],revisions=[dict(title='Starting point',note=d['vision'],design=d)])
def scenario(name,expected,**changes):
 return dict(name=name,expected=expected,facts=[dict(path=k,value=v) for k,v in changes.items()])
d=load('memory')['revisions'][2]['design']
for name,index in [('Synced deletion','Alex'),('Archived account','Noor')]:
 d['worlds'].append(scenario(name,'',**{'facts.owner':'','index.owner':index}))
access=dict(vision='Allow access only when both permission and connectivity are present. Try changing the operator on the decision path.',
 plan=dict(name='Remote access',output='view.access',expected='true',parts=[
 dict(path='permission',value='true',kind='input',inputs=[]),dict(path='connected',value='true',kind='input',inputs=[]),
 dict(path='view.access',value='',kind='any',inputs=['permission','connected'])]),
 worlds=[scenario('No permission','false',permission='false'),scenario('Offline','false',connected='false'),scenario('Both missing','false',permission='false',connected='false')])
missing=dict(vision='Before first sync, the index may answer. After deletion it must stay silent. Give the selected World a new fact, then decide how to use it.',
 plan=dict(name='Two empty records',output='wiki.lookup',expected='Mira',parts=[
 dict(path='facts.owner',value='',kind='input',inputs=[]),dict(path='index.owner',value='Mira',kind='input',inputs=[]),
 dict(path='wiki.lookup',value='',kind='first',inputs=['facts.owner','index.owner'])]),
 worlds=[scenario('Deleted','',**{'facts.owner':''}),scenario('Corrected','Noor',**{'facts.owner':'Noor'}),scenario('No index','',**{'index.owner':''})])
books=[book(d),book(missing),book(access),load('checkout'),load('release')]
(here/'books.json').write_text(json.dumps(books,ensure_ascii=False,indent=2))
html=(here/'template.html').read_text().replace('/*CSS*/',(here/'style.css').read_text()).replace('/*GLUE*/',(here/'host.js').read_text()).replace('/*BOOKS*/',json.dumps(books,ensure_ascii=False).replace('<','\\u003c')).replace('/*ROOM*/',room).replace('/*WASM*/',base64.b64encode((here/'bin/desk.wasm').read_bytes()).decode())
(out/'Love-Workbench.html').write_text(html)

