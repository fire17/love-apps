'use strict'
// This projection contains no message bodies. The host resolves P numbers
// against the open, local map. Attach only to the reviewed conversation.
const {render}=require('./build.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
async function project(s,dir){
 await render(s)
 const {branches,claims,graph,topics,flow,demo}=s
 assert(graph?.nodes?.length&&graph.nodes.length<=100&&graph.edges?.length<=300)
 assert(branches?.length>=1&&branches.length<=5&&topics.length===branches.length)
 const rows=claims.filter(c=>c.state==='active')
 for(const [j,b] of branches.entries()){
  assert(b.name===topics[j] && b.options.length===2 && /^\d+\.\d+$/.test(b.pin))
  for(const [id,side] of [[b.lead,'what'],...b.options.map(x=>[x[1],'how'])]){
   assert(rows.some(c=>c.id===id&&c.side===side&&c.topic===b.name&&c.role==='user'),id)
  }
 }
 assert(rows.every(c=>c.role!=='user'||c.refs.every(r=>/^P\d+$/.test(r))))
 const prefs={schema:'love-ways/intent/1',branches,topics,claims:rows.map(c=>({...c,links:c.links||[]})),graph,flow,demo}
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(path.join(dir,'Architecture.wayz.json'),JSON.stringify(prefs,null,2))
 return prefs
}
module.exports=project
if(require.main===module)project(JSON.parse(fs.readFileSync(process.argv[2])),process.argv[3]).catch(e=>{console.error(e);process.exitCode=1})
