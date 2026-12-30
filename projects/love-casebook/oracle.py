"""Independent integer simulator. Python 3 and Node only. Run from the kit root.
Use --wasm to skip the two Apple arm64 dynamic libraries on other machines."""
from pathlib import Path
import json,random,sys,ctypes as ct,subprocess
WORDS=(12,13,14,15,18,19,20,21,22,23)
def put(s,p):
    for i,v in zip(WORDS,p,strict=True):s[i]=v
def div(a,b):
    return abs(a)//b if a>=0 else -(abs(a)//b)
def sat(a,x,b):return min(b,max(a,x))

def control(s,a):
    if s[1]>=100000000:
        s[17]=max(-100,s[17]-100000000)
        s[1]=0
    s[1]+=1
    s[10]=a
    s[11]=s[5] if a<0 else a
    distance=s[11]-s[2]
    if s[19]:
        accel=div(distance,10) if abs(distance)<=60 else (s[12] if distance>0 else -s[12])
        velocity=div(s[13]*s[3],100)+accel
    else:
        velocity=div(s[3]*s[13]+s[12]*distance,100)
    s[3]=sat(-150,velocity,150)
    s[2]=sat(0,s[2]+s[3],3600)
    rally=s[0]==1
    s[4]=sat(0,s[4]+(s[6] if rally else -1)*s[14],6400)
    if rally:
        s[5]+=s[7]
        if not 180<=s[5]<=3420:
            s[7]*=-1
            s[5]=sat(180,s[5],3420)
        if s[4]>=6080:s[6]=-1
    s[16]=0
    if s[4]>(1440,480,0)[s[0]] or (rally and s[6]>0):return 0
    diff=s[5]-s[2]
    hit=abs(diff)<=s[15]
    s[16]=2 if hit else 3
    s[17]=s[1]
    if hit:s[8]=min(s[8]+s[20],1100000000)
    else:s[9]=min(s[9]+1,100000000)
    if rally:
        s[6]=1
        s[7]=(sat(-80,s[7]+div(diff,15),80) or 37) if hit else -35
    else:
        s[4]=6400
        s[5]=480+(37*s[5]+83*(s[1]%997)+13)%2640
    if s[16]!=s[21]:return 0
    s[s[22]]=s[23]
    return 1

def trace(c,override):
    s=c['seed'][:]
    out=s+[0,0,0,0]
    for step,a in enumerate(c['actions'],1):
        if override and step==c['from']:put(s,c['profile'])
        if type(a)==list:
            op=3 if override and step>=c['from'] else 2
            if op==2:put(s,a)
            event=0
        else:
            op=1
            event=control(s,a)
        row=s+[op,event]
        tests=[(row[k]==v,row[k]>=v,row[k]<=v)[r] for i,k,r,v in c['checks'] if i==step]
        out.extend(row+[sum(tests),len(tests)-sum(tests)])
    return out

def verdict(c,right):
    n=2 if any(right[27::28]) else 3
    if n!=2:
        for j in range(c['from'],len(c['actions'])+1):
            if right[j*28+24]==1 and right[j*28+26]:n=1
    final=c['seed'][:]
    if n==1:put(final,c['profile'])
    return n,final

def array(data):return (ct.c_int32*len(data))(*data)
def ptr(a):return [a,len(a)]
def native(lib,c):
    n=len(c['actions'])+1
    seed=array(c['seed'])
    ops=array([v for a in c['actions'] for v in ([-2]+a if type(a)==list else [a])])
    draft=array([c['from']]+c['profile'])
    assertions=array(sum(c['checks'],[]))
    out=(ct.c_int32*(28*n))()
    def args(p):return ptr(seed)+ptr(ops)+ptr(p)+ptr(assertions)+ptr(out)
    assert lib.love_rehearse(*args(array([])))==n
    left=list(out)
    assert lib.love_rehearse(*args(draft))==n
    right=list(out)
    live=array(c['seed'])
    status=lib.love_commit_case(*ptr(live),*args(draft))
    assert list(seed)==c['seed']
    return dict(left=left,right=right,next=list(live),status=status)

def corpus():
    cases=[json.loads(f.read_text()) for f in sorted(Path('cases').glob('*.love.json'))]
    if Path('physical.json').exists():cases.append(json.loads(Path('physical.json').read_text()))
    rng=random.Random(824897)
    def profile():
        return [rng.randint(a,b) for a,b in [(1,65),(0,98),(20,100),(100,600),(0,2),(0,1),(1,10)]]+[rng.choice([0,2,3])]+rng.choice([[14,85],[15,520],[20,7]])
    for j in range(75):
        seed=cases[j%3]['seed'][:]
        put(seed,profile())
        if j%8==0:seed[1],seed[17]=99999999,99999930
        if j%7==0:seed[8],seed[9]=1099999999,99999999
        m=rng.choice([1,12,53,129,312,900])
        actions=[rng.choice([-1,0,3600,rng.randint(1,3599)]) if rng.random()>.03 else profile() for _ in range(m)]
        actions[-1]=-1
        c=dict(title='Variant '+str(j),format='love.case/1',seed=seed,actions=actions,profile=profile(),checks=[],**{'from':rng.randint(1,m)})
        r=trace(c,True)
        if j%4:
            c['checks']=[[m,8,0,r[m*28+8]+int(j%4==1)]]
            for i in range(6):
                step=rng.randint(1,m);k=rng.randrange(26)
                c['checks'].append([step,k,rng.randrange(3),r[step*28+k]])
        cases.append(c)
    return cases
def main():
    cases=corpus()
    wasm=subprocess.check_output(['node','run.cjs','--corpus'],input=json.dumps(cases).encode()).splitlines()
    libs=[]
    if '--wasm' not in sys.argv:
        for kind in ['stock','fork']:
            lib=ct.CDLL(str(Path('bin',kind,'canvas.dylib').resolve()))
            for name,num in [('love_rehearse',5),('love_commit_case',6)]:
                fn=getattr(lib,name);fn.argtypes=[ct.POINTER(ct.c_int32),ct.c_size_t]*num;fn.restype=ct.c_uint32
            libs.append(lib)
    counts=[0]*4
    words=0
    for c,raw in zip(cases,wasm,strict=True):
        left=trace(c,False);right=trace(c,True)
        status,nxt=verdict(c,right);counts[status]+=1
        for result in json.loads(raw)+[native(lib,c) for lib in libs]:
            for key,expected in [('left',left),('right',right),('next',nxt)]:
                got=result[key]
                if got!=expected:
                    idx=next(i for i,pair in enumerate(zip(got,expected,strict=True)) if pair[0]!=pair[1])
                    raise AssertionError((c['title'],key,idx//28,idx%28,got[idx],expected[idx]))
            assert status==result['status']
        words+=len(left)+len(right)
    print('PASS',len(cases),'cases,',words,'independent trace words per build,',2+len(libs),'builds')
    print('approved, failed, insufficient',counts[1:])
if __name__=='__main__':main()
