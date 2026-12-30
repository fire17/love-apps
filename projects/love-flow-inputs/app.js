const binary=Uint8Array.from(atob(codec),a=>a.charCodeAt(0)),compiled=new WebAssembly.Module(binary),engine=kernel(compiled)
const original=local(engine)
const pools=new Map()
let fallback=false,nextRequest=0
function shutdown(){
 for(const dev of pools.values())dev.end()
 pools.clear()
}
function device(name){
 if(pools.has(name))return pools.get(name)
 const js=kernel.toString()+'\nlet call;onmessage=({data:m})=>{try{if(m.bytes){call=kernel(m.bytes);return}postMessage({id:m.id,ok:call("love_deliver",m.q)})}catch(e){postMessage({id:m.id,err:e.message})}}'
 const uri=URL.createObjectURL(new Blob([js],{type:'text/javascript'}))
 let worker
 try{worker=new Worker(uri,{name:'Love · '+name})}catch(e){URL.revokeObjectURL(uri);throw e}
 const pending=new Map()
 function end(){URL.revokeObjectURL(uri);worker.terminate();for(const task of pending.values()){clearTimeout(task.timeout);task.reject(Error('Worker unavailable'))}pending.clear()}
 worker.onmessage=({data})=>{
  const task=pending.get(data.id);if(!task)return
  pending.delete(data.id);clearTimeout(task.timeout)
  if(data.err)task.reject(Error(data.err));else task.resolve(data.ok)
 }
 worker.onerror=e=>{e.preventDefault();fallback=true;end()}
 try{worker.postMessage({bytes:compiled})}catch{worker.postMessage({bytes:binary})}
 const dev={end,send:q=>new Promise((resolve,reject)=>{
  const id=++nextRequest,timeout=setTimeout(()=>{pending.delete(id);reject(Error('Timed out waiting for '+name))},15000)
  pending.set(id,{timeout,resolve,reject})
  worker.postMessage({id,q})
 })}
 pools.set(name,dev);return dev
}
async function dispatch(name,q){
 if(!fallback){
  let dev
  try{dev=device(name)}catch{fallback=true}
  if(dev)try{return await dev.send(q)}catch(e){if(!fallback)throw e}
 }
 return original(name,q)
}
function prune(){
 const needed=new Set([...groups(draft.plan),...groups(live.plan)])
 for(const [k,v] of pools)if(!needed.has(k)){v.end();pools.delete(k)}
}
function compile(source){
 const p=engine('love_plan',source)
 if(groups(p).length>16)throw Error('Use up to 16 process groups in this editor.')
 return p
}
function slot(source,plan,prior=[]){return {source,plan,states:fresh(plan,prior),last:null}}
let live,draft,mode='Draft',release=1,checks=[],error='',stream=0,delay=1350,timer,toast,history=[],recording
let wave=Infinity
let operation=Promise.resolve(),busy=false,editNo=0,loaded=false
const putOnQueue=fn=>{operation=operation.then(fn).catch(e=>{halt();warn(e.message);return null});return operation}
function warn(s){
 if($('panel').open){$('problem').textContent=s;$('problem').scrollIntoView({block:'nearest'});return}
 clearTimeout(toast);$('notice').textContent=s;$('notice').hidden=false
 toast=setTimeout(()=>$('notice').hidden=true,4100)
}
function persist(){
 if(!loaded)return
 try{localStorage.setItem('love.flow.inputs.1',JSON.stringify({current:live.source,source:$('src').value,release,history:history.slice(-12)}))}
 catch{if(!persist.warned){persist.warned=true;warn('Browser storage unavailable. Save a .love file to keep this design.')}}
}
function color(){
 const lines=$('src').value.split('\n')
 $('highlight').innerHTML=lines.map(l=>{
  if(/^\s*(#|\/\/)/.test(l))return '<span class="comment">'+esc(l)+'</span>'
  return esc(l).replace(/\b(system|process|service|mock|on|input|state|value|set|let|emit|when|test|\d+)\b/g,k=>'<span class="'+(/^\d/.test(k)?'lit':['process','system','input','state'].includes(k)?'decl':['value','emit','set'].includes(k)?'event':'kw')+'">'+k+'</span>')
 }).join('\n')+'\n'
 $('nums').textContent=lines.map((l,i)=>i+1).join('\n')
 syncScroll()
}
function syncScroll(){
 $('highlight').style.transform='translate('+(-$('src').scrollLeft)+'px,'+(-$('src').scrollTop)+'px)'
 $('nums').style.transform='translateY('+(-$('src').scrollTop)+'px)'
}
function jump(line){
 if(!line)return
 const a=$('src'),ls=a.value.split('\n')
 if(!ls[line-1])return
 const pos=ls.slice(0,line-1).reduce((v,s)=>v+s.length+1,0)
 a.focus();a.setSelectionRange(pos,pos+ls[line-1].length)
 a.scrollTop=Math.max(0,(line-4)*parseFloat(getComputedStyle(a).lineHeight));syncScroll()
}
function setSource(text){
 $('src').value=text;color();editNo++;clearTimeout(timer)
 const id=editNo;return putOnQueue(()=>edit(text,id))
}
function inputChange(){
 color();const id=++editNo,text=$('src').value;clearTimeout(timer)
 error='Editing…';stateLabel()
 timer=setTimeout(()=>putOnQueue(()=>edit(text,id)),170)
}
async function edit(text,id){
 if(id!==editNo)return
 try{
  const plan=compile(text)
  const report=await suite(plan,original)
  if(id!==editNo)return
  const proposal=slot(text,plan,live.states)
  if(mode==='Live')mode='Draft'
  const event=live.last?.event
  if(event&&canRead(plan,event)&&live.last.before){
   const before=fresh(plan,live.last.before)
   const res=await propagate(plan,before,event,original)
   proposal.last={...res,before,event,ms:null};proposal.states=res.states
  }
  if(id!==editNo)return
  draft=proposal;checks=report;error='';prune();show(true,true)
 }catch(e){error=e.message;stateLabel()}
 persist()
}
function stateLabel(){
 const pass=checks.filter(x=>x.pass).length,mocks=draft.plan.services.filter(a=>a.mock).length
 $('status').className=error||pass!==checks.length||mocks?'warn':''
 $('status').innerHTML=icon($('status').className?'close':'check',15)+esc(error||(checks.length?pass+'/'+checks.length+' tests passed':'Add a test to release')+(mocks?' · '+mocks+' mock':'')+' · '+draft.plan.services.length+' services')
 const map=error!=='Editing…'&&migrations(live.plan,$('src').value).length>0
 $('publish').textContent=map?'Map fields':'Swap live'
 $('publish').disabled=!!error&&!map
}
function chrome(){
 $('library').innerHTML='<span>'+esc(draft.plan.title)+'</span>'+icon('menu')
 $('filename').innerHTML=icon('code')+'<span>'+esc(draft.plan.title.replace(/\s+/g,'-').toLowerCase())+'.love</span>'
 for(const id of ['draft','live','compare'])$(id).classList.toggle('on',id===mode.toLowerCase())
 for(const name of ['Processes','Services','Steps'])$(name).classList.toggle('on',level===name)
 const activePlan=mode==='Live'?live.plan:draft.plan,old=$('topic').value
 $('topic').innerHTML=activePlan.inputs.map(s=>'<option>'+esc(s.name)+'</option>').join('')
 if(activePlan.inputs.some(x=>x.name===old))$('topic').value=old
 drawInput(!old)
 $('pace').innerHTML=icon('signal')+(delay/1000)+' s'
 stateLabel();streamLabel()
}
function show(fit=false,animate=false){wave=Infinity;chrome();renderGraph(fit,animate);tape()}
function traceUntil(last){
 return last?.trace.filter(r=>r.depth<=wave)||[]
}
function browseWave(amount){
 const x=(mode==='Live'?live:draft).last
 if(!x)return
 halt()
 const max=Math.max(1,...x.trace.map(t=>t.depth))
 wave=Math.min(max,Math.max(0,(Number.isFinite(wave)?wave:max)+amount))
 if(wave===max)wave=Infinity
 refreshGraph(true);tape()
}
function tape(){
 const v=mode==='Live'?live:draft,x=v.last
 $('counters').textContent=groups(v.plan).length+' processes · '+(fallback?'local engine':pools.size+' workers')+(x?.ms!=null?' · '+(x.cold?'start ':'')+x.ms.toFixed(1)+' ms':'')
 $('replay').disabled=!x
 if(!x){$('tape').innerHTML='<div class="tapehead"><b>Event trace</b></div><p>Send an input to follow its path through the system.</p>';return}
 const steps=[{title:x.event.name,detail:'input '+displayValue(x.event.value),depth:0},...x.trace.map(t=>{
  const last=t.effects.filter(e=>['set','emit','same'].includes(e.kind)).at(-1)
  return {title:t.service,depth:t.depth,detail:t.stopped?'Filtered':last?last.name+' '+displayValue(last.value):'Done'}
 })]
 const visible=fresh(v.plan,x.before)
 for(const r of traceUntil(x))for(const e of r.effects)if(e.kind==='set')visible.find(s=>s.name===e.name).value=e.value
 const totals=visible.slice(0,3).map(s=>s.name+' '+s.value).join(' · ')
 $('tape').innerHTML='<div class="tapehead"><b>Event trace</b><span>'+esc(mode)+' · '+x.trace.length+(x.trace.length===1?' call':' calls')+'</span><div class="spacer"></div><span class="ok">'+esc(totals)+'</span></div><div id="log">'+steps.map((t,i)=>'<button data-step="'+i+'" class="'+(steps[i+1]?.depth===t.depth?'parallel ':'')+(t.depth>wave?'later':t.depth===wave?'active':'')+'">'+esc(t.title)+'<small>'+esc(t.detail)+'</small></button>').join('')+'</div>'
 const nav=document.createElement('div')
 nav.className='waveNav'
 nav.innerHTML=button('waveBack','‹')+'<span>Wave '+(Number.isFinite(wave)?wave:x.trace.at(-1)?.depth||0)+'</span>'+button('waveNext','›')
 $('tape').querySelector('.tapehead').append(nav)
 $('waveBack').title='Previous wave';$('waveNext').title='Next wave'
 $('waveBack').disabled=wave===0;$('waveNext').disabled=!Number.isFinite(wave)
 $('waveBack').onclick=()=>browseWave(-1);$('waveNext').onclick=()=>browseWave(1)
 $('log').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>receipt(v,i))
}
async function fire(event){
 busy=true
 try{
  const both=[live,draft].filter(v=>canRead(v.plan,event))
  const shared=both.length===2&&live.source===draft.source&&live.states.length===draft.states.length&&live.states.every((s,i)=>s.value===draft.states[i].value)
  const updates=await Promise.allSettled((shared?[live]:both).map(async v=>{
   const start=performance.now(),before=v.states,workers=pools.size
   const r=await propagate(v.plan,before,event,dispatch)
   return {...r,before,event,ms:performance.now()-start,cold:pools.size>workers}
  }))
  if(shared)updates.push(updates[0])
  const failed=[]
  for(let i=0;i<both.length;i++){
   const v=both[i],r=updates[i]
   if(r.status==='rejected'){failed.push((v===live?'Live':'Draft')+' · '+r.reason.message);continue}
   v.last=r.value;v.states=r.value.states
   if(v===live){
    if(recording.actions.length<4096)recording.actions.push({event})
    else recording.full=true
   }
  }
  wave=Infinity
  if(failed.length){warn(failed.join(' / '));if(both[0]===live&&updates[0].status==='rejected')halt()}
  if(mode==='Compare'&&both.length!==2){mode=both[0]===live?'Live':'Draft';show(true,true)}
  else{refreshGraph(true);tape()}
 }finally{busy=false}
}
function next(){
 const spec=activeSignal(),name=spec.name
 let value
 try{
  const data=typeof spec.value==='object'?Object.fromEntries([...$('parameters').querySelectorAll('input')].map(f=>[f.dataset.field,f.valueAsNumber])):$('amount').valueAsNumber
  value=inputValue(spec,data)
 }catch(e){warn(e.message);halt();return}
 if(busy)return
 return putOnQueue(()=>fire({name,value}))
}
function streamLabel(){$('stream').innerHTML=icon(stream?'stop':'play',15)+(stream?'Pause':'Stream');$('stream').classList.toggle('on',!!stream)}
function halt(){clearInterval(stream);stream=0;streamLabel()}
function toggleStream(){if(stream)halt();else{stream=setInterval(next,delay);streamLabel();next()}}
function reset(){
 halt();shutdown()
 for(const v of [live,draft]){v.states=fresh(v.plan);v.last=null}
 recording={format:'love.trace/1',initial:live.source,actions:[]}
 show(true)
}
async function load(source,text=source,rev=1,past=[]){
 const plan=compile(source)
 const report=await suite(plan,original)
 live=slot(source,plan);draft=slot(source,plan)
 checks=report;mode='Draft';level='Services';error='';history=past;release=rev;editNo++;clearTimeout(timer)
 $('src').value=source;$('topic').replaceChildren();color()
 $('src').scrollTop=0;$('src').scrollLeft=0;syncScroll()
 reset();closePanel();loaded=true
 await fire(plan.inputs[0])
 if(text!==source){$('src').value=text;color();await edit(text,editNo)}
 persist()
}
function init(){
 $('levels').innerHTML=button('Processes','Processes','process')+button('Services','Services','service')+button('Steps','Steps','steps')
 for(const n of ['Processes','Services','Steps'])$(n).onclick=()=>{level=n;show(true)}
 for(const n of ['Draft','Live','Compare'])$(n.toLowerCase()).onclick=()=>{mode=n;show(true)}
 $('zoom').innerHTML=button('out','','minus')+button('scale','100%')+button('in','','add')+button('fit','','fit')
 $('out').onclick=()=>{zoom=Math.max(.32,zoom/1.25);frame()};$('in').onclick=()=>{zoom=Math.min(5,zoom*1.25);frame()}
 $('scale').onclick=$('fit').onclick=()=>{layoutPrefs.clear();show(true)}
 $('out').title='Zoom out';$('in').title='Zoom in';$('fit').title='Fit map'
 for(const [id,k] of [['history','history'],['save','file'],['new','add'],['close','close'],['reset','reset'],['replay','play']])$(id).innerHTML=icon(k,19)
 $('history').innerHTML+='<span>History</span>'
 $('publish').innerHTML=icon('swap')+'Swap live'
 $('send').innerHTML=icon('arrow')+'Send'
 $('src').oninput=inputChange;$('src').onscroll=syncScroll
 $('src').onkeydown=e=>{
  if(e.key==='Tab'){e.preventDefault();$('src').setRangeText('  ',$('src').selectionStart,$('src').selectionEnd,'end');inputChange()}
  if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();next()}
 }
 $('src').onclick=()=>{
  const line=$('src').value.slice(0,$('src').selectionStart).split('\n').length
  const service=draft.plan.services.find(a=>a.line===line||a.steps.some(t=>t.line===line))
  focusKey=service?(level==='Processes'?service.process:service.name):'';refreshGraph()
 }
 $('topic').onchange=()=>drawInput(true)
 $('amount').onkeydown=e=>{if(e.key==='Enter')next()}
 $('send').onclick=next;$('stream').onclick=toggleStream;$('reset').onclick=()=>putOnQueue(reset)
 $('pace').onclick=()=>{delay=delay===1350?500:delay===500?2500:1350;if(stream){halt();toggleStream()}chrome()}
 $('replay').onclick=()=>{wave=Infinity;tape();refreshGraph(true);warn('Replaying the last trace · no state change')}
 $('close').onclick=closePanel;$('panel').onclick=e=>{if(e.target===$('panel')&&e.clientX<e.target.getBoundingClientRect().left)closePanel()}
 $('story').onclick=story
 $('library').onclick=$('brand').onclick=library;$('new').onclick=create
 $('add').onclick=()=>compose()
 $('save').onclick=$('filename').onclick=files
 $('syntax').onclick=guide;$('history').onclick=revisions
 $('publish').onclick=$('status').onclick=review
 let narrow=window.innerWidth<=650
 window.onresize=()=>{if(narrow!==(window.innerWidth<=650)&&live&&draft){narrow=!narrow;show(true)}else frame()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()})
 let stored
 try{stored=JSON.parse(localStorage.getItem('love.flow.inputs.1'))}catch{}
 putOnQueue(async()=>{
  if(stored?.current)try{await load(stored.current,stored.source,stored.release,stored.history);return}catch{}
  await load(samples[10])
 })
}
