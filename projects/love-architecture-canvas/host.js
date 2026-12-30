const $=id=>document.getElementById(id),copy=o=>JSON.parse(JSON.stringify(o))
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const show=x=>x===''?'Empty':esc(x)
function makeEngine(bytes){
 const m=new WebAssembly.Module(bytes)
 if(WebAssembly.Module.imports(m).length)throw Error('Unexpected imports')
 let a,addr,out
 function start(){
  a=new WebAssembly.Instance(m,{}).exports;a.__wasm_call_ctors?.()
  addr=a.blood_alloc(262144,16);out=a.blood_alloc(4194304,16)
  if(!addr||!out)throw Error('Memory unavailable')
 }
 start()
 return function call(method,input){
  const data=new TextEncoder().encode(JSON.stringify(input))
  if(data.length>262144)throw Error('This operation exceeds 256 KiB.')
  try{
   new Uint8Array(a.memory.buffer,addr,data.length).set(data)
   const size=a[method](addr,data.length,out,4194304)
   if(!size||size>4194304)throw Error('Unsupported request or oversized response.')
   let reply=JSON.parse(new TextDecoder().decode(new Uint8Array(a.memory.buffer,out,size)))
   if(reply.error)throw Error(reply.error)
   return reply
  }catch(e){if(e instanceof WebAssembly.RuntimeError){start();throw Error('The engine stopped this edit. Your previous design is intact.')}throw e}
 }
}
const measure=(call,design,previous='',current='Base',code='')=>call('love_map',{design,previous,current,code})
const gate=(call,active,draft)=>call('love_release_map',{active,draft})
if(typeof module!=='undefined')module.exports={makeEngine,measure,gate}
function propose(call,design){
 const before=measure(call,design)
 const failed=before.evidence.cases.filter(w=>!w.passes).map(w=>w.name)
 if(!failed.length)throw Error('All Worlds pass. Check any mocks before release.')
 const suggestion=call('love_workbench',{design,draft:before.source,focus:design.plan.output,world:failed[0],selected:failed,mode:'Hybrid',op:'suggest',arg:''})
 if(suggestion.state.draft===before.source){
  const seen=new Map()
  for(let w of [{name:'Base',expected:design.plan.expected,facts:[]},...design.worlds]){
   const key=JSON.stringify(design.plan.parts.filter(p=>p.kind==='input').map(p=>w.facts.find(f=>f.path===p.path)?.value??p.value))
   if(seen.has(key)&&seen.get(key).expected!==w.expected)throw Error(seen.get(key).name+' and '+w.name+' have identical inputs but need different outputs. Add a distinguishing input.')
   seen.set(key,w)
  }
  throw Error('No passing single edit found within the search limit. Check for mocks and missing information.')
 }
 const after=measure(call,design,'','Base',suggestion.state.draft)
 const candidate=gate(call,design,{...design,plan:after.plan})
 const path=suggestion.state.focus
 const i=design.plan.parts.findIndex(p=>p.path===path)
 const differences=before.evidence.cases.flatMap((c,j)=>c.result===after.evidence.cases[j].result?[]:[{world:c.name,from:c.result,to:after.evidence.cases[j].result}])
 if(differences.some(v=>!failed.includes(v.world)))throw Error('A passing answer changed.')
 return {path,candidate,differences,oldLine:before.source.split('\n')[i],newLine:after.source.split('\n')[i]}
}
if(typeof module!=='undefined')module.exports.propose=propose
