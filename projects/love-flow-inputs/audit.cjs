'use strict'
// Recompute every recorded release comparison from the inputs that preceded it.
// Use the separate OS replay to verify worker behavior and final state.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {kernel,contract,local,suite,rehearse,propagate,fresh}=require('./runtime')
async function audit(session,build){
 if(session.format!=='love.trace/1'||session.full||!Array.isArray(session.actions)||session.actions.length>4096)throw Error('Incomplete session')
 const call=kernel(fs.readFileSync('bin/'+build+'/flow.wasm')),parse=s=>call('love_plan',s),dispatch=local(call)
 const past={initial:session.initial,actions:[]},reviews=[]
 let plan=parse(past.initial),state=fresh(plan)
 for(const entry of session.actions){
  if(typeof entry.source==='string'){
   const candidate=parse(entry.source)
   contract(plan,candidate)
   assert.ok((await suite(candidate,dispatch)).every(c=>c.pass),'A candidate example failed')
   const check=await rehearse(past,candidate,parse,dispatch)
   const expected={count:check.count,differences:check.differences,first:check.example,accepted:check.differences>0}
   assert.deepEqual(check.then,state,'Prior state mismatch')
   assert.deepEqual(entry.review,expected,'Release review mismatch')
   reviews.push(expected)
   state=fresh(candidate,state);plan=candidate
  }else{
   state=(await propagate(plan,state,entry.event,dispatch)).states
  }
  past.actions.push(entry)
 }
 assert.deepEqual(state,session.final,'Final state mismatch')
 return {reviews,state}
}
module.exports={audit}
if(require.main===module)(async()=>{
 const tape=JSON.parse(fs.readFileSync(process.argv[2]||'print-session.json','utf8'))
 const fork=await audit(tape,'fork'),stock=await audit(tape,'stock')
 assert.deepEqual(fork,stock)
 console.log(JSON.stringify(fork))
 if(tape.actions.some(x=>x.review)){
  const changed=structuredClone(tape)
  changed.actions.find(e=>e.review).review.count++
  await assert.rejects(audit(changed,'fork'),/Release review mismatch/)
  console.log('PASS mismatched replay count rejected')
 }
})().catch(e=>{console.error(e.message);process.exitCode=1})
