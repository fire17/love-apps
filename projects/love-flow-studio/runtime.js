'use strict'
function kernel(bytes){
 const module=bytes instanceof WebAssembly.Module?bytes:new WebAssembly.Module(bytes)
 if(WebAssembly.Module.imports(module).length)throw Error('Unexpected engine imports')
 let api,src,out
 const reset=()=>{api=new WebAssembly.Instance(module,{}).exports;api.__wasm_call_ctors?.();src=api.blood_alloc(262144,16);out=api.blood_alloc(1048576,16);if(!src||!out)throw Error('Cannot allocate engine buffers')}
 reset()
 const encoder=new TextEncoder(),decoder=new TextDecoder()
 return (method,input)=>{
  const text=method==='love_plan'?input:JSON.stringify(input),data=encoder.encode(text)
  if(data.length>(method==='love_plan'?32768:262144))throw Error('Exceeded the source or message size limit')
  try{
   new Uint8Array(api.memory.buffer,src,data.length).set(data)
   const n=api[method](src,data.length,out,1048576)
   if(!n||n>1048576)throw Error('Invalid response size')
   const r=JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,out,n)))
   if(r.error)throw Error((r.line?'Line '+r.line+' · ':'')+r.error)
   return r
  }catch(e){if(e instanceof WebAssembly.RuntimeError){reset();throw Error('The Love engine stopped this event. No state committed.')}throw e}
 }
}
const fresh=(plan,prior=[])=>plan.states.map(s=>({name:s.name,value:prior.find(p=>p.name===s.name)?.value??s.value}))
const groups=p=>[...new Set(p.services.map(s=>s.process))]
const sig=t=>[t.input.name,t.input.value,t.expect.name,t.expect.value].join('|')
function contract(old,plan){
 if(!plan.tests.length)throw Error('Add a test to promote this design.')
 if(plan.services.some(s=>s.mock))throw Error('Replace each mock with a service before promoting.')
 if(!old)return
 for(const field of ['inputs','states'])for(const a of old[field]){
  if(!plan[field].some(s=>a.name===s.name&&a.value===s.value))throw Error('Keep the original '+a.name+' declaration or start a separate system.')
 }
 for(const t of old.tests)if(!plan.tests.some(a=>sig(a)===sig(t)))throw Error('Keep the live test on '+t.expect.name+'.')
}
// One delivery wave observes one immutable snapshot. Multiple writers to
// one field within a wave abort the whole input, independent of reply order.
async function propagate(plan,prior,event,dispatch){
 if(!plan.inputs.some(i=>i.name===event.name))throw Error('Unknown input '+event.name)
 if(!Number.isInteger(event.value)||Math.abs(event.value)>1e9)throw Error('Use a whole number from −1 billion to 1 billion.')
 const states=fresh(plan,prior),topics=new Map(),trace=[],outputs=[]
 for(const s of plan.services){if(!topics.has(s.trigger))topics.set(s.trigger,[]);topics.get(s.trigger).push(s)}
 let queue=[{event,by:'$input',parent:-1}],count=0,depth=0
 while(queue.length){
  if(queue.length>512||++depth>64)throw Error('Feedback exceeded 64 waves or 512 messages. State rolled back.')
  const tasks=[]
  for(const msg of queue){
   const listeners=topics.get(msg.event.name)
   if(!listeners){outputs.push(msg.event);continue}
   for(const service of listeners)tasks.push({service,...msg})
  }
  if((count+=tasks.length)>256)throw Error('Delivery budget exceeded. State rolled back.')
  const results=await Promise.all(tasks.map(({service,event})=>dispatch(service.process,{service,states,event})))
  queue=[]
  const writers=new Map()
  for(let i=0;i<tasks.length;i++){
   const {service,event,by,parent}=tasks[i],{effects,stopped}=results[i],index=trace.length
   trace.push({process:service.process,service:service.name,by,parent,depth,event,stopped,effects})
   for(const e of effects){
    if(e.kind==='set'||e.kind==='same'){
     if(writers.has(e.name)&&writers.get(e.name)!==index)throw Error('Concurrent writes to '+e.name+' in wave '+depth+'. State rolled back.')
     writers.set(e.name,index)
     states.find(s=>s.name===e.name).value=e.value
    }
    if(e.kind==='emit'||e.kind==='set'){
     const fired={name:e.name,value:e.value}
     queue.push({event:fired,by:service.name,parent:index})
     if(queue.length>512)throw Error('Message budget exceeded. State rolled back.')
    }
   }
  }
 }
 return {states,trace,outputs}
}
async function suite(plan,dispatch){
 const cases=[]
 for(const test of plan.tests){
  const r=await propagate(plan,[],test.input,dispatch),key=test.expect.name
  const actual=r.states.find(s=>s.name===key)?.value??r.trace.flatMap(x=>x.effects).filter(e=>e.kind==='emit'&&e.name===key).at(-1)?.value
  cases.push({line:test.line,name:key,actual:actual??null,wanted:test.expect.value,pass:actual===test.expect.value})
 }
 return cases
}
const local=call=>(name,q)=>call('love_deliver',q)
if(typeof module!=='undefined')module.exports={kernel,fresh,groups,sig,contract,propagate,suite,local}
