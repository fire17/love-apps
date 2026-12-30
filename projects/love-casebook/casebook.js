let libraryRun=null,caseData,reference,revision,receipt,cursor=0,caseRaf=0,caseLast=0,caseAcc=0,originalPaused=false,pick='0',activeCase=null
const fields=['Game','Tick','Position','Velocity','Target x','Target y','Direction','Drift','Score','Misses','Input','Aim','Response','Momentum','Speed','Reach','Event','Last event','Palette','Steering','Reward','Trigger','Destination','Value','Command','Rule fired']
const ops=['=','≥','≤'],benchNames=['Paper Run','Club Rally','Orbit']
const profileOf=w=>[...w.rules,...w.hook]
const recorder=()=>libraryRun||(libraryRun=takes(boot(mod)))
const statusLabel=['Invalid test','Checks passed','Checks failed','Add a check after takeover']
const caseRoot=$('casebook')
const showValue=(i,x)=>i===16?(['Travel','Travel','Caught','Missed'][x]??x):i===24?(['Seed','Tick','Release','Replaced'][x]??x):i===10&&x===-1?'Guide':x
function physicalCapture(){
 if(!available)throw Error('Let the game run for one tick first.')
 const snap=i=>log[(head-available+i+ringSize)%ringSize]
 const first=snap(0),actions=[]
 for(let i=1;i<=available;i++){
  const a=snap(i),b=snap(i-1)
  actions.push(a.v===b.v?a.s[10]:profileOf(versions[a.v-1].w))
 }
 const at=Math.max(1,available-back),s=snap(at).s
 const result={format:'love.case/1',title:world.title+' · tick '+s[1],seed:[...first.s,...versions[first.v-1].w.hook],actions,from:1,profile:profileOf(plan||world),checks:[[at,8,0,s[8]],[at,9,0,s[9]]]}
 const rebuilt=recorder().run(result,false)
 for(let i=0;i<=available;i++){
  const row=rebuilt.row(i)
  if(!snap(i).s.every((v,j)=>v===row[j])||!versions[snap(i).v-1].w.hook.every((v,j)=>v===row[j+21]))throw Error('Reconstruction diverged at step '+i+'. The original is unchanged.')
 }
 return {result,at}
}
function stopCase(){
 cancelAnimationFrame(caseRaf);caseRaf=0;caseAcc=0;caseLast=0
 if($('runCase'))$('runCase').innerHTML=icon('play')+'Play'
}
function leaveCase(){
 clearSearch();stopCase();caseRoot.close();caseRoot.innerHTML='';paused=originalPaused;previous=null;elapsed=0;stateUpdate();paint();hud();start()
}
caseRoot.oncancel=e=>{e.preventDefault();leaveCase()}
function playCase(){
 if(caseRaf){stopCase();return}
 if(cursor===caseData.actions.length)cursor=0
 $('runCase').innerHTML=icon('pause')+'Pause'
 const loop=t=>{
  if(!caseLast)caseLast=t
  caseAcc+=Math.min(120,t-caseLast)*Number($('caseSpeed').value)
  caseLast=t
  let old=cursor
  while(caseAcc>=1000/60&&cursor<caseData.actions.length){cursor++;caseAcc-=1000/60}
  if(old!==cursor)seekCase(cursor)
  if(cursor===caseData.actions.length){stopCase();return}
  caseRaf=requestAnimationFrame(loop)
 }
 caseRaf=requestAnimationFrame(loop)
}
function openCase(c,key='file',start=null){
 const r=recorder().run(c,false),v=recorder().run(c,true)
 const test=recorder().guard(c,c.seed)
 if(!caseRoot.open){
  originalPaused=paused;stop();paused=true;manual=false;closePanel()
  caseRoot.showModal()
 }
 clearSearch();stopCase()
 if(activeCase)activeCase[pick]=caseData
 else activeCase={}
 pick=key;caseData=copy(c);reference=r;revision=v;receipt=test
 const focus=Number.isFinite(r.first)?r.first:caseData.checks[0]?.[0]||c.actions.length
 cursor=start??focus
 caseView()
}
function openClip(){
 try{const {result,at}=physicalCapture();openCase(result,'capture',at)}catch(e){note(e.message)}
}
function caseView(){
 const p=caseData.profile,len=caseData.actions.length
 const variants=caseExamples.map((a,i)=>[String(i),a.title])
 if(pick==='capture'||activeCase?.capture)variants.unshift(['capture','Captured run'])
 if(pick==='file'||activeCase?.file)variants.unshift(['file','Imported run'])
 const panel=(n,t)=>'<section class="screen"><div class="spaced"><h3>'+t+'</h3><span id="tally'+n+'"></span></div><canvas id="image'+n+'" width="960" height="540" aria-label="'+t+' game state"></canvas><div class="spaced stats" id="stats'+n+'"></div></section>'
 caseRoot.innerHTML='<div id="caseHeader"><div class="row"><button id="quit" title="Back to game">'+icon('undo')+'Canvas</button><i></i><b>Casebook</b></div><select aria-label="Choose recording" id="pickCase">'+options(variants,pick)+'</select><div class="row">'+button('inCase','Import','folder','soft')+button('outCase','Save test','download','black')+'</div></div>'+
 '<div id="caseBody"><div id="compareTitle"><div><h1 id="caseTitle">'+esc(caseData.title)+'</h1><span id="caseIntro"></span></div><button id="jump" class="soft"></button></div><div id="cinema">'+panel(0,'Recorded')+panel(1,'Proposed')+'</div>'+
 '<div class="strip"><div id="playback">'+button('runCase','Play','play','black')+'<select aria-label="Playback speed" id="caseSpeed"><option value="1">1×</option><option value="0.25">¼×</option><option value="0.5">½×</option></select><span id="stepReadout"></span><div id="film"><div id="bands"></div><div id="ticks"></div><input id="seek" type="range" min="0" max="'+len+'" aria-label="Step in recording"></div>'+button('prevStep','','minus','square')+button('nextStep','','plus','square')+'</div><div id="detail" aria-live="off"></div></div>'+
 '<div class="caseBottom"><section><div class="spaced"><h3>Acceptance checks</h3>'+button('newAssertion','Check this step','plus','soft')+'</div><div id="assertion" hidden></div><div id="testRows"></div></section>'+
 '<section><div class="spaced"><h3>Proposed rules</h3><span id="verdict"></span></div><div id="takeover"><label>Take over at step<input id="from" type="number" min="1" max="'+len+'" value="'+caseData.from+'"></label>'+button('fromHere','Use playhead','','soft')+'</div>'+
 '<button id="scan">Test every start</button><div id="windows" role="status"></div><div class="ruleGrid"><label>Steering<select id="driver">'+options(indexed(models),p[5])+'</select></label><label>Palette<select id="paintMode">'+options(indexed(palette),p[4])+'</select></label></div>'+
 '<details id="moreRules"><summary>Motion, points and event wiring</summary><div class="ruleGrid">'+[0,1,2,3,6].map((i)=>'<label>'+names[i]+'<input type="number" id="word'+i+'" value="'+p[i]+'" min="'+bounds[i][0]+'" max="'+bounds[i][1]+'"></label>').join('')+
 '<label>Trigger<select id="word7">'+options([[0,'None'],[2,'Catch'],[3,'Miss']],p[7])+'</select></label><label>Target<select id="word8">'+options([[14,'Speed'],[15,'Reach'],[20,'Reward']],p[8])+'</select></label><label>Set value<input type="number" id="word9" value="'+p[9]+'"></label></div></details>'+
 '<p id="reason" role="status"></p><div class="row">'+button('copyRecorded','Copy recorded','history','soft')+button('goLive','Apply to game','arrow','black spacer')+'</div></section></div><p id="caseFoot">The source game is paused. A proposed profile replaces releases from the selected step onward. All controls stay identical. A passing test covers only the checks listed here. Save the test before closing this tab.</p></div>'
 caseRoot.scrollTop=0
 $('quit').onclick=leaveCase;$('runCase').onclick=playCase
 $('pickCase').onchange=e=>{const k=e.target.value;if(k===pick)return;openCase(activeCase[k]||caseExamples[Number(k)],k)}
 $('inCase').onclick=()=>$('caseFile').click()
 $('outCase').onclick=()=>saveJSON('replay.love.case.json',caseData)
 $('seek').oninput=e=>{stopCase();seekCase(Number(e.target.value))}
 for(let [id,n] of [['prevStep',-1],['nextStep',1]]){
  $(id).setAttribute('aria-label',n===1?'Next step':'Previous step')
  $(id).onclick=()=>{stopCase();seekCase(cursor+n)}
 }
 $('newAssertion').onclick=()=>{stopCase();editCheck(-1)}
 $('driver').onchange=e=>{caseData.profile[5]=Number(e.target.value);retest()}
 $('paintMode').onchange=e=>{caseData.profile[4]=Number(e.target.value);retest()}
 const validNumber=(e,min,max,old)=>{const el=e.target,x=Number(el.value);if(!el.value||!Number.isInteger(x)||x<min||x>max){el.value=old;return old}return x}
 $('from').onchange=e=>{caseData.from=validNumber(e,1,len,caseData.from);retest()}
 $('fromHere').onclick=()=>{caseData.from=Math.max(1,cursor);$('from').value=caseData.from;retest()}
 for(let i of [0,1,2,3,6,7,8,9]){
  $('word'+i).onchange=e=>{
   if(i===7||i===8)p[i]=Number(e.target.value)
   else p[i]=validNumber(e,...bounds[i===9?slots.indexOf(p[8]):i],p[i])
   if(i===8){p[9]=p[slots.indexOf(p[8])];$('word9').value=p[9]}
   retest()
  }
 }
 $('copyRecorded').onclick=()=>{
  stopCase();let row=reference.row(Math.max(cursor,1))
  caseData.profile=[...slots.map(j=>row[j]),...row.slice(21,24)]
  openCase(caseData,pick,cursor)
 }
 $('scan').onclick=startSearch;$('goLive').onclick=activateCase
 renderCase()
}
function seekCase(i){
 cursor=Math.max(0,Math.min(caseData.actions.length,i));$('seek').value=cursor
 $('prevStep').disabled=!cursor;$('nextStep').disabled=cursor===caseData.actions.length
 $('stepReadout').textContent=cursor+' / '+caseData.actions.length
 for(const [j,r] of [reference,revision].entries()){
  const row=r.row(cursor)
  scene($('image'+j).getContext('2d'),row)
  const signal=row[24]===2?'Released':row[24]===3?'Replaced':row[24]===0?'Initial':row[25]?'Rule fired':showValue(16,row[16])
  $('stats'+j).innerHTML='<span>Score <b>'+row[8]+'</b></span><span>Misses <b>'+row[9]+'</b></span><span>'+esc(signal)+'</span>'
 }
 const a=reference.row(cursor),b=revision.row(cursor)
 let input=cursor===0?'Initial frame':a[24]===2?'Recorded release':a[10]===-1?'Guide input':'Pilot input '+a[10]
 const diff=[2,3,8,9,14,15,20,18,19,12,13,21,22,23].filter(i=>a[i]!==b[i])
 const labels=diff.slice(0,3).map(i=>fields[i]+' '+a[i]+' → '+b[i]).join(' · ')
 $('detail').textContent='Tick '+a[1]+' · '+input+' · '+(labels||'Same displayed state')
 for(const btn of $('testRows').querySelectorAll('[data-at]'))btn.classList.toggle('here',Number(btn.dataset.at)===cursor)
}
function editCheck(i){
 const s=caseData.checks[i]||[Math.max(1,cursor),8,0,reference.row(Math.max(1,cursor))[8]]
 const order=[8,9,16,25,2,3,4,5,10,11,12,13,14,15,18,19,20,21,22,23,24,0,1,6,7,17]
 $('assertion').hidden=false
 $('assertion').innerHTML='<div class="ruleGrid"><label>Step<input id="atCheck" type="number" min="1" max="'+caseData.actions.length+'" value="'+s[0]+'"></label><label>Measure<select id="field">'+options(order.map(k=>[k,fields[k]]),s[1])+'</select></label><label>Condition<select id="operator">'+options(indexed(['Equals','At least','At most']),s[2])+'</select></label><label>Value<input id="expected" type="number" min="-2147483648" max="2147483647" value="'+s[3]+'"></label></div><small id="observed"></small><div class="row">'+button('addCheck','Save check','','black')+button('cancelCheck','Cancel')+(i===-1?'':button('delCheck','Remove','','soft'))+'</div>'
 const now=(reset=false)=>{
  const at=Number($('atCheck').value),f=Number($('field').value)
  const ready=Number.isInteger(at)&&at>0&&at<=caseData.actions.length
  if(ready){
   seekCase(at);if(reset)$('expected').value=reference.row(at)[f]
   $('observed').textContent='Recorded '+reference.row(at)[f]+' · Proposed '+revision.row(at)[f]+(f===16?' · 2 = catch, 3 = miss':'')
  }else $('observed').textContent='Enter a step in the recording.'
  $('addCheck').disabled=!ready||!$('expected').value||!$('expected').checkValidity()
 }
 const done=()=>{$('assertion').hidden=true;retest()}
 $('expected').oninput=()=>now();$('atCheck').onchange=$('field').onchange=()=>now(true)
 $('cancelCheck').onclick=()=>$('assertion').hidden=true
 if(i!==-1)$('delCheck').onclick=()=>{caseData.checks.splice(i,1);done()}
 $('addCheck').onclick=()=>{
  caseData.checks[i<0?caseData.checks.length:i]=['atCheck','field','operator','expected'].map(n=>Number($(n).value));done()
 }
 now()
}
function retest(){
 clearSearch();stopCase()
 reference=recorder().run(caseData,false);revision=recorder().run(caseData,true);receipt=recorder().guard(caseData,caseData.seed)
 renderCase()
}
function renderCase(){
 const c=caseData
 $('caseIntro').textContent=benchNames[c.seed[0]]+' · '+c.actions.length+' actions · '+c.actions.filter(Array.isArray).length+(c.actions.filter(Array.isArray).length===1?' recorded release':' recorded releases')
 for(const [j,result] of [reference,revision].entries()){
  $('tally'+j).innerHTML='<span class="chip '+(!c.checks.length?'wait':result.passes===c.checks.length?'':'orange')+'">'+result.passes+' / '+c.checks.length+' checks</span>'
 }
 const fail=Math.min(reference.first,revision.first)
 $('jump').textContent=Number.isFinite(fail)?'First failure · step '+fail:'Show takeover · step '+c.from
 $('jump').onclick=()=>{stopCase();seekCase(Number.isFinite(fail)?fail:c.from)}
 const tick=(i,css)=>'<i class="'+css+'" style="left:'+100*i/c.actions.length+'%"></i>'
 $('ticks').innerHTML=c.actions.map((x,i)=>Array.isArray(x)?tick(i+1,'published'):'').join('')+tick(c.from,'proposal')+c.checks.map(([i],j)=>tick(i,revision.results[j].ok?'pass':'fail')).join('')
 $('newAssertion').disabled=c.checks.length>=64
 const result=(row,i)=>'<span class="'+(row.ok?'ok':'no')+'">'+esc(showValue(i,row.actual))+(row.ok?' ✓':' ×')+'</span>'
 $('testRows').innerHTML=c.checks.length?'<div class="checkLine caps"><span>Step</span><span>Expected</span><span>Recorded</span><span>Proposed</span><span></span></div>'+c.checks.map(([i,f,op,x],j)=>'<div class="checkLine" data-at="'+i+'"><button id="at'+j+'">'+i+'</button><button id="goal'+j+'">'+esc(fields[f])+' '+ops[op]+' '+esc(showValue(f,x))+'</button>'+result(reference.results[j],f)+result(revision.results[j],f)+'<button id="fix'+j+'" aria-label="Edit check '+(j+1)+'">'+icon('tune',16)+'</button></div>').join(''):'<p>Add a check on a tick at or after the proposed takeover.</p>'
 c.checks.forEach(([i],j)=>{
  $('at'+j).onclick=$('goal'+j).onclick=()=>{stopCase();seekCase(i)}
  $('fix'+j).onclick=()=>{stopCase();editCheck(j)}
 })
 const same=c.seed[0]===world.kind,exact=[...slots.map(i=>live.s[i]),...world.hook].every((n,i)=>n===c.profile[i])
 $('verdict').textContent=statusLabel[receipt.status]
 $('verdict').className=receipt.status===1?'ok':'no'
 $('goLive').disabled=!same||receipt.status!==1||exact
 $('reason').textContent=!same?'Open a '+benchNames[c.seed[0]]+' game to apply these settings.':receipt.status===2?'The proposed rules fail a check. Your game stays unchanged.':receipt.status===3?'Add a check on a tick from the takeover onward.':exact?'This profile already matches the game settings.':'Apply only these settings to '+world.title+' at tick '+live.s[1]+'.'
 seekCase(cursor)
}
function activateCase(){
 const c=caseData
 if(world.kind!==c.seed[0])return
 const approved=recorder().guard(c,[...live.s,...world.hook])
 if(approved.status!==1){$('reason').textContent='Activation refused. The original game is intact.';return}
 const next=copy(world)
 next.rules=slots.map(j=>approved.next[j]);next.hook=approved.next.slice(21)
 leaveCase()
 install(next,'Tested · '+c.title)
}
function openImported(obj){
 try{openCase(obj,'file')}catch(e){if(caseRoot.open)$('reason').textContent=e.message;else note(e.message)}
}
$('caseFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>65536)throw Error('Recordings are limited to 64 KiB.')
  openImported(JSON.parse(await file.text()))
 }catch(e){$('reason').textContent=e.message}
}
window.addEventListener('resize',()=>{if(caseRoot.open)seekCase(cursor)})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&caseRoot.open)stopCase()})

