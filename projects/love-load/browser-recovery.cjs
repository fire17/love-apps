'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),os=require('node:os');
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events');
const {setTimeout:sleep}=require('node:timers/promises');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const home=path.resolve(process.argv[2]||path.join(__dirname,'..','Love Checkout'));
const destination=fs.mkdtempSync(path.resolve('recovery-ui-'));
console.log(destination);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'love-server-ui-'));
const list=[];
const summary={network:[],status:[],sizes:[],ackLoss:false,recovered:false};
const alive=pid=>{try{process.kill(pid,0);return true}catch(e){if(e.code==='ESRCH')return false;throw e}};
async function launch(save=true){
 const proc=spawn(process.execPath,[path.join(home,'host.cjs'),...(save?['--state-dir',dir]:[])],{stdio:['ignore','pipe','inherit']});
 const host={proc,exited:once(proc,'close')};list.push(host);
 const [address]=await once(proc.stdout,'data',{signal:AbortSignal.timeout(7000)});
 host.url=address.toString().trim();
 assert.match(host.url,/^http:\/\/127\.0\.0\.1:\d+\/$/);
 return host;
}
async function stop(host,sig) {
 if(host.proc.exitCode==null&&host.proc.signalCode==null)host.proc.kill(sig);
 const [,actual]=await host.exited;
 if(sig==='SIGKILL')assert.equal(actual,sig);
 if(host.worker){
  for(let i=0;i<100&&alive(host.worker);i++)await sleep(20);
  assert(!alive(host.worker));
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--no-first-run']});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:860},reducedMotion:'reduce'});
  const p=await context.newPage();
  p.setDefaultTimeout(6500);
  const ids=[];
  await p.context().route(/^https?:/,async route=>{
    const req=route.request();
    if(!list.some(x=>req.url().startsWith(x.url))) {summary.network.push(req.url());return route.abort()}
    if(req.method()==='POST'&&req.postDataJSON().action==='promote') {
      const key=req.headers()['x-love-request'];assert(key);ids.push(key);
      if(ids.length===1) {
        const response=await route.fetch();
        assert.equal(response.status(),200);assert.equal((await response.json()).generation,2);
        summary.ackLoss=true;return route.abort('failed');
      }
    }
    return route.continue();
  });
  p.on('pageerror',err=>summary.status.push(err.message));
  const wait=(id,s)=>p.waitForFunction(([id,s])=>document.getElementById(id).textContent.includes(s),[id,s]);
  const next=async s=>{await p.locator('#next').click();await wait('stage',s)};
  const load=async(h,total)=>{
    await p.goto(h.url);await wait('total',total);
    h.worker=Number(execFileSync('/usr/bin/pgrep',['-P',String(h.proc.pid)],{encoding:'utf8'}).trim());
    assert(Number.isSafeInteger(h.worker)&&h.worker>1);
  };
  const a=await launch();
  await load(a,'$65');await wait('savedState','Saved on this Mac');
  // A rejected edit should lead to an ordinary read. Reusing its request
  // ID on the refresh would add a bogus fifth entry to the recovered cart.
  const peer=await p.context().newPage();
  peer.setDefaultTimeout(6500);
  peer.on('pageerror',err=>summary.status.push(err.message));
  const reads=[],writes=[];
  peer.on('response',resp=>{
    const req=resp.request();
    if(req.method()!=='POST')return;
    if(req.postDataJSON().action==='status')reads.push(!!req.headers()['x-love-request']);
    else writes.push(resp.status());
  });
  await peer.goto(a.url);await peer.locator('#total').filter({hasText:'$65'}).waitFor();
  await p.locator('#quantity').fill('5');await p.locator('#quantity').press('Enter');await wait('total','$105');
  await peer.locator('#quantity').fill('4');await peer.locator('#quantity').press('Enter');
  await peer.locator('#feedback').filter({hasText:'View refreshed'}).waitFor();
  assert.equal(await peer.locator('#total').innerText(),'$105');
  assert.deepEqual(writes,[412]);assert.deepEqual(reads,[false,false]);
  summary.staleRefresh={edit:writes[0],untaggedReads:reads.length,total:105};
  await peer.close();
  await next('Tested');await next('Beta');await p.locator('#name').fill('Local QA');await next('Approved');
  await stop(a,'SIGKILL');
  const b=await launch();await load(b,'$105');
  await wait('savedState','Saved cart restored');await wait('savedDetail','4 saved');await wait('signed','Local QA');
  await wait('stage','Approved');
  summary.recovered=true;
  for(const width of [1280,390,320]){
    await p.setViewportSize({width,height:880});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    summary.sizes.push(width);
    await p.screenshot({path:path.join(destination,'restored-'+width+'.png')});
  }
  await next('Active');await wait('total','$100');await wait('feedback','Original receipt recovered');
  assert.equal(ids.length,2);assert.equal(ids[0],ids[1]);summary.sameID=true;
  await stop(b,'SIGTERM');
  const c=await launch();
  await load(c,'$100');await wait('savedDetail','5 saved');await wait('stage','Active');
  await p.locator('#rollback').click();await wait('total','$105');await wait('stage','Draft');
  summary.rollback=105;
  await stop(c,'SIGTERM');
  const d=await launch(false);await load(d,'$65');
  assert(await p.locator('#saved').isHidden());summary.temporary=65;await stop(d,'SIGTERM');
  const e=await launch();await load(e,'$105');await wait('savedDetail','6 saved');
  await stop(e,'SIGTERM');summary.savedTotal=105;
  assert.deepEqual(summary.status,[]);assert.deepEqual(summary.network,[]);
  console.log(JSON.stringify(summary));
 } finally {
   await browser.close();
   for(const h of list)await stop(h,'SIGTERM');
   fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
   summary.processesEnded=list.every(s=>!alive(s.proc.pid)&&(!s.worker||!alive(s.worker)));
   fs.writeFileSync(path.join(destination,'browser.json'),JSON.stringify(summary,null,2)+'\n');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
