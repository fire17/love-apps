const text=JSON.stringify,copy=structuredClone
let api
function connect(bytes){
 const m=new WebAssembly.Module(bytes)
 if(WebAssembly.Module.imports(m).length)throw Error('Unexpected host dependencies')
 api=new WebAssembly.Instance(m,{}).exports
 api.__wasm_call_ctors?.()
}
function run(method,d){
 const a=new TextEncoder().encode(text(d)),cap=1048576
 if(method==='love_stations'){if(a.length>cap)throw Error('This destination has reached 1 MiB. Save commands and reset it to continue.')}
 else if(a.length>65536)throw Error('A revision can contain at most 64 KiB.')
 const p=api.blood_alloc(a.length,16)>>>0,q=p?api.blood_alloc(cap,16)>>>0:0
 if(!p||!q){if(p)api.blood_free(p,a.length);throw Error('Unable to allocate the rehearsal buffer.')}
 try{
  new Uint8Array(api.memory.buffer,p,a.length).set(a)
  let n=api[method](p,a.length,q,cap)
  if(!n||n>cap)throw Error('The engine refused this request.')
  let r=JSON.parse(new TextDecoder().decode(new Uint8Array(api.memory.buffer,q,n)))
  if(r.error)throw Error(r.error)
  return r
 }finally{api.blood_free(p,a.length);api.blood_free(q,cap)}
}
const suite=d=>run('love_suite',d)
function snapshot(d,index){
 const plan=copy(d.plan)
 if(index>0){
  const w=d.worlds[index-1];plan.expected=w.expected
  for(const f of w.facts)plan.parts.find(p=>p.path===f.path).value=f.value
 }
 return plan
}
