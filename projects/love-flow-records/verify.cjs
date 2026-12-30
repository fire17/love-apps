const fs=require('node:fs'),assert=require('node:assert/strict')
const {kernel,propagate,contract,suite,local}=require('./runtime')
const {createPool}=require('./processes.cjs')
const read=name=>fs.readFileSync('examples/'+name+'.love','utf8')
const io=(name,value)=>({name,value})
const all=async()=>{
 const pool=createPool()
 try{
  for(const name of ['stock','fork']){
   const call=kernel(fs.readFileSync('bin/'+name+'/flow.wasm')),direct=local(call)
   const compile=src=>call('love_plan',src),plan=compile(read('dispatch'))
   const cases=await suite(plan,direct)
   assert.equal(cases.length,4);assert(cases.every(x=>x.pass))
   const fault=await suite(compile(read('broken')),direct)
   assert.equal(fault.filter(c=>!c.pass).length,1);assert.equal(fault.at(-1).actual,96)
   assert.throws(()=>contract(plan,compile(read('stand-in'))),/mock/)
   assert.throws(()=>contract(plan,compile(read('dispatch').replace('-> sales 0','-> sales 96'))),/test/)
   assert.throws(()=>contract(plan,compile(read('dispatch').replace('state sales = 0','state sales = 10'))),/sales/)
   const state=[io('sales',37)]
   const late=compile(read('dispatch').replace('emit paid = value / 12','emit paid = value / 0'))
   const writer=compile(read('dispatch').replace('when value > 60','set sales = 0'))
   const cycle=compile('input x = 1\nstate n = 0\nprocess A\nservice seed on x\nset n = value\nservice loop on n\nset n = value + 1')
   const greenhouse=compile(read('greenhouse'))
   const order=io('order',3)
   for(const send of [direct,pool.dispatch]){
    await assert.rejects(propagate(late,state,order,send),/zero divisor/)
    await assert.rejects(propagate(writer,state,order,send),/Concurrent writes/)
    await assert.rejects(propagate(cycle,[],io('x',2),send),/64 waves/)
    assert.deepEqual(state,[io('sales',37)])
    const a=await propagate(greenhouse,[],io('sensor.heat',29),send)
    assert.deepEqual(a.outputs,[io('running',300)])
    const b=await propagate(greenhouse,a.states,io('sensor.heat',29),send)
    assert.equal(b.trace.length,1)
    assert.equal(b.trace[0].effects.at(-1).kind,'same')
    const event=await propagate(plan,state,order,send)
    const next=await propagate(plan,event.states,order,send)
    assert.deepEqual(next.states,[io('sales',109)])
    assert.deepEqual(next.outputs,[io('display',109),io('label',3)])
   }
   let seed=736128,states=state,sum=37
   for(let i=0;i<120;i++){
    seed=(1664525*seed+1013904223)>>>0
    const qty=seed%11,input=io('order',qty)
    const candidate=await propagate(plan,states,input,pool.dispatch)
    const instant=await propagate(plan,states,input,direct)
    assert.deepEqual(candidate,instant)
    states=candidate.states
    if(qty<=5)sum+=qty*12
    assert.equal(states[0].value,sum)
    assert.deepEqual(candidate.outputs,qty>5?[io('hold',qty*12)]:qty?[io('display',sum),io('label',qty)]:[io('label',0)])
   }
   console.log('PASS',name,'120 ordered inputs, complete traces, independent charges, repeated data, mocks, guards, abort on late fault, collision and cycle')
  }
  const pids=Object.values(pool.pids())
  assert.equal(new Set(pids).size,pids.length);assert(pids.length>=4)
  console.log('PASS',pids.length,'separate worker processes')
 }finally{pool.close()}
}
all().catch(e=>{console.error(e.stack);process.exitCode=1})
