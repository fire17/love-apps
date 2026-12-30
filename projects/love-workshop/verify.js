connect(fs.readFileSync('bin/love-lab.wasm'))
const samples={}
for(const name of ['memory','checkout','release']){
 const b=JSON.parse(fs.readFileSync('love/lab/designs/'+name+'.json'))
 const path=[]
 for(let rev of b.revisions){
   let r=suite(rev.design)
   for(let [j,c] of r.cases.entries()){
     let one=run('love_plan',snapshot(rev.design,j))
     assert.equal(c.result,one.result)
     assert.equal(c.passes,one.passes)
   }
   const misses=r.cases.filter(c=>!c.passes).map(c=>c.name)
   path.push({change:rev.title,misses,ready:r.ready,mocks:r.mocks})
   console.log(name,rev.title,misses.length,'mismatches',r.mocks.length,'mocks',r.ready)
 }
 assert(!path[0].ready);assert(path.at(-1).ready)
 samples[name]=path
}
fs.writeFileSync('logs/replay.json',JSON.stringify(samples,null,2))
