'use strict';
const fs=require("node:fs");
const assert=require('node:assert/strict'),{spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events'),path=require('node:path'),readline=require('node:readline');
const mode=process.argv[2]||'after';
const home=path.resolve(process.argv[3]||path.join(__dirname,'..','Love Checkout'));
const timeout=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function main(){
 const host=spawn(process.execPath,[path.join(home,'host.cjs')],{stdio:['ignore','pipe','inherit']});
 const exit=once(host,'exit');
 try{
   const [url]=await once(readline.createInterface({input:host.stdout}),'line');
   const origin=new URL(url).origin;
   const token=(await (await fetch(url)).text()).match(/name="love-session" content="([a-f0-9]+)"/)[1];
   let view;
   async function post(action,argument='',id) {
    const extra=id?{'x-love-request':id}:{};
    if(view!=null)extra['x-love-view']=view;
    const response=await fetch(url+'apply',{method:'POST',headers:{origin,'content-type':'application/json','x-love-session':token,...extra},body:JSON.stringify({action,argument}),signal:AbortSignal.timeout(5000)});
    if(response.ok)view=response.headers.get("x-love-view");
    return {status:response.status,body:response.ok?await response.json():null};
   }
   const pid=()=>{const children=execFileSync('/usr/bin/pgrep',['-P',String(host.pid)],{encoding:'utf8'}).trim().split('\n').map(Number);assert.equal(children.length,1);return children[0]};
   await post('status');
   const old=await post('quantity','5');assert.equal(old.body.total,105);
   const child=pid();
   const cmd=execFileSync('/bin/ps',['-o','command=','-p',String(child)],{encoding:'utf8'}).trim();
   assert.equal(cmd,path.join(home,'checkout'));
   process.kill(child,'SIGKILL');
   if(mode==='before') {
    const result=await Promise.race([exit,timeout(2500).then(()=>false)]);
    assert(result);console.log('Before: acknowledged cart total 105, worker killed, server exited',result);
   } else {
    await timeout(75);
    const replacement=await post('status');
    assert.equal(replacement.body.total,105);assert.notEqual(pid(),child);
    console.log('After: same local server, different Love process, cart total',replacement.body.total);
    for(const [op,arg] of [['test'],['beta'],['approve','QA']])assert((await post(op,arg)).body.accepted);
    const swap=await post('promote','','publish-1');assert.equal(swap.body.generation,2);
    const duplicate=await post('promote','','publish-1');assert.deepEqual(duplicate.body,swap.body);
    assert.equal((await post('rollback','','publish-1')).status,409);
    assert.equal((await post('rollback')).body.total,105);
    console.log('HTTP duplicate promotion, conflicting id and rollback verified');
    const current=pid();
    process.kill(current,'SIGSTOP');
    let refused=0;const deadline=Date.now()+3000;
    const requests=Array.from({length:24},(_,i)=>post('status','','read-'+i).then(x=>{if(x.status===503)refused++;return x}));
    try {while(refused<8&&Date.now()<deadline)await timeout(10)}
    finally {process.kill(current,'SIGCONT')}
    const results=await Promise.all(requests);
    assert.equal(refused,8);
    assert.equal(results.filter(x=>x.status===200&&x.body.total===105).length,16);
    assert.equal((await post('status')).status,200);
    console.log('24 simultaneous HTTP requests, 16 delivered, 8 refused while full, next request accepted');
    if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify({beforeTotal:105,restoredTotal:replacement.body.total,duplicate:true,conflict:409,capacity:16,requests:24,refused,drained:16,reopened:true},null,2)+'\n');
   }
 } finally {if(host.exitCode===null)host.kill('SIGTERM');await exit}
}
main().catch(e=>{console.error(e);process.exitCode=1});
