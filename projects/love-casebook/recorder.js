// One reusable Wasm arena. Only the visible editor or a CLI call asks for a replay.
const takes=(api)=>{
 const alloc=n=>{const p=api.blood_alloc(n*4,16);if(!p)throw Error('Recorder allocation failed');return p}
 const get=(p,n)=>new Int32Array(api.memory.buffer,p,n)
 const initial=alloc(24),tape=alloc(9900),patch=alloc(11),goals=alloc(256),buffer=alloc(28*901),out=alloc(24)
 const int=n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647
 const words=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(int)
 const requireTest=(ok,s)=>{if(!ok)throw Error(s)}
 function prepare(c){
  requireTest(c?.format==='love.case/1'&&typeof c.title==='string'&&c.title.trim()&&c.title.length<=120,'Choose a named love.case/1 file.')
  requireTest(words(c.seed,24)&&words(c.profile,10),'Use a 24-word seed and 10 profile settings.')
  requireTest(Array.isArray(c.actions)&&c.actions.length>0&&c.actions.length<=900,'Use 1 to 900 actions.')
  requireTest(int(c.from)&&c.from>0&&c.from<=c.actions.length,'Choose a takeover step in the recording.')
  requireTest(Array.isArray(c.checks)&&c.checks.length<=64&&c.checks.every(a=>words(a,4)),'Use at most 64 checks with four integers each.')
  const ops=[]
  for(const a of c.actions){
   if(int(a)&&a>=-1&&a<=3600)ops.push(a)
   else {requireTest(words(a,10),'A control or release is invalid.');ops.push(-2,...a)}
  }
  get(initial,24).set(c.seed);get(tape,ops.length).set(ops)
  get(patch,11).set([c.from,...c.profile]);get(goals,c.checks.length*4).set(c.checks.flat())
  return [initial,24,tape,ops.length,patch,11,goals,c.checks.length*4,buffer,28*901]
 }
 function run(c,changed){
  const args=prepare(c);if(!changed)args[5]=0
  const n=api.love_rehearse(...args)
  requireTest(n===c.actions.length+1,'Love rejected the seed, a rule, or a check. Live state is unchanged.')
  const data=get(buffer,n*28).slice()
  const row=i=>data.subarray(28*i,28*i+28)
  const results=c.checks.map(([i,f,op,x])=>({actual:row(i)[f],ok:!!api.love_assertion(row(i)[f],op,x)}))
  return {data,row,results,passes:results.filter(r=>r.ok).length,first:c.checks.reduce((a,[i],j)=>results[j].ok?a:Math.min(a,i),Infinity)}
 }
 function guard(c,live){
  requireTest(words(live,24),'Invalid live state.')
  const args=prepare(c)
  get(out,24).set(live)
  const status=api.love_commit_case(out,24,...args)
  const next=Array.from(get(out,24))
  requireTest(next.every((v,i)=>v===live[i]||(status===1&&[12,13,14,15,18,19,20,21,22,23].includes(i))),'Unexpected state change.')
  return {status,next}
 }
 return {run,guard}
}
if(typeof module!=='undefined')module.exports={takes}
