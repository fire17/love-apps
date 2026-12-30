const $=id=>document.getElementById(id), txt=(id,s)=>$(id).textContent=s
const obj=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
const show=v=>v===''?'∅':v
let latest=[],book,v,version=0,frame=0,tape=[],generation=0,pending=null,step=-1,unsaved=false
function attempt(f){try{txt('alert','');f()}catch(e){txt('alert',e.message);$('alert').scrollIntoView({block:'nearest'})}}
function dirty(){return $('code').value!==v.code}
function changed(){return json(v.trial.design)!==json(book.revisions[version].design)}
function clean(){if(dirty())throw Error('Run your source edit first or discard it.')}
function guard(){if(v&&(dirty()||changed()))throw Error('Keep or discard the current edit first.')}
function update(){
 const edited=dirty(),draft=changed()
 txt('state',edited?'Source changed':draft?'Draft':'v'+(version+1))
 $('state').className=edited?'bad':''
 $('keep').disabled=!draft||edited||book.revisions.length>=64
 $('undo').disabled=!draft&&!edited
 $('stage').disabled=edited||draft
 const match=pending&&pending.signature===json(v.trial.design)&&!edited&&!draft
 $('review').disabled=!match||pending.reviewed
 $('promote').disabled=!match||!pending.reviewed
 $('put').disabled=!generation
 $('advance').disabled=!generation||step+1>=book.timeline.frames.length
 $('rollback').disabled=generation<2
 $('prev').disabled=version===0;$('next').disabled=version===book.revisions.length-1
}
function inspect(i){
 frame=i
 const cur=book.timeline.frames[i]
 for(const b of $('table').querySelectorAll('[data-frame]'))b.closest('tr').classList.toggle('focus',+b.dataset.frame===i)
 txt('step',cur.name)
 $('changes').replaceChildren(...cur.writes.map(w=>obj('code',w.path+' ← '+show(w.value))))
 if(!cur.writes.length)txt('changes','No writes. Read the current values again.')
}
function paint(result){
 v=result
 const {suite,moments}=v.report,fail=suite.cases.filter(c=>!c.passes).length
 const m=moments.reduce((a,r)=>a+r.mismatches.length,0),total=moments.length*book.timeline.ports.length
 txt('title',book.title);txt('vision',v.trial.design.vision)
 txt('note',changed()?'You are viewing an unsaved draft. The timeline and World assertions are fixed.':book.revisions[version].note)
 txt('worlds',(suite.cases.length-fail)+' / '+suite.cases.length+' Worlds'+(suite.mocks.length?' · mocks present':''))
 $('worlds').className=fail||suite.mocks.length?'bad':''
 txt('checks',m?m+' of '+total+' output checks failed':total+' / '+total+' output checks')
 $('checks').className=m?'bad':''
 $('rev').replaceChildren(...book.revisions.map((r,i)=>new Option('v'+(i+1)+' · '+r.title,i)))
 $('rev').value=version
 $('table').innerHTML=v.table;$('wires').innerHTML=v.wires
 $('code').value=v.code
 inspect(Math.min(frame,moments.length-1));update()
}
function openBook(raw,which=0,demo=false){
 if(raw.format==='love.workshop/1'){
  const r=raw.revisions?.at(-1)
  if(!r?.design)throw Error('Expected a Workshop history with at least one saved revision.')
  const timeline=lab('love_from_worlds',r.design)
  raw={format:'love.timeline/1',title:raw.title,timeline,revisions:[r]};which=0
 }
 if(raw.format!=='love.timeline/1'||typeof raw.title!=='string'||!Array.isArray(raw.revisions)||!raw.revisions.length||raw.revisions.length>64)throw Error('Choose a Replay history with up to 64 revisions, or a Workshop history.')
 const rows=raw.revisions.map(r=>{
  if(typeof r.title!=='string'||typeof r.note!=='string')throw Error('Expected a title and note for every revision.')
  const preview=monitor({design:r.design,timeline:raw.timeline})
  return {title:r.title,note:r.note,design:preview.trial.design}
 })
 if(v&&(dirty()||changed()||unsaved||generation)&&!confirm('Replace this tab’s current project and local rehearsal? Save any work you want to keep first.'))return false
 const next=monitor({design:rows[which].design,timeline:raw.timeline})
 book={format:raw.format,title:raw.title,timeline:next.trial.timeline,revisions:rows}
 version=which;frame=Math.max(0,next.report.moments.findIndex(x=>x.mismatches.length))
 unsaved=false;paint(next);reset()
 if(demo){
  const seed={design:rows[0].design,timeline:book.timeline}
  const r=send('stage_checked',seed)
  if(r.ok&&send('review','demo fixture',r.ticket).ok)send('promote','',r.ticket)
  message('Running v1 as a local fixture. Try staging v2.',true)
 }
}
function choose(i){
 $('rev').value=version;guard()
 const next=monitor({design:book.revisions[i].design,timeline:book.timeline})
 version=i;paint(next)
}
function save(name,data){
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(new Blob([json(data)],{type:'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
function reset(){
 latest=[];tape=[];generation=0;pending=null;step=-1
 $('log').replaceChildren();$('live').replaceChildren()
 $('input').replaceChildren();$('value').value=''
 message('No release yet. Stage a passing revision to set the timeline for this local rehearsal.',true)
 txt('gen','Generation 0');txt('liveStep','');update()
}
function message(s,ok){
 txt('outcome',s);$('outcome').className=ok?'':'bad'
 $('log').prepend(obj('li',s))
}
function cmd(op,arg='',ticket=0){return {env:'Rehearsal',op,arg:typeof arg==='string'?arg:json(arg),ticket}}
function send(op,arg='',ticket=0){
 if(tape.length+2+book.timeline.ports.length>128)throw Error('Command limit reached. Save the rehearsal and reset.')
 const next=[...tape,cmd(op,arg,ticket)]
 const ports=book.timeline.ports
 const results=commands([...next,...ports.map(p=>cmd('observe',p.path)),cmd('recovery')])
 const r=results[next.length-1]
 const recovered=op==='put'&&r.ok&&r.generation!==generation
 if(!generation&&r.generation){
  const paths=v.trial.design.plan.parts.filter(p=>p.kind==='input').map(p=>p.path)
  if(op==='promote'&&pending===null){
   paths.splice(0,paths.length,...book.revisions[0].design.plan.parts.filter(p=>p.kind==='input').map(p=>p.path))
  }
  $('input').replaceChildren(...paths.map(x=>new Option(x,x)))
  if(paths.includes('index.owner'))$('input').value='index.owner'
 }
 tape=next
 if(r.generation!==generation){
  generation=r.generation;pending=null
  txt('gen','Generation '+generation)
 }
 if(r.ok&&['promote','put','rollback','read'].includes(op)){
  latest=results.slice(next.length,-1)
  $('live').replaceChildren(...ports.map((p,i)=>obj('code',p.path+' → '+(latest[i].ok?show(latest[i].answer):'unavailable'))))
 }
 if(!r.ok)message('Refused · '+r.answer+' · still at generation '+generation,false)
 if(recovered){
  r.recovered=results.at(-1).answer
  message('Recovered on '+r.recovered+' · the first approved version served this batch at generation '+generation+'. Pending approval cleared.',false)
 }
 update();return r
}
$('stage').onclick=()=>attempt(()=>{
 guard()
 const r=generation||pending?send('stage',v.trial.design):send('stage_checked',v.trial)
 if(r.ok){
  pending={signature:json(v.trial.design),ticket:r.ticket,reviewed:false}
  message('Staged v'+(version+1)+' · ticket '+r.ticket+'. Review before promotion.',true)
 }else if(!v.report.ready)message('Refused · the candidate failed its Worlds, mocks or timeline. Generation '+generation+' is unchanged.',false)
 update()
})
$('review').onclick=()=>attempt(()=>{
 const r=send('review','local reviewer',pending.ticket)
 if(r.ok){pending.reviewed=true;message('Reviewed ticket '+r.ticket+' in this local rehearsal.',true)}
 update()
})
$('promote').onclick=()=>attempt(()=>{
 const r=send('promote','',pending.ticket)
 if(r.ok)message('Activated v'+(version+1)+' at generation '+r.generation+'.',true)
})
$('rollback').onclick=()=>attempt(()=>{
 const r=send('rollback','',generation)
 if(r.ok)message('Restored the previous implementation with current data.',true)
})
$('advance').onclick=()=>attempt(()=>{
 const f=book.timeline.frames[step+1]
 const r=f.writes.length?send('put',f.writes):send('read')
 if(r.ok){
  step++;inspect(step);txt('liveStep',(step+1)+' / '+book.timeline.frames.length+' · '+f.name)
  const miss=f.expected.filter(x=>{const r=latest[book.timeline.ports.findIndex(p=>p.path===x.path)];return !r?.ok||r.answer!==x.value})
  if(!r.recovered)message(miss.length?'Live mismatch · '+miss.map(x=>x.path).join(', '):'All live outputs match · '+f.name,!miss.length)
 }
 update()
})
$('put').onclick=()=>attempt(()=>{
 const r=send('put',[{path:$('input').value,value:$('value').value}])
 if(r.ok&&!r.recovered)message('Sent '+$('input').value+' · live revision '+r.revision,true)
})
$('tape').onclick=()=>save('Rehearsal.commands.json',tape)
$('reset').onclick=()=>{if(confirm('Clear the local rehearsal and its command log?'))reset()}
$('rev').onchange=e=>attempt(()=>choose(+e.target.value))
$('prev').onclick=()=>attempt(()=>choose(version-1))
$('next').onclick=()=>attempt(()=>choose(version+1))
$('table').onclick=e=>{const b=e.target.closest('[data-frame]');if(b)inspect(+b.dataset.frame)}
$('wires').onchange=e=>attempt(()=>{
 const n=e.target
 try{clean();paint(monitor(v.trial,{op:'wire',path:n.dataset.path,index:+n.dataset.index,wire:n.value}))}
 catch(err){$('wires').innerHTML=v.wires;throw err}
})
$('code').oninput=update
$('code').onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('run').click()}}
$('run').onclick=()=>attempt(()=>paint(monitor(v.trial,{op:'code',code:$('code').value})))
$('undo').onclick=()=>attempt(()=>paint(monitor({design:book.revisions[version].design,timeline:book.timeline})))
$('keep').onclick=()=>attempt(()=>{
 clean()
 book.revisions.push({design:v.trial.design,title:'Edit of v'+(version+1),note:'Implementation changed under the same World and output expectations.'})
 version=book.revisions.length-1;unsaved=true;paint(v)
})
$('demo').onclick=()=>attempt(()=>openBook(demoBook,1,true))
$('export').onclick=()=>attempt(()=>{guard();save('History.replay.json',book);unsaved=false})
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 if(f.size>10*1024*1024)return txt('alert','Choose a history under 10 MiB.')
 try{const data=JSON.parse(await f.text());attempt(()=>openBook(data,data.revisions.length-1))}catch(err){txt('alert',err.message)}
}
$('contract').onclick=()=>attempt(()=>{
 guard();$('track').value=JSON.stringify(book.timeline,null,2)
 txt('problem','');$('edit').showModal()
})
$('create').onclick=()=>{
 try{
  const timeline=JSON.parse($('track').value)
  if(openBook({format:book.format,title:book.title+' · copy',timeline,revisions:[book.revisions[version]]})===false)return
  $('edit').close();unsaved=true
 }catch(e){txt('problem',e.message)}
}
$('cancel').onclick=()=>$('edit').close()
$('help').onclick=()=>$('guide').showModal()
$('close').onclick=()=>$('guide').close()
attempt(()=>openBook(demoBook,1,true))

