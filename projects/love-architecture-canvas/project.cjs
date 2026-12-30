const {makeEngine,measure,gate,propose}=require('./host')
const fs=require('node:fs'),path=require('node:path')
try{
 const [file,...args]=process.argv.slice(2)
 const param=k=>args.includes(k)?args[args.indexOf(k)+1]:null
 if(!file)throw Error('node project.cjs <project.json> [--revision 1] [--from Base] [--world Deletion] [--repair new.json] [--release] [--source path.blood] [--stock]')
 const book=JSON.parse(fs.readFileSync(file,'utf8'))
 const k=makeEngine(fs.readFileSync(path.join(__dirname,'bin',args.includes('--stock')?'stock':'fork','workbench.wasm')))
 const design=book.format==='love.architecture/1'?book.draft:book.format==='love.workshop/1'?book.revisions[Number(param('--revision')||1)-1]?.design:book
 if(!design)throw Error('Unknown revision')
 let r=measure(k,design,param('--from')||'',param('--world')||'Base',param('--source')?fs.readFileSync(param('--source'),'utf8'):'')
 const draft={...design,plan:r.plan}
 if(args.includes('--repair')){
  const {candidate,...explanation}=propose(k,draft)
  const next={format:'love.architecture/1',live:book.format==='love.architecture/1'?book.live:draft,draft:candidate,positions:book.positions||{},goals:book.goals||[{text:draft.vision,paths:[draft.plan.output]}],history:[...(book.history||[]),{title:'Before proposal',design:draft},{title:'Revise '+explanation.path,design:candidate}]}
  if(next.history.length>48)throw Error('Too many snapshots to add a proposal.')
  fs.writeFileSync(param('--repair'),JSON.stringify(next,null,2),{flag:'wx'})
  console.log(JSON.stringify(explanation,null,2))
 }else{
  if(args.includes('--release'))gate(k,book.format==='love.architecture/1'&&book.live||book.revisions?.[0].design||design,draft)
  console.log(JSON.stringify(r,null,2))
  if(!r.evidence.ready)process.exitCode=1
 }
}catch(e){console.error(e.message);process.exitCode=2}
