// The host renders the field. The Love graph chooses a palette on each press.
const stage=document.querySelector('.sculpture'), canvas=stage.querySelector('canvas')
const pen=canvas.getContext('2d'), note=stage.querySelector('span')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let core, selected=0, tilt=0, target=0, anim=0, pressTime=-9999
const tau=2*Math.PI, {sin,cos,pow}=Math
const tones=[
 ['#ff9969','#ff3f59','#ff1581','#ce30ef','#8351ff','#563cff'],
 ['#ffef8d','#39f2b2','#1cd8df','#5594ff','#8149fa','#c240f5'],
 ['#faf3b0','#ffb455','#ff542d','#ff176a','#cc32eb','#9224ec']
]
let seed=5143
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const dust=Array.from({length:1250},()=>[random()*790,random()*560,random(),random()])
function draw(now=0){
 const phase=motion.matches?1:Math.min(1,(now-pressTime)/850)
 const swell=sin(phase*3.141593)*.065
 const c=pen
 const w=canvas.width/800
 c.setTransform(w,0,0,w,0,0);c.clearRect(0,0,800,560)
 const palette=tones[selected]
 c.globalCompositeOperation='lighter'
 const gradient=(x1,y1,x2,y2)=>{
   const g=c.createLinearGradient(x1,y1,x2,y2)
   palette.forEach((p,i)=>g.addColorStop(i/5,p));return g
 }
 function haze(x,y,r,rgb,opacity){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,rgb);g.addColorStop(1,rgb+'00')
   c.fillStyle=g;c.globalAlpha=opacity;c.fillRect(x-r,y-r,2*r,2*r)
 }
 haze(342,234,290,palette[1],.14)
 haze(533,300,262,palette[4],.19)
 for(const [x,y,d,s] of dust){
   const f=Math.hypot((x-406)/395,(y-277)/269)
   if(f>1)continue
   c.globalAlpha=(1-f)*(.32+.64*d);c.fillStyle=d>.95?'#fff5ef':palette[Math.floor(s*5)]
   const size=d>.977?2.05:d+.38;c.fillRect(x,y,size,size)
 }
 c.save();c.translate(410,263)
 let yaw=-.43+tilt*.32
 c.rotate(-.16+tilt*.066)
 c.scale(1+swell,1+swell)
 // A family of long, closed threads swept through a tilted, heart-shaped volume.
 const map=(t,v)=>{
   const s=sin(t),h=cos(t),a=cos(v),b=sin(v)
   const x=(181*s*s*s+16*s)*a
   const y=-(145*h-55*cos(2*t)-22*cos(3*t)-11*cos(4*t)+24)*a-10*b
   const z=86*b*(1+.15*h)+23*a*sin(2*t+.4)
   const X=x*cos(yaw)+z*sin(yaw)
   const Z=-x*sin(yaw)+z*cos(yaw)
   return [X,y*.967-Z*.256]
 }
 const paint=gradient(-170,-145,120,168)
 c.strokeStyle=paint
 function ellipse(front){
   c.save();c.rotate(-.155)
   const r=320,ry=76
   c.lineWidth=.75;c.globalAlpha=front?.58:.35
   c.beginPath();c.ellipse(0,9,r,ry,0,front?0:Math.PI,front?Math.PI:tau);c.stroke()
   for(const t of front?[.65,2.43]:[3.7,5.65]){
     const x=r*cos(t),y=ry*sin(t)+9
     haze(x,y,23,front?palette[1]:palette[4],.63)
     c.fillStyle='#ffeaf5';c.globalAlpha=.97;c.beginPath();c.arc(x,y,front?2.8:2,0,tau);c.fill()
   }
   c.restore()
 }
 ellipse(false)
 c.globalAlpha=1
 // Occlude the far side of the orbit and give the threads a deep glass core.
 c.beginPath()
 for(let j=0;j<=300;j++){let [x,y]=map(j*tau/300,0);c.lineTo(x,y)}
 c.closePath();c.globalCompositeOperation='source-over'
 const body=c.createLinearGradient(-160,-160,145,150)
 body.addColorStop(0,'#52152d');body.addColorStop(.5,'#260b2c');body.addColorStop(1,'#221351')
 c.fillStyle=body;c.fill();c.globalCompositeOperation='lighter'
 // Each thread crosses the waist at a slightly different depth.
 for(let j=0;j<134;j++){
   const u=j/133,v=(u-.32)*1.73
   c.beginPath()
   for(let i=0;i<=300;i++){
     let t=i*tau/300
     const curl=v+.27*sin(t*2+.7+v*2)+.12*sin(t*3-v)
     const [x,y]=map(t,curl)
     c.lineTo(x,y)
   }
   c.closePath();c.lineWidth=j%8===0?1.18:.71
   c.globalAlpha=.24+.52*pow(cos((u-.47)*2.6),2)
   c.stroke()
 }
 c.globalAlpha=.24;c.lineWidth=.64
 for(let j=0;j<130;j++){
   c.beginPath()
   for(let i=0;i<=58;i++){
     const v=i/58*1.73-.55,t=j*tau/130+v*.51
     const [x,y]=map(t,v+.27*sin(t*2+.7+v*2)+.12*sin(t*3-v));c.lineTo(x,y)
   }
   c.stroke()
 }
 haze(-118,-96,130,palette[1],.28);haze(123,4,120,palette[4],.29)
 ellipse(true);c.restore()
 for(const [x,y,r] of [[171,169,6],[637,102,10],[205,404,12],[696,335,5],[485,481,5],[313,53,4]]){
   haze(x,y,r*3,palette[x<420?1:4],.34)
   c.fillStyle='#ffedfa';c.globalAlpha=.98;c.beginPath()
   for(let i=0;i<8;i++){const a=i*tau/8;c.lineTo(x+cos(a)*r*(i%2?.18:.76),y+sin(a)*r*(i%2?.17:1.15))}
   c.closePath();c.fill()
 }
 c.globalAlpha=1
}
function frame(t){
 tilt+=(target-tilt)*.16
 draw(t);anim=0
 if(!motion.matches&&(Math.abs(target-tilt)>.003||t-pressTime<850))animate()
}
function animate(){if(!anim)anim=requestAnimationFrame(frame)}
function resize(){canvas.width=Math.min(1700,Math.max(790,Math.round(stage.clientWidth*devicePixelRatio)));canvas.height=canvas.width*.7;animate()}
stage.addEventListener('pointermove',e=>{
 if(motion.matches||e.pointerType==='touch')return
 target=(e.clientX-stage.getBoundingClientRect().left)/stage.clientWidth-.5;animate()
})
stage.addEventListener('pointerleave',()=>{target=0;animate()})
stage.addEventListener('click',e=>{
 if(!core)return
 selected=core.heart_pulse(selected,Number(e.shiftKey));pressTime=performance.now()
 note.textContent=['Rose','Aurora','Sunset'][selected]+' · Powered by Love';animate()
})
resize();new ResizeObserver(resize).observe(stage)
fetch('assets/heart.wasm').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
.then(bytes=>WebAssembly.instantiate(bytes)).then(({instance})=>{
 core=instance.exports;core.__wasm_call_ctors?.()
 stage.disabled=false;note.textContent='Click to change color'
}).catch(()=>{note.textContent='';stage.disabled=true})
