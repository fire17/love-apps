const fs=require('node:fs'),vm=require('node:vm')
process.chdir(__dirname)
const get=f=>fs.readFileSync(f,'utf8'),b64=f=>fs.readFileSync(f).toString('base64')
const js=['runtime','map','app','panels'].map(t=>get(t+'.js')).join('\n;\n')+'\ninit()\n'
const data=['dispatch','greenhouse','pulse','weather','first','stand-in','broken','freight','freight-rename','freight-next','print','print-rename','print-regression','print-v2'].map(n=>get('examples/'+n+'.love'))
const dict={WASM:b64('bin/fork/flow.wasm'),STYLE:get('style.css').replace('@@FONT@@',b64('assets/space.woff2')),DATA:JSON.stringify(data).replaceAll('<','\\u003c'),JS:js}
const html=get('index.html').replace(/@@([A-Z]+)@@/g,(_,k)=>dict[k])
new vm.Script(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('Love-Flow-Studio.html',html)
