'use strict';
// The model uses one identity reader per environment. It never calls a Wasm export.
// Control is entirely local. No input is derived from results returned by either engine.
const seed=20261230;
function step(s,c) {
  let ok=s.ticket>0, answer;
  const matching=c.ticket===s.ticket;
  switch(c.op) {
    case 'stage': {
      const design=JSON.parse(c.arg);
      ok=design.plan.parts[1].kind!=='mock';
      if(ok) { s.ticket++;s.pending=design.plan.parts[0].value;s.review=false }
      break;
    }
    case 'review':
      ok=s.pending!==null && matching && !!c.arg.trim();
      if(ok) s.review=true;
      break;
    case 'promote':
      ok=s.review && matching && s.pending!==null && !s.pinned;
      if(ok) {
        if(!s.generation) s.current=s.pending;
        s.previous=s.generation>0;s.generation++;s.pending=null;s.review=false;
      }
      break;
    case 'pin': case 'unpin':
      if(ok) s.pinned=c.op==='pin';
      break;
    case 'rollback':
      ok=s.previous && c.ticket===s.generation && !s.pinned;
      if(ok) { s.generation++;s.previous=false;s.pending=null;s.review=false }
      break;
    case 'put': {
      const [change]=JSON.parse(c.arg);
      ok=s.generation>0 && change.path==='value';
      if(ok) { s.current=change.value;s.revision++;answer=s.current }
      break;
    }
    case 'read':
      ok=s.generation>0;
      if(ok) answer=s.current;
      break;
    default: throw Error('Outside model scope');
  }
  const verdict={ok,generation:s.generation,revision:s.revision,ticket:s.ticket};
  if(answer!==undefined) verdict.answer=answer;
  return verdict;
}
function model() {
  const states=new Map();
  return env=>{
    if(!states.has(env)) states.set(env,{generation:0,revision:0,ticket:0,pending:null,
      pinned:false,review:false,current:null,previous:false});
    return states.get(env);
  };
}
function expected(commands) {
  const at=model();
  return commands.map(c=>step(at(c.env),c));
}
function proposal(value,kind) {
  return JSON.stringify({vision:'A reader must preserve its input',plan:{name:'value',expected:value,output:'out',
    parts:[{kind:'input',path:'value',value,inputs:[]},{kind,path:'out',value:'',inputs:['value']}]},
    worlds:[{name:'Empty',facts:[{path:'value',value:''}],expected:''}]});
}
function freshTapes() {
  let x=seed;
  const pick=xs=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return xs[Math.floor((x/4294967296)*xs.length)]};
  return Array.from({length:24},(_,i)=>{
    const state=model();
    return Array.from({length:96},(_,j)=>{
      const env=pick(['beta','lab','training']),s=state(env);
      let op=pick(['stage','stage','review','promote','pin','unpin','read','rollback','put','put']);
      if(j<24 || j%7===0) op=s.pending===null?'stage':s.review?'promote':'review';
      const value=pick(['','שלום','東京','💜','0','a b','é','e\u0301',String(i)+'-'+j]);
      let ticket=op==='rollback'?s.generation:s.ticket;
      if(j>=10 && pick([0,0,0,0,1]))ticket++;
      const arg=op==='stage'?proposal(value,pick(['first','last','last','mock'])):
        op==='put'?JSON.stringify([{path:pick(['value','value','value','out']),value}]):
        op==='review'?pick(['agent','team','  ']):'';
      const c={env,op,arg,ticket};
      step(s,c);
      return c;
    });
  });
}
const graphInputs=[0,1,2,37,63,64,996,997,998,2001,7777,8192,3,31,32,33,127,128,129,
  255,256,257,511,512,513,995,999,1023,1024,1025,1993,1994,1995,3987,3988,3989,4095,4096,4097,8191,8193];
function checksum(n) {
  const cycles=Math.floor(n/997),tail=n%997;
  return 3*(cycles*997*998+tail*(tail+1))/2;
}
module.exports={seed,expected,freshTapes,graphInputs,checksum};
