const mod=moduleOf(binary),api=boot(mod),live=frame(api),candidate=frame(api),scratch=frame(api),trial=frame(api),copy=x=>JSON.parse(JSON.stringify(x))
const games=new Map(),ringSize=901
let world,index,version,versions,mode='live',plan,metrics=null,rate=0,raf=0,previous=null,elapsed=0,frames=0,windowStart=0
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,manual=false,target=1800,head=0,available=0,back=0,lastReact=-1000,seen=0,lastSeen=[],log,clockTimer,noticeTimer,executions=[],ticks=0,applying=false
const aDeck=deck(false),bDeck=deck(true)
function note(s){$('notice').textContent=s;$('notice').style.display='block';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').style.display='none',3900)}
function openPanel(title,html){$('section').textContent=title;$('panel').innerHTML=html;$('drawer').scrollTop=0;if(!$('drawer').open)$('drawer').showModal()}
function closePanel(){$('drawer').close();clearInterval(clockTimer)}
$('drawer').onclose=()=>clearInterval(clockTimer)
$('drawer').onclick=e=>{if(e.target===$('drawer')&&e.clientX<$('drawer').getBoundingClientRect().left)closePanel()}
$('close').innerHTML=icon('close');$('close').onclick=closePanel
function deck(other){
 let d=document.createElement('section');d.className='deck'
 let id=other?'right':'left'
 d.innerHTML='<div class="deckhead"><span class="chip"></span><strong></strong><small class="ver"></small><span class="spacer"></span><button class="square" title="Expand or shrink game" aria-label="Expand or shrink game">'+icon('fit')+'</button></div><canvas class="game" id="'+id+'" width="640" height="360" aria-label="Drag up or down to steer. Arrow keys also steer." tabindex="0"></canvas><div class="deckfoot"><span></span><button></button></div>'
 let canvas=d.querySelector('canvas')
 const point=e=>{let r=canvas.getBoundingClientRect();target=Math.max(0,Math.min(3600,Math.round((e.clientY-r.top)*3600/r.height)))}
 canvas.onpointerdown=e=>{if(back)return;manual=true;point(e);canvas.setPointerCapture(e.pointerId);if(paused)tickOnce()}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)}
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>manual=false
 d.querySelector('.square').onclick=()=>{d.classList.toggle('full');resize()}
 return {d,canvas,ctx:canvas.getContext('2d'),q:q=>d.querySelector(q)}
}
function deckTitle(obj,other){
 let label=obj.q('.chip'),foot=obj.q('.deckfoot span'),b=obj.q('.deckfoot button')
 label.className='chip'+(other?' orange':back||paused?' wait':'')
 label.textContent=other?'Simulation':back?'Replay':paused?'Paused':'Live'
 obj.q('strong').textContent=world.title
 obj.q('.ver').textContent=other?'Draft':'v'+(back?snapshot().v:version)
 foot.innerHTML=icon('pilot',16)+(mode==='compare'?(other?'Same input':'Drag to steer both'):'Hold & drag to steer')
 b.innerHTML=other?icon('tune',15)+'Edit rules':mode==='compare'?icon('history',15)+'Resync':icon('compare',15)+(back?'Branch here':'Try a change')
 b.onclick=()=>{if(obj.d.classList.contains('full'))obj.d.classList.remove('full');if(other)rulesEditor();else if(mode==='compare')sync(true);else change('compare')}
}
function snapshot(){return log[(head-back+ringSize)%ringSize]}
function saveFrame(){
 head=(head+1)%ringSize;available=Math.min(available+1,ringSize-1)
 const item=log[head];item.s.set(live.s);item.v=version;item.last=lastReact;item.catchTick=lastSeen[4]
}
function historyStart(){
 head=0;available=0;back=0;log=Array.from({length:ringSize},()=>({s:new Int32Array(21),v:1,last:-1000}))
 log[0].s.set(live.s);log[0].v=version;log[0].last=lastReact;log[0].catchTick=lastSeen[4]
}
function stateUpdate(){
 $('play').innerHTML=icon(paused?'play':'pause',21)
 $('play').title=paused?'Run':'Pause';$('play').setAttribute('aria-label',$('play').title)
 $('edge').innerHTML=back?'Go live':paused?'Paused':'<span class="dot"></span> Live'
 $('versions').innerHTML=icon('history')+'v'+version+'<span class="text"> History</span>'
 deckTitle(aDeck,false);deckTitle(bDeck,true)
 $('history').disabled=mode!=='live'||!available
 $('step').disabled=!!back
}
function remember(){
 if(world)games.set(index,{world,state:live.s.slice(),version,versions,seen,lastSeen,executions,ticks,lastReact})
}
function selectGame(i){
 exitXO()
 closePanel();remember();index=i;const saved=games.get(i)
 scenario=0;world=copy(saved?.world||verify(library[i]));version=saved?.version||1;live.reset(saved?.state||raw(world))
 versions=saved?.versions||[{at:live.s[1],w:copy(world),reason:'Original',state:Array.from(live.s)}]
 lastReact=saved?.lastReact??-1000;lastSeen=saved?.lastSeen||[];seen=saved?.seen||0;executions=saved?.executions||[0,0,0,0,0,0];ticks=saved?.ticks||0
 manual=false;plan=null;metrics=metrics?clockset():null;historyStart();zoom(0)
 $('project').innerHTML=icon('grid',17)+'<b>'+esc(world.title)+'</b>'+icon('chevron',16)
 change('live')
}
function sync(announce=false){
 candidate.reset(live.s)
 slots.forEach((j,i)=>candidate.s[j]=plan.rules[i])
 lastDraft=0;paint();if(announce===true)note('Restarted the simulation from live tick '+live.s[1])
}
let lastDraft=0
function change(next){
 if(document.body.classList.contains('xo')){renderXO(next);return}
 $('notice').style.display='none'
 if(next==='compare'&&back){branch();return}
 if(next!=='live')back=0
 mode=next
 for(let s of ['live','compare','vision']){
  $(s).hidden=s!==mode;$('tab'+s).className=s===mode?'selected':'';$('tab'+s).setAttribute('aria-pressed',s===mode)
 }
 if(mode==='live')$('screenHome').append(aDeck.d)
 if(mode==='compare'){
  $('orig').append(aDeck.d);$('draft').append(bDeck.d)
  if(!plan)plan=copy(world)
  mix();sync()
 }
 if(mode==='vision')vision()
 stateUpdate();resize();start()
}
function branch(){
 const {s,v}=snapshot()
 let w=copy(versions[v-1].w)
 w.title=(w.title.slice(0,54)+' / '+s[1])
 library.push(w);games.set(library.length-1,{world:w,state:s.slice()})
 selectGame(library.length-1);change('compare')
 note('Branched from tick '+s[1]+'. The original is in Library.')
}
function install(w,reason='Installed draft'){
 if(applying)return
 applying=true
 const before=Array.from(live.s),old=copy(world)
 try{
  verify(w);if(w.kind!==world.kind)throw Error('Choose a module from the same game.')
  const base=raw(w);trial.reset(base)
  if(!probe(api,live,trial,scratch))throw Error('360-step simulation failed.')
  if(!before.every((v,i)=>slots.includes(i)||v===live.s[i]))throw Error('The swap would change game state.')
  world=copy(w);version++;versions.push({at:live.s[1],w:copy(w),reason,state:Array.from(live.s)})
  seen=0;lastSeen=[];lastReact=-1000;executions.fill(0);if(metrics)metrics=clockset()
  saveFrame();plan=null;back=0
 }catch(e){live.reset(before);world=old;note('Kept live version. '+e.message);return}
 finally{applying=false}
 closePanel();change('live');note('v'+version+' activated at tick '+before[1]+' · score '+before[8]+' kept')
}
function tick(){
 live.s[10]=manual?target:-1
 let mask=advance(api,live,world.hook,metrics)
 if(live.reacted)lastReact=live.s[1]
 if(mode==='compare'){
  candidate.s[10]=[live.s[10],-1,lastDraft%180<90?570:3030,1800][scenario];advance(api,candidate,plan.hook,null);lastDraft++
 }
 const s=live.s;seen|=mask
 for(let i=0;i<5;i++)if(mask&(1<<i)){lastSeen[i]=s[1];executions[i]++}
 ticks++;saveFrame()
}
function paint(){
 const item=back?snapshot():null,s=item?item.s:live.s
 if(mode!=='vision'){
  const p=metrics?performance.now():0
  scene(aDeck.ctx,s)
  if(!back){
   if(metrics){const dt=performance.now()-p;sample(metrics.paints,dt);record(metrics,5,dt)}
   if(lastSeen[2]!=null){seen|=32;lastSeen[5]=s[1];executions[5]++}
  }
  if(mode==='compare')scene(bDeck.ctx,candidate.s)
  if(mode==='live')signals(s,back?snapshot().last:lastReact,back?snapshot().catchTick:lastSeen[4])
 }
 const sec=Math.floor(s[1]/60)
 $('counter').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')+'.'+String(s[1]%60).padStart(2,'0')
 if(!$('history').matches(':active')){
  $('history').max=available||1;$('history').value=available-back
 }
 $('history').disabled=mode!=='live'||!available
}
function hud(){
 $('meter').innerHTML=icon('meter',20)+(paused?'Paused':rate?rate+' FPS':'Performance')
 if(mode==='vision')facts()
 if(mode==='compare'){
  const s=live.s,u=candidate.s
  bDeck.q('.ver').textContent='Δ score '+(u[8]-s[8])
  bDeck.q('.deckfoot span').textContent=lastDraft+' ticks · '+u[9]+' missed'
  aDeck.q('.deckfoot span').textContent='Steer both · '+s[9]+' missed'
 }
}
function draw(now){
 raf=0;if(paused||document.hidden)return
 if(!previous){previous=now;windowStart=now;frames=-1}
 let gap=now-previous
 if(metrics&&gap>0)sample(metrics.gaps,gap)
 elapsed+=Math.min(gap,150);previous=now;frames++
 let dirty=false
 while(elapsed>=1000/60){tick();elapsed-=1000/60;dirty=true}
 if(dirty)paint()
 if(now-windowStart>=500){
  rate=Math.round(1000*frames/(now-windowStart));frames=0;windowStart=now;hud()
 }
 start()
}
function start(){if(!paused&&!document.hidden&&!raf)raf=requestAnimationFrame(draw)}
function stop(){cancelAnimationFrame(raf);raf=0;previous=null;elapsed=0}
function pause(value){
 paused=value;stop()
 if(!value)back=0
 stateUpdate();paint();hud();start()
}
function tickOnce(){if(back)return;pause(true);tick();paint();hud()}
function resize(){
 terrain();if(document.body.classList.contains('xo'))return;network()
 for(let d of [aDeck,bDeck])if(d.d.isConnected&&d.canvas.clientWidth)sizeScreen(d.canvas)
 paint();hud()
}
$('play').onclick=()=>pause(!paused);$('edge').onclick=()=>pause(false);$('step').innerHTML=icon('step',20);$('step').onclick=tickOnce
$('history').oninput=e=>{back=Math.max(0,available-Number(e.target.value));pause(true)}
$('history').onchange=()=>{if(back)$('counter').title='Tick '+snapshot().s[1]}
$('tabs').innerHTML=['live','compare','vision'].map(k=>button('tab'+k,k[0].toUpperCase()+k.slice(1),k)).join('')
for(let k of ['live','compare','vision'])$('tab'+k).onclick=()=>change(k)
$('lib').onclick=$('project').onclick=gallery;$('meter').onclick=performancePanel;$('files').innerHTML=icon('folder',22);$('files').onclick=filePanel
$('versions').onclick=historyPanel
document.addEventListener('visibilitychange',()=>{stop();start()})
window.onresize=resize
window.onblur=()=>manual=false
window.onkeydown=e=>{
 if(caseRoot.open||document.body.classList.contains('xo')||$('drawer').open||e.target.matches('textarea,input,select'))return
 if(e.key==='Escape'){document.querySelector('.full')?.classList.remove('full');resize()}
 if(e.key===' '&&!e.target.closest('button')){e.preventDefault();pause(!paused)}
 if(['ArrowUp','ArrowDown'].includes(e.key)&&!back){
  e.preventDefault();if(!manual)target=live.s[2];manual=true;target=Math.max(0,Math.min(3600,target+(e.key==='ArrowUp'?-330:330)));if(paused)tickOnce()
 }
}
window.onkeyup=e=>{if(e.key.startsWith('Arrow'))manual=false}
$('capture').innerHTML=icon('route')+'<span class="text">Test run</span>'
$('capture').onclick=openClip
mapStart();selectGame(0)
if(launchTest||location.hash==='#case')openCase(caseExamples[0],'0')
document.fonts.ready.then(resize)

