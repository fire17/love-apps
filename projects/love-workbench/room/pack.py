from pathlib import Path
import hashlib,json,base64,sys
lab=Path('../../../outputs/Love/love/lab')
if len(sys.argv)>1:lab=Path(sys.argv[1])
gallery=[json.loads((lab/'designs'/f'{design}.json').read_text()) for design in ('memory','checkout','release')]
def string(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
s=Path('workshop.html').read_text()
wasm=Path('bin/love-lab.wasm').read_bytes()
snips={}
for k,f in dict(input=None,mock=None,first='first',last='last',visible='visible',present='present',choose='choose',all='every',same='same',any='any_yes').items():
    source='plan.blood' if k in ['input','mock','first','last','visible'] else 'workshop.blood'
    lines=(lab/source).read_text().splitlines()
    marker='pub fn '+f+'(' if f else 'if part.kind == "input"'
    i=next(n for n,row in enumerate(lines) if marker in row)
    j=next(n for n in range(i+1,len(lines)) if lines[n]==('}' if f else '        }'))
    snips[k]=dict(file='love/lab/'+source,line=i+1,code='\n'.join(lines[i:j+1]))
a=Path('wasm.js').read_text()
parts={'BINARY_DATA':base64.b64encode(wasm).decode(),'BOOK_DATA':'__CURRENT_HISTORY__','SOURCE_MAP':string(snips),'MODULE_DIGEST':hashlib.sha256(wasm).hexdigest(),'APP_SCRIPT':a+'\nconst engineSource='+string(a)+';\n'+Path('main.js').read_text()}
for key,v in parts.items():
    assert s.count(key)==1
    s=s.replace(key,v)
Path('Love-Workshop.html').write_text(s)
