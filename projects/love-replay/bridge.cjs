const fs=require('node:fs')
const read=n=>fs.readFileSync('bin/'+n+'.wasm').toString('base64')
const lab64=read('lab'),tools64=read('workbench')
const exec=Function('lab64','tools64',fs.readFileSync('engine.js','utf8')+'\nreturn lab;')
const run=exec(lab64,tools64)
for(const [method,data] of JSON.parse(fs.readFileSync(0,'utf8'))){
 try{console.log(JSON.stringify(run(method,data)))}
 catch(e){console.log(JSON.stringify({error:e.message}))}
}
