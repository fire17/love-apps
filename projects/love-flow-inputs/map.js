const $=k=>document.getElementById(k),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const shapes={add:'M5 12H19M12 5V19',minus:'M5 12H19',menu:'M6 9L12 15L18 9',code:'M8 6L2 12L8 18M16 6L22 12L16 18M14 3L10 21',check:'M4 12L10 18L20 6',close:'M6 6L18 18M18 6L6 18',reset:'M3 5V11H9M3 10A9 9 0 1 1 5 18',history:'M3 4V10H9M3 10A9 9 0 1 1 5 18M12 7V12L16 15',file:'M3 6Q3 4 5 4H10L13 7H20Q22 7 22 9V18Q22 20 20 20H5Q3 20 3 18Z',process:'M3 4H21V10H3ZM3 14H21V20H3ZM6 7H7M6 17H7',service:'M12 2L22 7V17L12 22L2 17V7ZM2 7L12 12L22 7M12 12V22',steps:'M4 5H20M4 12H20M4 19H20M2 4V6M2 11V13M2 18V20',fit:'M3 9V4H8M16 4H21V9M3 15V20H8M16 20H21V15',arrow:'M3 12H21M14 5L21 12L14 19',play:'M6 3L20 12L6 21Z',stop:'M6 4V20M17 4V20',swap:'M4 7H20L15 2M20 17H4L9 22',signal:'M2 12H6L9 4L14 20L17 12H22',wire:'M3 5H10V12H3ZM14 13H21V20H14ZM10 8H17V13'}
const icon=(k,size=17)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(k==='stop'?3.6:1.85)+'" stroke-linejoin="round" stroke-linecap="round" fill="'+(k==='play'?'currentColor':'none')+'" aria-hidden="true"><path d="'+shapes[k]+'"/></svg>'
const button=(id,name,ic='',cls='')=>'<button id="'+id+'" class="'+cls+'">'+(ic?icon(ic):'')+esc(name)+'</button>'
const palette=['#89baff','#cab0ff','#ffc179','#94dca0','#ff9695','#8ddde7']
const layoutPrefs=new Map()
let level='Services',views=[],zoom=1,sx=0,sy=0,focusKey='',moving=false
const posKey=(title,k)=>title+'|'+level+'|'+k
function graph(plan){
 const actors=groups(plan),nodes=new Map(),edges=[],pub=new Map(),proc=level==='Processes'
 const put=(name,key)=>{if(!pub.has(name))pub.set(name,[]);pub.get(name).push(key)}
 for(const a of plan.inputs){
  const id='$'+a.name;put(a.name,id)
  nodes.set(id,{id,title:a.name,header:'Input',ink:'#74edd4',kind:'input',members:[],rank:0})
 }
 for(const a of plan.services){
  const id=proc?a.process:a.name
  if(!nodes.has(id))nodes.set(id,{id,title:id,header:proc?'Process':a.process,ink:palette[actors.indexOf(a.process)%palette.length],kind:proc?'process':'service',members:[],rank:1})
  const node=nodes.get(id);node.members.push(a)
  for(const step of a.steps)if(['set','emit'].includes(step.kind))put(step.name,id)
 }
 for(const a of plan.services){
  const to=proc?a.process:a.name
  for(const from of pub.get(a.trigger)||[]){
   if(proc&&to===from)continue
   let match=edges.find(e=>e.from===from&&e.to===to)
   if(!match){match={from,to,topics:[]};edges.push(match)}
   if(!match.topics.includes(a.trigger))match.topics.push(a.trigger)
  }
 }
 const cached=new Map()
 function rank(id,path){
  const n=nodes.get(id)
  if(n.kind==='input')return 0
  if(path.has(id))return -1
  if(cached.has(id))return cached.get(id)
  const seen=new Set(path);seen.add(id)
  const h=Math.max(1,...edges.filter(e=>e.to===id).map(e=>1+rank(e.from,seen)))
  cached.set(id,h);return h
 }
 const narrow=window.innerWidth<=650
 const columns=[]
 for(const n of nodes.values()){
  n.rank=rank(n.id,new Set())
  n.height=level==='Steps'?104+n.members[0]?.steps.length*28||104:104
  if(level==='Services'&&n.kind==='service'){
   const max=Math.max(0,...n.members[0].steps.map(op=>op.fields?.length||0))
   if(max)n.height+=29*Math.min(3,max)+12
  }
  if(level==='Services'&&n.kind==='input'){
   const spec=plan.inputs.find(k=>k.name===n.title)
   if(typeof spec?.value==='object')n.height+=29*Math.min(3,Object.keys(spec.value).length)+12
  }
  ;(columns[n.rank]??=[]).push(n)
 }
 columns.forEach((col,i)=>{
  let y=-col.reduce((total,n)=>total+n.height+77,0)/2+38.5
  for(const n of col){
   n.x=narrow?(col.indexOf(n)-(col.length-1)/2)*252:i*315;n.y=narrow?i*(level==='Steps'?268:(level==='Services'&&plan.records?.length?244:169)):y+n.height/2;y+=n.height+77
   n.fixed=posKey(plan.title,n.id)
   if(layoutPrefs.has(n.fixed))[n.x,n.y]=layoutPrefs.get(n.fixed)
  }
 })
 return {nodes,edges,plan}
}
function drawView(slot,label){
 const {nodes,edges,plan}=graph(slot.plan),host=document.createElement('section')
 host.className='view';host.setAttribute('aria-label',label+' map')
 host.innerHTML='<div class="map"><svg class="routes" aria-hidden="true"></svg><div class="stations"></div></div>'+(mode==='Compare'?'<div class="badge">'+esc(label)+'</div>':'')
 $('screen').append(host)
 const view={host,slot,plan,nodes,edges,map:host.querySelector('.map'),svg:host.querySelector('svg')}
 for(const n of nodes.values()){
  const b=document.createElement('button');b.className='station'+(n.kind==='input'?' inlet':'');b.dataset.node=n.id;b.style.setProperty('--ink',n.ink)
  const service=n.members[0],mock=n.members.some(a=>a.mock)
  const code=level==='Steps'&&service?'<div class="instructions">'+service.steps.map((s,j)=>'<span data-line="'+s.line+'" title="'+esc([s.kind,s.name,...s.terms].join(' '))+'">'+esc(s.kind+' '+(s.name||s.terms.join(' '))+(s.fields?' {'+s.fields.length+'}':''))+'</span>').join('')+'</div>':''
  b.innerHTML='<small>'+icon(n.kind==='input'?'signal':n.kind,16)+'<span>'+esc(mock?'Mock · '+n.header:n.header)+'</span><i class="lamp"></i></small><b>'+esc(n.title)+'</b><div class="reading"></div>'+code
  if(mode==='Compare'&&n.members.some(s=>{
   const other=(slot===live?draft:live).plan.services.find(a=>a.name===s.name)
   const normalize=a=>JSON.stringify(a,(k,v)=>k==='line'?undefined:v)
   return !other||normalize(s)!==normalize(other)
  }))b.classList.add('edited')
  b.title=n.title+' · select to inspect'
  b.onclick=ev=>{
   if(moving)return
   if(ev.target.dataset.line&&slot===draft){jump(+ev.target.dataset.line);return}
   inspect(view,n)
  }
  n.button=b;b.style.left=n.x+'px';b.style.top=n.y+'px'
  host.querySelector('.stations').append(b)
 }
 gestures(view)
 return view
}
function renderGraph(fit=true,animate=false){
 $('screen').replaceChildren()
 views=[]
 if(mode!=='Draft')views.push(drawView(live,'Live'))
 if(mode!=='Live')views.push(drawView(draft,'Draft'))
 if(fit){sx=0;sy=0;zoom=1}
 frame()
 refreshGraph(animate)
}
function frame(){
 if(!views.length)return
 const all=views.flatMap(v=>[...v.nodes.values()])
 const left=Math.min(...all.map(n=>n.x-112)),right=Math.max(...all.map(n=>n.x+112))
 const top=Math.min(...all.map(n=>n.y-n.height/2-16)),bottom=Math.max(...all.map(n=>n.y+n.height/2+16))
 let base=Math.min(1.15,(views[0].host.clientWidth-26)/(right-left),(views[0].host.clientHeight-(mode==='Compare'?84:137))/(bottom-top))
 base=Math.max(.18,base)
 for(const v of views){
  v.scale=base*zoom
  const x=v.host.clientWidth/2+sx-(left+right)*v.scale/2,y=v.host.clientHeight/2+sy+(mode==='Compare'?(v===views[0]?26:-23):7)-(top+bottom)*v.scale/2
  v.map.style.transform='translate('+x+'px,'+y+'px) scale('+v.scale+')'
  v.host.style.backgroundPosition=(sx%20)+'px '+(sy%20)+'px'
 }
 $('scale').textContent=Math.round(views[0].scale*100)+'%'
}
function edgePath(a,b){
 if(window.innerWidth<=650){
  const y=a.y+a.height/2,u=b.y-b.height/2,t=(y+u)/2
  return 'M'+a.x+' '+y+' C'+a.x+' '+t+' '+b.x+' '+t+' '+b.x+' '+u
 }
 const x=a.x+96,y=a.y,u=b.x-96,v=b.y
 if(u<=x)return 'M'+x+' '+y+' C'+(x+70)+' '+y+' '+(x+80)+' '+(y+104)+' '+x+' '+(y+104)+' L'+u+' '+(v+104)+' Q'+(u-65)+' '+(v+98)+' '+u+' '+v
 const bend=(u-x)*.5
 return 'M'+x+' '+y+' C'+(x+bend)+' '+y+' '+(u-bend)+' '+v+' '+u+' '+v
}
function connectors(v,animate){
 const log=traceUntil(v.slot.last),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let paths='',motion=''
 for(const e of v.edges){
  const a=v.nodes.get(e.from),b=v.nodes.get(e.to),d=edgePath(a,b)
  const hit=log.find(r=>b.members.some(s=>s.name===r.service)&&e.topics.includes(r.event.name)&&(r.by==='$input'?a.kind==='input':a.members.some(s=>s.name===r.by)))
  const ink=hit?a.ink:'#53627b',x=(a.x+b.x)/2,y=(a.y+b.y)/2
  paths+='<path fill="none" stroke="'+ink+'" stroke-width="'+(hit?2.65:1.8)+'" d="'+d+'"/>'
  if(window.innerWidth>650)paths+='<path fill="'+ink+'" d="M'+(b.x-109)+' '+(b.y-5)+' l10 5 -10 5Z"/>'
  if(window.innerWidth>650&&b.x-a.x>=290&&e.topics.join('').length<=12&&a.kind!=='input')paths+='<text x="'+x+'" y="'+(y-12)+'" fill="'+ink+'" text-anchor="middle">'+esc(e.topics.join(' · '))+'</text>'
  if(animate&&hit&&!reduced){
   const delay=Math.min(9,hit.depth-1)*.16
   motion+='<circle r="5.8" fill="'+ink+'" stroke="#fff" stroke-width="1.5" opacity="0"><animate attributeName="opacity" values="0;1;1;0" dur=".32s" begin="'+delay+'s"/><animateMotion path="'+d+'" dur=".32s" begin="'+delay+'s"/></circle>'
  }
 }
 v.svg.innerHTML=paths+motion
 if(animate&&motion)v.svg.setCurrentTime?.(0)
}
function refreshGraph(animate=false){
 for(const v of views){
  const last=v.slot.last
  const badge=v.host.querySelector('.badge')
  if(badge)badge.textContent=(v.slot===live?'Live':'Draft')+(Number.isFinite(wave)?' · Wave '+wave:' · '+v.slot.states.slice(0,2).map(s=>s.name+' '+s.value).join('  '))
  for(const n of v.nodes.values()){
   const entries=traceUntil(last).filter(t=>n.members.some(s=>s.name===t.service))||[]

   const input=n.kind==='input',ran=input?last?.event.name===n.title:!!entries.length
   const entry=entries.at(-1),payload=input&&ran?last.event:entries.flatMap(t=>t.effects).filter(e=>e.kind==='emit'||e.kind==='set').at(-1)
   n.button.classList.toggle('ran',ran)
   n.button.classList.toggle('selected',n.id===focusKey)
   let label=input?(ran?'sent '+displayValue(last.event.value):'Ready'):entry?.stopped&&!payload?'Filtered':payload?payload.name+'  '+displayValue(payload.value):entry?'Received '+displayValue(entry.event.value):'Waiting'
   if(n.kind==='process')label=entries.length+' calls · '+n.members.length+' services'
   const r=n.button.querySelector('.reading');r.title=label
   if(level==='Services'&&payload&&typeof payload.value==='object'){
    const fields=Object.entries(payload.value)
    r.classList.add('record')
    r.innerHTML='<span class="topicName">'+esc(input?'Sent':payload.name)+(fields.length>3?' · +'+(fields.length-3)+' more':'')+'</span>'+
      fields.slice(0,3).map(([name,value])=>'<span class="kv"><i>'+esc(name)+'</i><strong>'+esc(value)+'</strong></span>').join('')
   }else{r.classList.remove('record');r.textContent=label}
   for(const op of n.button.querySelectorAll('[data-line]')){
    const t=entry?.effects.find(s=>s.line===+op.dataset.line)
    op.classList.toggle('used',!!t);op.dataset.value=t?displayValue(t.value):''
   }
  }
  connectors(v,animate)
 }
}
function gestures(v){
 let held
 v.host.onpointerdown=e=>{
  if(e.button!==0)return
  const b=e.target.closest('[data-node]'),n=b?v.nodes.get(b.dataset.node):null
  moving=false
  held={x:e.clientX,y:e.clientY,n,a:n?n.x:sx,b:n?n.y:sy}
 }
 v.host.onpointermove=e=>{
  if(!held)return
  const {x,y,n,a,b}=held,dx=e.clientX-x,dy=e.clientY-y
  if(!moving&&Math.abs(dx)+Math.abs(dy)<5)return
  moving=true;v.host.setPointerCapture(e.pointerId)
  if(n){
   n.x=a+dx/v.scale;n.y=b+dy/v.scale;layoutPrefs.set(n.fixed,[n.x,n.y])
   n.button.style.left=n.x+'px';n.button.style.top=n.y+'px'
   connectors(v,false)
  }else{sx=a+dx;sy=b+dy;frame()}
 }
 v.host.onpointerup=v.host.onpointercancel=()=>{held=null;setTimeout(()=>moving=false,50)}
 v.host.onpointerleave=e=>{if(!v.host.hasPointerCapture(e.pointerId))held=null}
 v.host.onwheel=e=>{
  e.preventDefault();zoom=Math.max(.32,Math.min(5,zoom*Math.exp(-Math.sign(e.deltaY)*.12)));frame()
 }
}
