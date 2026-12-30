#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
const {fileSHA,digest}=require('./test-plan.cjs');
const {seed,expected,freshTapes,graphInputs,checksum}=require('./cases.cjs');
const plan=require('./plan.json');
const out=process.argv[2];
const jsonSHA=data=>digest(JSON.stringify(data));
const report={started:new Date().toISOString(),schema:1,host:{platform:process.platform,arch:process.arch,
  kernel:os.release(),runtime:process.version},plan:fileSHA(path.join(__dirname,'plan.json')),
  seed,build:'prebuilt modules',results:{},complete:false,success:false};
function instance(name) {
  const file=path.join(__dirname,'modules',name);
  assert.equal(fileSHA(file),plan.modules[name],'Module differs from fixed plan');
  const mod=new WebAssembly.Module(fs.readFileSync(file)),imports={};
  for(const entry of WebAssembly.Module.imports(mod)) {
    assert.equal(entry.module,'wasi_snapshot_preview1');
    if(!imports.wasi_snapshot_preview1) {
      const {WASI}=require('node:wasi');
      const wasi=new WASI({version:'preview1',args:[],env:{},preopens:{}});
      imports.wasi_snapshot_preview1=wasi.wasiImport;
    }
  }
  const api=new WebAssembly.Instance(mod,imports).exports;
  api.__wasm_call_ctors?.();
  return api;
}
function runStations(api,commands) {
  const data=Buffer.from(JSON.stringify(commands)),cap=1024*1024;
  const a=api.blood_alloc(data.length,16)>>>0, b=api.blood_alloc(cap,16)>>>0;
  assert(a&&b,'Wasm allocation failed');
  try {
    new Uint8Array(api.memory.buffer,a,data.length).set(data);
    const n=api.love_stations(a,data.length,b,cap);
    assert(n>0&&n<=cap,'Wasm returned invalid data size');
    return JSON.parse(Buffer.from(api.memory.buffer,b,n).toString('utf8'));
  } finally {
    api.blood_free(a,data.length);api.blood_free(b,cap);
  }
}
function stationCheck(api,inputs,record) {
  const all=[];
  let history=0;
  for(const [commands,reference] of inputs) {
    const replies=runStations(api,commands);
    assert.equal(replies.length,commands.length,'Incomplete replay');
    const oracle=expected(commands);
    for(const [i,answer] of replies.entries()) {
      for(const [field,value] of Object.entries(oracle[i]))
        assert.equal(answer[field],value,'History '+history+', command '+i+', '+field);
      if(reference) assert.deepEqual(answer,reference[i],'Prior native transcript differs');
      record.checked++;
      if(!answer.ok) record.expectedRefusals++;
    }
    all.push(replies); history++;
  }
  const deployment=runStations(api,require('./commands.json'));
  assert.equal(deployment.length,require('./commands.json').length);
  assert(deployment.every(x=>x.ok),'Release tape rejected');
  assert.equal(deployment.filter((x,i)=>require('./commands.json')[i].op==='put').at(-1).answer,'Noor');
  record.releaseTape=deployment.length;
  const tooMany=runStations(api,Array(129).fill(inputs[0][0][0]));
  assert.match(tooMany.error,/128/);
  record.rejectsOver128=true;
  return jsonSHA([all,deployment,tooMany]);
}
function graphCheck(api,record) {
  const values=[];
  for(const n of graphInputs) {
    const result=Number(api.love_run(n));
    assert.equal(result,checksum(n),'Unexpected graph sum at '+n);
    values.push(result);record.checked++;
  }
  return jsonSHA(values);
}
try {
  for(const [name,sha] of Object.entries(plan.fixed)) assert.equal(fileSHA(path.join(__dirname,name)),sha);
  const original=require('./histories.json'), fresh=freshTapes();
  assert.equal(jsonSHA(fresh),plan.generated.tapeSha);
  assert.equal(jsonSHA(graphInputs),plan.generated.graphSha);
  const tapes=[...original,...fresh.map(tape=>[tape,null])];
  report.histories={prior:original.length,new:fresh.length,commands:tapes.reduce((n,[c])=>n+c.length,0)};
  for(const group of ['stations','wasm32-unknown','wasm32-wasi']) {
    const pair=report.results[group]={};
    for(const key of ['stock','love']) {
      const name=key+'-'+group+'.wasm';
      const record=pair[key]={module:plan.modules[name],checked:0,expectedRefusals:0,ok:false};
      try {
        const api=instance(name);
        record.answers=group==='stations'?stationCheck(api,tapes,record):graphCheck(api,record);
        record.ok=true;
      } catch(error) { record.error=error.message }
    }
    pair.outputsMatch=pair.stock.ok&&pair.love.ok&&pair.stock.answers===pair.love.answers;
    pair.identicalBytes=pair.stock.module===pair.love.module;
    console.error(group,pair.outputsMatch?'passed':'FAILED',pair.stock.checked,pair.love.checked);
  }
  report.complete=true;
  report.success=Object.values(report.results).every(r=>r.outputsMatch);
} catch(error) {
  report.error=error.message;
} finally {
  report.finished=new Date().toISOString();
  const json=JSON.stringify(report,null,2)+'\n';
  if(out) fs.writeFileSync(out,json,{flag:'wx'});
  else process.stdout.write(json);
  if(!report.success) process.exitCode=1;
}
