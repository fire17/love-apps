#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const {once}=require('node:events');
const {spawn,execFileSync,spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const assert=require('node:assert/strict');
const app=path.resolve(process.argv[3]||path.join(__dirname,'..','Love Checkout'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'love-restart-'));
const file=path.join(dir,'checkout.sqlite');
const server=path.join(app,'host.cjs');
const R={schema:1,started:new Date().toISOString(),platform:process.platform,arch:process.arch,
  node:process.version,fingerprints:{},instances:0,crashes:[],checks:[],success:false};
for(const f of ['host.cjs','durable.cjs','checkout','channel.cjs'])
  R.fingerprints[f]=createHash('sha256').update(fs.readFileSync(path.join(app,f))).digest('hex');
const children=[];
const hasProcess=pid=>{try{process.kill(pid,0);return true}catch(e){if(e.code==='ESRCH')return false;throw e}};
async function waitUntil(predicate,label,limit=8000) {
  const end=Date.now()+limit;
  while(Date.now()<end){if(predicate())return;await delay(15)}
  throw Error('Timed out waiting for '+label);
}
const mode=pid=>execFileSync('/bin/ps',['-o','state=','-p',String(pid)],{encoding:'utf8'}).trim();
const check=(key,data)=>{R.checks.push({key,...data});console.log('PASS',key)};
async function boot(checkpoint) {
  const args=checkpoint?['--require',path.join(__dirname,'checkpoint.cjs')]:[];
  const child=spawn(process.execPath,[...args,server,'--state-dir',dir],{cwd:app,
    stdio:['ignore','pipe','pipe','pipe'],env:{...process.env,LOVE_TEST_CHECKPOINT:checkpoint||''}});
  const closed=once(child,'close'),record={child,closed};children.push(record);
  let stderr='',stdout='';
  child.stderr.on('data',b=>stderr+=b);
  child.stdout.on('data',b=>stdout+=b);
  await waitUntil(()=>stdout.includes('\n')||child.exitCode!==null,'server boot');
  if(child.exitCode!==null)throw Error('Could not start child. '+stderr);
  const url=stdout.trim(),origin=new URL(url).origin;
  assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/$/);
  const token=(await (await fetch(url)).text()).match(/name="love-session" content="([a-f0-9]+)"/)[1];
  const pid=Number(execFileSync('/usr/bin/pgrep',['-P',String(child.pid)],{encoding:'utf8'}).trim());
  const command=execFileSync('/bin/ps',['-o','command=','-p',String(pid)],{encoding:'utf8'}).trim();
  assert.equal(command,path.join(app,'checkout'));
  record.worker=pid;
  R.instances++;
  const state={...record,url,view:null};
  state.ask=async(action='status',argument='',id,view=state.view)=>{
    const headers={'content-type':'application/json','x-love-session':token,origin};
    if(id)headers['x-love-request']=id;
    if(view!=null)headers['x-love-view']=String(view);
    const response=await fetch(url+'apply',{method:'POST',headers,body:JSON.stringify({action,argument}),signal:AbortSignal.timeout(5000)});
    const answer=response.ok?await response.json():null;
    if(response.ok) {
      assert.equal(response.headers.get('x-love-storage'),'sqlite');
      if(!response.headers.get('x-love-replayed'))state.view=Number(response.headers.get('x-love-view'));
    }
    return {answer,status:response.status,receipt:response.headers.get('x-love-replayed')==='1',
       loaded:Number(response.headers.get('x-love-loaded')),view:Number(response.headers.get('x-love-view'))};
  };
  return state;
}
async function crash(s,action,id,phase) {
  const marker=once(s.child.stdio[3],'data',{signal:AbortSignal.timeout(5000)});
  const blocked=s.ask(action,'',id).then(r=>({r}),err=>({err}));
  const [raw]=await marker,signal=JSON.parse(String(raw));
  assert.equal(signal.phase,phase);assert.equal(signal.action,action);
  await waitUntil(()=>mode(s.child.pid).includes('T'),'test server stopped');
  assert(s.child.kill('SIGKILL'));
  const [code,term]=await s.closed;
  assert.equal(code,null);assert.equal(term,'SIGKILL');
  const result=await blocked;
  assert(result.err,'Unexpected HTTP acknowledgement');
  await waitUntil(()=>!hasProcess(s.worker),'orphaned Love worker exit');
  R.crashes.push({...signal,signal:term,noHttpReply:true,workerExited:true});
  console.log('SIGKILL',action,phase);
}
async function stop(s) {
  if(s.child.exitCode===null&&s.child.signalCode===null)s.child.kill('SIGTERM');
  await s.closed;
  await waitUntil(()=>!hasProcess(s.worker),'worker shutdown');
}
function mustRefuse(pattern) {
  const second=spawnSync(process.execPath,[server,'--state-dir',dir],{cwd:app,encoding:'utf8',timeout:4000});
  assert.equal(second.status,1);assert.match(second.stderr,pattern);assert.equal(second.stdout,'');
}
async function test() {
  const a=await boot('promote-staged');
  assert.equal((await a.ask()).answer.total,65);
  mustRefuse(/Another Checkout server/);
  check('single owner',{rejectedSecondServer:true});
  for(const [action,arg] of [['quantity','5'],['test',''],['beta',''],['approve','Local QA']])
    assert((await a.ask(action,arg,'test-'+action)).answer.accepted);
  const reviewed=(await a.ask()).answer;
  assert.equal(reviewed.phase,'reviewed');assert.equal(reviewed.total,105);assert.equal(reviewed.preview,100);
  const old=a.view;
  await crash(a,'promote','same-promotion','staged');
  const b=await boot('rollback-committed');
  assert.notEqual(b.child.pid,a.child.pid);
  const restored=await b.ask();
  assert.deepEqual(restored.answer,reviewed);assert.equal(restored.loaded,4);assert.equal(restored.view,old);
  const first=await b.ask('promote','','same-promotion',old);
  assert.equal(first.receipt,false);assert.equal(first.answer.active,'saver');
  assert.equal(first.answer.total,100);assert.equal(first.answer.generation,2);
  const repeated=await b.ask('promote','','same-promotion',old);
  assert(repeated.receipt);assert.deepEqual(repeated.answer,first.answer);
  assert.equal((await b.ask('quantity','4','same-promotion',old)).status,409);
  assert.equal((await b.ask('price','21','stale-view',old)).status,412);
  check('before commit',{restored:restored.loaded,view:restored.view,total:reviewed.total,retry:first.answer.total,
     generation:first.answer.generation,receiptReplayed:true,conflict:409,stale:412});
  const before=b.view;
  await crash(b,'rollback','same-rollback','committed');
  const c=await boot();
  const now=await c.ask();
  assert.equal(now.loaded,6);assert.equal(now.view,before+1);
  assert.equal(now.answer.generation,3);assert.equal(now.answer.quantity,5);
  assert.equal(now.answer.total,105);assert.equal(now.answer.undo,0);
  const again=await c.ask('rollback','','same-rollback',before);
  assert(again.receipt);assert(again.answer.accepted);assert.deepEqual(again.answer,now.answer.accepted?
    {...now.answer,message:'Earlier rule restored on the current cart.'}:now.answer);
  assert.equal(again.view,now.view);
  const oldReceipt=await c.ask('promote','','same-promotion',old);
  assert(oldReceipt.receipt);assert.equal(oldReceipt.view,first.view);
  assert.deepEqual(oldReceipt.answer,first.answer);
  assert.deepEqual((await c.ask()).answer,now.answer);
  check('after commit',{restored:now.loaded,total:now.answer.total,quantity:now.answer.quantity,generation:now.answer.generation,
    originalRollbackReplayed:again.receipt,historicalReceiptView:oldReceipt.view,currentView:now.view});
  await stop(c);
  const d=await boot();
  const final=await d.ask();
  assert.deepEqual(final.answer,now.answer);
  assert.equal(final.view,now.view);
  assert.equal(fs.statSync(file).mode&0o777,0o600);
  check('clean restart',{entries:final.loaded,total:final.answer.total,generation:final.answer.generation,fileMode:'0600'});
  await stop(d);
  const db=new DatabaseSync(file);
  try {
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM cart_commands').get().n,6);
    db.exec("UPDATE cart_commands SET id='altered' WHERE seq=1");
  }finally{db.close()}
  mustRefuse(/history differs/);
  check('damaged sequence',{startupRefused:true});
  R.success=true;
}
test().catch(error=>{R.error=error.message;console.error(error);process.exitCode=1}).finally(async()=>{
 for(const s of children){
   if(s.child.exitCode===null&&s.child.signalCode===null)s.child.kill('SIGKILL');
   await s.closed;
 }
 R.processesEnded=children.every(s=>!hasProcess(s.child.pid)&&(!s.worker||!hasProcess(s.worker)));
 if(!R.processesEnded)process.exitCode=1;
 fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
 R.finished=new Date().toISOString();
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(R,null,2)+'\n',{flag:'wx'});
 else console.log(JSON.stringify(R,null,2));
});
