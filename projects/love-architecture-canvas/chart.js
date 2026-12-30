const paths={
 check:'M4 12L10 18L21 5',close:'M5 5L19 19M5 19L19 5',plus:'M12 4V20M4 12H20',minus:'M4 12H20',
 menu:'M5 9L12 16L19 9',left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',arrow:'M4 12H20M14 6L20 12L14 18',
 group:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 history:'M3 5V10H8M3 10A9 9 0 1 1 5 18M12 7V12L16 15',fit:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15',
 play:'M6 4L19 12L6 20Z',pause:'M8 5V19M16 5V19',compare:'M3 4H10V20H3ZM14 4H21V20H14Z',
 code:'M7 6L2 12L7 18M17 6L22 12L17 18M14 4L10 20',undo:'M4 10H14A6 6 0 0 1 20 16V19M9 5L4 10L9 15',redo:'M20 10H10A6 6 0 0 0 4 16V19M15 5L20 10L15 15',
 file:'M3 6Q3 4 5 4H10L13 7H20Q22 7 22 9V18Q22 20 20 20H5Q3 20 3 18ZM4 10H21',
 download:'M5 17V21H19V17M12 3V16M7 11L12 16L17 11',flag:'M4 21V4M4 5C11 0 13 10 20 5V15C13 20 11 10 4 15',
 flow:'M2 10H7V15H2ZM17 3H22V8H17ZM17 16H22V21H17ZM7 12H12Q13 12 13 11V6H17M12 12V18H17',
 linked:'M7 14L5 16Q2 19 5 21Q7 23 10 20L14 16Q17 13 14 10M17 10L19 8Q22 5 19 3Q16 1 14 4L10 8Q7 11 10 14',
 pencil:'M4 15L16 3Q17 2 19 4L20 5Q21 6 20 7L8 19L3 21ZM13 6L18 11',
 input:'M4 6C4 2 20 2 20 6C20 10 4 10 4 6V18C4 22 20 22 20 18V6M4 12C4 16 20 16 20 12',
 archive:'M3 4H21V9H3ZM5 9V20H19V9M10 13H14',
 policy:'M12 2L20 5V11Q20 18 12 22Q4 18 4 11V5ZM8 11L11 14L16 9',
 identity:'M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8M4 21V19Q4 14 12 14Q20 14 20 19V21Z',
 display:'M3 5H21V17H3ZM8 21H16M12 17V21M7 9H13M7 13H17',
 logic:'M3 5H6C13 5 10 18 18 18H21M17 14L21 18L17 22M3 18H6C12 18 11 5 18 5H21M17 1L21 5L17 9',
 mock:'M12 2L21 7L12 12L3 7ZM3 7V17L12 22L21 17V7M12 12V22',
 bolt:'M13 2L4 14H11L10 22L20 9H13Z',
 align:'M3 4H21M3 20H21M6 8H10V16H6ZM14 8H18V16H14Z',
 edit:'M3 6H12M17 6H21M3 18H7M12 18H21M16 6A2 2 0 1 1 12 6A2 2 0 1 1 16 6M11 18A2 2 0 1 1 7 18A2 2 0 1 1 11 18',
 home:'M3 11L12 3L21 11M5 10V21H10V15H14V21H19V10'
}
const icon=(k,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?3:1.95)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const btn=(id,label,ic='',cls='')=>'<button id="'+id+'" class="'+cls+'">'+(ic?icon(ic):'')+esc(label)+'</button>'
const square=(id,ic,title)=>'<button id="'+id+'" class="sq" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+icon(ic,20)+'</button>'
const words={input:'Input',mock:'Mock',first:'First nonempty',last:'Last nonempty',visible:'Access gate',same:'Equal',choose:'Choice',present:'Has value',all:'All true',any:'Any true'}
const colors={source:'#137966',rule:'#246e9f',result:'#243946',mock:'#80559c',idle:'#72837b',fault:'#d54a27'}
const displayName=p=>p.replaceAll('.',' ').replaceAll('_',' ').replace(/\b[a-z]/g,c=>c.toUpperCase())
const glyph=p=>p.kind==='mock'?'mock':p.kind==='input'?(/policy|permission/.test(p.path)?'policy':/index|cache|receipt/.test(p.path)?'archive':/owner|user/.test(p.path)?'identity':'input'):p.kind==='visible'?'policy':'logic'
const textures=new Map()
function geography(canvas,id){
 const previous= textures.get(id)
 if(previous&&previous.w===canvas.clientWidth&&previous.h===canvas.clientHeight){canvas.replaceWith(previous.land);return}
 textures.set(id,{land:canvas,w:canvas.clientWidth,h:canvas.clientHeight})
 const w=canvas.clientWidth,h=canvas.clientHeight,c=canvas.getContext('2d'),d=Math.min(1.75,window.devicePixelRatio||1)
 if(!w||!h)return
 canvas.width=w*d;canvas.height=h*d;c.scale(d,d);c.fillStyle='#eff1e7';c.fillRect(0,0,w,h)
 let a=0
 function road(shape,ink,line){
  const p=new Path2D(shape)
  c.strokeStyle=ink;c.lineWidth=line;c.stroke(p)
 }
 function patch(x,y,sx,sy,col){
  c.beginPath()
  for(let i=0;i<160;i++){
   const q=i/160*2*Math.PI,r=1+.19*Math.cos(3*q+a)+.1*Math.sin(q*6)+.05*Math.cos(13*q+a)
   c.lineTo(x+Math.cos(q)*sx*r,y+Math.sin(q)*sy*r)
  }
  c.closePath();c.fillStyle=col;c.fill();a++
 }
 const seed=(x,y)=>Math.sin(x/111+y/80)+.64*Math.cos(x/129-y/95)+.32*Math.sin(x/55+y/41)+.05*Math.cos(x/16-y/14)
 patch(.14*w,.75*h,w*.29,h*.25,'#d9e5ce')
 patch(.86*w,.16*h,w*.27,h*.29,'#d9e8d7')
 patch(.4*w,.16*h,w*.22,h*.2,'#e6e6d6')
 patch(.98*w,.84*h,w*.28,h*.24,'#e7e4cd')
 c.strokeStyle='#6d7d661f';c.lineWidth=.9;c.beginPath()
 for(let r=-50;r<h+80;r+=17){
  for(let x=0;x<w+12;x+=7){
   let y=r+seed(x,r)*25+8*Math.cos(x/200)
   if(x===0)c.moveTo(x,y);else c.lineTo(x,y)
  }
 }
 c.stroke()
 const river='M'+(.45*w)+' -20 C'+(.42*w)+' '+(.21*h)+' '+(.7*w)+' '+(.31*h)+' '+(.66*w)+' '+(.52*h)+' S'+(.36*w)+' '+(.65*h)+' '+(.41*w)+' '+(h+40)
 road(river,'#fffff2aa',24);road(river,'#b4d8dc',17);road(river,'#caf0ee',2)
 c.lineWidth=1
 c.strokeStyle='#56665018';c.beginPath()
 for(let x=25;x<w;x+=56)for(let y=24;y<h;y+=56){c.moveTo(x-3,y);c.lineTo(x+3,y);c.moveTo(x,y-3);c.lineTo(x,y+3)}
 c.stroke()
}
const depthOf=parts=>{
 const def=new Map(parts.map(n=>[n.path,n])),depth=new Map()
 function walk(n){
  if(!depth.has(n.path))depth.set(n.path,n.inputs.length?1+Math.max(...n.inputs.map(u=>walk(def.get(u)))):0)
  return depth.get(n.path)
 }
 for(let p of parts)walk(p)
 return depth
}
function layout(d,detail,manual){
 const ps=d.plan.parts,depth=depthOf(ps),groups=[]
 for(let p of ps)(groups[depth.get(p.path)]??=[]).push(p)
 const position=new Map()
 groups.forEach((g,i)=>g.forEach((n,j)=>{
  const override=manual[n.path]
  const narrow=window.innerWidth<=610
  const I=i*(narrow?195:366),J=(j-(g.length-1)/2)*(narrow?220:213)
  position.set(n.path,override||[I,J])
 }))
 return position
}
function viewBounds(nodes){
 let X=[],Y=[]
 for(let [x,y] of nodes.values()){X.push(x);Y.push(y)}
 const pad=window.innerWidth<=610?89:130
 const minX=Math.min(...X)-pad,maxX=Math.max(...X)+pad,minY=Math.min(...Y)-58,maxY=Math.max(...Y)+145
 return {x:(minX+maxX)/2,y:(minY+maxY)/2,w:maxX-minX,h:maxY-minY}
}
function rails(layer,animate){
 const {report,positions,svg,design}=layer
 const obs=new Map(report.picture.stations.map(v=>[v.path,v])),parts=design.plan.parts,defs=new Map(parts.map(n=>[n.path,n]))
 let halos='',inks='',motion='',i=0
 for(let n of parts)n.inputs.forEach((path,index)=>{
  const [x,y]=positions.get(path),[u,v]=positions.get(n.path)
  const from=obs.get(path),to=obs.get(n.path),quiet=!from.warm||!to.warm
  const runs=to.recomputed&&from.changed
  const color=quiet?'#879588':defs.get(path).kind==='mock'?colors.mock:!defs.get(path).inputs.length?colors.source:colors.rule
  const bend=Math.max(90,Math.abs(u-x)*.44)
  let d='M'+x+' '+y+' C'+(x+bend)+' '+y+' '+(u-bend)+' '+v+' '+u+' '+v
  if(u-x>380&&Math.abs(v-y)>15){
   const lane=(y>v?1:-1)
   d='M'+x+' '+y+' C'+(x+bend)+' '+(y+lane*68)+' '+(u-Math.min(135,(u-x)*.26))+' '+y+' '+u+' '+v
  }
  const id='route'+layer.id+'_'+i++
  halos+='<path d="'+d+'" stroke="#fffef5" stroke-width="17"/>'
  inks+='<path id="'+id+'" d="'+d+'" stroke="'+color+'" stroke-width="'+(runs?10:7)+'" '+(quiet?'stroke-dasharray="9 10"':'')+'/>'
  if(animate&&runs&&!reduced){
   const delay=(layer.depth.get(n.path)-1)*.46
   motion+='<circle r="7" fill="#fff" stroke="'+color+'" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;1;0" dur=".72s" begin="'+delay+'s"/><animateMotion dur=".72s" begin="'+delay+'s" path="'+d+'"/></circle>'
  }
 })
 svg.innerHTML='<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+halos+inks+'</g>'+motion
}
function station(layer,n,s){
 const exit=n.path===layer.design.plan.output
 const fail=exit&&layer.report.picture.result!==layer.report.picture.expected
 const c=n.kind==='mock'?colors.mock:!s.warm?colors.idle:exit?colors.result:n.kind==='input'?colors.source:colors.rule
 const b=document.createElement('button');b.type='button'
 b.className='station'+(exit?' exit':'')+(!s.warm?' idle':'')+(wire===n.path?' picked':'')
 if(compareMode()){
  const other=reports[layer.id==='a'?'Draft':'Live'],index=other.plan.parts.findIndex(p=>p.path===n.path)
  if(index<0||layer.report.source.split('\n')[layer.design.plan.parts.indexOf(n)]!==other.source.split('\n')[index])b.classList.add('revision')
 }
 b.dataset.node=n.path
 b.style.setProperty('--c',c)
 b.title=n.path+' · '+words[n.kind]+' · '+(s.warm?(s.value||'Empty'):'Idle')
 const pin=exit?'<span class="pin '+(fail?'bad':'')+'">'+icon(fail?'close':'check',16)+'</span>':s.written||s.recomputed?'<span class="pin">'+icon('bolt',15)+'</span>':''
 const port=layer.editable?'<span class="port" title="Connect to another module">'+icon('plus',14)+'</span>':''
 b.innerHTML='<span class="gem">'+icon(exit?'display':glyph(n),32)+pin+port+'</span><span class="stationText"><strong></strong><span class="val"></span><span class="op"></span></span>'
 const [x,y]=layer.positions.get(n.path)
 b.style.left=x+'px';b.style.top=y+'px'
 b.onclick=e=>{if(suppress){suppress=false;return}if(e.target.closest('.port'))wireFrom(n.path);else interact(layer,n)}
 return b
}
function refreshZoom(){
 $('zoom').textContent=Math.round(camera.scale*100)+'%'
 const stage=levelOverride||((camera.scale<.49)?'vision':(camera.scale>1.22?'code':'flow'))
 for(const name of ['vision','flow','code'])$('level'+name).classList.toggle('chosen',name===stage)
 for(let L of layers){
  const x=L.w/2-camera.x*camera.scale,y=L.originY-camera.y*camera.scale
  L.chart.style.setProperty('--magnify',Math.min(1.45,Math.max(1,.89/camera.scale)))
  L.chart.style.transform='translate('+x+'px,'+y+'px) scale('+camera.scale+')'
  if(L.stage===stage)continue
  L.stage=stage
  L.chart.classList.toggle('code',stage==='code')
  L.design.plan.parts.forEach((p,i)=>{
   const b=L.buttons.get(p.path),s=L.report.picture.stations[i],goal=active.goals.find(g=>g.paths.includes(p.path))
   const literal=stage==='code',overview=stage==='vision'
   b.querySelector('strong').textContent=literal?'xo.'+p.path:overview&&goal?goal.text:displayName(p.path)
   b.querySelector('.val').textContent=overview?words[p.kind]:(s.warm?s.value||'Empty':'Idle')
   const op=b.querySelector('.op')
   op.textContent=literal?(s.recomputed?'Computed':s.written?'Written':s.warm?'Cached':'Dormant')+' · '+p.kind:''
   op.hidden=!literal
  })
 }
}
function setScale(next,origin,layer){
 const L=layer||layers[0],z=Math.max(.16,Math.min(next,2.8)),[x,y]=origin||[L.w/2,L.originY]
 camera.x+=(x-L.w/2)*(1/camera.scale-1/z)
 camera.y+=(y-L.originY)*(1/camera.scale-1/z)
 camera.scale=z;levelOverride=null;refreshZoom()
}
function frameAll(){
 const b=viewBounds(new Map(layers.flatMap(L=>[...L.positions].map(([k,v])=>[L.id+k,v]))))
 const L=layers[0],mobile=window.innerWidth<=820
 const reserveTop=compareMode()?(mobile?46:65):Math.max(65,$('note').offsetHeight+(mobile?17:28))
 const reserveBottom=mobile?(compareMode()?62:102):68
 const room=L.h-reserveTop-reserveBottom
 const zoom=Math.max(.16,Math.min(1.25,(L.w-(mobile?12:111))/b.w,room/b.h))
 camera={x:b.x-(mobile?0:37)/zoom,y:b.y-((reserveTop-reserveBottom)/2-(L.originY-L.h/2))/zoom,scale:zoom}
 levelOverride='flow';refreshZoom()
}
let suppress=false
function gestures(L){
 const el=L.host,touches=new Map()
 let dragging=null,dist=0
 function xy(e){const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 el.onwheel=e=>{
  e.preventDefault()
  setScale(camera.scale*Math.exp(-Math.min(90,Math.max(-90,e.deltaY))*.0032),xy(e),L)
 }
 el.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('.port,.caption'))return
  const [x,y]=xy(e);touches.set(e.pointerId,[x,y]);suppress=false
  const node=e.target.closest('.station')
  if(touches.size===1)dragging={x,y,ax:camera.x,ay:camera.y,key:node?.dataset.node,old:node?L.positions.get(node.dataset.node):null}
  else{dragging=null;dist=0}
 }
 el.onpointermove=e=>{
  if(!touches.has(e.pointerId))return
  const [x,y]=xy(e);touches.set(e.pointerId,[x,y])
  if(touches.size===2){
   const [a,b]=[...touches.values()],len=Math.hypot(a[0]-b[0],a[1]-b[1])
   if(dist>0)setScale(camera.scale*len/dist,[(a[0]+b[0])/2,(a[1]+b[1])/2],L)
   dist=len;return
  }
  if(!dragging)return
  const r=dragging,dx=x-r.x,dy=y-r.y
  if(!suppress&&Math.abs(dx)+Math.abs(dy)<5)return
  el.setPointerCapture(e.pointerId);suppress=true
  if(!r.key){camera.x=r.ax-dx/camera.scale;camera.y=r.ay-dy/camera.scale;refreshZoom();return}
  const pt=[r.old[0]+dx/camera.scale,r.old[1]+dy/camera.scale]
  active.positions[r.key]=pt
  for(let view of layers)if(view.positions.has(r.key)){
   view.positions.set(r.key,pt);const b=view.buttons.get(r.key)
   b.style.left=pt[0]+'px';b.style.top=pt[1]+'px';rails(view,false)
  }
 }
 const end=e=>{touches.delete(e.pointerId);dragging=null;dist=0;if(suppress){persist();setTimeout(()=>suppress=false,50)}}
 el.onpointerup=el.onpointercancel=end
 el.onpointerleave=e=>{if(!el.hasPointerCapture(e.pointerId))end(e)}
}
function makeLayer(name,d,r,id,animate){
 const host=document.createElement('section');host.className='viewport';host.setAttribute('aria-label',name+' architecture')
 const ok=r.picture.result===r.picture.expected
 host.innerHTML='<canvas class="land"></canvas><div class="chart"><svg class="lines" aria-hidden="true"></svg><div class="pad"></div></div>'+(compareMode()?'<div class="caption">'+name+'<span class="'+(ok?'good':'warn')+'">'+(ok?'Matches':'Mismatch')+' · '+show(r.picture.result)+'</span></div>':'')
 $('surface').append(host)
 const L={name,design:d,report:r,host,id,chart:host.querySelector('.chart'),svg:host.querySelector('.lines'),editable:name==='Draft',buttons:new Map(),positions:layout(d,r,active.positions),depth:depthOf(d.plan.parts)}
 rails(L,animate)
 d.plan.parts.forEach((n,i)=>{const b=station(L,n,r.picture.stations[i]);L.buttons.set(n.path,b);host.querySelector('.pad').append(b)})
 gestures(L);return L
}
function sizeLayers(){
 for(let L of layers){
  L.w=L.host.clientWidth;L.h=L.host.clientHeight
  L.positions=layout(L.design,L.report,active.positions)
  for(const [key,[x,y]] of L.positions){const b=L.buttons.get(key);b.style.left=x+'px';b.style.top=y+'px'}
  if(L.wasNarrow!==undefined&&L.wasNarrow!==(window.innerWidth<=610))rails(L,false)
  L.wasNarrow=window.innerWidth<=610
  L.originY=L.h/2+(compareMode()?0:17)
  geography(L.host.querySelector('canvas'),L.id)
 }
}
