'use strict'
// The parent schedules message waves. Child isolates speak JSON on the
// bidirectional channel provided by child_process.fork (Unix socketpair on macOS).
const fs=require('node:fs'),path=require('node:path'),{fork}=require('node:child_process')
const {literal,kernel,fresh,groups,propagate,contract,suite,local}=require('./runtime')
const bytes=fs.readFileSync(path.join(__dirname,'bin',process.env.LOVE_TARGET==='stock'?'stock':'fork','flow.wasm'))
const call=kernel(bytes)
if(process.argv[2]==='--child'&&process.send){
 process.on('message',({id,q})=>{
  try{process.send({id,data:call('love_deliver',q)})}catch(e){process.send({id,error:e.message})}
 })
 process.on('disconnect',()=>process.exit(0))
}else if(require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=2})
function createPool(){
 const devices=new Map()
 let sequence=0
 function get(name){
  if(devices.has(name))return devices.get(name)
  if(devices.size>=16)throw Error('Process pool limit of 16 reached.')
  const child=fork(__filename,['--child'],{stdio:['ignore','ignore','inherit','ipc'],execArgv:[]})
  const waiters=new Map()
  child.on('message',r=>{
   const task=waiters.get(r.id);if(!task)return
   waiters.delete(r.id);clearTimeout(task.timer)
   if(r.error)task.reject(Error(r.error));else task.resolve(r.data)
  })
  function fail(){for(const t of waiters.values()){clearTimeout(t.timer);t.reject(Error('Process stopped before completing delivery.'))}waiters.clear();devices.delete(name)}
  child.once('error',fail);child.once('exit',fail)
  const device={child,send(q){
   return new Promise((resolve,reject)=>{
    const id=++sequence,timer=setTimeout(()=>{waiters.delete(id);reject(Error('Delivery timeout'))},30000)
    waiters.set(id,{resolve,reject,timer});child.send({id,q})
   })
  }}
  devices.set(name,device);return device
 }
 return {dispatch:(name,q)=>get(name).send(q),pids:()=>Object.fromEntries([...devices].map(([k,v])=>[k,v.child.pid])),
  close(){for(const d of devices.values())if(d.child.connected)d.child.disconnect()}}
}
async function main(){
 const args=process.argv.slice(2),file=args.shift()
 if(!file)throw Error('node processes.cjs examples/dispatch.love order=3 order=8 OR node processes.cjs session.json')
 const body=fs.readFileSync(file,'utf8')
 const session=path.extname(file)==='.json'?JSON.parse(body):{format:'love.trace/1',initial:body,actions:args.map(pair=>{
  const m=/^([a-zA-Z0-9_.]+)=(-?\d+|\{[^{}]+\})$/.exec(pair)
  if(!m)throw Error('Send inputs as topic=whole_number or topic={field: integer}.')
  return {event:{name:m[1],value:m[2].startsWith('{')?literal(m[2]):Number(m[2])}}
 })}
 if(session.format!=='love.trace/1'||!Array.isArray(session.actions)||session.actions.length>4096)throw Error('Invalid session')
 const pool=createPool()
 try{
  let plan=call('love_plan',session.initial),states=fresh(plan)
  const actions=[],checks=await suite(plan,pool.dispatch)
  const baseline=await suite(plan,local(call))
  if(JSON.stringify(checks)!==JSON.stringify(baseline))throw Error('Process suite mismatch')
  for(const item of session.actions){
   if(typeof item.source==='string'){
    const candidate=call('love_plan',item.source)
    contract(plan,candidate)
    const results=await suite(candidate,pool.dispatch)
    if(results.some(v=>!v.pass))throw Error('Refused revision: check failed')
    states=fresh(candidate,states);plan=candidate
    actions.push({release:plan.title,checks:results,states})
   }else{
    const result=await propagate(plan,states,item.event,pool.dispatch)
    const expected=await propagate(plan,states,item.event,local(call))
    if(JSON.stringify(result)!==JSON.stringify(expected))throw Error('Process trace mismatch')
    states=result.states;actions.push({event:item.event,...result})
   }
  }
  if(session.final&&JSON.stringify(session.final)!==JSON.stringify(states))throw Error('Final state differs from browser recording')
  console.log(JSON.stringify({format:'love.result/1',pids:pool.pids(),checks,actions,states},null,2))
  if(checks.some(v=>!v.pass))process.exitCode=1
 }finally{pool.close()}
}
module.exports={createPool}
