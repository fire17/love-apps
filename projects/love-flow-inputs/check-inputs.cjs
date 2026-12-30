'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const {kernel,fresh,contract,local,suite,propagate,rehearse,migrations,aliases,literal}=require('./runtime')
const {createPool}=require('./processes.cjs')
const read=n=>fs.readFileSync('examples/'+n+'.love','utf8')
const target=process.env.LOVE_TARGET==='stock'?'stock':'fork'
const call=kernel(fs.readFileSync('bin/'+target+'/flow.wasm')),send=local(call),parse=t=>call('love_plan',t)
const source=read('print'),bad=read('print-rename'),newSource=read('print-v2')
const v1=parse(source),v2=parse(newSource),bug=parse(read('print-regression'))
const job=(pages,sets)=>({name:'job',value:{sets,pages}})
const actions=(...items)=>items.map(event=>({event}))
async function main(){
 assert.equal(v1.services[0].line,6)
 assert.equal(v1.tests[0].line,24)
 assert.throws(()=>parse(bad),/Line 12 .*ticket does not supply value.total/)
 for(const invalid of ['{a: 1, a: 2}','{constructor: 1}','{_: {x: 1}}','{a: 1.5}','{a: 1000000001}','{}']){
  assert.throws(()=>literal(invalid))
 }
 assert.throws(()=>parse(source.replace('test job { pages: 6, sets: 3 }','test job { pages: 6 }')),/Supply exactly/)
 assert.throws(()=>parse(source.replace('test job { pages: 6, sets: 3 }','test job 6')),/flat record/)
 assert.throws(()=>contract(v1,parse(source.replace('input job = { pages: 6','input job = { pages: 7'))),/Keep the original/)
 assert.throws(()=>contract(v1,parse(source.replace('test job { pages: 6','test job { pages: 7'))),/Keep the live test/)
 contract(v1,parse(source.replaceAll('pages: 6, sets: 3','sets: 3, pages: 6')))
 contract(v1,v2)
 const patch=migrations(v1,bad)
 assert.equal(patch.length,1);assert.equal(patch[0].key,'total')
 assert.equal(aliases(bad,patch,['sheets']),newSource)
 assert.throws(()=>aliases(bad,patch,['unknown']),/Select/)
 const wrong=parse(aliases(bad,patch,['pages']))
 assert.ok((await suite(wrong,send)).some(t=>!t.pass))
 for(const proposal of [v1,bug,v2]){
  const rows=await suite(proposal,send)
  assert.equal(rows.length,4);assert.ok(rows.every(t=>t.pass))
 }
 let sent=0
 for(const v of [null,[],3,{pages:1},{pages:1,sets:1,extra:0},{pages:1,sets:'2'},{pages:0,sets:1.25},{pages:1,sets:1e9+1}]){
  await assert.rejects(propagate(v1,[],{name:'job',value:v},()=>{sent++}),/Supply exactly|whole number/)
 }
 assert.equal(sent,0)
 const tape={initial:source,actions:actions(job(6,3),job(5,2))}
 const untouched=JSON.stringify(tape)
 const badReplay=await rehearse(tape,bug,parse,send)
 assert.equal(badReplay.differences,1);assert.equal(badReplay.example.count,2)
 assert.equal(badReplay.then[0].value,28);assert.equal(badReplay.now[0].value,29)
 const clean=await rehearse(tape,v2,parse,send)
 assert.equal(clean.count,2);assert.equal(clean.differences,0)
 assert.equal(JSON.stringify(tape),untouched)
 const fault=parse(source.replace('total: n','total: n / 0'))
 await assert.rejects(rehearse(tape,fault,parse,send),/Replay stopped at input 1/)
 await assert.rejects(rehearse({...tape,full:true},v2,parse,send),/incomplete/)
 const withRelease={initial:source,actions:[...tape.actions,{source:newSource},{event:job(4,1)}]}
 const after=await rehearse(withRelease,v2,parse,send)
 assert.equal(after.count,3);assert.equal(after.differences,0);assert.equal(after.now[0].value,32)
 const mixed=parse('input scalar = 1\ninput pair = { l: -4, r: 1 }\nprocess Math\nservice single on scalar\nemit one = value\nservice both on pair\nemit result = value.l + value.r\ntest scalar 2 -> one 2\ntest pair {r: 5, l: -7} -> result -2')
 assert.ok((await suite(mixed,send)).every(t=>t.pass))
 console.log('PASS',target,'8 malformed inputs rejected before dispatch, checked aliases, mixed input forms, hidden divergence, history and fault review')
 let state=fresh(v1),total=0,seed=918273,deliveries=0
 const pool=createPool()
 try{
  for(let i=0;i<96;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const pages=seed%15,sets=1+((seed>>>8)%7),plan=i<48?v1:v2
   const expected=pages*sets,event=job(pages,sets),before=JSON.stringify(state)
   const got=await propagate(plan,state,event,pool.dispatch)
   assert.deepEqual(got,await propagate(plan,state,event,send))
   assert.equal(JSON.stringify(state),before)
   assert.deepEqual(got.trace[0].event.value,{pages,sets})
   assert.deepEqual(got.trace[0].effects[1].value,i<48?{pages,total:expected}:{pages,sheets:expected,total:expected})
   if(expected<=24)total+=expected
   assert.equal(got.states[0].value,total)
   const outputs=expected>24?[{name:'overflow',value:expected-24}]:expected?[{name:'counter',value:total}]:[]
   assert.deepEqual(got.outputs,outputs)
   deliveries+=got.trace.length;state=got.states
  }
  assert.equal(new Set(Object.values(pool.pids())).size,4)
  console.log('PASS',target,'4 process roles, 96 inputs,',deliveries,'deliveries, swap after 48, independently checked state and outputs, total',total)
 }finally{pool.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1})
