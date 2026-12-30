function openPanel(title,content){
 $('title').textContent=title;$('body').innerHTML=content;$('problem').textContent=''
 if(!$('panel').open)$('panel').showModal()
 $('panel').scrollTop=0;$('close').focus({preventScroll:true})
}
function closePanel(){if($('panel').open)$('panel').close()}
const field=(id,label,value='')=>'<label>'+esc(label)+'<input id="'+id+'" value="'+esc(value)+'" autocomplete="off"></label>'
const select=(id,label,list,selected)=>'<label>'+esc(label)+'<select id="'+id+'">'+list.map(v=>'<option '+(v===selected?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'
const item=(id,title,sub,ic='service')=>'<button id="'+id+'" class="dialogrow">'+icon(ic,20)+'<span class="spacer"><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span>'+icon('arrow',16)+'</button>'
function library(){
 openPanel('Systems',button('create','New system','add','hot')+' '+button('import','Open a file','file','bordered')+'<hr><h3>Examples</h3>'+[samples[10],samples[7],...samples.slice(0,4)].map((s,i)=>item('sample'+i,compile(s).title,['Send structured inputs, map a field rename and rehearse a swap','Follow a record to multiple consumers and add a field','One order, two routes and a running total','Turn a fan on only when temperature crosses a threshold','One signal and one operation','Two checks on the same reading, with a mock to replace'][i])).join('')+'<hr><p>Opening a system starts a fresh session. Save the current draft or recording first to keep a copy.</p>'+button('backup','Save draft','file','bordered'))
 $('backup').onclick=saveDraft;$('create').onclick=create;$('import').onclick=importFile
 ;[samples[10],samples[7],...samples.slice(0,4)].forEach((s,i)=>$('sample'+i).onclick=()=>putOnQueue(()=>load(s)))
}
function create(){
 openPanel('New system',field('projectName','Name','My system')+field('firstInput','First input','tap')+'<p>Start with a working input, a service and a test. Replace any part of the source, or add services from the map.</p>'+button('start','Create system','add','hot'))
 $('start').onclick=()=>{
  const topic=$('firstInput').value.trim(),name=$('projectName').value.trim()
  if(!name||!topic)return warn('Add a name and an input.')
  const source='system '+name+'\ninput '+topic+' = 1\n\nprocess Main\n  service echo on '+topic+'\n    emit result = value\n\ntest '+topic+' 3 -> result 3\n'
  putOnQueue(()=>load(source))
 }
}
const topics=p=>[...new Set([...p.inputs,...p.states,...p.services.flatMap(s=>s.steps.filter(op=>op.kind==='emit'))].map(s=>s.name))]
function compose(topic=null,service=null){
 if(error){warn('Finish the current edit first.');return}
 const p=draft.plan,signals=topics(p)
 if(!service&&topic===null)topic=signals.includes('paid')?'paid':signals.at(-1)
 const initial=service?.steps.find(k=>k.kind==='emit')
 const direct=service&&service.steps.length===1&&initial
 openPanel(service?'Edit subscription':'Add a subscriber',
  '<p>'+esc(service?'Change which event wakes this service.':'Select an existing topic to subscribe to it. The canvas will write the service in your draft.')+'</p>'+
  (service?'<h3>'+esc(service.name)+'</h3>':field('group','Process','Worker')+field('svc','Service','transform'))+
  select('listen','On topic',signals,service?.trigger||topic)+'<div id="available"></div>'+
  select('type','Implementation',['service','mock'],service?.mock?'mock':'service')+
  (service&&!direct?'':field('output','Emit topic',initial?.name||'processed')+field('expression','Value expression',initial?.terms.join(' ')||'value * 2'))+
  '<pre id="snippet"></pre>'+button('insert','Write to draft','code','green'))
 function body(){
  const line='  '+$('type').value+' '+(service?.name||$('svc').value.trim())+' on '+$('listen').value
  const emit=service&&!direct?'':'\n    emit '+$('output').value.trim()+' = '+$('expression').value.trim()
  return (service?'':'process '+$('group').value.trim()+'\n')+line+emit
 }
 const preview=()=>$('snippet').textContent=body()
 function choices(auto){
  const shape=p.records?.find(r=>r.name===$('listen').value)
  const names=shape?shape.fields.map(f=>'value.'+f):['value']
  const wrap=$('available'),box=$('expression')
  wrap.innerHTML='<p>Incoming '+(shape?'record':'integer')+'</p>'
  for(const name of names){
   const key=document.createElement('button')
   key.textContent=name;key.className='part';key.disabled=!box
   key.onclick=()=>{box.value=name;preview();box.focus()}
   wrap.append(key)
  }
  if(box){
   const record=document.createElement('button')
   record.textContent='Build a record';record.className='part'
   record.onclick=()=>{box.value='{ source: '+names[0]+', result: '+names[0]+' * 2 }';preview();box.focus()}
   wrap.append(record)
   if(auto&&!service)box.value=names[0]+' * 2'
  }
  preview()
 }
 $('listen').onchange=()=>choices(true)
 choices(!service)
 for(const f of $('body').querySelectorAll('select,input'))f.oninput=preview
 preview()
 $('insert').onclick=()=>{
  const ls=draft.source.split('\n')
  let pos=service?service.line-1:ls.findIndex(l=>/^\s*test\s/.test(l))
  if(pos<0)pos=ls.length
  if(service){
   ls[pos]=body().split('\n')[0]
   if(direct)ls[initial.line-1]=body().split('\n')[1]
  }else ls.splice(pos,0,body()+'\n')
  const source=ls.join('\n')
  try{compile(source);closePanel();setSource(source).then(()=>jump(pos+1))}catch(e){warn(e.message)}
 }
}
function inspect(view,n){
 const v=view.slot,event=v.last?.event
 if(n.kind==='input'){
  openPanel(n.title,'<p>External input · '+(event?.name===n.title?'last sent '+esc(displayValue(event.value)):'waiting')+'</p>'+item('pick','Use this input','Choose its value in the event bar','signal')+item('subscribe','Add a subscriber','Wire this input to another service','wire'))
  $('pick').onclick=()=>{closePanel();$('topic').value=n.title;$('topic').onchange();($('parameters').querySelector('input')||$('amount')).focus()}
  $('subscribe').onclick=()=>compose(n.title)
  return
 }
 const calls=v.last?.trace||[],isDraft=v===draft
 openPanel(n.title,'<p>'+(isDraft?'Draft':'Live v'+release)+' · '+esc(n.header)+'</p>'+n.members.map((s,i)=>{
  const hit=calls.filter(r=>r.service===s.name).at(-1)
  const data=s.steps.map(op=>{
   const effect=hit?.effects.find(e=>e.line===op.line)
   return '<div class="rowspread"><span>'+esc(v.source.split('\n')[op.line-1].trim())+'</span><b class="ok">'+(effect?esc(displayValue(effect.value)):'—')+'</b></div>'
  }).join('')
  return '<h3>'+esc(s.name)+'</h3><p>On '+esc(s.trigger)+(hit?' · received '+esc(displayValue(hit.event.value))+(hit.stopped?' · filtered':''):' · idle')+'</p>'+data+'<div class="row">'+(isDraft?button('line'+i,'Show source','code','bordered')+button('edit'+i,'Edit binding','wire','bordered'):'')+'</div><hr>'
 }).join('')+button('branch','Add downstream service','add','green'))
 n.members.forEach((s,i)=>{
  if(isDraft){$('line'+i).onclick=()=>{closePanel();jump(s.line)};$('edit'+i).onclick=()=>compose(null,s)}
 })
 $('branch').onclick=()=>compose(n.members.flatMap(a=>a.steps).find(k=>k.kind==='emit'||k.kind==='set')?.name||null)
}
function receipt(v,i){
 const r=v.last
 if(!r)return
 if(!i){
  openPanel('Input '+r.event.name,'<p>Value '+esc(displayValue(r.event.value))+' · '+r.trace.length+' deliveries</p><h3>State</h3>'+r.states.map(s=>'<div class="rowspread"><span>'+esc(s.name)+'</span><b>'+r.before.find(k=>k.name===s.name)?.value+' → '+s.value+'</b></div>').join('')+'<hr><h3>Terminal events</h3><pre>'+esc(r.outputs.map(e=>e.name+' = '+displayValue(e.value)).join('\n')||'None')+'</pre>');return
 }
 const t=r.trace[i-1]
 openPanel(t.service,'<p>'+esc(t.process)+' · wave '+t.depth+' · from '+esc(t.parent<0?'external input':t.by)+'</p><h3>'+esc(t.event.name)+' = '+esc(displayValue(t.event.value))+'</h3>'+t.effects.map(e=>'<div class="rowspread"><span>'+esc(e.kind+' '+e.name)+'</span><b>'+esc(displayValue(e.value))+'</b></div>').join('')+'<hr>'+button('upstream','Show cause','wire','bordered')+' '+(v===draft?button('locate','Show source','code','bordered'):''))
 $('upstream').onclick=()=>receipt(v,t.parent+1)
 if(v===draft)$('locate').onclick=()=>{closePanel();jump(t.effects[0]?.line)}
}
function review(){
 halt()
 const repairs=migrations(live.plan,$('src').value)
 if(repairs.length)return repairView(repairs)
 if(error){openPanel('Draft needs attention','<p class="warn">'+esc(error)+'</p><p>The last valid graph stays on the map. Live keeps its own implementation.</p>'+button('line','Go to line','code','bordered'));$('line').onclick=()=>{closePanel();jump(Number(error.match(/Line (\d+)/)?.[1]))};return}
 const expected=draft.source
 let cause=''
 try{contract(live.plan,draft.plan)}catch(e){cause=e.message}
 if(checks.some(t=>!t.pass))cause='A test failed. Live stays on v'+release+'.'
 if(!cause&&expected===live.source)cause='Live already runs this revision.'
 const mock=draft.plan.services.find(a=>a.mock)
 openPanel('Release review','<h3 id="verdict" class="'+(cause?'warn':'muted')+'">'+esc(cause||'Checking recorded inputs…')+'</h3><p>Recheck the draft in its workers and replay the last input from the current state before installation. Keep all live state. Additional state starts at its declared value.</p>'+
  button('promote','Swap to v'+(release+1),'swap','hot')+'<div id="rehearsal"></div><hr><h3>'+checks.filter(x=>x.pass).length+' / '+checks.length+' tests passed</h3>'+
  checks.map((t,i)=>item('check'+i,draft.source.split('\n')[t.line-1].trim(),'Received '+(t.actual??'no event')+' · expected '+t.wanted,t.pass?'check':'close')).join('')+
  (cause&&checks.length&&checks.every(t=>t.pass)&&!mock&&expected!==live.source?'<hr><p>This is a different contract. Starting it separately resets state and release history. Export your current session first.</p>'+button('separate','Start as a new system','play','bordered'):'')+
  (mock?button('replace','Edit mock '+mock.name,'code','bordered'):'')+'<hr><small>Tests start from declared state. Passing this finite suite does not prove behavior for every future input.</small>')
 $('promote').disabled=!!cause
 if($('separate'))$('separate').onclick=()=>putOnQueue(()=>load(expected))
 if(mock)$('replace').onclick=()=>compose(null,mock)
 checks.forEach((t,i)=>$('check'+i).onclick=()=>{closePanel();jump(t.line)})
 $('promote').onclick=reviewed=>{
  if(!Number.isInteger(reviewed?.count))return
  $('promote').disabled=true
  putOnQueue(async()=>{
   if(error||expected!==draft.source||expected!==$('src').value)throw Error('The draft changed. Review it again.')
   contract(live.plan,draft.plan)
   const all=await suite(draft.plan,dispatch)
   if(all.some(t=>!t.pass))throw Error('A worker test failed. No release installed.')
   const replacement=slot(expected,draft.plan,live.states)
   if(live.last)await propagate(replacement.plan,replacement.states,live.last.event,dispatch)
   if(error||expected!==draft.source||expected!==$('src').value)throw Error('The draft changed during validation.')
   history.push({source:live.source,release});if(history.length>24)history.shift()
   release++;recording.actions.push({source:expected,review:reviewed})
   if(recording.actions.length>4096)recording.full=true
   live=replacement;draft=slot(expected,replacement.plan,replacement.states)
   mode='Live';prune();persist();closePanel();show(true)
   warn('Live v'+release+' installed · state retained')
  })
 }
 if(!cause)inspectRelease(expected)
}
function revisions(){
 openPanel('Releases','<p>Live v'+release+' · stage a previous implementation as a draft. Recheck before switching back.</p>'+[...history,{source:live.source,release}].map((a,i)=>item('prev'+i,'Version '+a.release,a.source.split('\n')[0],'history')).join('')+'<hr>'+button('export','Save live recording','file','bordered'))
 ;[...history,{source:live.source,release}].forEach((v,i)=>$('prev'+i).onclick=()=>{closePanel();mode='Draft';setSource(v.source)})
 $('export').onclick=saveTrace
}
function download(name,body){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}))
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
function saveDraft(){download('system.love',$('src').value)}
function saveTrace(){
 if(recording.full)return warn('Recording exceeded 4096 actions. Reset for a new recording.')
 download('session.json',JSON.stringify({...recording,final:live.states},null,2))
}
function files(){
 openPanel('Files and replay',item('write','Save pseudocode','Download the current text as system.love','code')+item('export','Save live recording','Initial source, inputs, accepted releases and final state','history')+item('import','Open a file','A .love system or a session.json recording','file')+'<hr><p>Replay your live recording in separate local OS processes with the developer kit.</p><pre>node processes.cjs session.json</pre><p>This page uses '+(fallback?'the local Wasm fallback':'browser workers')+'. Browser storage saves the last sources and release history. Export a recording to keep runtime state.</p>')
 $('write').onclick=saveDraft;$('export').onclick=saveTrace;$('import').onclick=importFile
}
async function restore(data){
 if(data.format!=='love.trace/1'||!Array.isArray(data.actions)||data.actions.length>4096)throw Error('Invalid recording.')
 let source=data.initial,plan=compile(source),states=fresh(plan),version=1,past=[],last=null
 for(const a of data.actions){
  if(typeof a.source==='string'){
   const candidate=compile(a.source);contract(plan,candidate)
   if((await suite(candidate,original)).some(x=>!x.pass))throw Error('A recorded release failed its tests.')
   past.push({source,release:version++});source=a.source;plan=candidate;states=fresh(plan,states);last=null
  }else{
   const result=await propagate(plan,states,a.event,original)
   last={...result,before:states,event:a.event,ms:null};states=result.states
  }
 }
 if(JSON.stringify(data.final)!==JSON.stringify(states))throw Error('Recording diverged. Current system unchanged.')
 halt();shutdown();clearTimeout(timer);editNo++
 live={source,plan,states,last};draft={source,plan,states:fresh(plan,states),last};checks=await suite(plan,original)
 $('src').value=source;color();error='';mode='Live';release=version;history=past.slice(-24);recording=data
 closePanel();show(true,true);persist();warn('Verified '+data.actions.length+' actions · restored state')
}
function importFile(){
 $('file').value=''
 $('file').onchange=async()=>{
  try{
   const f=$('file').files[0];if(!f)return
   if(f.size>4*1024*1024)throw Error('Choose a file under 4 MiB.')
   const raw=await f.text();putOnQueue(()=>raw.trim().startsWith('{')?restore(JSON.parse(raw)):load(raw))
  }catch(e){warn(e.message)}
 }
 $('file').click()
}
function guide(){
 openPanel('Love pseudocode','<p>Start with a named input. Each service runs when its topic fires. A process groups services in one worker. Indentation is for readability.</p><pre>'+esc(samples[2])+'</pre><h3>Primitives</h3><pre>input tap = 1\nstate xo.sum = 0\nprocess Counter\n  service add on tap\n    when value > 0\n    let n = value * 2\n    set xo.sum = xo.sum + n\n    emit done = n\n\ntest tap 3 -> done 6</pre><p><b>value</b> is the incoming integer. Use spaces around operators. Multiplication, division and remainder come before addition and subtraction, followed by comparisons. Division truncates toward zero. Use let for intermediate results. A false when stops the remaining lines. A set only signals a change. An emit always publishes.</p><h3>Structured inputs</h3><pre>input job = { pages: 6, sets: 3 }\ntest job { pages: 2, sets: 4 } -> sheets 8</pre><p>The event bar builds one numeric control per input field. Every delivery must supply all the declared fields together. Use Map fields after renaming a published field to generate an alias. Release review replays recorded events against the draft.</p><h3>Records</h3><pre>emit load = { count: value, kg: value * 6 }\n\nservice inspect on load\n  emit result = value.kg\n\ntest crates 4 -> load:kg 24</pre><p>Read fields with value.name. All producers of the same topic must agree on its fields. You can add a field without changing existing readers. Keep the earlier fields when swapping live.</p><p>Change service to mock to try an unfinished implementation. Tests start fresh. Multiple subscribers share one snapshot. Two services writing the same state in one wave cancel that entire input. Loops stop after 64 waves.</p><p>The draft and Live both receive inputs they declare. Edits branch from Live. Redrawing and replaying a trace never resends the input. Use the folder to export. A new tab may have independent storage.</p>'+button('newGuide','Create a system','add','hot'))
 $('newGuide').onclick=create
}
function story(){
 if(live.source===samples[10]||live.source===samples[13])return inputStory()
 if(live.plan.title==='Freight routing'&&live.plan.inputs.some(x=>x.name==='crates')){
  openPanel('Evolve a record','<p>Stage a change in Draft. Live keeps its data. Save your edits first if you want to keep them.</p>'+item('sameFields','1 · Start with two fields','Load carries count and kg. Lift and Safety hear the same event.')+item('badFields','2 · Break a reader','Rename kg to mass. Check the line that still reads kg.')+item('newFields','3 · Grow the contract','Keep both fields, add cost and connect Accounts. Compare, then swap live.')+'<hr>'+button('classic','Primitive build story','steps','bordered'))
  ;['sameFields','badFields','newFields'].forEach((id,i)=>$(id).onclick=()=>{closePanel();mode='Draft';setSource(samples[7+i]).then(()=>{if(!error){mode='Compare';show(true,true)}else jump(Number(error.match(/Line (\d+)/)?.[1]))})})
  $('classic').onclick=classicStory
  return
 }
 classicStory()
}
function classicStory(){
 const steps=[
  ['One primitive','Transform order size into an invoice. One input and one service.'],
  ['Subscribe across processes','A mock pays every invoice. A warehouse subscribes to paid. Simulation works, but the mock prevents release.'],
  ['Catch a double action','An order of 8 is sent to review and charged. The check on sales catches it. Select settle to find the guard.'],
  ['Run the corrected system','A tighter guard leaves sales unchanged on large orders. A separate reporting process watches sales.']
 ]
 openPanel('From one line to a system','<p>Each stage opens its editable source. The first stage is Live, with the selected stage in Draft. Send 3 and 8 to explore the two branches. Opening a stage starts a new session.</p>'+steps.map(([name,about],i)=>item('build'+i,(i+1)+' · '+name,about,['code','wire','close','check'][i])).join('')+'<hr>'+button('saveFirst','Save my draft first','file','bordered'))
 $('saveFirst').onclick=saveDraft
 const order=[4,5,6,0]
 steps.forEach((_,i)=>$('build'+i).onclick=()=>putOnQueue(async()=>{
  await load(samples[4],samples[order[i]])
  if(i>=2){$('amount').value=8;await fire({name:'order',value:8})}
 }))
}

function activeSignal(){
 const p=mode==='Live'?live.plan:draft.plan
 return p.inputs.find(k=>k.name===$('topic').value)||p.inputs[0]
}
function drawInput(reset=false){
 const def=activeSignal(),box=$('parameters')
 const id=def.name+'|'+stamp(def.value)
 if(!reset&&box.dataset.id===id)return
 box.dataset.id=id
 const record=typeof def.value==='object'
 $('amount').hidden=record
 box.hidden=!record
 $('transport').classList.toggle('structured',record)
 if(!record){$('amount').value=def.value;box.replaceChildren();return}
 box.replaceChildren(...Object.entries(def.value).map(([name,value])=>{
  const label=document.createElement('label'),text=document.createElement('span'),ctrl=document.createElement('input')
  text.textContent=name;text.title=name;ctrl.type='number';ctrl.step='1';ctrl.value=value
  ctrl.setAttribute('aria-label',name);ctrl.dataset.field=name
  ctrl.onkeydown=e=>{if(e.key==='Enter')next()}
  label.append(text,ctrl);return label
 }))
}
function canRead(p,event){
 const spec=p.inputs.find(k=>k.name===event.name)
 if(!spec)return false
 try{inputValue(spec,event.value);return true}catch{return false}
}
function repairView(proposals){
 const text=$('src').value
 openPanel('Map renamed fields','<p class="warn">'+esc(error||'This change removes fields from Live.')+'</p><p>Keep the new name. Choose which expression should also supply each older field. Check the generated pseudocode before applying.</p>'+
  proposals.map(({index,topic,key,options},i)=>select('alias'+i,'Line '+(index+1)+' · '+topic+'.'+key+' reads from',options,options[0])).join('')+
  '<pre id="changes"></pre>'+button('repair','Write aliases to Draft','code','green')+' '+button('inspectProblem','Show line','steps','bordered'))
 const result=()=>aliases(text,proposals,proposals.map((_,i)=>$('alias'+i).value))
 const preview=()=>{
  const lines=result().split('\n')
  $('changes').textContent=[...new Set(proposals.map(v=>lines[v.index].trim()))].join('\n')
 }
 for(let i=0;i<proposals.length;i++)$('alias'+i).onchange=preview
 preview()
 $('inspectProblem').onclick=()=>{closePanel();jump(proposals[0].index+1)}
 $('repair').onclick=()=>{
  if(text!==$('src').value)return warn('Draft changed. Review it again.')
  const patch=result()
  try{compile(patch)}catch(e){warn(e.message);return}
  closePanel();mode='Draft'
  setSource(patch).then(()=>{if(!error){mode='Compare';show(true,true);jump(proposals[0].index+1)}})
 }
}
function renderRehearsal(result){
 const {count,differences,example}=result
 const title=count+' recorded input'+(count===1?'':'s')+' replayed'
 const details=example?'<p class="warn">'+differences+' changed · first at input '+example.count+'</p><pre>'+esc(example.name+'   '+(example.before===null?'absent':displayValue(example.before))+' → '+(example.after===null?'absent':displayValue(example.after)))+'</pre><label class="accept"><input type="checkbox" id="acceptDiff"> I accept these behavior changes</label>':'<p class="ok">'+(count?'Matched previous emissions and state.':'No recorded inputs yet.')+'</p>'
 return '<h3>'+title+'</h3>'+details+'<small>Rehearsed from initial state. New topics and extra record fields are allowed. The swap keeps the current live state.</small>'
}
function inspectRelease(expected){
 const run=++reviewStamp
 const mark=recording,position=mark.actions.length,version=release
 $('promote').disabled=true
 $('rehearsal').textContent='Replaying recorded inputs in isolation…'
 const ready=()=>run===reviewStamp&&$('rehearsal')&&$('panel').open&&mark===recording&&mark.actions.length===position&&version===release&&expected===draft.source&&!error
 const preview=original
 putOnQueue(async()=>{
  if(!ready())return
  try{
   const result=await rehearse(mark,draft.plan,compile,preview)
   if(!ready())return
   $('verdict').textContent=result.differences?'Review changed behavior':'Ready for a live swap'
   $('verdict').className=result.differences?'warn':'ok'
   $('rehearsal').innerHTML=renderRehearsal(result)
   $('promote').disabled=!!result.differences
   if($('acceptDiff'))$('acceptDiff').onchange=()=>{$('promote').disabled=!$('acceptDiff').checked}
   const swap=$('promote').onclick
   $('promote').onclick=()=>{
    if(!ready())return warn('History changed. Reopen release review.')
    if(result.differences&&!$('acceptDiff')?.checked)return
    swap({count:result.count,differences:result.differences,first:result.example,accepted:!!result.differences})
   }
  }catch(e){
   if(ready()){$('verdict').textContent='Replay failed';$('verdict').className='warn';$('rehearsal').textContent=e.message;$('rehearsal').className='warn'}
  }
 })
}
let reviewStamp=0
function inputStory(){
 openPanel('Rehearse a change','<p>Use the two input controls to send a print job. Each stage replaces Draft. Save your edits first.</p>'+
  item('tryPair','1 · Send a two-set job','Send 5 pages × 2 sets to the running system.')+
  item('tryRegression','2 · Find a hidden regression','A counting error on even set sizes passes all four examples. Open Swap live to inspect history.')+
  item('tryRename','3 · Rename total to sheets','Use Map fields to keep the original reader working. Rehearse and swap.')+
  item('tryReset','Return to the original draft','Restore the two original fields. Live is unchanged.')+
  '<hr>'+button('classic','Primitive build story','steps','bordered'))
 $('classic').onclick=classicStory
 $('tryPair').onclick=()=>{
  closePanel();mode='Live';show(true);$('topic').value='job';drawInput(true)
  $('parameters').querySelector('[data-field="pages"]').value=5
  $('parameters').querySelector('[data-field="sets"]').value=2
  next()
 }
 for(const [id,i] of [['tryReset',10],['tryRegression',12],['tryRename',11]])$(id).onclick=()=>{
  closePanel();mode='Draft';setSource(samples[i]).then(()=>{
   if(error){jump(Number(error.match(/Line (\d+)/)?.[1]));return}
   mode='Compare';show(true,true)
  })
 }
}
