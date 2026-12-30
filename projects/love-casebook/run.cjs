// No browser dependencies. Exit 0 for a checked candidate, 1 for refusal, 2 for invalid input.
const fs=require('node:fs'),path=require('node:path'),{boot}=require('./engine.js'),{takes}=require('./recorder.js')
const load=kind=>takes(boot(new WebAssembly.Module(fs.readFileSync(path.join(__dirname,'bin',kind,'canvas.wasm')))))
function check(engine,c,full=false){
 const current=engine.run(c,false),proposed=engine.run(c,true)
 const {status,next}=engine.guard(c,c.seed)
 const result={title:c.title,actions:c.actions.length,from:c.from,expected:c.checks.length,
  recorded:current.passes,proposed:proposed.passes,
  firstFailureRecorded:current.first,firstFailureProposed:proposed.first,
  verdict:['invalid','pass','failed check','missing check after takeover'][status],
  checks:c.checks.map(([step,word,op,wanted],i)=>({step,word,op,wanted,recorded:current.results[i],proposed:proposed.results[i]}))}
 if(full)Object.assign(result,{left:[...current.data],right:[...proposed.data],next,status})
 return result
}
module.exports={load,check}
if(require.main===module){
 try{
  const args=process.argv.slice(2)
  if(args[0]==='--corpus'){
   const tools=['stock','fork'].map(load)
   for(let c of JSON.parse(fs.readFileSync(0,'utf8')))console.log(JSON.stringify(tools.map(e=>check(e,c,true))))
  }else{
   const f=args[0],variant=args.includes('--stock')?'stock':'fork'
   if(!f||fs.statSync(f).size>65536)throw Error('Pass one .love.json case of at most 64 KiB')
   const c=JSON.parse(fs.readFileSync(f,'utf8')),result=check(load(variant),c,args.includes('--frames'))
   if(args.includes('--scan')){
    const scan=require('./windows.js').boundaryExplorer(load(variant),c)
    for(let i=0;i<c.actions.length;i++)scan.next()
    result.passingRanges=scan.spans()
    result.statusAtEachStep=scan.results
   }
   console.log(JSON.stringify(result,null,2))
   if(result.verdict!=='pass')process.exitCode=1
  }
 }catch(e){console.error(e.message);process.exitCode=2}
}
