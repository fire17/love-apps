"""Independent semantics check for every ordered example transition and fresh graphs."""
import json, ctypes, itertools, random, sys, subprocess
from pathlib import Path

def encode(v):
    return json.dumps(v,separators=(',',':'),ensure_ascii=False).encode()

def native(target):
    lib=ctypes.CDLL(str(Path('bin',target,'workbench.dylib').resolve()))
    for name in ('love_map','love_release_map'):
        f=getattr(lib,name)
        f.argtypes=[ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t]
        f.restype=ctypes.c_uint32
    buf=ctypes.create_string_buffer(4*1024*1024)
    def call(data,name='love_map'):
        count=getattr(lib,name)(data,len(data),buf,len(buf))
        assert 0<count<=len(buf)
        return buf[:count]
    return call

def designs():
    demo=json.loads(Path('memory.json').read_text())
    other=json.loads(Path('templates.json').read_text())[1:]
    for book in [demo]+other:
        for rev in book['revisions']:
            yield rev['design']

def transitions(d):
    names=['Base']+[w['name'] for w in d['worlds']]
    for a,b in itertools.product(['']+names,names):
        yield dict(design=d,previous=a,current=b,code='')

def compute(d,world):
    p=d['plan']
    parts={v['path']:v for v in p['parts']}
    case=next((w for w in d['worlds'] if w['name']==world),dict(expected=p['expected'],facts=[]))
    values={k:n['value'] for k,n in parts.items() if n['kind'] in ['input','mock']}
    values.update({f['path']:f['value'] for f in case['facts']})
    bit=lambda truth:'true' if truth else 'false'
    def read(k):
        if k in values:return values[k]
        node=parts[k]
        args=list(map(read,node['inputs']))
        match node['kind']:
            case 'first':v=next(filter(bool,args),'')
            case 'last':v=next(filter(bool,args[::-1]),'')
            case 'present':v=bit(bool(args[0]))
            case 'same':v=bit(args[0]==args[1])
            case 'visible':v=args[1] if args[0]=='allow' else ''
            case 'choose':v=args[1] if args[0]=='true' else args[2]
            case 'any':v=bit('true' in args)
            case 'all':v=bit(all(a=='true' for a in args))
            case _:raise AssertionError(node)
        values[k]=v
        return v
    return read(p['output']),case['expected'],values

def picture(q):
    d,a,b=q['design'],q['previous'],q['current']
    old=compute(d,a)[2] if a else {}
    answer,want,v=compute(d,b)
    stations=[]
    for p in d['plan']['parts']:
        k=p['path']
        change=k in v and old.get(k)!=v[k]
        touched=k in v and any(v[u]!=old.get(u) for u in p['inputs'])
        stations.append(dict(path=k,value=v.get(k,''),warm=k in v,written=change and not p['inputs'],recomputed=touched,changed=change))
    return dict(stations=stations,computed=sum(x['recomputed'] for x in stations),result=answer,expected=want)

def generated():
    rng=random.Random(12766)
    alphabet=['','true','false','allow','0','A','Mira','נועם','🐝']
    for i in range(60):
        parts=[dict(path=f'input.x{j}',kind='input',value=rng.choice(alphabet),inputs=[]) for j in range(5)]
        for j in range(15):
            kind=rng.choice(['first','last','same','present','choose','visible','all','any'])
            n={'same':2,'visible':2,'present':1,'choose':3}.get(kind,rng.randint(1,4))
            keys=[p['path'] for p in rng.sample(parts,n)]
            parts.append(dict(path=f'rule.x{j}',kind=kind,inputs=keys,value=''))
        rng.shuffle(parts)
        yield dict(vision='Carry the latest signal',plan=dict(name='Graph '+str(i),parts=parts,output='rule.x14',expected=''),worlds=[
            dict(name=str(j),facts=[dict(path=f'input.x{k}',value=rng.choice(alphabet)) for k in rng.sample(range(5),3)],expected='') for j in range(2)])
def check():
    data=list(designs())
    qs=[q for d in data for q in transitions(d)]
    example=len(qs)
    qs.extend(q for d in generated() for q in transitions(d))
    old=data[0]
    new=data[1]
    releases=[dict(active=old,draft=new),dict(active=new,draft=old)]
    for bad in ['weaken','rename','remove','input','mock']:
        v=json.loads(encode(new))
        if bad=='weaken':v['worlds'][0]['expected']='changed'
        if bad=='rename':v['plan']['name']='other'
        if bad=='remove':v['worlds'].pop()
        if bad=='input':v['plan']['parts'][0]['value']='changed'
        if bad=='mock':v['plan']['parts'].append(dict(path='stub',kind='mock',value='',inputs=[]))
        releases.append(dict(active=old,draft=v))
    script="""const {makeEngine}=require('./host'),fs=require('fs')
const c=makeEngine(fs.readFileSync('bin/'+process.argv[1]+'/workbench.wasm'))
const [qs,rels]=JSON.parse(fs.readFileSync(0,'utf8'))
const replies=rels.map(q=>{try{return c('love_release_map',q)}catch(e){return {error:e.message}}})
process.stdout.write(JSON.stringify([qs.map(q=>c('love_map',q)),replies]))"""
    first=None
    for tool in ['stock','fork']:
        reports,answers=json.loads(subprocess.check_output(['node','-e',script,tool],input=encode([qs,releases])))
        assert answers[0]==new and all('error' in v for v in answers[1:])
        if first:assert first==(reports,answers)
        first=(reports,answers)
        if '--wasm' not in sys.argv:
            run=native(tool)
            assert [json.loads(run(encode(v),'love_release_map')) for v in releases]==answers
        for i,(q,r) in enumerate(zip(qs,reports,strict=True)):
            if '--wasm' not in sys.argv:assert json.loads(run(encode(q)))==r,i
            expected=picture(q)
            assert expected==r['picture'],(i,q['current'],expected,r['picture'])
            assert r['plan']==q['design']['plan']
            for case in r['evidence']['cases']:
                value,goal,_=compute(q['design'],case['name'])
                assert case['result']==value and case['passes']==(value==goal)
        print(tool,'PASS',len(reports),'transitions,',example,'example,',len(reports)-example,'generated,',len(answers),'release checks,','Wasm' if '--wasm' in sys.argv else 'native and Wasm')

if __name__=='__main__':check()
