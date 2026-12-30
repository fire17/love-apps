#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHash}=require('node:crypto');
const {spawnSync,execFileSync}=require('node:child_process');
const {setImmediate:tick,setTimeout:sleep}=require('node:timers/promises');
const {model,tapes,checkGraph}=require('./model.cjs');
const checkout=path.resolve(process.argv[3]||path.join(__dirname,'..','Love Checkout'));
const {CheckoutChannel}=require(path.join(checkout,'channel.cjs'));
const bin=path.join(checkout,'checkout'),pressure=path.join(__dirname,'pressure');
const sha=x=>createHash('sha256').update(x).digest('hex');
const fileSHA=x=>sha(fs.readFileSync(x));
const now=()=>performance.now();
const status={action:'status',argument:''};
const root=fs.mkdtempSync(path.join(os.tmpdir(),'love-load-'));
const lanes=3;
const accounts=Array.from({length:lanes},(_,i)=>tapes(i));
const allTimes=[],allChannels=[];
const report={schema:1,started:new Date().toISOString(),host:{arch:process.arch,platform:process.platform,node:process.version,load:os.loadavg()},
  inputs:{sha256:sha(JSON.stringify(accounts)),lanes,waves:8,perWave:32,capacity:16},
  artifacts:{checkout:fileSHA(bin),pressure:fileSHA(pressure),channel:fileSHA(path.join(checkout,'channel.cjs')),model:fileSHA(path.join(__dirname,'model.cjs'))},
  complete:false,success:false};
function laneChannel(journal) {
 const ch=new CheckoutChannel({bin,journal});
 allChannels.push(ch);return ch;
}
async function stopInFlight(owner) {
 const pid=owner.pid;
 process.kill(pid,'SIGSTOP');
 for(let i=0;i<50;i++) {
  const mode=execFileSync('/bin/ps',['-o','state=','-p',String(pid)],{encoding:'utf8'}).trim();
  if(mode.includes('T'))return;
  await sleep(10);
 }
 throw Error('Owned process did not stop');
}
function getRSS(owner) {
 return Number(execFileSync('/bin/ps',['-o','rss=','-p',String(owner.pid)],{encoding:'utf8'}).trim());
}
async function runLane(i,commands,owner,journal) {
 const check=model(),responses=[],spans=[];
 let promos=0,rollbacks=0,refusals=0,overload=0,faults=0;
 const issue=(cmd,id)=>{
  const t=now();
  return owner.request(cmd,id).then(line=>{
    const elapsed=now()-t;
    spans.push(elapsed);allTimes.push(elapsed);
    return {line,cmd};
  },error=>{if(error.status===503&&error.message==='Queue full')return {full:true};throw error});
 };
 const verify=({line,cmd})=>{
  const result=check(cmd,JSON.parse(line));
  responses.push(line);
  if(!result.accepted)refusals++;
  if(result.accepted&&cmd.action==='promote')promos++;
  if(result.accepted&&cmd.action==='rollback')rollbacks++;
 };
 let peakRSS=getRSS(owner);
 for(const [j,burst] of commands.entries()) {
  const fault=j===i+1,old=owner.pid;
  if(fault)await stopInFlight(owner);
  const id=k=>'lane-'+i+'-wave-'+j+'-step-'+k;
  const jobs=burst.map((cmd,k)=>issue(cmd,id(k)));
  const same=owner.request(burst[8],id(8));
  if(fault) {
    await tick();
    assert(owner.worker.active,'No command in flight at interruption');
    assert.equal(owner.pending,16);
    process.kill(old,'SIGKILL');faults++;
  }
  const [first,duplicate]=await Promise.all([Promise.all(jobs),same]);
  assert.equal(first[8].line,duplicate);
  assert(first.slice(0,16).every(x=>x.line));assert(first.slice(16).every(x=>x.full));
  overload+=first.length-16;
  for(const entry of first.slice(0,16))verify(entry);
  if(fault)assert.notEqual(owner.pid,old);
  const retried=await Promise.all(burst.slice(16).map((cmd,k)=>issue(cmd,id(k+16))));
  for(const entry of retried)verify(entry);
  peakRSS=Math.max(peakRSS,getRSS(owner));
 }
 assert.equal(owner.pending,0);
 assert.equal(owner.stats.peak,16);assert.equal(owner.stats.rejected,128);
 assert.equal(owner.stats.retries,1);assert.equal(owner.stats.restores,1);
 assert.equal(promos,8);assert.equal(rollbacks,8);
 await owner.close();
 const recovered=laneChannel(journal);
 const latest=await recovered.request(status,'last');
 const final=check(status,JSON.parse(latest));
 assert.equal(final.generation,17);
 assert.equal(recovered.stats.restores,1);
 assert.equal(recovered.stats.replayed,257);
 const original=await recovered.request({action:'promote',argument:''},'lane-'+i+'-wave-0-step-8');
 assert.equal(original,responses[8]);
 await assert.rejects(recovered.request(status,'lane-'+i+'-wave-0-step-8'),{status:409});
 assert.equal(recovered.stats.committed,1);
 await recovered.close();
 return {lane:i,operations:responses.length,refusals,overload,recoveredAfterOverload:overload,
   promotions:promos,rollbacks,faults,stats:owner.stats,peakSampledRSSKiB:peakRSS,
   journalRestored:recovered.stats.replayed,duplicateAfterRestart:true,conflict:409,
   digest:sha(responses.join('\n')),final,roundTrips:spans.length};
}
async function damaged(file) {
 const text=fs.readFileSync(file,'utf8');
 const incomplete=path.join(root,'incomplete'),mismatch=path.join(root,'mismatch');
 fs.writeFileSync(incomplete,text.slice(0,-5));
 assert.throws(()=>laneChannel(incomplete),/Incomplete/);
 const rows=text.trimEnd().split('\n');
 const first=JSON.parse(rows[0]);first.sha='0'.repeat(64);
 rows[0]=JSON.stringify(first);
 fs.writeFileSync(mismatch,rows.join('\n')+'\n');
 const blocked=laneChannel(mismatch);
 await assert.rejects(blocked.request(status,'status-1'),/Recovery mismatch/);
 await assert.rejects(blocked.request(status,'status-2'),/Recovery mismatch/);
 assert.equal(blocked.stats.committed,0);
 await blocked.close();
 return {truncatedRejected:true,mismatchRejected:true,additionalCommits:0};
}
async function main() {
 const probe=spawnSync(pressure,[],{encoding:'utf8',timeout:30000});
 assert.equal(probe.status,0,probe.stderr);
 const trace=JSON.parse(probe.stdout);
 report.graph={...checkGraph(trace),sha256:sha(probe.stdout)};
 const journals=accounts.map((_,i)=>path.join(root,'state-'+i));
 const owners=journals.map(laneChannel);
 const prime=await Promise.all(owners.map(o=>o.request(status,'prime')));
 for(const line of prime)model()(status,JSON.parse(line));
 assert.equal(new Set(owners.map(o=>o.pid)).size,lanes);
 const cpu=process.cpuUsage(),started=now();
 const completed=await Promise.allSettled(accounts.map((tasks,i)=>runLane(i,tasks,owners[i],journals[i])));
 for(const item of completed)if(item.status==='rejected')throw item.reason;
 report.lanes=completed.map(x=>x.value);
 const duration=now()-started;
 allTimes.sort((a,b)=>a-b);
 const percentile=q=>+allTimes[Math.ceil(q*allTimes.length)-1].toFixed(3);
 report.timing={wallMs:+duration.toFixed(3),parentCpuUs:process.cpuUsage(cpu),samples:allTimes.length,
     p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:percentile(1)};
 report.damaged=await damaged(journals[0]);
 report.complete=true;report.success=true;
}
main().catch(err=>{report.error=err.message;console.error(err);process.exitCode=1}).finally(async()=>{
 await Promise.allSettled(allChannels.map(ch=>ch.close()));
 fs.rmSync(root,{recursive:true,force:true,maxRetries:3});
 report.finished=new Date().toISOString();
 const result=JSON.stringify(report,null,2)+'\n';
 if(process.argv[2])fs.writeFileSync(process.argv[2],result,{flag:'wx'});
 else process.stdout.write(result);
});
