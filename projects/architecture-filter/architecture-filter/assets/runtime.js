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
 return raw
}
if(typeof module!=='undefined')module.exports={kernel}
