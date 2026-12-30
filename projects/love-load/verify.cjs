#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {checkGraph,tapes}=require('./model.cjs');
const sha=data=>createHash('sha256').update(data).digest('hex');
const read=file=>fs.readFileSync(path.join(__dirname,file));
const trace=read('trace.json'),a=require('./trial.json'),b=require('./results.json');
for(const run of [a,b]) {
 assert(run.success&&run.complete);
 assert.deepEqual(run.artifacts,{checkout:sha(read('../Love Checkout/checkout')),pressure:sha(read('pressure')),
    channel:sha(read('../Love Checkout/channel.cjs')),model:sha(read('model.cjs'))});
 assert.equal(run.inputs.sha256,sha(JSON.stringify([tapes(0),tapes(1),tapes(2)])));
 assert.deepEqual(run.graph,{...checkGraph(JSON.parse(trace)),sha256:sha(trace)});
 assert.equal(run.lanes.length,3);
 for(const [i,l] of run.lanes.entries()){
   assert.equal(l.lane,i);assert.equal(l.operations,256);assert.equal(l.refusals,80);
   assert.equal(l.stats.peak,16);assert.equal(l.overload,128);assert.equal(l.recoveredAfterOverload,128);
   assert.equal(l.promotions,8);assert.equal(l.rollbacks,8);assert.equal(l.faults,1);
   assert.equal(l.stats.restores,1);assert.equal(l.stats.retries,1);assert.equal(l.stats.replayed,33+32*i);
   assert.equal(l.journalRestored,257);assert(l.duplicateAfterRestart);assert.equal(l.conflict,409);
   assert.equal(l.final.total,65+3*i);assert.equal(l.final.pending,0);
   assert.equal(l.final.generation,17);assert.equal(l.final.active,'standard');
   assert.equal(l.digest,b.lanes[i].digest);
 }
 assert.equal(run.timing.samples,768);
 assert.deepEqual(run.damaged,{truncatedRejected:true,mismatchRejected:true,additionalCommits:0});
}
const http=require('./bridge.json');
assert.deepEqual(http,{beforeTotal:105,restoredTotal:105,duplicate:true,conflict:409,capacity:16,requests:24,refused:8,drained:16,reopened:true});
const browser=require('./browser.json');
assert.deepEqual(browser.phases,['draft','tested','beta','reviewed','live']);
assert.equal(browser.stalePreview,60);assert.equal(browser.newPreview,100);assert(browser.resetName);
assert.deepEqual(browser.refused,[412,412]);
assert.equal(browser.published,100);assert.equal(browser.rollback,105);
assert.deepEqual(browser.network,[]);assert.deepEqual(browser.errors,[]);
const restart=require('./restart.json');
assert.equal(restart.schema,1);
assert(restart.success&&restart.processesEnded);
assert.equal(restart.instances,4);
assert.deepEqual(Object.keys(restart.fingerprints).sort(),['channel.cjs','checkout','durable.cjs','host.cjs']);
for(const [name,fingerprint] of Object.entries(restart.fingerprints))
  assert.equal(sha(read('../Love Checkout/'+name)),fingerprint,name);
assert.deepEqual(restart.crashes,[
  {phase:'staged',order:5,view:5,action:'promote',signal:'SIGKILL',noHttpReply:true,workerExited:true},
  {phase:'committed',order:6,view:6,action:'rollback',signal:'SIGKILL',noHttpReply:true,workerExited:true}
]);
assert.deepEqual(restart.checks,[
  {key:'single owner',rejectedSecondServer:true},
  {key:'before commit',restored:4,view:4,total:105,retry:100,generation:2,receiptReplayed:true,conflict:409,stale:412},
  {key:'after commit',restored:6,total:105,quantity:5,generation:3,originalRollbackReplayed:true,historicalReceiptView:5,currentView:6},
  {key:'clean restart',entries:6,total:105,generation:3,fileMode:'0600'},
  {key:'damaged sequence',startupRefused:true}
]);
const resumed=require('./restart-browser.json');
assert.deepEqual(resumed,{
  network:[],status:[],sizes:[1280,390,320],ackLoss:true,recovered:true,
  staleRefresh:{edit:412,untaggedReads:2,total:105},
  sameID:true,rollback:105,temporary:65,savedTotal:105,processesEnded:true
});
const restoredImage=read('restored.png');
assert.equal(restoredImage.subarray(1,4).toString(),'PNG');
assert.equal(restoredImage.readUInt32BE(16),390);
console.log('Two matched 768-operation trials, three workers each, 1,027 graph samples, 24 simultaneous HTTP requests');
console.log('Two server kills across commit, one browser restart, one lost reply and same-ID recovery');
