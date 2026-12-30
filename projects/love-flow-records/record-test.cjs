'use strict'
const fs=require('node:fs'),a=require('node:assert/strict'),{kernel,fresh,local,contract,suite,propagate}=require('./runtime')
const {createPool}=require('./processes.cjs')
const target=process.env.LOVE_TARGET==='stock'?'stock':'fork'
const call=kernel(fs.readFileSync('bin/'+target+'/flow.wasm')),ref=local(call)
const read=n=>fs.readFileSync('examples/'+n+'.love','utf8')
const before=read('freight'),upgrade=read('freight-next'),parse=s=>call('love_plan',s)
const v1=parse(before),v2=parse(upgrade)
const ev=value=>({name:'crates',value})
const check=async()=>{
 const pool=createPool()
 try{
  const send=pool.dispatch
  a.throws(()=>parse(read('freight-rename')),/Line 11 .*load does not supply value.kg/)
  a.throws(()=>parse(before.replace('count: value, ','')),/does not supply value.count/)
  a.throws(()=>parse(before.replace('count: value, ','kg: value, ')),/Duplicate field/)
  a.throws(()=>parse(before.replace('value.kg <=','value <=')),/carries a record/)
  a.throws(()=>parse(before.replace('load:kg','load:price')),/Missing record field/)
  a.throws(()=>parse(before.replace('kg: value * 6','kg: value * typo')),/Line 7/)
  a.throws(()=>parse(before.replace('kg: value * 6','kg: value * 6, __proto__: 0')),/Use \{/)
  a.throws(()=>parse(before.replace('process Lift','  emit load = 1\nprocess Lift')),/same fields/)
  a.throws(()=>parse(before.replace('process Lift','  emit load = { kg: value }\nprocess Lift')),/same fields/)
  a.throws(()=>parse(before.replace('value * 6','value / value').replace('    when value.kg <= 50','    when value.kg < 50').replace('  service alert on load','  service broken on load\n  service alert on load')),/Give this service a body/)
  const unused=before.replace('kg: value * 6','kg: value * 6, rate: 3')
  const compatible=parse(unused)
  contract(v1,v2)
  contract(v1,compatible)
  a.throws(()=>contract(compatible,v1),/Keep live record field load:rate/)
  a.throws(()=>contract(compatible,parse(unused.replace('rate:','price:'))),/Keep live record field load:rate/)
  a.throws(()=>contract(v1,parse(before.replace('emit overload = value.kg - 50','emit overload = { excess: value.kg - 50 }').replace('-> overload 4','-> overload:excess 4'))),/scalar contract/)
  const sample={service:v1.services[1],states:fresh(v1),event:{name:'load',value:{count:3}}}
  await a.rejects(send('Lift',sample),/Invalid record/)
  await a.rejects(send('Lift',{...sample,event:{name:'load',value:{count:3,kg:'18'}}}),/Invalid field/)
  for(const plan of [v1,v2]){
   const rows=await suite(plan,send)
   a.ok(rows.every(x=>x.pass));a.deepEqual(rows,await suite(plan,ref))
  }
  console.log('PASS '+target+' static shape, release gates, malformed delivery rejection and 11 declared checks')
  const many=parse('input x = 2\nprocess Dock\n service source on x\n emit joint = { n: value, k: 1 }\n emit joint = { k: 2, n: value }\nprocess Lift\n service read on joint\n emit ok = value.n + value.k')
  const r=await propagate(many,[],{name:'x',value:5},send)
  a.deepEqual(r.outputs,[{name:'ok',value:6},{name:'ok',value:7}])
  a.deepEqual(r.trace.map(t=>t.depth),[1,2,2])
  let states=fresh(v1),total=0,count=0,seed=7621
  for(let i=0;i<128;i++){
   seed=(1664525*seed+1013904223)>>>0
   const qty=seed%17,plan=i<64?v1:v2
   const input=ev(qty),snapshot=JSON.stringify(states)
   const result=await propagate(plan,states,input,send)
   a.equal(JSON.stringify(states),snapshot)
   a.deepEqual(result,await propagate(plan,states,input,ref))
   a.deepEqual(result.trace[0].effects[0].value,i<64?{count:qty,kg:qty*6}:{kg:qty*6,count:qty,cost:qty*3})
   const hits=result.trace.filter(t=>t.event.name==='load')
   a.equal(hits.length,i<64?2:3)
   a.ok(hits.every(t=>t.parent===0&&t.depth===2))
   if(qty*6<=50)total+=qty
   const expected=qty*6>50?[{name:'overload',value:qty*6-50}]:[]
   if(qty>0&&qty*6<=50)expected.push({name:"xo.loaded",value:total})
   if(i>=64)expected.push({name:'quoteTotal',value:qty*3})
   if(qty*6<=50)expected.push({name:'shown',value:qty*7})
   a.deepEqual(result.outputs,expected);a.equal(result.states[0].value,total)
   count+=result.trace.length;states=result.states
  }
  const saved=JSON.stringify(states)
  const broken=parse(before.replace('batch: value.count','batch: value.count / 0'))
  await a.rejects(propagate(broken,states,ev(3),send),/Line 13 .*zero divisor/)
  a.equal(JSON.stringify(states),saved)
  const resumed=await propagate(v2,states,ev(2),send)
  a.equal(resumed.states[0].value,total+2)
  a.equal(new Set(Object.values(pool.pids())).size,5)
  console.log('PASS '+target+' five processes, 128 inputs, '+count+' deliveries, additive swap, late fault keeps total '+total+', resumed at '+(total+2))
 }finally{pool.close()}
}
check().catch(e=>{console.error(e.stack.slice(0,1150));process.exitCode=1})
