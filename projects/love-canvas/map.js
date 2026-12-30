const $=x=>document.getElementById(x),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icons={
 plus:'M5 12H19M12 5V19',minus:'M5 12H19',close:'M5 5L19 19M19 5L5 19',
 chevron:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',folder:'M3 6Q3 4 5 4H10L13 7H20Q22 7 22 9V18Q22 20 20 20H5Q3 20 3 18ZM4 10H21',
 grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 route:'M4 16V8a3 3 0 1 1 6 0v8a3 3 0 1 0 6 0v-4M16 8V5M13 8L16 11L19 8',
 live:'M3 6Q3 4 5 4H19Q21 4 21 6V16H3ZM8 20H16M12 16V20',
 compare:'M3 4H10V20H3ZM14 4H21V20H14Z',vision:'M4 21V4M4 5C11 0 13 10 20 5V15C13 20 11 10 4 15',
 meter:'M2 13H6L9 5L14 20L17 11H22',
 fit:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15',
 pilot:'M4 3L20 12L13 13L10 20Z',guide:'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z',
 wing:'M2 10L22 3L15 21L10 14ZM10 14L22 3',ring:'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
 points:'M8 4H16V12Q16 16 12 16Q8 16 8 12ZM8 6H4Q4 13 8 12M16 6H20Q20 13 16 12M12 16V20M8 20H16',
 play:'M6 4L19 12L6 20Z',pause:'M8 5V19M16 5V19',step:'M5 5L15 12L5 19ZM19 5V19',
 history:'M4 5V10H9M4 10A8.5 8.5 0 1 1 5 17M12 7V12L16 14',
 tune:'M3 7H7M11 7H21M3 17H13M17 17H21M11 7A2 2 0 1 0 7 7A2 2 0 1 0 11 7M17 17A2 2 0 1 0 13 17A2 2 0 1 0 17 17',
 undo:'M4 10H14A6 6 0 0 1 20 16V19M9 5L4 10L9 15',arrow:'M4 12H20M14 6L20 12L14 18',
 code:'M7 6L2 12L7 18M17 6L22 12L17 18M14 4L10 20',download:'M5 17V21H19V17M12 3V16M7 11L12 16L17 11'
}
const icon=(n,size=18)=>'<svg aria-hidden="true" height="'+size+'" width="'+size+'" viewBox="0 0 24 24" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(n==='pause'?3:1.9)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[n]+'"/></svg>'
const button=(id,text,ic='',style='')=>'<button id="'+id+'" class="'+style+'">'+(ic?icon(ic):'')+esc(text)+'</button>'
function terrain(){
 const canvas=$('terrain'),r=canvas.getBoundingClientRect(),w=r.width,h=r.height,d=Math.min(devicePixelRatio,2)
 if(!h||!w)return
 canvas.width=w*d;canvas.height=h*d
 const c=canvas.getContext('2d');c.scale(d,d)
 const seed=rand(5),cloud=(x,y)=>sin(x/180+y/203)+cos(x/116-y/91)*.64+sin(x/45+y/85)*.16+sin(x/70-y/51)*.2+.07*cos(y/32+x/21)+.025*sin(x/8-y/17)
 const v=(x,y)=>cloud(x+120,y+12)
 c.fillStyle='#f0efe4';c.fillRect(0,0,w,h)
 for(let i=0;i<8;i++){
  let X=seed()*w,Y=seed()*h
  c.fillStyle=i%2?'#ccd4b945':'#dfdaca80';c.beginPath()
  for(let j=0;j<200;j++){
   let a=j/200*tau,R=120+28*cos(3*a+i)+13*sin(8*a)+6*cos(15*a+i)
   c.lineTo(X+cos(a)*R*1.4,Y+sin(a)*R)
  }
  c.closePath();c.fill()
 }
 const u=6
 c.strokeStyle='#8d845129';c.lineWidth=.85;c.beginPath()
 const field=[]
 for(let y=0;y<h+u;y+=u){let row=[];for(let x=0;x<w+u;x+=u)row.push(v(x,y));field.push(row)}
 for(let j=0;j<field.length-1;j++)for(let i=0;i<field[j].length-1;i++){
  let a=field[j][i],b=field[j][i+1],q=field[j+1][i+1],r=field[j+1][i],x=i*u,y=j*u
  for(let n=Math.ceil(Math.min(a,b,q,r)*7);n<=Math.max(a,b,q,r)*7;n++){
   let z=n/7,active=false
   function pt(X,Y){if(active)c.lineTo(X,Y);else c.moveTo(X,Y);active=!active}
   if((a>z)!=(b>z))pt(x+u*(z-a)/(b-a),y)
   if((b>z)!=(q>z))pt(x+u,y+u*(z-b)/(q-b))
   if((q>z)!=(r>z))pt(x+u*(z-r)/(q-r),y+u)
   if((a>z)!=(r>z))pt(x,y+u*(z-a)/(r-a))
  }
 }
 c.stroke()
 c.lineCap='round'
 c.beginPath();for(let y=0;y<h+30;y+=3){
  let x=w*.45-y*.48+43*sin(y/77)+20*sin(y/38)-7*cos(y/17)
  c.lineTo(x,y)
 }
 c.strokeStyle='#fff9e8aa';c.lineWidth=14;c.stroke();c.strokeStyle='#a8d6dc';c.lineWidth=9;c.stroke()
 for(let y=32;y<h;y+=64)for(let x=32;x<w;x+=64)path(c,'#5a694526',[x-3,y,x+3,y,x,y,x,y-3,x,y+3],1.2)
 for(let i=0;i<w*h/32;i++)rect(c,'#7367470d',seed()*w,seed()*h,1,1)
}
let scale=1,pan=[0,0],tracks=[],drag=null
const paintTransform=()=>$('network').style.transform='translate('+pan[0]+'px,'+pan[1]+'px) scale('+scale+')'
function zoom(d){
 if(!d){pan=[0,0];scale=1}else scale=Math.min(1.8,Math.max(.65,scale+d))
 $('scale').textContent=Math.round(scale*100)+'%';paintTransform()
}
function mapStart(){
 $('legend').innerHTML=[['#e6572a','Motion'],['#25846b','Input'],['#357fa2','Events']].map(([c,t])=>'<span><em style="background:'+c+'"></em>'+t+'</span>').join('')
 $('zoom').innerHTML=button('minus','','minus')+'<small id="scale">100%</small>'+button('plus','','plus')+button('fit','','fit')
 for(let [id,n,text] of [['minus',-.15,'Zoom out'],['plus',.15,'Zoom in'],['fit',0,'Reset map']]){
  $(id).onclick=()=>zoom(n);$(id).title=text;$(id).setAttribute('aria-label',text)
 }
 const m=$('map')
 m.onpointerdown=e=>{if(!e.target.closest('button')&&!e.target.closest('#zoom')){drag=[e.clientX-pan[0],e.clientY-pan[1]];m.setPointerCapture(e.pointerId)}}
 m.onpointermove=e=>{if(drag){pan=[e.clientX-drag[0],e.clientY-drag[1]];paintTransform()}}
 m.onpointerup=m.onpointercancel=()=>drag=null
 m.onwheel=e=>{if(e.ctrlKey||e.metaKey||Math.abs(e.deltaY)<2)return;if(innerWidth>780){e.preventDefault();zoom(e.deltaY>0?-.08:.08)}}
}
const nodeLabels=()=>['Pilot','Guide',...world.roles,'Display',world.hook[0]?'Reaction':'Add rule']
function network(){
 if(mode!=='live')return
 const m=$('map'),w=m.clientWidth,h=m.clientHeight,small=innerWidth<=780
 const X=n=>Math.round(w*n),Y=n=>Math.round(h*n),A=X(.14),B=X(.46),C=X(.785),M=Y(small?.43:.49),U=Y(small?.15:.245),V=Y(small?.65:.735),D=X(.46)
 const positions=[[A,U],[A,V],[B,M],[C,M],[C,V],[w+3,M],[D,U]]
 const green='#21826b',red='#e9572a',blue='#337ea4'
 let routes=[]
 function add(d,color,mask,dashed=false){routes.push({d,color,mask,dashed})}
 const turn=(x,y,to,dy)=>'M'+x+' '+y+' H'+(x+(to-x)*.31)+' Q'+(x+(to-x)*.4)+' '+y+' '+(x+(to-x)*.46)+' '+(y+Math.sign(dy-y)*14)+' L'+(to-(to-x)*.22)+' '+(dy-Math.sign(dy-y)*14)+' Q'+(to-(to-x)*.16)+' '+dy+' '+(to-(to-x)*.1)+' '+dy+' H'+to
 add(turn(A,U,B,M),green,1);add(turn(A,V,B,M),green,2)
 add('M'+B+' '+M+' H'+C,red,4)
 add('M'+C+' '+M+(small?' H'+(w-32)+' Q'+(w-12)+' '+M+' '+(w-12)+' '+(M-24)+' V-20':' H'+(w+15)),red,8)
 add('M'+C+' '+M+' V'+V,blue,16)
 add('M'+C+' '+M+' V'+(U+32)+' Q'+C+' '+U+' '+(C-32)+' '+U+' H'+D,world.hook[0]?blue:'#929887',128,!world.hook[0])
 const segment=(t,width,color)=>'<path d="'+t.d+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+width+'" stroke="'+color+'" '+(t.dashed?'stroke-dasharray="6 9"':'')+'/>'
 $('rails').innerHTML=routes.map(t=>segment(t,t.dashed?5:14,'#fffef6')).join('')+routes.map(t=>segment(t,t.dashed?2.2:8,t.color)).join('')+routes.map(t=>'<circle r="5" stroke="'+t.color+'" stroke-width="2" fill="#fff" visibility="hidden"/>').join('')
 tracks=routes.map((t,i)=>{const p=$('rails').children[i+routes.length],n=$('rails').children[i+routes.length*2],len=p.getTotalLength()
 return {...t,n,dots:Array.from({length:81},(_,j)=>{let v=p.getPointAtLength(len*j/80);return 'translate('+v.x+' '+v.y+')'})}})
 const labels=nodeLabels(),sub=['Manual','Automatic',live.s[19]?'Glide':'Spring','Contact','Score','','']
 $('stops').innerHTML=positions.map(([x,y],i)=>i===5?'':'<button title="'+esc(labels[i])+'" id="n'+i+'" class="stop '+(i===6&&!world.hook[0]?'planned':'')+'" style="left:'+x+'px;top:'+y+'px;--c:'+([green,green,red,red,blue,red,blue][i])+'">'+icon(['pilot','guide',world.kind===0?'wing':'route','ring','points','live',world.hook[0]?'tune':'plus'][i])+'<b>'+esc(labels[i])+'</b>'+(!small&&h>500&&sub[i]?'<small>'+esc(sub[i])+'</small>':'')+'</button>').join('')
 for(let j of [0,1,2,3,4,6])$('n'+j).onclick=()=>inspect(j)
 lastMask=-1
}
let lastMask=-1
function signals(s,reaction,scoreTick){
 const mask=(s[10]<0?2:1)|12|(s[1]-scoreTick<38?16:0)|(world.hook[0]&&s[1]-reaction<38?128:0)
 if(mask!==lastMask){
  for(let j of [0,1,2,3,4,6])$('n'+j).classList.toggle('active',!!(mask&(j===6?128:1<<j)))
  for(const t of tracks)t.n.setAttribute('visibility',mask&t.mask?'visible':'hidden')
  lastMask=mask
 }
 for(let t of tracks)if(t.mask&mask)t.n.setAttribute('transform',t.dots[t.mask>=16?Math.min(80,Math.max(0,Math.round((s[1]-s[17])*80/38))):Math.floor(s[1]%54*1.5)])
}
