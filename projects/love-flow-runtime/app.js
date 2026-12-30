// Render only the local Love engine's plans, effects and commits.
'use strict';
const $ = id => document.getElementById(id);
const set = (id, text) => { $(id).textContent = text };
function element(tag, text, cls='') {
  const node=document.createElement(tag);
  node.className=cls;
  if(text!=null) node.textContent=text;
  return node;
}
const on = (id, fn) => { $(id).onclick=fn };
const source = () => $('source').value;
const picks = {live:'',draft:''};
let view='draft', live, draft, saved='', filename='', checked, cursor=0, timer, busy=false, retry, connected=false;
let liveFrame, draftFrame, oldSource;
const model = () => view==='live'?live:draft;
const active = () => !!live?.plan.services.length;
const frame = () => view==='live'?liveFrame:draftFrame;
const allowed = () => checked===source() && checked!==undefined;
const key = () => $('input').value;
function values() {
  const trace=model()?.trace||[];
  // A different input can share services, but its last trace is not this request.
  const root=trace.find(t=>t.kind==='receive'||t.kind==='mock');
  return root&&root.topic!==key()?[]:trace;
}
function log(text, tone='', action='') {
  set('status',text); $('status').className=tone;
  if(!action)return;
  const line=element('li');
  line.append(element('b',new Date().toLocaleTimeString()+' · '+action),text);
  $('log').prepend(line);
  if($('log').childElementCount>15) $('log').lastChild.remove();
}
function connection(text,tone='') {
  $('connection').className='tag lamp '+tone;
  set('connection',text);
}
function controls() {
  const locked=busy||!!retry||!connected;
  for(const id of ['check','swap','run','copy','rollback','claim','resolve','live','draft','example','source','input','value','inspect','retry','owner']) $(id).disabled=busy;
  $('live').disabled=busy||!active();
  $('copy').disabled=busy||!active()||!!retry;
  $('example').disabled=busy||!!retry;
  $('source').readOnly=!!retry;
  $('run').disabled=locked||!key()||(view==='live'?!active():!source().trim());
  $('check').disabled=locked||!source().trim();
  $('swap').disabled=locked||!allowed()||source()===live?.source;
  $('rollback').disabled=locked||!(live?.canRollback??(live?.generation>1));
  $('claim').disabled=locked||!live?.open||!!live?.owner;
  $('resolve').disabled=locked||!live?.open||!live?.owner;
  $('owner').readOnly=!!live?.owner;
  $('retry').hidden=!retry;
  set('swap',active()?'Swap':'Activate');
  $('confirmed').hidden=view!=='draft'||!allowed()||source()===live?.source;
  $('install').disabled=$('swap').disabled;
  set('install',active()?'Swap into live':'Activate this draft');
  if(active()&&source()===live.source)set('checks','Matches live');
  else if(!allowed()&&['Matches live','Active source'].includes($('checks').textContent))set('checks','Check before swapping');
  set('run',view==='draft'?'Simulate draft':'Send live');
  for(const id of ['live','draft']) $(id).setAttribute('aria-pressed',String(view===id));
  set('policy',active()?'A swap rechecks the contract and tests, then keeps the live state. Rollback restores the previous code.':'Check a draft, then activate it. Simulations always start from the declared state and leave the live system alone.');
  set('filename',(filename||'Untitled')+(saved!==source()?' · edited':''));
}
function showMonitor() {
  if(!live) return;
  set('generation',live.generation); set('revision',live.revision);
  $('states').replaceChildren(...live.states.map(v=>element('span',v.name+' = '+v.value,'tag mono')));
  set('incident',live.incident?'#'+live.incident+(live.open?' open':' resolved'):'No incidents');
  $('incident').className='tag '+(live.open?'bad':'good');
  $('report').hidden=!live.incident;
  $('repair').hidden=!live.open;
  set('fault',live.fault);
  $('checkpoint').hidden=!live.open||!live.incidentSource;
  if(live.open&&live.incidentSource){
    const prior=[live.incidentInput,...live.incidentStates].map(v=>v.name+' = '+v.value);
    set('original',prior.join(' · '));
    set('faultSource',live.incidentSource);
  }else{ set('original','');set('faultSource','') }
  set('responsible',live.owner?'Owner · '+live.owner:'Unclaimed');
  if(live.owner) $('owner').value=live.owner;
}
function showDisplay() {
  const projection=frame(), data=projection?.outputs||new Map();
  const tint=data.get('tint'), screen=data.get('screen');
  $('screen').closest('section').dataset.tint=tint??'';
  $('screen').className=String(screen).length>=7?'long':'';
  set('displayTitle',view==='live'?'Live screen':'Draft preview');
  set('screen',screen??'—'); set('tint',tint==null?'':'tint '+tint);
  $('signals').replaceChildren(...[...data].filter(([k])=>k!=='screen'&&k!=='tint').map(([k,v])=>element('code',k+' = '+v)));
  const info=view==='draft'?projection?'Simulation · live state untouched':'Simulate this draft to see its outputs.':
    projection?(projection.current?'Current view':'Last emission')+' · g'+projection.generation+' · input '+projection.revision:'Send an input to see live outputs.';
  set('displayInfo',info);
}
function currentView(reply) {
  // The read-only projection is produced by Love from committed state.
  // A swap can change the layout values without accepting a new live input.
  return {current:true,outputs:new Map(reply.frame.map(v=>[v.name,v.value])),
    generation:reply.generation,revision:reply.revision};
}
function outputs(reply,previous) {
  const events=reply.trace.slice(reply.trace.findLastIndex(t=>t.kind==='retry')+1);
  if(!reply.ok||reply.traceError||events.some(t=>t.kind==='fault')) return previous;
  const out=new Map();
  for(const t of events) if(t.kind==='emit') out.set(t.topic,t.value);
  return out.size?{outputs:out,generation:reply.generation,revision:reply.revision}:previous;
}
// Only input declarations are read as editor hints. All routes, execution and tests come from Love.
function inputs(){
  if(model())return model().plan.inputs;
  return [...source().matchAll(/^\s*input\s+([\w.]+)\s*=\s*(-?\d+)\s*$/gm)].map(([,name,n])=>({name,value:+n}));
}
function requestFields(){
  const items=inputs(),old=key();
  if(!picks[view])picks[view]=model()?.trace.find(t=>t.kind==='receive'||t.kind==='mock')?.topic||'';
  $('input').replaceChildren(...items.map(i=>new Option(i.name,i.name)));
  if(items.some(i=>i.name===picks[view])) $('input').value=picks[view];
  else picks[view]=key();
  if(old!==key()&&items.length) $('value').value=items.find(i=>i.name===key()).value;
}
function station(label,title,value,state){
  const node=element('div',null,'station');
  node.dataset.state=state;node.title=[label,title,value].join(' · ');
  node.append(element('span',label,'eyebrow'),element('strong',title),element('small',value));
  return node;
}
function map() {
  const data=model(), plan=data?.plan, history=values().slice(0,cursor);
  const event=history.at(-1), performed=history.slice(history.findLastIndex(x=>x.kind==='retry')+1);
  const place=$('route');
  place.replaceChildren();
  set('title',plan?.title||'Request route');
  const intent=plan?.requests.filter(r=>r.target===key()).map(r=>r.text).join(' · ');
  set('intent',intent||(view==='draft'?'Simulate from the initial state, or check all implemented services.':'Send one input to the active system.'));
  const mocks=plan?.services.filter(s=>s.mock).length||0;
  set('binding',!plan?'Awaiting draft':mocks?mocks+' mock'+(mocks>1?'s':''):view==='live'?'Live · g'+data.generation:'Implemented');
  $('binding').className='tag '+(!plan?'':mocks?'warn':view==='live'?'good':'cool');
  if(!plan){
    const p=element('p',active()?'Check the edited source to update the route. Simulation uses mocks when available.':'Start with stock.love. Check the draft to reveal the route, then activate it to send live inputs.');
    const b=element('button','Check this draft','primary');
    b.disabled=$('check').disabled;b.onclick=()=>$('check').click();
    place.className='bar spread';place.append(p,b);set('purpose','');return;
  }
  place.className='';
  // Group services in breadth-first waves. Parallel subscribers are siblings, never sequential links.
  let edges=plan.routes.filter(r=>!r.sender&&r.signal===key()),seen=new Set(),terminals=new Set();
  const selected=performed.at(-1),first=performed.find(x=>x.kind==='receive'||x.kind==='mock');
  const caption=event?.kind==='retry'?'retry':first?String(first.value):'input';
  place.append(station('Request',key(),caption,first?'done':''));
  while(edges.length){
    const group=element('div',null,'wave'),next=[];
    let reached=false;
    for(const edge of edges){
      if(!edge.receiver){terminals.add(edge.signal);continue}
      if(seen.has(edge.receiver))continue;
      seen.add(edge.receiver);
      const service=plan.services.find(s=>s.name===edge.receiver);
      if(!service)continue;
      const last=performed.findLast(t=>t.service===service.name&&(t.kind==='receive'||t.kind==='mock'));
      const current=selected?.service===service.name;
      const state=current?selected.kind==='fault'?'error':'now':last?'done':'';
      reached ||= !!last;
      group.append(station(service.process+(service.mock?' · mock':''),service.name,last?last.topic+' · '+last.value:service.trigger,state));
      next.push(...plan.routes.filter(r=>r.sender===service.name));
    }
    if(group.childElementCount)place.append(element('div',null,'link'+(reached?' done':'')),group);
    edges=next;
  }
  if(terminals.size){
    const end=[...terminals], sent=performed.filter(t=>t.kind==='emit'&&terminals.has(t.topic));
    const result=end.map(name=>{
      const t=sent.findLast(item=>item.topic===name);
      return name+(t?' = '+t.value:'');
    });
    const rejected=view==='live'&&!data.traceCommitted||view==='draft'&&!data.ok||values().findIndex(t=>t.kind==='retry')>=cursor;
    place.append(element('div',null,'link'+(sent.length?' done':'')),station(rejected&&sent.length?'Discarded':'Outputs',result[0],result.slice(1).join(', ')||'terminal',sent.length?(rejected?'error':'done'):''));

  }
  const focus=event?.service||[...seen][0];
  const purpose=plan.purposes.find(p=>p.target===focus);
  set('purpose',purpose?purpose.target+' · '+purpose.text:'');
}
function pause() {
  clearInterval(timer);timer=null;set('play','Replay');
}
function updateStep() {
  const events=values(),n=events.length,at=events[cursor-1],step=$('step');
  $('timeline').hidden=!n;
  set('traceName',view==='live'?'Live trace':'Draft trace');
  set('position',n?cursor+' / '+n:'');
  $('prev').disabled=cursor<=1;$('next').disabled=cursor>=n;
  $('seek').max=n||1; $('seek').value=cursor||1;
  step.replaceChildren();
  if(!at) step.append(element('span',view==='live'?'Send an input to record a trace.':'Simulate to inspect each delivery and effect.','muted'));
  else{
    const retryAt=events.findIndex(t=>t.kind==='retry');
    const committed=view==='live'?model().traceCommitted:model().ok;
    const rejected=retryAt>=cursor||at.kind==='fault'||!committed;
    const summary=at.kind==='retry'?'Retry on previous generation':at.service+' · '+at.topic+' = '+at.value;
    step.append(element('span','Wave '+at.wave,'muted'),element('span',at.kind,'tag '+(rejected?'bad':at.kind==='mock'?'warn':'cool')),element('code',summary));
    if(rejected)step.append(element('span','Discarded','tag bad'));
    if(at.line>0){
      const link=element('button','Line '+at.line);
      const text=retryAt<0?model().source:retryAt>=cursor?
        (committed?oldSource:model().source):(committed?model().source:null);
      if(!text)link.disabled=true;
      link.onclick=()=>showLine(text,at.line);
      step.append(link);
    }
  }
  map();
}
function showLine(text,line) {
  pause();
  if(source()!==text){
    if(!canReplace())return;
    loadSource(text,'Trace source',false);
  }
  const t=$('source'), lines=text.split('\n');
  if(line>lines.length)return;
  const start=lines.slice(0,line-1).reduce((n,s)=>n+s.length+1,0);
  t.focus();t.setSelectionRange(start,start+lines[line-1].length);
  t.scrollTop=Math.max(0,(line-3)*parseFloat(getComputedStyle(t).lineHeight));
  set('line','Selected line '+line);
}
function render() {
  pause();requestFields();controls();showDisplay();showMonitor();
  cursor=values().length;updateStep();
}
function canReplace(){
  return source()===saved||source()===live?.source||confirm('Replace your edited draft?');
}
function invalidate(){
  checked=draft=draftFrame=undefined;
  set('line','');set('checks','Unchecked');
}
function loadSource(text,name,change=true){
  invalidate();$('source').value=text;saved=source();filename=name;
  if(change)view='draft';
  if(saved===live?.source&&active()) draft={...live,trace:[]};
  render();
}
async function example(name) {
  if(!name||busy||!canReplace()) return;
  busy=true;controls();
  try{
    const res=await fetch('/'+name+'.love',{cache:'no-store'});
    if(!res.ok) throw Error('Example unavailable.');
    loadSource(await res.text(),name+'.love');
  }catch(e){ log(e.message,'bad','Load') }
  finally{busy=false;render();watchSoon()}
}
function updateLive(action,data) {
  // Remember the rejected version only for source links before a retry marker.
  if(action==='send') oldSource=live?.source;
  const same=live?.revision===data.revision&&live?.generation===data.generation;
  if(action==='inspect'&&!same){ liveFrame=undefined; oldSource=undefined }
  if(live?.generation!==data.generation){
    checked=undefined;
    if(!draft||draft.source!==source()||draft.generation!==data.generation)set('checks','Unchecked');
  }
  if(!data.trace.length&&same&&action!=='inspect'&&!(action==='send'&&data.accepted))
    data={...data,trace:live.trace,traceCommitted:live.traceCommitted,traceError:live.traceError};

  if(data.plan.views?.length)liveFrame=currentView(data);
  else if((action==='send'||action==='inspect')&&data.traceCommitted)liveFrame=outputs(data,liveFrame);
  else if(liveFrame?.current)liveFrame=undefined;
  if(data.incident!==live?.incident)$('owner').value='';
  live=data;
  if(active()&&['send','rollback','swap'].includes(action)&&data.accepted){
    view='live';
    picks.live=data.trace.find(e=>e.kind==='receive')?.topic||picks.live;
  }
  if(action==='swap'||action==='rollback'){
    if(data.ok) {
      checked=undefined;set('checks',source()===data.source?'Active source':'Check before swapping');
    }else checked=undefined;
  }
}
async function command(action,params={},repeat) {
  if(busy)return;
  const item=repeat||{id:crypto.randomUUID(),body:{action,generation:live?.generation??0,...params}};
  busy=true;pause();controls();
  let received=false;
  try{
    // Keep the generation captured when the user clicked. A newer release
    // should cause this mutation to be refused, never silently retargeted.
    if(refreshing)await refreshing.catch(()=>{});
    const r=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json','X-Love-Request':item.id},body:JSON.stringify(item.body),signal:AbortSignal.timeout(30000)});
    const data=await r.json();received=true;
    if(!r.ok) throw Error(data.message||('Host error '+r.status));
    if(typeof data.ok!=='boolean'||!data.plan)throw Error('Invalid reply. Refresh before continuing.');
    connected=true;retry=undefined;
    const h=field=>r.headers.get('X-Love-'+field);
    const duplicate=h('Duplicate')==='1';
    const meta=['Restarts '+h('Restarts'),'replayed '+h('Replayed')];
    if(h('Agent')) meta.push('agent '+h('Agent'));
    if(h('Retry')==='1') meta.push('host retry');
    if(duplicate) meta.push('prior receipt');
    set('host',meta.join(' · '));
    connection('Connected','good');
    if(action==='simulate'||action==='check'){
      view='draft';draft=data.source===source()?data:undefined;
      draftFrame=action==='simulate'&&data.ok?(data.plan.views?.length?currentView(data):outputs(data)):undefined;
      if(action==='check'){
        checked=data.ok?source():undefined;
        set('checks',data.ok?data.tests+' passed':data.message);
        set('passed',data.tests+' passed · '+(active()?'Compatible with g'+live.generation:'Ready to activate'));
      }
      if(data.generation!==live?.generation||data.revision!==live?.revision){
        connected=false;checked=undefined;connection('Refresh needed','warn');
      }
    }else if(!duplicate){
      updateLive(action,data);
      records=Number(h('Records'));
    }
    const msg=(action==='inspect'&&data.traceError?'Last send discarded · '+data.traceError:data.message)+(connected?'':' · Refresh to see newer live state.');
    log(msg||action,data.healed||!connected?'warn':data.ok&&!data.traceError?'good':'bad',action);
    if(duplicate){
      await refreshPeer(AbortSignal.timeout(30000));
      log('Prior receipt found. Refreshed the live state.','good');
    }
    return data;
  }catch(e){
    retry=!received&&!['inspect','check','simulate'].includes(action)?item:undefined;
    connected=false;
    connection('Check host','bad');
    log(retry?'No receipt. Retry this same request or refresh to inspect the live state.':e.message,'bad',action);
  }finally{busy=false;render();watchSoon()}
}
on('inspect',()=>command('inspect'));
on('retry',()=>command(retry.body.action,{},retry));
on('check',()=>command('check',{source:source()}));
on('swap',()=>command('swap',{source:source()}));
on('install',()=>$('swap').click());
on('rollback',()=>command('rollback'));
on('copy',()=>{ if(canReplace())loadSource(live.source,'Live · g'+live.generation) });
for(const tab of ['draft','live'])on(tab,()=>{view=tab;render()});
$('example').onchange=()=>{const n=$('example').value;$('example').value='';example(n)};
$('source').oninput=()=>{invalidate();view='draft';render()};
$('input').onchange=()=>{picks[view]=key();$('value').value=inputs().find(i=>i.name===key()).value;render()};
$('request').onsubmit=e=>{
  e.preventDefault();
  if($('run').disabled)return;
  const input={name:key(),value:$('value').valueAsNumber};
  if(view==='live') command('send',input);
  else command('simulate',{...input,source:source()});
};
$('repair').onsubmit=e=>{
  e.preventDefault();
  const button=e.submitter;
  if(!button||button.disabled||!live?.open)return;
  command(button.id,{incident:live.incident,owner:$('owner').value});
};
on('prev',()=>{pause();cursor--;updateStep()});
on('next',()=>{pause();cursor++;updateStep()});
$('seek').oninput=()=>{pause();cursor=+$('seek').value;updateStep()};
on('play',()=>{
  if(timer)return pause();
  if(cursor===values().length){cursor=1;updateStep()}
  if(cursor>=values().length)return;
  set('play','Pause');
  timer=setInterval(()=>{
    cursor++;updateStep();if(cursor>=values().length)pause();
  },800);
});
// Keep one host notification open while visible. N changes only on accepted
// mutations. Reinspect after a peer write, never once per timer or per frame.
let records, watching, refreshing, watchTimer, watchReady=false, touched=false;
function watchSoon(ms=0) {
  clearTimeout(watchTimer);
  if(watchReady&&!document.hidden&&!watching&&!busy&&!retry&&connected&&records!=null)
    watchTimer=setTimeout(watch,ms);
}
async function refreshPeer(signal) {
  const response=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"action":"inspect"}',signal});
  const data=await response.json();
  if(!response.ok||!data.ok||!data.plan)throw Error('Refresh to inspect recent changes.');
  if(signal.aborted)return;
  records=Number(response.headers.get('X-Love-Records'));
  const wasActive=active();
  updateLive('inspect',data);
  if(!wasActive&&!touched&&active())view='live';
  if(!active())view='draft';
  if(view==='live'&&!busy)render();
  else {showMonitor();controls()}
  const note=data.traceError?'Last send discarded · '+data.traceError:'Live update · g'+data.generation+' · input '+data.revision;
  log(note,data.traceError?'bad':data.open?'warn':'good','Peer');
}
async function watch(){
  if(watching||busy||retry||document.hidden||!connected)return;
  const controller=new AbortController(), signal=controller.signal;
  watching=controller;
  let backoff=0;
  try{
    const reply=await fetch('/changes?after='+records,{cache:'no-store',signal});
    if(!reply.ok)throw Error('Refresh to check recent changes.');
    const event=await reply.json();
    if(signal.aborted)return;
    if(!Number.isSafeInteger(event.records))throw Error('Invalid notification.');
    if(!busy&&!retry&&event.changed&&event.records!==records){
      refreshing=refreshPeer(signal);
      await refreshing;
    }
    if(connected)connection('Connected','good');
  }catch(e){
    if(!signal.aborted){connection('Refresh needed','warn');backoff=8000}
  }finally{
    refreshing=watching=undefined;
    watchSoon(backoff);
  }
}
function unwatch(){clearTimeout(watchTimer);watching?.abort();pause()}
addEventListener('pagehide',unwatch);
addEventListener('pageshow',()=>watchSoon());
document.addEventListener('visibilitychange',()=>document.hidden?unwatch():watchSoon());
for(const event of ['input','click']) $('app').addEventListener(event,e=>{
  if(e.target.closest('#source,#example,#copy,#draft,#input,#value,#check,#request,#map'))touched=true;
});
async function start(){
  if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname)||location.protocol!=='http:'){
    $('launch').hidden=false;$('inspect').hidden=true;connection('Local only','warn');return;
  }
  $('app').hidden=false;
  await command('inspect');
  if(active()){
    view='live';loadSource(live.source,'Live · g'+live.generation,false);
  }else await example('stock');
  watchReady=true;watchSoon();
}
start();
