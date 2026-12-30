const fs=require('fs'),assert=require('node:assert/strict'),{spawnSync}=require('child_process')
eval(fs.readFileSync('wasm.js','utf8')+`
connect(fs.readFileSync('bin/love-lab.wasm'))
let n=0
function audit(input,exit){
 const res=spawnSync('bin/love-rehearse',{input,encoding:'utf8'})
 assert.equal(res.status,exit,JSON.stringify([exit,res.status,res.signal,res.stderr,res.stdout.slice(0,175)]))
 n++
 if(exit<2)return JSON.parse(res.stdout)
}
for(const name of ['memory','checkout','release','mine']){
 const b=JSON.parse(fs.readFileSync(name==='mine'?'mine.json':'love/lab/designs/'+name+'.json'))
 for(let i=1;i<=b.revisions.length;i++){
  const revisions=b.revisions.slice(0,i)
  const expected=revisions.map(v=>({title:v.title,evidence:suite(v.design)}))
  const report=audit(text({...b,revisions}),expected.at(-1).evidence.ready?0:1)
  assert.deepEqual(report,expected)
 }
 console.log(name,b.revisions.length,'Workshop revisions matched native reports, including exit status')
 const broken=copy(b);broken.revisions.at(-1).design.plan.output='bad.output'
 audit(text(broken),2)
}
for(const x of ['bad','{}','[]','{"format":"love.workshop/1","title":"No","revisions":[]}',Buffer.from([254,255])])audit(x,2)
console.log('PASS',n,'native runner invocations')
`)
