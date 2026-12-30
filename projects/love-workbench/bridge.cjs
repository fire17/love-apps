const fs=require('fs')
const binary=fs.readFileSync("bin/desk.wasm").toString('base64')
eval(fs.readFileSync('host.js','utf8').split('function tell')[0]+
"for(const [method,input] of JSON.parse(fs.readFileSync(0,'utf8')))console.log(JSON.stringify(call(method,input)))")
