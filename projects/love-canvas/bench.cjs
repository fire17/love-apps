const {boot,frame,advance,verify,raw,check,clockset,probe}=require('./engine.js'), fs=require('fs'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),os=require('os')
const worlds=require('./worlds.json'),n=36000
const compilers=['stock','fork']
const engines=compilers.map(c=>{
 const bytes=fs.readFileSync('bin/'+c+'/canvas.wasm'),mod=new WebAssembly.Module(bytes),api=boot(mod)
 return {api,f:frame(api),digest:createHash('sha256').update(bytes).digest('hex'),results:worlds.map(w=>check(w,mod))}
})
assert.deepEqual(engines[0].results,engines[1].results)
const input=Int32Array.from({length:n},(_,i)=>i%120<70?-1:Math.round((Math.sin(i/47)+1)*1800))
const sequence=(idx,w)=>{
 const {api,f}=engines[idx%2],hook=w.hook,metrics=idx===2?clockset():null
 f.reset(raw(w))
 const s=f.s,t=process.hrtime.bigint()
 let events=0
 for(let i=0;i<n;i++){
  s[10]=input[i]
  events+=advance(api,f,hook,metrics)
 }
 const time=Number(process.hrtime.bigint()-t)/n
 return {time,check:[...s,events]}
}
const order=[[0,1,2],[1,2,0],[2,0,1],[2,1,0],[0,2,1],[1,0,2]]
const data=worlds.map(w=>{
 let golden
 const trials=Array.from({length:24},(_,i)=>{
  const seq=order[i%6],ns=[]
  for(const idx of seq){
   const r=sequence(idx,w);if(!golden)golden=r.check
   assert.deepEqual(golden,r.check)
   ns[idx]=r.time
  }
  return {warmup:i<6,order:seq,ns}
 })
 const median=[0,1,2].map(idx=>{const a=trials.slice(6).map(t=>t.ns[idx]).sort((x,y)=>x-y);return (a[8]+a[9])/2})
 return {game:w.title,median,golden,trials}
})
fs.writeFileSync('evidence.json',JSON.stringify({host:[process.platform,process.arch,os.cpus()[0].model,process.version],n,labels:['Blood','Love','Love with timing'],digest:engines.map(e=>e.digest),data},null,2))
console.log(data.map(d=>d.median))
