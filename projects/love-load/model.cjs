'use strict';
const assert=require('node:assert/strict');
const price=(subtotal,policy)=>subtotal+(subtotal===0||((policy==='saver'||policy==='mock'||(policy==='broken'&&subtotal!==50))&&subtotal>=50)?0:5);
function model() {
 const s={quantity:3,price:20,revision:1,generation:1,computations:2,candidate:'saver',active:'standard',phase:'draft',reviewer:''},history=[];
 const clear=phase=>{s.phase=phase;s.reviewer=''};
 return (cmd,reply)=>{
  let ok=true;
  const a=cmd.action,v=cmd.argument;
  switch(a) {
   case 'quantity':case 'price':{
    const n=Number(v);
    ok=/^-?[0-9]+$/.test(v)&&n>=0&&n<=(a==='quantity'?50:1000);
    if(ok&&n!==s[a]) {
     s[a]=n;s.revision++;s.computations++;
     if(['reviewed','beta'].includes(s.phase))clear('tested');
    }
    break;
   }
   case 'design':
    ok=['saver','standard','mock','broken'].includes(v);
    if(ok){s.candidate=v;clear('draft')}
    break;
   case 'test':
    ok=['saver','standard'].includes(s.candidate)&&s.candidate!==s.active;
    clear(ok?'tested':'draft');
    break;
   case 'beta':
    ok=s.phase==='tested';
    if(ok)clear('beta');
    break;
   case 'approve':
    ok=s.phase==='beta'&&!!v.trim()&&Buffer.byteLength(v)<=80;
    if(ok){s.phase='reviewed';s.reviewer=v.trim()}
    break;
   case 'promote':
    ok=s.phase==='reviewed';
    if(ok){history.push(s.active);s.active=s.candidate;s.generation++;clear('live')}
    break;
   case 'rollback':
    ok=history.length>0;
    if(ok){s.active=history.pop();s.generation++;clear('draft')}
    break;
   case 'status':break;
   default:ok=false;
  }
  const subtotal=s.quantity*s.price,total=price(subtotal,s.active);
  const preview=['beta','reviewed'].includes(s.phase)?price(subtotal,s.candidate):null;
  const expected={...s,accepted:ok,undo:history.length,subtotal,total,preview,pending:0};
  for(const [field,want] of Object.entries(expected))assert.equal(reply[field],want,JSON.stringify({cmd,field,want,got:reply[field]}));
  for(const [path,target] of [['cart.lines.item.price','audit.log'],['cart.lines.item.quantity','audit.log'],
     ['cart.subtotal','delivery.calculate'],['delivery.answer','receipt.render']])
      assert.deepEqual(reply.nodes.find(n=>n.path===path)?.watches,[target],path);
  assert.deepEqual(reply.checks.map(x=>x.subtotal),[0,1,49,50,51,50000]);
  for(const item of reply.checks) {
    assert.equal(item.actual,price(item.subtotal,s.candidate));
    assert.equal(item.expected,price(item.subtotal,s.candidate==='standard'?'standard':'saver'));
  }
  return expected;
 };
}
function tapes(lane) {
 const command=(action,argument='')=>({action,argument:String(argument)});
 // Each burst includes a stale review, a corrected promotion, bad or mock code, and rollback.
 return Array.from({length:8},(_,i)=>{
   const value=4+((lane+i)%5);
   return [
     command('design','saver'),command('test'),command('beta'),command('approve','QA'),
     command('quantity',value),command('promote'),command('beta'),command('approve','בדיקה'),
     command('promote'),command('status'),command('promote'),command('price',25+lane+i),
     command('quantity',5),command('rollback'),command('rollback'),command('status'),
     command('design','broken'),command('test'),command('design','mock'),command('test'),
     command('quantity','-1'),command('price',1001),command('price',0),command('quantity',0),
     command('price',20+lane),command('quantity',3),command('price',20+lane),command('unknown'),
     command('status'),command('approve',''),command('promote'),command('status')
   ];
 });
}
function checkGraph(t) {
 const expected=Array.from({length:1026},(_,i)=>(i+1)*3+(i>=512?1:0));
 expected.push(expected.at(-1));
 assert.deepEqual(t.shown,expected);
 assert.deepEqual(t.pending,[1024,1024,1024,1023,1024,1,0,1,0]);
 assert.equal(t.before,2051);assert.equal(t.after,t.before);
 assert.equal(t.last,1025);assert.equal(t.source,1027);assert.equal(t.current,3081);
 assert.equal(t.refused,true);assert.equal(t.full,3);assert.equal(t.budgets,2);
 return {observations:t.shown.length,depths:t.pending,full:t.full,budgets:t.budgets,
   transition:t.shown.slice(510,514),refused:t.refused,revision:[t.before,t.after],
   afterCancel:{underlying:t.current,visible:t.shown.at(-1)}};
}
module.exports={model,tapes,checkGraph};
