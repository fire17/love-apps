const json=JSON.stringify,encoder=new TextEncoder(),decoder=new TextDecoder()
function engine(encoded){
 const m=new WebAssembly.Module(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)))
 if(WebAssembly.Module.imports(m).length)throw Error('Unexpected module requirements')
 function init(){
  const lib=new WebAssembly.Instance(m,{}).exports
  lib.__wasm_call_ctors?.();return lib
 }
 let lib=init()
 return (method,input)=>{
  const a=encoder.encode(json(input)),size=method==='love_monitor'?4194304:1048576
  if(a.length>1048576)throw Error('Request too large. Save the command log and reset the local rehearsal.')
  const api=lib,p=api.blood_alloc(a.length,16)>>>0,q=api.blood_alloc(size,16)>>>0
  if(!p||!q){lib=init();throw Error('Memory limit reached.')}
  try{
   new Uint8Array(api.memory.buffer,p,a.length).set(a)
   const n=api[method](p,a.length,q,size)
   if(!n||n>size)throw Error('Invalid or oversized request. Check the design and timeline.')
   const reply=JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,q,n)))
   if(reply.error)throw Error(reply.error)
   return reply
  }catch(e){if(e instanceof WebAssembly.RuntimeError){lib=init();throw Error('Love refused this operation. Your saved versions remain intact.')}throw e}
  finally{if(api===lib){api.blood_free(p,a.length);api.blood_free(q,size)}}
 }
}
const lab=engine(lab64),desk=engine(tools64)
const monitor=(trial,args={})=>desk('love_monitor',{trial,op:'open',code:'',path:'',index:0,wire:'',...args})
const commands=tape=>lab('love_stations',tape)
