'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {review,render,engine}=require('../../architecture-filter/scripts/build.cjs')
const kinds=['','same','related','domain','capability','semantic','evolution','alternate','product','uncertain']
const labels=['','אותו פרויקט','פרויקטים קשורים','תחום','יכולת','דמיון סמנטי','התפתחות','חלופות','מוצרים דומים','קשר לא מוכרע']
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
function atlas(file){
 const m=read(file),root=path.dirname(file),all=new Map(),out={id:'atlas',title:m.title,scope:m.scope,topics:[],sources:[],claims:[],graph:{nodes:[],edges:[]},index:[]}
 assert(m.sources.length>0)
 for(const [i,x] of m.sources.entries()){
   const s=review(read(path.resolve(root,x.file))),id=s.id,k='S'+(i+1),prefix=k+'.',topic=k+' '+s.title
   assert(!all.has(id),'Duplicate source '+id);all.set(id,{s,x,k,prefix})
   out.topics.push(topic);out.index.push({id,key:k,project:x.project||null,scope:s.scope,metrics:s.metrics,receipt:x.receipt||null})
   for(const row of s.sources)out.sources.push({...row,id:prefix+row.id,message:prefix+row.message})
   for(const row of s.claims)out.claims.push({...row,sourceTopic:row.topic,id:prefix+row.id,topic,refs:row.refs.map(v=>prefix+v),links:(row.links||[]).map(v=>prefix+v)})
   out.graph.nodes.push({id:k,title:topic,note:s.scope,status:x.project||'זהות פתוחה',refs:s.metrics.all.ids.map(v=>prefix+v),col:i%4,row:Math.floor(i/4)})
 }
 for(const r of m.relations){
   const a=all.get(r.from),b=all.get(r.to)
   assert(a&&b&&a!==b&&r.why?.trim(),'Missing endpoints or evidence')
   assert(a.s.metrics.all.ids.includes(r.left)&&b.s.metrics.all.ids.includes(r.right),'Unverified claim IDs')
   const shared=a.x.project&&b.x.project,code=kinds.indexOf(r.kind);assert(code>0,'Unknown edge class')
   const decision=engine.link(code,Number(!!shared&&a.x.project===b.x.project),Number(!!shared&&a.x.project!==b.x.project),2,Number(!!r.lineage?.trim()))
   assert(decision>0)
   out.graph.edges.push({from:a.k,to:b.k,kind:kinds[decision],proposed:r.kind,label:labels[decision],note:[r.why,r.lineage].filter(Boolean).join(' '),refs:[a.prefix+r.left,b.prefix+r.right]})
 }
 return out
}
module.exports=atlas
if(require.main===module)render(atlas(process.argv[2]),process.argv[3]).catch(e=>{console.error(e);process.exitCode=1})
