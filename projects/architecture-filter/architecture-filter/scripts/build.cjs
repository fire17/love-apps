'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const asset=name=>fs.readFileSync(path.join(__dirname,'../assets',name))
const engine=require('../assets/bridge.js')(asset('filter.wasm')),flow=require('../assets/runtime.js')
const call=flow.kernel(asset('filter.wasm'))
const command=(action,source,generation=0,name='',value=0)=>({action,source,generation,name,value,owner:'',incident:0})
function checked(events){
  const r=call('af_run',events)
  assert(r.ok,r.message)
  return r
}
const nonempty=x=>typeof x==='string'&&x.trim().length
const unique=a=>assert(a.every(nonempty)&&new Set(a).size===a.length,'Expected distinct nonempty IDs')
const need=(o,keys)=>{for(const k of keys.split(' '))assert(nonempty(o[k]),'Missing '+k+' on '+o.id)}
function review(s){
  need(s,'id title scope')
  unique(s.topics);assert(s.topics.length>0)
  unique(s.sources.map(x=>x.id));unique(s.claims.map(x=>x.id))
  const refs=new Map(s.sources.map(x=>[x.id,x])),used=new Set()
  for(const x of s.sources){need(x,'id message role text');assert(['user','agent','context'].includes(x.role))}
  for(const x of s.claims){
    need(x,'id title why topic role side phase state kind')
    assert(s.topics.includes(x.topic)&&['user','agent','analyst'].includes(x.role)&&['what','how'].includes(x.side))
    assert(['now','gated','later'].includes(x.phase)&&['active','superseded','withdrawn'].includes(x.state))
    assert(Number.isInteger(x.level)&&x.level>=0&&x.level<=4)
    assert((x.level===0)===(x.role==='analyst'),'Reserve level zero for uncounted inferences')
    assert(x.refs?.length);unique(x.refs)
    for(const id of x.refs){
      const src=refs.get(id);assert(src&&!src.disposition,'Missing or disposed source '+id)
      if(x.role!=='analyst')assert(src.role===x.role,'Speaker mismatch on '+x.id)
      used.add(id)
    }
    for(const other of x.links||[])assert(other!==x.id&&s.claims.some(y=>y.id===other),'Unknown link '+other)
  }
  for(const x of s.sources)assert(used.has(x.id)||nonempty(x.disposition),'Unaccounted source '+x.id)
  if(s.graph){
    const g=s.graph;assert(g.nodes.length);unique(g.nodes.map(n=>n.id))
    const ids=new Set(g.nodes.map(n=>n.id)),claims=new Set(s.claims.map(c=>c.id))
    for(const n of g.nodes){need(n,'title status note');assert([n.col,n.row].every(v=>Number.isInteger(v)&&v>=0))}
    for(const e of g.edges){need(e,'label note');assert(ids.has(e.from)&&ids.has(e.to))}
    for(const q of [...g.nodes,...g.edges])assert(q.refs.every(id=>claims.has(id)))
  }
  const pick=engine.pick(s.claims,s.topics)
  s.metrics={all:pick(),now:pick(-1,-1,0),gated:pick(-1,-1,1),later:pick(-1,-1,2),direct:pick(-1,4),topics:s.topics.map((topic,i)=>({topic,...pick(-1,-1,-1,i)}))}
  return s
}
async function render(s,out){
  review(s)
  if(s.flow){
    const plan=call('love_plan',s.flow)
    const draft=plan.services.some(x=>x.mock)
    const base=command('swap',s.flow)
    if(!draft)assert.equal(checked([base]).tests,plan.tests.length)
    s.tests=plan.tests.map(t=>{
      const {name,value}=t.input
      const r=checked(draft?[command('simulate',s.flow,0,name,value)]:[base,command('send','',1,name,value)])
      const signal=t.expect.name
      const actual=r.states.find(x=>x.name===signal)?.value??r.trace.findLast(x=>x.kind==='emit'&&x.topic===signal)?.value
      return {line:t.line,name:signal,actual:actual??null,wanted:t.expect.value,pass:actual===t.expect.value}
    })
    assert(s.tests.length&&s.tests.every(t=>t.pass),'Check Flow tests')
    s.routes=plan.routes
    if(s.demo){
      const install=command('swap',s.demo.base)
      checked([install,command('swap',s.demo.upgrade,1)])
      checked([install,command('swap',s.demo.fault,1)])
    }
  }
  if(!out)return s
  fs.mkdirSync(out,{recursive:true})
  const safe=JSON.stringify(s).replace(/</g,'\\u003c')
  const fields={DATA:safe,WASM:asset('filter.wasm').toString('base64'),FONT:asset('Rubik.ttf').toString('base64'),RUNTIME:asset('runtime.js'),BRIDGE:asset('bridge.js'),STYLE:asset('style.css'),HOST:asset('viewer.js'),LICENSE:['Love-LICENSE.txt','Agent-Wayz-LICENSE.txt','Rubik-OFL.txt'].map(k=>asset(k)).join('\n')}
  const html=asset('viewer.html').toString().replace(/@@([A-Z]+)@@/g,(_,key)=>fields[key])
  fs.writeFileSync(path.join(out,'Architecture.html'),html)
  fs.writeFileSync(path.join(out,'Architecture.json'),JSON.stringify(s,null,2))
  if(s.flow)fs.writeFileSync(path.join(out,'Architecture.love'),s.flow)
  return s
}
module.exports={review,render,engine}
if(require.main===module)render(JSON.parse(fs.readFileSync(process.argv[2])),process.argv[3]).then(s=>console.log(JSON.stringify(s.metrics.all))).catch(e=>{console.error(e);process.exitCode=1})
