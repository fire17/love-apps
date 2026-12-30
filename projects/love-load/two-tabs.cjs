'use strict';
const {spawn}=require('node:child_process'),{once}=require('node:events');
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const mode=process.argv[2]||'after';
const home=path.resolve(process.argv[3]||path.join(__dirname,'..','Love Checkout'));
(async()=>{
 const child=spawn(process.execPath,[path.join(home,'host.cjs')],{stdio:['ignore','pipe','inherit']});
 const exit=once(child,'exit');
 try{
 const [data]=await once(child.stdout,'data');const url=data.toString().trim(),origin=new URL(url).origin;
 const token=(await (await fetch(url)).text()).match(/name="love-session" content="([a-f0-9]+)"/)[1];
 const tab=()=>{
   let view;
   return async(action='status',argument='')=>{
     const extra=view==null?{}:{'x-love-view':view};
     const r=await fetch(url+'apply',{method:'POST',headers:{origin,'content-type':'application/json','x-love-session':token,...extra},body:JSON.stringify({action,argument})});
     if(r.ok)view=r.headers.get('x-love-view');
     return {status:r.status,reply:r.ok?await r.json():null};
   };
 };
 const a=tab(),b=tab();
 assert.equal((await a()).reply.phase,'draft');assert.equal((await a('test')).reply.phase,'tested');
 assert.equal((await a('beta')).reply.phase,'beta');
 assert.equal((await b()).reply.preview,60);
 assert.equal((await a('quantity','5')).reply.phase,'tested');
 assert.equal((await a('beta')).reply.preview,100);
 const stale=await b('approve','Local QA');
 if(mode==='before'){
   assert(stale.reply.accepted);console.log('Old browser approved preview $100 after seeing only $60');return;
 }
 assert.equal(stale.status,412);assert.equal((await tab()('approve','missing stamp')).status,428);assert.equal((await b()).reply.preview,100);
 assert.equal((await b('approve','Local QA')).reply.phase,'reviewed');
 assert.equal((await a('promote')).status,412);
 assert.equal((await a()).reply.reviewer,'Local QA');
 const active=(await a('promote')).reply;assert.equal(active.total,100);assert.equal(active.phase,'live');
 assert.equal((await b('rollback')).status,412);
 assert.equal((await b()).reply.phase,'live');
 assert.equal((await b('rollback')).reply.total,105);
 const x=tab(),y=tab();await x();await y();
 const both=await Promise.all([x('quantity','10'),y('quantity','12')]);
 assert.deepEqual(both.map(r=>r.status).sort(),[200,412]);
 console.log('Two clients, five phases, three stale operations refused, preview $100, live $100, rollback $105');
 }finally{child.kill('SIGTERM');await exit}
})().catch(error=>{console.error(error);process.exitCode=1});
