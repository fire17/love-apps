function openPanel(title,html,wide=false){
 stop();$('heading').textContent=title
 $('detail').innerHTML=html+'<p id="error" class="issue" role="alert"></p>'
 const p=$('panel');p.classList.toggle('wide',wide)
 if(!p.open)p.showModal()
 $('close').focus({preventScroll:true})
 p.scrollTop=0
}
function closePanel(){if($('panel').open)$('panel').close()}
function problem(msg){
 if(!$('panel').open){tell(msg);return}
 $('error').textContent=msg;$('error').scrollIntoView({block:'nearest'})
}
const field=(id,label,value='')=>'<label>'+esc(label)+'<input id="'+id+'" value="'+esc(value)+'" autocomplete="off"></label>'
const item=(id,title,sub,ic,focus=false)=>'<button id="'+id+'" class="list'+(focus?' focus':'')+'"><span class="badge">'+icon(ic,21)+'</span><span class="fill"><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span>'+icon('right',16)+'</button>'
const option=(v,label,selected)=>'<option value="'+esc(v)+'" '+(selected?'selected':'')+'>'+esc(label)+'</option>'
const submit=(id,text)=>btn(id,text,'check','solid')
const inputParts=d=>d.plan.parts.filter(v=>v.kind==='input')
function library(){
 openPanel('Your architectures','<div class="row">'+btn('create','New architecture','plus','solid')+btn('load','Open file','file','soft')+'</div><hr>'+projects.map((p,i)=>item('pr'+i,p.draft.plan.name,p.draft.plan.parts.length+' modules · '+(p.draft.worlds.length+1)+' Worlds',p.live?'flow':'pencil',active===p)).join('')+'<hr><p>Drag modules to move them. Select a module to open its binding. Use History to stage a different design.</p>'+btn('fresh','Add a fresh example','group','soft'))
 projects.forEach((p,i)=>$('pr'+i).onclick=()=>choose(i))
 $('create').onclick=createProject;$('load').onclick=importFile
 $('fresh').onclick=()=>{
  openPanel('Examples',samples.map((v,i)=>item('ex'+i,v.revisions[0].design.plan.name,v.revisions[0].design.vision,'plus')).join(''))
  samples.forEach((v,i)=>$('ex'+i).onclick=()=>addProject(asProject(v)))
 }
}
function addProject(book){projects.push(book);choose(projects.length-1)}
function createProject(){
 openPanel('New architecture','<p>Start with an input and a view. The first two Worlds check that the view reflects the signal.</p>'+field('name','Name','New project')+field('vision','What should the user experience?','Show the latest message.')+field('path','Input path','message.text')+field('base','Initial value','Hello')+field('nextVal','A second input','Welcome back')+submit('build','Create draft'))
 $('build').onclick=()=>{
  const path=$('path').value.trim(),value=$('base').value,next=$('nextVal').value
  try{
   const book=asProject(kernel('love_origin',{name:$('name').value.trim(),vision:$('vision').value.trim(),path,initial:value,expected:value,example:'Example',alternate:next,outcome:next}))
   book.live=null;addProject(book)
  }catch(e){problem(e.message)}
 }
}
function inspect(L,n){
 const i=L.design.plan.parts.findIndex(v=>v.path===n.path),s=L.report.picture.stations[i]
 const links=L.design.plan.parts.filter(p=>p.inputs.includes(n.path)).map(p=>p.path)
 const status=s.written?'Written':s.recomputed?'Recomputed':s.warm?'Cached':'Not requested'
 const goals=active.goals.filter(g=>g.paths.includes(n.path))
 const connection=(name,keys,prefix)=>keys.length?'<hr><h3>'+name+'</h3><div class="row">'+keys.map((k,j)=>btn(prefix+j,k,'arrow','soft')).join('')+'</div>':''
 openPanel(n.path,'<p>'+L.name+' · '+esc(current)+' · '+words[n.kind]+'</p><div class="decision"><small>'+status+' · '+(s.changed?'Value changed':'Unchanged')+'</small><h2>'+(s.warm?show(s.value):'Idle')+'</h2></div><pre>'+esc(L.report.source.split('\n')[i])+'</pre>'+(L.editable?'<div class="row">'+btn('edit','Edit module','pencil','solid')+btn('connect','Connect from here','linked','soft')+'</div>':'')+connection('Reads from',n.inputs,'from')+connection('Feeds',links,'to')+goals.map(g=>'<hr><small>Request</small><p>'+esc(g.text)+'</p>').join('')+'<hr><small>Last engine pass · '+runtime.toFixed(2)+' ms across '+(active.live?'both graphs':'the draft')+', including World checks. Rendering excluded.</small>')
 for(let [list,prefix] of [[n.inputs,'from'],[links,'to']])list.forEach((k,j)=>$(prefix+j).onclick=()=>inspect(L,L.design.plan.parts.find(v=>v.path===k)))
 if(L.editable){$('edit').onclick=()=>editPart(i);$('connect').onclick=()=>{closePanel();wireFrom(n.path)}}
}
const explain={first:'First nonempty value, in connection order.',last:'Last nonempty value, in connection order.',visible:'Read the second value only when the first is “allow”.',same:'Return true when the two values match.',present:'Return true if the input has a value.',choose:'When the first input is “true”, return the second. Otherwise return the third.',any:'Return true when any input is “true”.',all:'Return true when every input is “true”.',input:'A signal that Worlds can override.',mock:'A placeholder. Replace it before release.'}
function editPart(i){
 const plan=active.draft.plan,old=plan.parts[i],p=old||{path:'',kind:'input',value:'',inputs:[]}
 const incoming=[...p.inputs],choices=plan.parts.filter(a=>a!==old).map(a=>a.path)
 openPanel(old?'Edit module':'Add a module',field('path','XO path',p.path)+'<label>Behavior<select id="kind">'+Object.entries(words).map(([k,v])=>option(k,v,k===p.kind)).join('')+'</select></label><small id="meaning"></small><div id="fixed">'+field('val','Value',p.value)+'</div><div id="bindings"><hr><h3>Ordered inputs</h3><div id="links"></div>'+btn('another','Connect input','plus','soft')+'</div><hr><label class="row"><input id="exit" type="checkbox" '+(p.path===plan.output?'checked disabled':'')+'>Use as the output</label><div class="row">'+submit('save','Apply to draft')+(old?btn('remove','Remove module','minus','warn'):'')+'</div>')
 function ports(){
  const k=$('kind').value,fixed=k==='input'||k==='mock'
  $('fixed').hidden=!fixed;$('bindings').hidden=fixed;$('meaning').textContent=explain[k]
  $('links').innerHTML=incoming.map((path,j)=>'<div class="split"><b>'+(j+1)+'</b><select aria-label="Input '+(j+1)+'" id="in'+j+'">'+choices.map(v=>option(v,v,v===path)).join('')+'</select>'+square('del'+j,'minus','Disconnect input '+(j+1))+'</div>').join('')
  $('another').disabled=!choices.length||incoming.length>=16
  incoming.forEach((v,j)=>{
   $('del'+j).onclick=()=>{incoming.splice(j,1);ports()}
   $('in'+j).onchange=e=>incoming[j]=e.target.value
  })
 }
 $('another').onclick=()=>{incoming.push(choices.find(k=>!incoming.includes(k))||choices[0]);ports()}
 $('kind').onchange=ports;ports()
 $('save').onclick=()=>{
  const kind=$('kind').value,path=$('path').value.trim(),fixed=kind==='input'||kind==='mock'
  if(!path||choices.includes(path))return problem('Choose a unique XO path.')
  const arity={same:2,visible:2,choose:3,present:1}[kind]
  if(!fixed&&(!incoming.length||arity&&incoming.length!==arity))return problem('Connect '+(arity||'one or more')+' input'+(arity===1?'':'s')+'.')
  const replacement={kind,path,value:fixed?$('val').value:'',inputs:fixed?[]:incoming}
  draftEdit(d=>{
   if(old){
    d.plan.parts[i]=replacement
    for(let part of d.plan.parts)part.inputs=part.inputs.map(k=>k===p.path?path:k)
    for(let w of d.worlds)for(let fact of w.facts)if(fact.path===p.path)fact.path=path
   }else d.plan.parts.push(replacement)
   if($('exit').checked)d.plan.output=path
  },'Draft updated · '+path)
 }
 if(old)$('remove').onclick=()=>{
  if(plan.output===p.path)return problem('Select another output first.')
  if(plan.parts.some(a=>a.inputs.includes(p.path)))return problem('Disconnect this module from its consumers first.')
  if(active.draft.worlds.some(w=>w.facts.some(f=>f.path===p.path)))return problem('A World still uses this input.')
  draftEdit(d=>d.plan.parts.splice(i,1),'Removed '+p.path)
 }
}
function sourcePanel(){
 const live=mode==='Live',r=live?reports.Live:reports.Draft
 openPanel('XO source','<p>'+ (live?'Live bindings are read-only.':'These bindings and the map edit the same draft. Keep the drain and output read at the end.')+'</p><textarea id="editor" aria-label="XO bindings" autocapitalize="off" spellcheck="false" class="codebox" rows="16" '+(live?'readonly':'')+'>'+esc(r.source)+'</textarea><div class="row">'+(live?'':submit('applyCode','Apply source'))+(r.program?btn('saveCode','Export checked program','download','soft'):'')+'</div><hr><small>Available rules</small><pre>'+Object.keys(words).filter(k=>!['input','mock'].includes(k)).map(k=>'lab.'+({all:'every',any:'any_yes'}[k]||k)).join('   ')+'</pre>',true)
 if(!live)$('applyCode').onclick=()=>{
  try{
   const code=$('editor').value.trim()
   if(!code)throw Error('Add XO bindings first.')
   const checked=read(active.draft,'','Base',code)
   draftEdit(d=>d.plan=checked.plan,'Rebuilt map from XO source')
  }catch(e){problem(e.message)}
 }
 if(r.program){
  $('editor').oninput=()=>$('saveCode').disabled=$('editor').value!==r.source
  $('saveCode').onclick=()=>download('main.blood',r.program)
 }
}
function brief(){
 const d=active.draft,r=reports.Draft,paths=d.plan.parts.map(p=>p.path)
 const goals=copy(active.goals)
 openPanel('Intent','<h3>'+esc(d.vision)+'</h3><p>'+count(r)+' Worlds passed. A request can point at several modules or stay open until you build it.</p><div id="goals"></div><hr>'+btn('newGoal','Add request','plus','soft')+' '+submit('saveGoals','Save links'))
 function list(){
  $('goals').innerHTML=goals.map((g,i)=>{
   const keys=[...new Set([...paths,...g.paths])]
   const linked=g.paths.filter(p=>paths.includes(p))
   const pending=g.paths.length-linked.length
   const mocks=linked.filter(k=>r.evidence.mocks.includes(k)).length
   return '<hr><div class="split"><small>'+(linked.length?linked.length+' linked'+(mocks?' · '+mocks+' mocked':''):'Planned')+(pending?' · '+pending+' missing':'')+'</small>'+square('drop'+i,'minus','Remove request')+'</div><textarea id="req'+i+'" aria-label="Request" rows="3">'+esc(g.text)+'</textarea><div class="row">'+keys.map((k,j)=>btn('link'+i+'_'+j,k,g.paths.includes(k)?'check':'plus',g.paths.includes(k)?'chosen':'soft')).join('')+'</div>'
  }).join('')
  goals.forEach((g,i)=>{
   $('drop'+i).onclick=()=>{goals.splice(i,1);list()}
   $('req'+i).oninput=e=>g.text=e.target.value
   ;[...new Set([...paths,...g.paths])].forEach((k,j)=>$('link'+i+'_'+j).onclick=()=>{g.paths=g.paths.includes(k)?g.paths.filter(v=>v!==k):[...g.paths,k];list()})
  })
  $('newGoal').disabled=goals.length>=50
 }
 list()
 $('newGoal').onclick=()=>{goals.push({text:'',paths:[]});list();$('req'+(goals.length-1)).focus()}
 $('saveGoals').onclick=()=>{
  if(goals.some(g=>!g.text.trim()))return problem('Describe each request before saving.')
  active.goals=goals;closePanel();levelOverride='vision';draw();persist()
 }
}
const lookupFact=(w,p)=>w?.facts.find(f=>f.path===p.path)?.value??p.value
function simulation(){
 const d=mode==='Live'?active.live:active.draft,w=d.worlds.find(v=>v.name===current)
 const inputs=inputParts(d)
 openPanel('Simulate','<p>Start from '+esc(current)+' in '+mode+'. Change any input to see the result. Live stays untouched.</p><div class="decision" id="preview" aria-live="polite"></div>'+inputs.map((p,i)=>field('test'+i,p.path,lookupFact(w,p))).join('')+'<div class="row">'+btn('keep','Make a World','plus','solid')+btn('resetTest','Reset inputs','undo','soft')+'</div><div id="events"></div>')
 const vals=()=>inputs.map((p,i)=>({path:p.path,value:$('test'+i).value}))
 let last
 function run(){
  $('error').textContent='';$('keep').disabled=true
  try{
   const temp=copy(d),title='Trial · '+Date.now()
   temp.worlds=temp.worlds.filter(v=>v.name===current)
   temp.worlds.push({name:title,expected:'',facts:vals()})
   last=read(temp,current,title).picture
   $('preview').innerHTML='<small>'+esc(d.plan.output)+'</small><h2>'+show(last.result)+'</h2>'
   $('events').innerHTML='<hr><h3>'+last.computed+' formula'+(last.computed===1?'':'s')+' recomputed</h3>'+last.stations.map(s=>'<div class="split"><span>'+esc(s.path)+'<br><small>'+(s.recomputed?'Computed':s.written?'Written':s.warm?'Cached':'Idle')+'</small></span><b>'+(s.warm?show(s.value):'—')+'</b></div>').join('')
   $('keep').disabled=false
  }catch(e){$('preview').textContent='Invalid input';$('events').textContent='';problem(e.message)}
 }
 inputs.forEach((p,i)=>$('test'+i).oninput=run)
 $('resetTest').onclick=simulation
 $('keep').onclick=()=>{
  if(mode==='Live'&&inputs.some(p=>!inputParts(active.draft).some(k=>k.path===p.path)))return problem('The draft has different inputs. Simulate it to add a World.')
  scenario(null,{facts:vals(),expected:'',trial:last.result})
 }
 run()
}
function scenario(name,seed){
 const live=mode==='Live'&&name!==null,d=live?active.live:active.draft,isBase=name==='Base'
 const w=name===null?seed||{expected:'',facts:[]}:isBase?{expected:d.plan.expected,facts:[]}:d.worlds.find(v=>v.name===name)
 if(!w)return problem('World is missing.')
 const inputs=inputParts(d),r=name!==null?evaluation(d,'',name).picture:null
 openPanel(name===null?'Add a World':name,(r?'<div class="decision '+(r.result===r.expected?'':'bad')+'"><small>'+ (live?'Live':'Draft')+' result</small><h2>'+show(r.result)+'</h2><p>Expected '+show(r.expected)+'</p></div>':('trial' in w?'<p>The trial returned <b>'+show(w.trial)+'</b>. Choose the expected output independently.</p>':''))+
 (name===null?field('worldName','World name',''):'')+field('expected','Expected output',w.expected)+
 (isBase?'<p>Change initial values on the input modules.</p>':'<hr><h3>Inputs</h3><p>Unchecked inputs inherit the base value. Check an input to override it, even with an empty string.</p>'+inputs.map((p,i)=>'<label class="row"><input type="checkbox" id="use'+i+'" '+(w.facts.some(f=>f.path===p.path)?'checked':'')+'>'+esc(p.path)+'<input id="fact'+i+'" value="'+esc(lookupFact(w,p))+'"></label>').join(''))+
 (live?'<small>Live is read-only.</small>':'<div class="row">'+submit('saveWorld','Save in draft')+(!isBase&&name!==null?btn('removeWorld','Remove','minus','warn'):'')+'</div>'))
 if(live){$('detail').querySelectorAll('input').forEach(el=>el.disabled=true);return}
 if(!isBase)inputs.forEach((p,i)=>$('fact'+i).oninput=()=>$('use'+i).checked=true)
 if($('removeWorld'))$('removeWorld').onclick=()=>draftEdit(v=>v.worlds=v.worlds.filter(k=>k.name!==name),'Removed World')
 $('saveWorld').onclick=()=>{
  const key=name??$('worldName').value.trim(),expected=$('expected').value
  if(!key||key.length>120||name===null&&fitsWorld(d,key))return problem('Use a unique World name of up to 120 characters.')
  const facts=isBase?[]:inputs.flatMap((p,i)=>$('use'+i).checked?[{path:p.path,value:$('fact'+i).value}]:[])
  if(draftEdit(v=>{
   if(isBase)v.plan.expected=expected
   else if(name===null)v.worlds.push({name:key,expected,facts})
   else Object.assign(v.worlds.find(k=>k.name===key),{expected,facts})
  },'Saved '+key,false)&&current!==key)moveTo(key)
 }
}
function historyPanel(){
 openPanel('History','<p>Load a snapshot into Draft. Compare it with Live and use Undo to go back. Requests and layout stay with the project.</p>'+active.history.map((v,i)=>item('rev'+i,v.title,count(read(v.design))+' Worlds · '+v.design.plan.parts.length+' modules','history',JSON.stringify(v.design)===JSON.stringify(active.draft))).join('')+'<hr>'+field('snapshot','Name this draft','Revision '+(active.history.length+1))+submit('saveSnap','Save snapshot')+(active.live?'<hr>'+btn('restore','Stage live version','undo','soft'):''))
 function stage(d){
  if(draftEdit(v=>Object.assign(v,copy(d)),'Loaded snapshot into Draft')&&active.live){mode='Compare';if(!fitsWorld(active.live,current))current='Base';draw(true)}
 }
 active.history.forEach((v,i)=>$('rev'+i).onclick=()=>stage(v.design))
 $('saveSnap').onclick=()=>{
  const title=$('snapshot').value.trim()
  if(!title||active.history.length>=48)return problem('Give this draft a name. A project holds up to 48 snapshots.')
  active.history.push({title,design:copy(active.draft)});persist();historyPanel()
 }
 if($('restore'))$('restore').onclick=()=>stage(active.live)
}
function review(){
 const r=reports.Draft,unchanged=JSON.stringify(active.draft)===JSON.stringify(active.live)
 let reason=''
 try{gate(kernel,active.live||active.draft,active.draft)}catch(e){reason=e.message}
 const changes=active.live?active.draft.plan.parts.filter(p=>!active.live.plan.parts.some(v=>v.path===p.path&&v.kind===p.kind&&v.value===p.value&&JSON.stringify(v.inputs)===JSON.stringify(p.inputs))).map(p=>p.path).concat(active.live.plan.parts.filter(v=>!active.draft.plan.parts.some(p=>p.path===v.path)).map(v=>v.path+' removed')):[]
 openPanel('Release review','<div class="decision '+(reason?'bad':'')+'"><h3>'+(reason?'Release blocked':unchanged?'Already live':'Ready for local release')+'</h3><p>'+esc(reason||'All Worlds pass and the draft has no mocks.')+'</p></div><p>Releasing changes the local Live slot. Your selected World stays open.</p>'+(changes.length?'<p>Changed modules · '+esc(changes.join(', '))+'</p>':'')+submit('publish','Apply to Live')+(r.evidence.cases.some(c=>!c.passes)?' '+btn('fix','Find a repair','edit','soft'):'')+'<hr><h3>'+count(r)+' Worlds passed</h3>'+r.evidence.cases.map((w,i)=>item('case'+i,w.name,(w.passes?'Passed':'Failed')+' · '+(w.result||'Empty'),w.passes?'check':'close')).join(''))
 if($('fix'))$('fix').onclick=repair
 $('publish').disabled=!!reason||unchanged
 $('publish').onclick=()=>{
  try{
   const accepted=gate(kernel,active.live||active.draft,active.draft)
   if(active.live&&!active.history.some(v=>JSON.stringify(v.design)===JSON.stringify(active.live))){
    if(active.history.length>=48)return problem('History full. Export the project and fork the draft first.')
    active.history.push({title:'Before release '+(active.history.length+1),design:copy(active.live)})
   }
   active.live=accepted
   if(active.history.length<48)active.history.push({title:'Local release '+(active.history.length+1),design:copy(accepted)})
   mode='Live';previous='';closePanel();draw(true,true);persist();tell('Now live · '+count(r)+' Worlds passed')
  }catch(e){problem(e.message)}
 }
 r.evidence.cases.forEach((w,i)=>$('case'+i).onclick=()=>{mode='Draft';closePanel();current=w.name;previous='';draw(true,true);persist();scenario(w.name)})
}
function download(filename,text){
 const link=document.createElement('a'),uri=URL.createObjectURL(new Blob([text],{type:filename.endsWith('.json')?'application/json':'text/plain;charset=utf-8'}))
 link.href=uri;link.download=filename;document.body.appendChild(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(uri),20000)
}
function importFile(){
 const input=$('upload');input.value=''
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return
  try{
   if(f.size>8*1024*1024)throw Error('Choose a project under 8 MiB.')
   addProject(asProject(JSON.parse(await f.text())))
  }catch(e){problem(e.message)}
 }
 input.click()
}
function files(){
 openPanel('Project files','<p>Use a project file to move a design, its Worlds, links and history to another browser. Local browser storage may be temporary.</p>'+item('download','Export project','Architecture JSON · Live and Draft','download')+item('load','Import project','Architecture, Workshop or design JSON','file')+item('fork','Fork draft','Start a new project with its own release contract','linked')+'<hr>'+item('code','Open XO source','Edit bindings or export a checked program','code'))
 $('download').onclick=()=>download('architecture.love.json',JSON.stringify(active,null,2))
 $('load').onclick=importFile;$('code').onclick=sourcePanel
 $('fork').onclick=()=>{
  openPanel('Fork draft',field('newName','Project name',active.draft.plan.name+' · fork')+field('newVision','Vision',active.draft.vision)+submit('confirmFork','Create fork'))
  $('confirmFork').onclick=()=>{
   try{
    const d=copy(active.draft);d.plan.name=$('newName').value.trim();d.vision=$('newVision').value.trim()
    const book=asProject(d);book.live=null;book.goals=copy(active.goals)
    addProject(book)
   }catch(e){problem(e.message)}
  }
 }
}
function repair(){
 try{
  const edit=propose(kernel,active.draft)
  const same=reports.Draft.evidence.cases.length-edit.differences.length
  openPanel('One passing change','<h3>'+esc(edit.path)+'</h3><p>Love tried disconnecting an input or switching a rule. This is the first change that passes every saved World.</p><small>Current draft</small><pre class="before">'+esc(edit.oldLine)+'</pre><small>Candidate</small><pre class="after">'+esc(edit.newLine)+'</pre><hr><h3>Changed answers</h3>'+edit.differences.map(w=>'<div class="split"><b>'+esc(w.world)+'</b><span>'+show(w.from)+' → '+show(w.to)+'</span></div>').join('')+'<p>'+same+' other answers stay the same. Check the rule against your intent and add any missing Worlds before releasing.</p>'+btn('stage',active.live?'Stage and compare':'Stage in Draft','compare','solid'))
  $('stage').onclick=()=>{
   if(draftEdit(v=>v.plan=copy(edit.candidate.plan),'Candidate staged · Live is unchanged')&&active.live&&fitsWorld(active.live,current)){
    mode='Compare';draw(true,true)
   }
  }
 }catch(e){
  openPanel('Repair search','<div class="decision bad"><h3>No proposal</h3><p>'+esc(e.message)+'</p></div><p>Love tests up to 32 single edits. It can drop an input or exchange first and last, or all and any. Every passing answer and saved expectation must remain intact.</p>'+btn('manual','Open source','code','soft'))
  $('manual').onclick=sourcePanel
 }
}
