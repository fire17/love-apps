import { readFileSync,existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import match from '../docs/match.js'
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

for (const [goal,id] of Object.entries({
  'Track an agent':'agent-wayz-love','Connect two sessions':'love-bridge',
  'Inspect browser tabs':'love-browser','clipboard history':'lovely-clipboard',
  'compare screens':'love-design','play snake with friends':'love-snake'
})) assert.equal(match(apps,goal)[0].id,id)
assert.deepEqual(match(apps,'zzunknown'),[])
assert.deepEqual(match(apps,'Connect two sessions').map(a=>a.id),['love-bridge'])

// The development archive must stay out of the public directory and prompts.
const archive=read('docs/lab/index.html')
const entries=[...archive.matchAll(/<article><h2>([^<]+)<\/h2>.*?\/tree\/lab\/projects\/([a-z0-9-]+)"/g)]
assert(entries.length>0 && entries.length===archive.match(/<article>/g).length)
const publicText=[page,md,guide,read('AGENTS.md'),read('docs/app.js'),read('docs/match.js')].join('\n')
assert(!publicText.includes('/lab/')&&!publicText.includes('href="lab/'))
for(const [,name,id] of entries) {
  assert(!publicText.includes(name)&&!publicText.includes(id),'Archived entry in the main catalog: '+id)
  assert(!existsSync('docs/play/'+id+'/index.html'))
}
for(const [,ref] of archive.matchAll(/href="([a-z0-9-]+\/)"/g)) {
  assert(read('docs/lab/'+ref+'index.html').includes('name="robots" content="noindex,nofollow"'))
}
assert(archive.includes('name="robots" content="noindex,nofollow"'))
console.log('Heart, source links, project order, agent suggestions and archive separation passed.')
