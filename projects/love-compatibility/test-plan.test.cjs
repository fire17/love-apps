'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {verify,digest}=require('./test-plan.cjs');
const {freshTapes,graphInputs,checksum,expected}=require('./cases.cjs');
const plan=require('./plan.json');
const ids=['a','b'],r={ok:true,exit_code:0,picked:2,executed:2,passed:2,
  skipped:0,cached:0,refused:0,failed:0,omitted:0};
const before={tick:1,entries:ids.map(id=>({id,seen:1}))},after={tick:2,entries:ids.map(id=>({id,seen:2}))};
test('fresh verdicts with and without a prior store',()=>{
  assert.equal(verify(r,before,after,ids).count,2);
  assert.equal(verify(r,{tick:0,entries:[]},before,ids).count,2);
});
for(const key of ['failed','skipped','cached','refused','omitted','picked','executed','passed','exit_code']) {
  test('rejects inconsistent '+key,()=>assert.throws(()=>verify({...r,[key]:1},before,after,ids)));
}
test('rejects stale and changed sets with the right total',()=>{
  assert.throws(()=>verify(r,before,before,ids));
  assert.throws(()=>verify(r,before,after,['a','c']));
  assert.throws(()=>verify(r,before,{tick:2,entries:[after.entries[0],after.entries[0]]},ids));
});
test('fresh histories and graph inputs match frozen digests',()=>{
  assert.equal(digest(JSON.stringify(freshTapes())),plan.generated.tapeSha);
  assert.equal(digest(JSON.stringify(graphInputs)),plan.generated.graphSha);
});
test('triangular checksum independently matches a direct sum',()=>{
  for(const n of graphInputs) {
    let sum=0;
    for(let i=0;i<n;i++)sum+=3*(i%997+1);
    assert.equal(sum,checksum(n));
  }
});
test('independent state model agrees with prior control decisions',()=>{
  for(const [commands,replies] of require('./histories.json')) expected(commands).forEach((row,i)=>{
    for(const [k,v] of Object.entries(row)) assert.equal(replies[i][k],v);
  });
});
