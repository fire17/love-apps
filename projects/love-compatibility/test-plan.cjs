'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const files = ['bytes','core','derive_generic','hot','iter','json','json_derive','map','option','parse','vec'];
const suites = {
  stdlib: { targets: files.map(f => 'std/' + f + '_tests.blood'), timeout: 420,
    folders: [['std', 'std']], files: {'workspace.blood':'Workspace { members: ["std"] }\n'} },
  examples: { targets:['examples'], timeout:360, 
    folders:[['pkg/abi','pkg/abi'],['skills/blood/examples','examples/src']],
    files:{'workspace.blood':'Workspace { members: ["pkg/abi", "examples"] }\n',
      'examples/package.blood':'Package { name: "skill_examples", deps: [Dep { name: "abi" }], ffi: Ffi {} }\n'} }
};
function digest(data) { return createHash('sha256').update(data).digest('hex') }
function fileSHA(file) { return digest(fs.readFileSync(file)) }
function inventory(folder) {
  const entries = [];
  function walk(dir, rel) {
    for(const node of fs.readdirSync(dir,{withFileTypes:true})) {
      const full = path.join(dir,node.name), name = rel + node.name;
      if(node.isDirectory()) walk(full,name+'/');
      else if(node.isFile()) entries.push([name,fileSHA(full)]);
      else throw Error('Unexpected file type ' + full);
    }
  }
  walk(folder,'');
  entries.sort(([a],[b])=>a<b?-1:a>b?1:0);
  return {files:entries.length,sha256:digest(JSON.stringify(entries))};
}
function assemble(source,dir,suite) {
  fs.mkdirSync(dir);
  const plan = suites[suite];
  for(const [from,to] of plan.folders) fs.cpSync(path.join(source,from),path.join(dir,to),{recursive:true});
  for(const [rel,data] of Object.entries(plan.files)) fs.writeFileSync(path.join(dir,rel),data);
  return inventory(dir);
}
function verify(run,prior,after,expectedIDs) {
  const count=expectedIDs.length;
  if (run.ok!==true || run.exit_code!==0 || run.passed!==count || run.executed!==count || run.picked!==count ||
      ['failed','skipped','refused','cached','omitted'].some(f=>run[f]!==0)) throw Error('Incomplete, cached or failing run');
  if(after.tick!==prior.tick+1) throw Error('Missing fresh timing register');
  const seen=new Map(prior.entries.map(e=>[e.id,e.seen]));
  const ids=after.entries.filter(e=>e.seen===(seen.get(e.id)||0)+1).map(e=>e.id).sort();
  if(ids.length!==count || ids.some((v,i)=>v!==expectedIDs[i])) throw Error('Executed case names differ from fixed plan');
  return {executedIDs:digest(JSON.stringify(ids)),count:ids.length};
}
module.exports={suites,inventory,assemble,verify,digest,fileSHA};
