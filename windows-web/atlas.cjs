const {spawn}=require('node:child_process')
const cwd='src/love-atlas'
const host=spawn(process.execPath,['host.cjs','--no-open'],{cwd,stdio:['ignore','pipe','inherit']})
const deadline=setTimeout(()=>{host.kill();process.exitCode=1},30000)
host.stdout.once('data',line=>{
  const url=String(line).match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0]
  if(!url)throw Error('Missing loopback address')
  clearTimeout(deadline)
  const test=spawn(process.execPath,['test.cjs'],{cwd,stdio:'inherit',env:{...process.env,START:url+'atlas.html'}})
  test.once('exit',code=>{host.kill();process.exitCode=code??1})
})
