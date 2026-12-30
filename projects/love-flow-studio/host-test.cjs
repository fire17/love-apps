const assert=require('node:assert/strict'),{spawn}=require('node:child_process')
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'../build-love/uitest/node_modules/playwright-core')
const fs=require('node:fs')
;(async()=>{
 const child=spawn(process.execPath,['Love-Flow-Processes.cjs'],{stdio:['ignore','pipe','inherit']})
 let b
 try{
  const url=await new Promise((resolve,reject)=>{child.once('exit',()=>reject(Error('Server stopped')));child.stdout.on('data',d=>{const m=d.toString().match(/http:\/\/127\.0\.0\.1:\d+\//);if(m)resolve(m[0])})})
  assert.equal((await fetch(url+'deliver',{method:'POST',body:'{}'})).status,404)
  b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking']})
  const p=await b.newPage({viewport:{width:1480,height:940}})
  p.setDefaultTimeout(24000)
  const errors=[],requests=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,120))})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))})
  p.on('response',r=>{if(r.url()===url+'deliver')requests.push(r.json())})
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
  const el=k=>p.locator('#'+k),click=k=>el(k).click(),wait=(k,r)=>el(k).filter({hasText:r}).waitFor(),fill=(k,v)=>el(k).fill(v)
  await p.goto(url);await wait('tape',/sales 36/);await wait('counters',/4 OS workers/)
  const first=await Promise.all(requests),pids=new Set(first.map(r=>r.pid))
  assert.equal(pids.size,4)
  for(const pid of pids){assert(Number.isInteger(pid)&&pid!==child.pid);process.kill(pid,0)}
  await p.locator('[data-node="settle"]').click();assert.match(await el('body').innerText(),/PID \d+/);await click('close')
  await click('add');await fill('group','Courier');await fill('svc','deliver');await fill('output','tracking');await click('insert')
  await wait('status',/6 services/);await click('compare');await click('send');await wait('tape',/tracking 6/);await wait('counters',/5 OS workers/)
  await p.screenshot({path:'process-compare.png'})
  await click('publish');await click('promote');await wait('notice',/installed/);await click('send');await wait('tape',/sales 108/)
  await click('Steps');await click('send');await wait('tape',/sales 144/)
  await p.screenshot({path:'local.png'})
  const all=await Promise.all(requests)
  const seen=new Set(all.map(r=>r.pid))
  assert.equal(seen.size,5);assert(!all.some(r=>r.error));assert.deepEqual(errors,[])
  console.log('PASS loopback, 4 distinct live PIDs, visual subscriber, 5 distinct PIDs after promotion, '+all.length+' receipts, unchanged state through release, sales 144')
 }finally{
  child.kill('SIGTERM')
  if(b)await b.close()
 }
})().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
