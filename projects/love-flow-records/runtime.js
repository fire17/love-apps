'use strict'
function kernel(bytes){
 const module=bytes instanceof WebAssembly.Module?bytes:new WebAssembly.Module(bytes)
 if(WebAssembly.Module.imports(module).length)throw Error('Unexpected engine imports')
 let api,src,out
 const reset=()=>{api=new WebAssembly.Instance(module,{}).exports;api.__wasm_call_ctors?.();src=api.blood_alloc(262144,16);out=api.blood_alloc(1048576,16);if(!src||!out)throw Error('Cannot allocate engine buffers')}
 reset()
 const encoder=new TextEncoder(),decoder=new TextDecoder()
 const raw=(method,input)=>{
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
 // Transfer one structured event to the chosen worker. This adapter runs
 // inside that worker, so a record can never become N independent messages.
 function deliver(q){
  const {service,event}=q,states=q.states.slice(),fields=service.receives||[]
  if(fields.length){
   const v=event.value
   if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==fields.length)throw Error('Invalid record on '+event.name)
   for(const f of fields){
    if(!Object.hasOwn(v,f)||!Number.isInteger(v[f])||Math.abs(v[f])>1e9)throw Error('Invalid field '+event.name+':'+f)
    states.push({name:'value.'+f,value:v[f]})
   }
  }else if(!Number.isInteger(event.value))throw Error('Expected a scalar on '+event.name)
  const steps=service.steps.flatMap(op=>op.fields?op.fields.map(f=>({kind:'emit',name:op.name,line:op.line,terms:f.terms})):[op])
  const {receives,...clean}=service
  const r=raw('love_deliver',{service:{...clean,steps},states,event:{name:event.name,value:fields.length?0:event.value}})
  const effects=[]
  let i=0
  for(const op of service.steps){
   if(i===r.effects.length)break
   const effect=r.effects[i]
   if(!op.fields){effects.push(effect);i++;continue}
   const entries=op.fields.map(f=>{
    const e=r.effects[i++]
    if(!e||e.line!==op.line||e.name!==op.name||e.kind!=='emit')throw Error('Incomplete record on '+op.name)
    return [f.name,e.value]
   })
   effects.push({...effect,value:Object.fromEntries(entries)})
  }
  return {effects,stopped:r.stopped}
 }
 return (method,input)=>{
  if(method==='love_plan'&&/^\s*emit\s+\S+\s*=\s*\{/m.test(input))return planRecords(input,raw)
  if(method==='love_deliver'&&(input?.service?.receives||input?.service?.steps?.some(s=>s.fields)))return deliver(input)
  return raw(method,input)
 }
}
const fresh=(plan,prior=[])=>plan.states.map(s=>({name:s.name,value:prior.find(p=>p.name===s.name)?.value??s.value}))
const groups=p=>[...new Set(p.services.map(s=>s.process))]
const sig=t=>[t.input.name,t.input.value,t.expect.name,t.expect.value].join('|')
function contract(old,plan){
 if(!plan.tests.length)throw Error('Add a test to promote this design.')
 if(plan.services.some(s=>s.mock))throw Error('Replace each mock with a service before promoting.')
 if(!old)return
 for(const topic of old.records||[]){
  const candidate=plan.records?.find(r=>r.name===topic.name)
  for(const field of topic.fields)if(!candidate?.fields.includes(field))
   throw Error('Keep live record field '+topic.name+':'+field+'. Add an alias before retiring it.')
 }
 for(const topic of plan.records||[])if(!old.records?.some(r=>r.name===topic.name)&&old.services.some(s=>s.steps.some(t=>t.kind==='emit'&&t.name===topic.name)))
  throw Error('Keep the scalar contract on '+topic.name+' or publish the record on a new topic.')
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
  const [topic,field]=key.split(':')
  const signal=r.states.find(s=>s.name===topic)?.value??r.trace.flatMap(x=>x.effects).filter(e=>e.kind==='emit'&&e.name===topic).at(-1)?.value
  const actual=field?signal?.[field]:signal
  cases.push({line:test.line,name:key,actual:actual??null,wanted:test.expect.value,pass:actual===test.expect.value})
 }
 return cases
}
const local=call=>(name,q)=>call('love_deliver',q)
if(typeof module!=='undefined')module.exports={kernel,fresh,groups,sig,contract,propagate,suite,local}

// Flow Studio record syntax targets the checked scalar ABI. Every numeric
// expression is checked and evaluated by the unmodified Love module.
function planRecords(source,raw){
 if(new TextEncoder().encode(source).length>32768)throw Error('Source exceeds 32 KiB')
 const lines=source.split('\n'),shapes=new Map(),emits=new Map(),checks=new Map()
 const bad=(line,msg)=>{throw Error('Line '+line+' · '+msg)}
 const same=(a,b)=>a.length===b.length&&a.every(k=>b.includes(k))
 for(const [i,l] of lines.entries()){
  const line=i+1,text=l.trim()
  if(!text||/^(#|\/\/)/.test(text))continue
  if(/^(?:state|let|set)\s+value\./.test(text))bad(line,'Reserve value.field for incoming record fields.')
  const m=/^emit\s+(\S+)\s*=\s*(.*)$/.exec(text)
  if(!m)continue
  const [,name,rhs]=m
  let keys=[]
  if(rhs.startsWith('{')){
   if(!rhs.endsWith('}'))bad(line,'Close the record with }.')
   const fields=rhs.slice(1,-1).split(',').map(s=>{
    const f=/^\s*([A-Za-z_][A-Za-z_0-9]{0,47})\s*:\s*([^{}:,]+?)\s*$/.exec(s)
    if(!f||!f[2].trim()||['__proto__','prototype','constructor'].includes(f[1]))bad(line,'Use { field: expression, other: expression }.')
    if(keys.includes(f[1]))bad(line,'Duplicate field '+f[1]+' on '+name+'.')
    keys.push(f[1]);return {name:f[1],text:f[2].trim()}
   })
   if(fields.length>16)bad(line,'Use at most 16 fields per record.')
   emits.set(line,{name,fields,rhs})
  }
  if(shapes.has(name)&&!same(shapes.get(name),keys))bad(line,'All producers of '+name+' must emit the same fields.')
  shapes.set(name,keys)
 }
 const generated=[],mapping=[0],synthetic=new Set()
 const put=(line,text)=>{mapping.push(line);generated.push(text)}
 let current='',active=[]
 for(const [i,l] of lines.entries()){
  const line=i+1,text=l.trim(),emit=emits.get(line)
  const head=/^(?:service|mock)\s+\S+\s+on\s+(\S+)$/.exec(text)
  if(head){
   current=head[1];active=shapes.get(current)||[]
   put(line,l)
   for(const field of active){
    put(line,'let value.'+field+' = 0')
    synthetic.add(generated.length)
   }
   continue
  }
  const test=/^test\s+(\S+)\s+(\S+)\s+->\s+(\S+)\s+(\S+)$/.exec(text)
  if(test){
   const [,input,v,key,want]=test,[topic,field,...rest]=key.split(':')
   if(key.includes(':')){
    if(rest.length||!shapes.get(topic)?.includes(field))bad(line,'Missing record field '+key+' in test.')
    checks.set(line,key);put(line,'test '+input+' '+v+' -> '+topic+' '+want);continue
   }
   if(shapes.get(key)?.length)bad(line,'Select one field to test, for example '+key+':'+shapes.get(key)[0]+'.')
  }
  const validate=expr=>{
   for(const term of expr.split(/\s+/)){
    if(term==='value'&&active.length)bad(line,current+' carries a record. Read value.'+active[0]+' instead of value.')
    if(term.startsWith('value.')&&!active.includes(term.slice(6)))bad(line,current+' does not supply '+term+'. Available fields: '+(active.join(', ')||'none')+'.')
   }
  }
  if(emit)for(const field of emit.fields){
   validate(field.text)
   put(line,'emit '+emit.name+' = '+field.text)
  }else{
   if(/^(?:when|let|set|emit)\s/.test(text))validate(text.startsWith('when')?text.slice(4):text.slice(text.indexOf('=')+1))
   put(line,l)
  }
 }
 let p
 try{p=raw('love_plan',generated.join('\n'))}catch(e){
  throw Error(e.message.replace(/^Line (\d+)/,(_,n)=>'Line '+(mapping[n]||n)))
 }
 for(const s of p.services){
  s.line=mapping[s.line]
  const fields=shapes.get(s.trigger)
  if(fields?.length)s.receives=fields
  const ops=s.steps.filter(x=>!synthetic.has(x.line))
  if(!ops.length)bad(s.line,'Give this service a body.')
  s.steps=[]
  for(let i=0;i<ops.length;i++){
   const op=ops[i],line=mapping[op.line],emit=emits.get(line)
   if(!emit){s.steps.push({...op,line});continue}
   const fields=emit.fields.map((f,k)=>({name:f.name,terms:ops[i+k].terms}))
   s.steps.push({...op,line,fields,terms:[emit.rhs]})
   i+=fields.length-1
  }
 }
 for(const t of p.tests){t.line=mapping[t.line];if(checks.has(t.line))t.expect.name=checks.get(t.line)}
 p.records=[...shapes].filter(([,f])=>f.length).map(([name,fields])=>({name,fields}))
 return p
}
function displayValue(n){
 return typeof n==='object'&&n?Object.entries(n).map(([f,v])=>f+' '+v).join(' · '):String(n)
}
