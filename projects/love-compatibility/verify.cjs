#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {digest,fileSHA,inventory}=require('./test-plan.cjs');
const file=(...parts)=>path.join(__dirname,...parts);
const plan=require('./plan.json');
const mac=require('./macos-native/report.json'),wasm=require('./macos-wasm.json'),linux=require('./qemu-linux/report.json');
for(const r of [mac,wasm]) {
  assert.equal(r.plan,fileSHA(file('plan.json')));
  assert(r.complete&&r.success);
}
for(const [name,s] of Object.entries(plan.suites)) {
  const pair=mac.suites[name];
  assert(pair.sameIDs&&pair.sameSourceHead&&pair.sameStdout&&pair.sameStderr);
  assert.equal(pair.stock.run.head,pair.love.run.head);
  assert.equal(pair.stock.stdout,pair.love.stdout);
  assert.equal(pair.stock.stderr,pair.love.stderr);
  for(const key of ['stock','love']) {
    const r=pair[key];
    assert(r.ok&&r.run.ok);
    assert.equal(r.input.sha256,s.sha256);
    assert.equal(r.observed.executedIDs,digest(JSON.stringify(s.ids)));
    assert.equal(r.stdout,fileSHA(file('macos-native',name+'-'+key+'.log')));
    assert.equal(r.stderr,fileSHA(file('macos-native',name+'-'+key+'.err')));
    for(const n of ['picked','executed','passed'])assert.equal(r.run[n],s.ids.length);
    for(const n of ['failed','skipped','refused','cached','omitted','exit_code'])assert.equal(r.run[n],0);
  }
  console.log(name,s.ids.length,'paired, fresh native tests');
}
for(const [name,sha] of Object.entries(plan.fixed))assert.equal(fileSHA(file(name)),sha);
for(const [group,count] of [['stations',3456],['wasm32-unknown',41],['wasm32-wasi',41]]) {
  const pair=wasm.results[group];
  assert(pair.outputsMatch);
  assert.equal(pair.love.answers,pair.stock.answers);
  for(const key of ['stock','love']) {
    const moduleName=key+'-'+group+'.wasm';
    assert.equal(fileSHA(file('modules',moduleName)),plan.modules[moduleName]);
    assert.equal(pair[key].module,plan.modules[moduleName]);
    assert.equal(pair[key].checked,count);
    if(group==='stations') {
      assert(pair[key].rejectsOver128);
      assert.equal(pair[key].releaseTape,8);
      assert.equal(pair[key].expectedRefusals,1197);
    }
  }
  console.log(group,count,'paired oracle checks');
}
assert(linux.complete&&linux.success);
const first=require('./initial-linux/report.json');
assert.equal(linux.retryOf,fileSHA(file('initial-linux','report.json')));
assert.deepEqual(linux.inputs,first.inputs);
assert.deepEqual(linux.oracle,first.oracle);
assert.deepEqual(inventory(file('linux','src')),linux.inputs);
for(const key of ['stock','love'])assert.equal(mac.tools[key].sha256,linux.tools[key].sha256);
assert.notEqual(mac.tools.stock.sha256,mac.tools.love.sha256);
for(const arch of ['aarch64','x86_64']) {
  const pair=linux.targets[arch];
  assert(pair.bothPassed);
  for(const key of ['stock','love']) {
    const log=fs.readFileSync(file('qemu-linux',arch+'-'+key+'.log'),'utf8');
    assert.deepEqual(log.match(/^LOVE_GRAPH_EXIT=.+$/gm),['LOVE_GRAPH_EXIT=0']);
    assert.equal(first.targets[arch][key].elf,pair[key].elf);
    assert.equal(first.targets[arch].kernel,pair.kernel);
    assert.equal(first.targets[arch][key].ir,pair[key].ir);
    assert.equal(pair[key].code,0);
    assert.equal(pair[key].success,true);
  }
  console.log(arch,'two successful emulated guest exits');
}
