const fs=require('node:fs'),assert=require('node:assert/strict')
eval(fs.readFileSync('wasm.js','utf8')+'\n'+fs.readFileSync('verify.js','utf8'))
