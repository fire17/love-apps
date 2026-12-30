import { readFileSync,existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
execFileSync(process.execPath,['scripts/build.mjs','--check'],{stdio:'inherit'})
const read=f=>readFileSync(f,'utf8')
const mod=new WebAssembly.Module(readFileSync('docs/assets/heart.wasm'))
assert.deepEqual(WebAssembly.Module.imports(mod),[])
const api=new WebAssembly.Instance(mod).exports
api.__wasm_call_ctors?.()
for(let i=0;i<3;i++)for(let j=0;j<2;j++)assert.equal(api.heart_pulse(i,j),(i+1+j)%3)
for(const bad of [-1,3,2147483647])assert.equal(api.heart_pulse(bad,0),-1)
const page=read('docs/index.html'), guide=read('docs/llms.txt'), md=read('README.md')
assert.equal(read('catalog.json'),read('docs/catalog.json'))
assert.equal(read('llms.txt'),guide)
const apps=JSON.parse(read('catalog.json'))
const keys=[...page.matchAll(/<article class="card" data-id="([^"]+)"/g)].map(m=>m[1])
assert.deepEqual(keys,apps.map(a=>a.id))
for(const a of apps){
  assert(md.includes(']('+a.source+')')&&guide.includes(a.task)&&page.includes(a.source))
  if(a.demo)assert(md.includes(a.demo)&&guide.includes(a.demo))
  if(a.folder)assert(existsSync(a.folder+'/README.md'))
}
for(const [,ref] of md.matchAll(/\]\(([^)]+)\)/g)){
  if(!/^(?:https:|#)/.test(ref))assert(existsSync(ref),ref)
}
for(const [,ref] of page.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(!/^(?:https:|#|\.\/)/.test(ref))assert(existsSync('docs/'+ref.split('?')[0]),ref)
}
for(const file of ['docs/heart.js','docs/app.js'])execFileSync(process.execPath,['--check',file])
console.log('Heart, sources, project order and local links passed.')


import match from '../docs/match.js'
for (const [goal,id] of Object.entries({
  'Track an agent':'agent-wayz-love','Connect two sessions':'love-bridge',
  'Inspect browser tabs':'love-browser','clipboard history':'lovely-clipboard',
  'compare screens':'love-design','play snake with friends':'love-snake'
})) assert.equal(match(apps,goal)[0].id,id)
assert.deepEqual(match(apps,'zzunknown'),[])
