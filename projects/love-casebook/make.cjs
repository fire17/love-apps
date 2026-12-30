const fs=require('node:fs'),path=require('node:path'),{check}=require('./engine.js')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),base=f=>fs.readFileSync(path.join(__dirname,f)).toString('base64')
let [file,out]=process.argv.slice(2),spec=JSON.parse(file?fs.readFileSync(file,'utf8'):read('worlds.json'))
const library=Array.isArray(spec)?spec:[spec],binary=base('bin/fork/canvas.wasm'),mod=new WebAssembly.Module(Buffer.from(binary,'base64'))
if(!library.length||library.length>64)throw Error('Choose 1 to 64 projects')
for(let game of library){check(game,mod);console.log('PASS',game.title)}
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const results=JSON.parse(read('evidence.json'))
if(fs.existsSync(path.join(__dirname,'wayz.json')))results.wayz=JSON.parse(read('wayz.json'))
const parts={
 EXAMPLES:json(['rings','rally','late','windows'].map(n=>JSON.parse(read('cases/'+n+'.love.json')))),LAUNCH:out?.endsWith('Love-Casebook.html')?'true':'false',LAB:base('bin/lab.wasm'),MEMORY:json(JSON.parse(read('memory.json'))),STYLE:(read('style.css')+read('xo.css')+read('casebook.css')).replace('@@FONT@@',base('assets/package/files/space-grotesk-latin-wght-normal.woff2')),
 WORLDS:json(library),BINARY:binary,RESULTS:json(results),SOURCE:json(read('shared/canvas/frame.blood')+'\n'+read('shared/canvas/chart.blood')),
 SCRIPT:['engine','art','map','performance','panels','xo','recorder','windows','scan-ui','casebook','app'].map(name=>read(name+'.js')).join('\n')
}
const html=read('index.html').replace(/@@([A-Z]+)@@/g,(_,name)=>parts[name])
fs.writeFileSync(out||'Love-Canvas.html',html)
