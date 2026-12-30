const fs=require('node:fs'),vm=require('node:vm')
process.chdir(__dirname)
const get=f=>fs.readFileSync(f,'utf8'),base64=f=>fs.readFileSync(f).toString('base64')
const js=['host','chart','app','panels'].map(n=>get(n+'.js')).join('\n;\n')+'\ninit()\n'
const dict={STYLE:get('style.css').replace('@@FONT@@',base64('assets/space.woff2')),WASM:base64('bin/fork/workbench.wasm'),JS:js,DATA:JSON.stringify([require('./memory.json'),...require('./templates.json').slice(1)]).replaceAll('<','\\u003c')}
const html=get('index.html').replace(/@@([A-Z]+)@@/g,(_,k)=>dict[k])
new vm.Script(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('Love-Architecture-Canvas.html',html)

