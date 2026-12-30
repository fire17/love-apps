const moduleOf=b64=>new WebAssembly.Module(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)))
const boot=module=>{let api=new WebAssembly.Instance(module,{}).exports;api.__wasm_call_ctors?.();return api}
const slots=[12,13,14,15,18,19,20]
const bounds=[[1,65],[0,98],[20,100],[100,600],[0,2],[0,1],[1,10]]
const names=['Response','Momentum','Speed','Reach','Palette','Steering','Reward']
function allowed(v,idx){return Number.isInteger(v)&&v>=bounds[idx][0]&&v<=bounds[idx][1]}
function verify(w){
 const label=s=>typeof s==='string'&&s.trim()&&s.length<=80
 if(!w||!Number.isInteger(w.kind)||w.kind<0||w.kind>2||!label(w.title)||!label(w.tag)||!Array.isArray(w.roles)||w.roles.length!==3||!w.roles.every(label))throw Error('Choose a game and name its three stations.')
 if(!Array.isArray(w.rules)||w.rules.length!==7||!w.rules.every(allowed))throw Error('Rule outside the supported range.')
 const h=w.hook
 if(!Array.isArray(h)||h.length!==3||![0,2,3].includes(h[0])||![14,15,20].includes(h[1])||!allowed(h[2],slots.indexOf(h[1])))throw Error('Check event and destination.')
 if(!Array.isArray(w.goals)||!w.goals.length||w.goals.length>24||!w.goals.every(g=>Array.isArray(g)&&g.length==2&&label(g[0])&&Number.isInteger(g[1])&&g[1]>0&&g[1]<=64))throw Error('Give each request a name and a route.')
 return w
}
function raw(w){const r=w.rules;return [w.kind,0,1810,0,4360,1200,-1,37,0,0,-1,1800,...r.slice(0,4),0,-100,...r.slice(4)]}
function frame(api){
 let p=api.blood_alloc(84,16)
 return {p,get s(){return new Int32Array(api.memory.buffer,p,21)},reset(a){this.s.set(a);return this}}
}
function clockset(){return {sum:Array(6).fill(0),n:Array(6).fill(0),steps:[],paints:[],gaps:[],start:performance.now()}}
function record(c,i,d){c.n[i]++;c.sum[i]+=d}
function sample(a,v){a.push(v);if(a.length>240)a.shift()}
function advance(api,f,h,metrics){
 const p=f.p,t=metrics?performance.now():0
 const src=api.love_input(p,21)
 const a=metrics?performance.now():0
 const move=api.love_motion(p,21)
 const b=metrics?performance.now():0
 const event=api.love_contact(p,21)
 const reaction=event>1&&h[0]?api.love_react(p,21,...h):0
 if(!src||!move||!event)throw Error('Invalid simulation state')
 if(metrics){
  const end=performance.now()
  record(metrics,src===1?0:1,a-t);record(metrics,2,b-a);record(metrics,3,end-b)
  if(event>1)record(metrics,4,end-b)
  sample(metrics.steps,end-t)
 }
 f.event=event;f.reacted=reaction;f.src=src
 f.route=api.love_route(src,move,event,0)
 return f.route
}
function probe(api,from,target,scratch){
 return !!api.love_install(from.p,21,target.p,21,scratch.p,21)
}
function check(w,mod){
 verify(w)
 const api=boot(mod),a=frame(api).reset(raw(w)),b=frame(api).reset(raw(w)),scratch=frame(api)
 for(let i=0;i<720;i++){
  a.s[10]=b.s[10]=i<180?-1:(i*17)%3601
  advance(api,a,w.hook);advance(api,b,w.hook)
  if(!a.s.every((x,j)=>x===b.s[j])||!api.love_valid(a.p,21))throw Error('Frame '+i+' failed')
 }
 if(!probe(api,a,b,scratch))throw Error('Swap probe failed')
 return Array.from(a.s)
}
if(typeof module!=='undefined')module.exports={boot,frame,advance,verify,raw,check,clockset,probe,moduleOf}
