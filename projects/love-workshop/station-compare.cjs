const fs=require('fs'),assert=require('node:assert/strict')
eval(fs.readFileSync('wasm.js','utf8')+`
connect(fs.readFileSync('bin/love-lab.wasm'))
const tapes=JSON.parse(fs.readFileSync('histories.json'))
for(const [inputs,outputs] of tapes)assert.deepEqual(run('love_stations',inputs),outputs)
console.log('PASS all',tapes.length,'histories, all',tapes.reduce((s,[a])=>s+a.length,0),'native replies reproduced in WebAssembly')
assert.throws(()=>run('love_stations',Array(129).fill(tapes[0][0][0])),/128/)
if(fs.existsSync('commands.json')){
 const commands=JSON.parse(fs.readFileSync('commands.json'))
 const replies=run('love_stations',commands)
 assert(replies.every(x=>x.ok));assert.equal(replies.filter((x,i)=>commands[i].op==='put').at(-1).answer,'Noor')
 console.log('PASS browser-generated deployment tape',replies.length,'accepted commands')
}
`)
