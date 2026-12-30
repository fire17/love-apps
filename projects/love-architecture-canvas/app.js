const kernel=makeEngine(Uint8Array.from(atob(codec),a=>a.charCodeAt(0)))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const read=(d,prev='',name='Base',code='')=>measure(kernel,d,prev,name,code)
const listWorlds=d=>['Base',...d.worlds.map(w=>w.name)]
const fitsWorld=(d,w)=>listWorlds(d).includes(w)
const evaluation=(d,prev,name)=>read(d,prev&&fitsWorld(d,prev)?prev:'',fitsWorld(d,name)?name:'Base')
const count=r=>r.evidence.cases.filter(c=>c.passes).length+' / '+r.evidence.cases.length
const parseDesign=d=>{
 if(!d?.plan||!Array.isArray(d.worlds)||d.worlds.length>64||d.worlds.some(w=>w.name.length>120))throw Error('Use a Love design with up to 64 named Worlds.')
 read(d);return copy(d)
}
const compareMode=()=>mode==='Compare'
let active,mode='Draft',camera=null,levelOverride=null,layers=[],wire='',timer=null,toastTimer,reports={},current='Base',previous='',undoStack=[],redoStack=[],projects=[],runtime=0,storageIssue=false
const storageKey='love.architecture.v1'
function persist(){
 try{localStorage.setItem(storageKey,JSON.stringify({projects,index:projects.indexOf(active),current}))}
 catch{if(!storageIssue){storageIssue=true;tell('Automatic save unavailable. Export a project to keep your edits.')}} 
}
function tell(text){
 clearTimeout(toastTimer);$('notice').textContent=text;$('notice').hidden=false
 toastTimer=setTimeout(()=>$('notice').hidden=true,3800)
}
function asProject(book){
 if(book.format==='love.architecture/1'){
  if(!Array.isArray(book.history)||book.history.length>48||!Array.isArray(book.goals)||book.goals.length>50)throw Error('Invalid project history or requests.')
  if(!book.goals.every(g=>typeof g.text==='string'&&Array.isArray(g.paths)&&g.paths.every(k=>typeof k==='string')))throw Error('Check the linked requests.')
  if(book.live)parseDesign(book.live)
  parseDesign(book.draft)
  for(let v of book.history){parseDesign(v.design);if(typeof v.title!=='string')throw Error('Name each revision.')}
  const pos=Object.create(null)
  for(let [key,p] of Object.entries(book.positions||{}))if(Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<1e6))pos[key]=p
  return {...copy(book),positions:pos}
 }
 const stories=book.format==='love.workshop/1'?book.revisions:[{title:'Original',design:book}]
 if(!Array.isArray(stories)||!stories.length||stories.length>48)throw Error('Choose a Workshop or Architecture project.')
 const history=stories.map(v=>({title:String(v.title),design:parseDesign(v.design)})),d=history[0].design
 return {format:'love.architecture/1',history,live:copy(d),draft:copy(d),positions:Object.create(null),goals:[{text:d.vision,paths:[d.plan.output]}]}
}
function choose(i,world){
 stop();closePanel();active=projects[i];wire='';mode='Draft';undoStack=[];redoStack=[];previous=''
 current=world&&fitsWorld(active.draft,world)?world:(listWorlds(active.draft).includes('Deletion')?'Deletion':'Base')
 draw(true,true);persist()
}
function draftEdit(fn,message,fit=true){
 try{
  const d=copy(active.draft);fn(d);parseDesign(d)
  undoStack.push(active.draft);if(undoStack.length>75)undoStack.shift();redoStack=[]
  active.draft=d;wire='';previous=''
  if(!fitsWorld(d,current))current='Base'
  if(mode==='Live'||compareMode()&&!fitsWorld(active.live,current))mode='Draft'
  stop();closePanel();draw(fit,true);persist();if(message)tell(message)
  return true
 }catch(e){problem(e.message);return false}
}
function back(forward){
 const src=forward?redoStack:undoStack,dest=forward?undoStack:redoStack
 if(!src.length)return
 dest.push(active.draft);active.draft=src.pop();wire='';previous=''
 if(!fitsWorld(active.draft,current))current='Base'
 mode='Draft';stop();draw(true);persist()
}
function top(){
 $('projects').innerHTML='<span>'+esc(active.draft.plan.name)+'</span>'+icon('menu',16)
 $('modes').innerHTML=['Live','Draft','Compare'].map(n=>btn('tab'+n,n,n==='Compare'?'compare':'',mode===n?'chosen':'')).join('')
 for(let n of ['Live','Draft','Compare']){
  let el=$('tab'+n);el.disabled=n!=='Draft'&&!active.live;el.setAttribute('aria-pressed',n===mode)
  el.onclick=()=>{
   stop();mode=n;wire='';previous=''
   if(mode!=='Draft'&&!fitsWorld(active.live,current)||mode!=='Live'&&!fitsWorld(active.draft,current))current='Base'
   draw(true)
  }
 }
 $('revisions').innerHTML=icon('history')+'<span class="txt">History</span>'
 $('review').innerHTML='<span class="txt">Review</span>'+icon('arrow')
 $('review').classList.toggle('ready',reports.Draft.evidence.ready)
 $('note').hidden=compareMode()
 const stats=reports[mode==='Live'?'Live':'Draft']
 $('note').innerHTML='<button id="briefText">'+esc(active.draft.vision)+'</button><div class="row"><b class="'+(stats.evidence.ready?'good':'warn')+'">'+icon(stats.evidence.ready?'check':'flag',15)+count(stats)+' passed</b><span>'+stats.picture.computed+' computed</span><span>'+stats.picture.stations.filter(x=>!x.warm).length+' idle</span><button id="timing" title="Sample browser performance" aria-label="Sample browser performance">'+runtime.toFixed(1)+' ms '+icon('bolt',14)+'</button></div>'
 $('briefText').onclick=brief;$('timing').onclick=measureView
 $('helpLine').innerHTML=compareMode()?'':(mode==='Draft'&&stats.evidence.cases.some(w=>!w.passes)?btn('suggest','Find a repair','edit'):'')+btn('source','Source','code')+btn('try','Simulate','bolt','accent')
 if($('suggest'))$('suggest').onclick=repair
 if($('source')){$('source').onclick=sourcePanel;$('try').onclick=simulation}
 $('tools').innerHTML=square('add','plus','Add a module')+square('wire','linked','Connect modules')+square('reflow','align','Auto-arrange')+'<span class="sep"></span>'+square('undo','undo','Undo draft edit')+square('redo','redo','Redo draft edit')
 $('wire').classList.toggle('chosen',!!wire);$('add').disabled=$('wire').disabled=mode==='Live'
 $('add').onclick=()=>editPart(-1);$('wire').onclick=()=>{if(wire){wire='';draw();tell('Connection cancelled')}else wireFrom('*')}
 $('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length
 $('undo').onclick=()=>back(false);$('redo').onclick=()=>back(true)
 $('reflow').onclick=()=>{active.positions=Object.create(null);draw(true);persist()}
 $('levels').innerHTML=btn('levelvision','Intent','flag')+btn('levelflow','Flow','flow')+btn('levelcode','Values','code')
 for(let n of ['vision','flow','code'])$('level'+n).onclick=()=>{
  if(n==='vision'){brief();return}
  if(n==='flow')frameAll()
  else {levelOverride=n;refreshZoom();tell('Select a station for its XO binding and trace.')}
 }
 $('scaleBar').innerHTML=square('down','minus','Zoom out')+'<button id="zoom" title="Reset zoom"></button>'+square('up','plus','Zoom in')+'<span class="sep"></span>'+square('fit','fit','Fit architecture')
 $('down').onclick=()=>setScale(camera.scale/1.22)
 $('up').onclick=()=>setScale(camera.scale*1.22)
 $('fit').onclick=frameAll;$('zoom').onclick=()=>setScale(1)
}
function bottom(){
 const r=mode==='Live'?reports.Live:reports.Draft
 const t=$('timeline'),was=t.scrollLeft
 t.innerHTML=r.evidence.cases.map((w,i)=>'<button id="w'+i+'" class="world '+(w.passes?'':'fail ')+(w.name===current?' now':'')+'" title="'+esc(w.name)+'"><span class="track"></span><span class="bead">'+icon(w.passes?'check':'close',14)+'</span><span class="worldname">'+esc(w.name)+'</span></button>').join('')
 r.evidence.cases.forEach((w,i)=>$('w'+i).onclick=()=>{stop();if(current===w.name)scenario(w.name);else moveTo(w.name)})
 t.scrollLeft=was
 const picked=t.querySelector('.now')
 if(picked){
  const a=picked.getBoundingClientRect(),b=t.getBoundingClientRect()
  if(a.left<b.left||a.right>b.right)t.scrollLeft+=a.left-b.left-b.width/2+a.width/2
 }
 const result=r.picture,ok=result.result===result.expected
 $('output').innerHTML='<small>'+esc(current)+' · '+(ok?'Pass':'Fail')+'</small><b>'+show(result.result)+'</b>'
 $('output').className=ok?'':'fail';$('output').onclick=()=>scenario(current)
 $('addWorld').disabled=mode==='Live';railPlay()
}
function draw(fit=false,animate=false){
 const start=performance.now()
 reports.Draft=evaluation(active.draft,previous,current)
 reports.Live=active.live?evaluation(active.live,previous,current):null
 runtime=performance.now()-start
 top();bottom()
 $('surface').className=(compareMode()?'pair ':'')+(wire?'wiring':'')
 $('surface').innerHTML=''
 layers=[]
 if(mode!=='Draft')layers.push(makeLayer('Live',active.live,reports.Live,'a',animate))
 if(mode!=='Live')layers.push(makeLayer('Draft',active.draft,reports.Draft,'b',animate))
 sizeLayers()
 if(fit||!camera)frameAll();else refreshZoom()
}
function moveTo(w){
 if(compareMode()&&!fitsWorld(active.live,w)){mode='Draft';tell('New World · draft only')}
 previous=current;current=w
 draw(false,true);persist()
}
function step(n){
 const names=listWorlds(mode==='Live'?active.live:active.draft)
 moveTo(names[(names.indexOf(current)+n+names.length)%names.length])
}
function railPlay(){$('play').innerHTML=icon(timer?'pause':'play');$('play').title=timer?'Pause playback':'Play Worlds';$('play').setAttribute('aria-label',$('play').title)}
function stop(){if(timer)clearInterval(timer);timer=null;if($('play'))railPlay()}
function toggle(){
 if(timer){stop();return}
 step(1);timer=setInterval(()=>step(1),1650);railPlay()
}
function wireFrom(path){
 stop();wire=path;draw()
 tell(path==='*'?'Select the source, then the destination.':'Connecting '+path+' · choose the receiving module.')
}
function interact(L,n){
 stop()
 if(L.editable&&wire){
  if(wire==='*'){wireFrom(n.path);return}
  const key=wire;wire=''
  if(key===n.path){draw();tell('A module cannot feed itself.');return}
  if(!n.inputs.length){draw();tell('Inputs and mocks cannot receive connections.');return}
  if(n.inputs.includes(key)){draw();tell('Already connected. Edit the destination to remove or reorder inputs.');return}
  if(!draftEdit(d=>{d.plan.parts.find(p=>p.path===n.path).inputs.push(key)},'Connected '+key+' to '+n.path,false))draw()
  return
 }
 inspect(L,n)
}
function init(){
 $('close').innerHTML=icon('close');$('close').className='sq';$('close').setAttribute('aria-label','Close')
 $('close').onclick=closePanel;$('panel').onclick=e=>{if(e.target===$('panel')&&e.clientX<$('panel').getBoundingClientRect().left)closePanel()}
 $('brand').onclick=$('projects').onclick=library
 $('revisions').onclick=historyPanel;$('revisions').title='Revision history';$('revisions').setAttribute('aria-label','Revision history')
 $('files').onclick=files;$('files').className='sq';$('files').title='Project files';$('files').setAttribute('aria-label','Project files');$('files').innerHTML=icon('file',21)
 $('review').onclick=review;$('review').setAttribute('aria-label','Review release')
 $('notice').hidden=true
 $('controls').innerHTML=square('prev','left','Previous World')+square('play','play','Play Worlds')+square('next','right','Next World')
 $('play').classList.add('solid');$('play').onclick=toggle;$('prev').onclick=()=>{stop();step(-1)};$('next').onclick=()=>{stop();step(1)}
 $('addWorld').innerHTML=icon('plus');$('addWorld').title='Add World';$('addWorld').className='sq';$('addWorld').setAttribute('aria-label','Add World');$('addWorld').onclick=()=>scenario(null)
 let selection=0,world
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'null')
  if(saved?.projects?.length){
   projects=saved.projects.map(asProject);selection=saved.index||0;world=saved.current
  }
 }catch(e){storageIssue=true}
 if(!projects.length||!projects[selection]){projects=samples.map(asProject);selection=0}
 choose(selection,world)
 if(storageIssue)tell('Stored data unavailable. Export before closing.')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();stopMeter()}})
window.onresize=()=>{if(layers.length){sizeLayers();frameAll();const w=$('timeline').querySelector('.now');if(w)$('timeline').scrollLeft=w.offsetLeft-$('timeline').offsetLeft-$('timeline').clientWidth/2+w.clientWidth/2}}
window.onkeydown=e=>{
 if($('panel').open)return
 if(e.key==='Escape'){wire='';draw();return}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();back(e.shiftKey);return}
 if(e.target.closest('button'))return
 if(e.key===' '){e.preventDefault();toggle()}
 if(e.key==='ArrowRight')step(1)
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='0')frameAll()
}

let meterFrame=0
function stopMeter(){
 if(meterFrame)cancelAnimationFrame(meterFrame)
 meterFrame=0;$('meter').hidden=true
}
function measureView(){
 if(meterFrame){stopMeter();return}
 let start=0,last=0,times=[]
 const panel=$('meter')
 panel.hidden=false
 panel.innerHTML='<div class="split"><b>10 second browser sample</b>'+square('stopMeasure','close','Close performance sample')+'</div><div id="reading">Sampling…</div><small>Frame callbacks · Last graph check</small>'
 $('stopMeasure').onclick=stopMeter
 function sample(t){
  if(!start)start=t
  times.push(t)
  if(t-last>350||t-start>=10000){
   last=t
   const fps=times.length>1?((times.length-1)*1000/(t-start)).toFixed(1):'…'
   const mem=performance.memory?.usedJSHeapSize
   $('reading').textContent=fps+' fps · '+runtime.toFixed(2)+' ms'+(mem?' · '+(mem/1048576).toFixed(1)+' MiB JS':'')
  }
  if(t-start<10000)meterFrame=requestAnimationFrame(sample)
  else{meterFrame=0;panel.querySelector('b').textContent='Browser sample complete'}
 }
 meterFrame=requestAnimationFrame(sample)
}
