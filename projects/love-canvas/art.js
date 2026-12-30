const pi=Math.PI,tau=pi*2,{sin,cos}=Math
function rand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function path(c,color,pts,line=0){
 c.beginPath()
 for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function oval(c,color,x,y,r,h=r,w=0){
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau)
 if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function rect(c,color,x,y,w,h,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function gradient(c,a,b,h=360){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
const colors=[
 ['#77cddd','#fff2bd','#fffbce','#f6ad78','#dc7359','#a44b48','#593549','#242c3c','#ff6235','#ffe19f'],
 ['#162553','#fd9674','#fff0ac','#cf7385','#80537e','#393a72','#17245a','#111833','#54ffe1','#ec98a0'],
 ['#573aa7','#ffb5cf','#ffe7ef','#d68bc8','#ad69bc','#533094','#3a2067','#1b1340','#f9fa76','#fcb1cc']
]
function landscape(c,p) {
 const r=rand(562)
 rect(c,gradient(c,p[0],p[1],212),0,0,640,360)
 oval(c,'#fff9c333',454,116,75);oval(c,p[2],454,116,59)
 for(let j=0;j<17;j++){
  const x=r()*710-30,y=20+r()*140,w=r()*100+26
  const col='#ffffea73'
  path(c,col,[x-w,y,x-w*.35,y-3,x,y-3,x+w*.1,y-7,x+w*.44,y-7,x+w*.5,y-3,x+w,y])
 }
 for(let i=0;i<3;i++){let x=320+i*18,y=71-(i%2)*9;path(c,p[6],[x-5,y-2,x,y+1,x+4,y-3],1.5)}
 for(let i=0;i<2;i++){
  let x=-50,y=208
  while(x<730){
   const X=x+70+r()*116,Y=110+i*53+r()*55
   path(c,p[i+3],[x-38,245,x-35,y,X-34,Y+28,X-22,Y+23,X,Y,X+44,Y+42,X+51,Y+45,X+131,233,X+140,260])
   path(c,'#fff5d74a',[x-65,240,X-34,Y+28,X-22,Y+23,X,Y,X-13,Y+41,X-26,Y+45,X-27,Y+62,X-80,241])
   if(!i)path(c,'#fff7dede',[X-26,Y+25,X,Y,X+27,Y+26,X+5,Y+17,X+2,Y+24,X-3,Y+12,X-8,Y+16,X-13,Y+15])
   x=X;y=Y+40
  }
 }
 rect(c,gradient(c,p[1],p[9],355),0,232,640,133)
 for(let i=0;i<110;i++){
  let y=232+r()*128
  rect(c,i%3?'#ffffea72':p[9],i%4?r()*640:405+r()*70,y,10+r()*65,r()*2)
 }
 for(let j=0;j<2;j++){
  let pts=[-15,260]
  for(let x=-10;x<=660;x+=6){
   let y=249-(j?22:60)+sin(x/59)*10+sin(x/30)*4+Math.min(1,x/380)*(j?48:55)+r()*3
   if(x>430)y-=Math.pow((x-430)/225,1.4)*124
   pts.push(x,y)
  }
  path(c,p[j+5],[...pts,665,267+28*j,551,267+28*j,493,253+28*j,400,248+28*j,410,275+35*j,283,265+32*j,246,260+25*j,60,267+28*j,-15,267+28*j])
 }
 // A copper reflection opens a channel between the headlands.
 path(c,p[9],[295,239,441,239,396,244,520,269,359,284,492,301,535,312,295,360,115,360,421,303,301,282,443,266,351,248])
 for(let i=0;i<27;i++)rect(c,'#fff2cb94',324+r()*96,239+r()*30,4+r()*65,1.5)
 for(let side of [-1,1]){
  c.save();if(side==1){c.translate(640,0);c.scale(-1,1)}
  let pts=[-10,360]
  for(let i=-10;i<=310;i+=3){
   let y=(side==1?244:260)+i*.39+sin(i/39)*9+r()*5
   pts.push(i,y)
   let h=(10+r()*86)*(1-i/320)
   if(r()<.44)path(c,p[7],[i-1,y,i-1,y-8,i-h*.16,y-6,i-h*.08,y-h*.36,i-h*.13,y-h*.32,i-h*.05,y-h*.65,i-h*.085,y-h*.59,i,y-h,i+h*.085,y-h*.59,i+h*.05,y-h*.65,i+h*.13,y-h*.32,i+h*.08,y-h*.36,i+h*.16,y-6,i+1,y-8,i+1,y])
  }
  path(c,p[7],[...pts,310,370,-10,370]);c.restore()
 }
}
function court(c,p){
 rect(c,p[7],0,0,640,360);rect(c,p[5],30,15,580,330,10)
 rect(c,p[6],40,21,560,318,7)
 for(let x=40;x<600;x+=80)rect(c,'#ffffff07',x,21,40,318)
 c.strokeStyle='#ffffff85';c.lineWidth=2;c.strokeRect(48,34,544,292)
 path(c,'#ffffff66',[176,34,176,326,176,180,464,180,464,34,464,326],2)
 for(let i=12;i<354;i+=13)rect(c,'#ffffffa1',319,i,3,8)
 for(let i=2;i<14;i++)rect(c,p[8],i*41+2,353,37,2)
}
function sky(c,p){
 rect(c,gradient(c,p[7],p[5]),0,0,640,360);let r=rand(16)
 for(let i=0;i<320;i++){c.globalAlpha=r()*.72+.13;oval(c,'#fff',r()*640,r()*360,r()*1.1)}
 c.globalAlpha=1
 for(let i=1;i<=5;i++)oval(c,'#ffffff35',320,180,43+23*i,43+23*i,1.2)
 oval(c,p[4],320,180,41);oval(c,p[3],314,174,34)
 oval(c,p[1],309,168,26)
 c.save();c.translate(320,180);c.rotate(-.4);oval(c,p[2],0,0,56,8,3);c.restore()
}
const backgrounds=new Map()
function scene(c,s){
 const k=s[0],p=colors[s[18]],id=k*3+s[18],t=s[1],age=t-s[17],x=s[4]/10,y=s[5]/10,u=s[2]/10,a=s[15]/10
 if(!backgrounds.has(id)){
  const bg=document.createElement('canvas');bg.width=1280;bg.height=720
  const ctx=bg.getContext('2d');ctx.scale(2,2);[landscape,court,sky][k](ctx,p)
  backgrounds.set(id,bg)
 }
 c.save();c.setTransform(c.canvas.width/640,0,0,c.canvas.height/360,0,0);c.drawImage(backgrounds.get(id),0,0,640,360)
 const white='#fffcf0'
 let fx,fy
 if(k===0){
  let r=rand(32)
  for(let i=0;i<22;i++){
   let xx=(r()*680+680-t*(1+r()*2)%680)%680,yy=r()*345
   rect(c,'#fffde098',xx,yy,6+r()*35,1+r(),2)
  }
  oval(c,'#24193944',x+1,y+2,14,a,9);oval(c,white,x,y,14,a,8);oval(c,p[8],x,y,14,a,4)
  for(let sign of [-1,1])oval(c,white,x,y+sign*a,4)
  c.save();c.translate(144,u);c.rotate(Math.atan(s[3]/175))
  for(let i=0;i<7;i++){let f=(t*.15+i)%7;c.globalAlpha=1-f/7;rect(c,white,-51-f*17,5+sin(t/13+f)*3,12,2,2)}
  c.globalAlpha=1
  path(c,'#43314664',[-44,-18,44,0,-39,25,-25,5])
  path(c,'#fffdf1',[-51,-24,47,-3,-26,6])
  path(c,'#ec512a',[-26,6,47,-3,-29,24])
  path(c,'#a33125',[-29,24,-16,12,47,-3])
  path(c,'#fffef6',[-46,14,47,-3,-11,21])
  path(c,'#fe623b',[-46,14,-38,12.5,-5,19,0,18,-11,21])
  path(c,'#fff1d7',[-51,-24,-26,6,47,-3]);path(c,'#ff6030',[-47,-23,-26,2,-17,1,-38,-21])
  c.restore();fx=144;fy=u
 }else if(k===1){
  for(let i=1;i<14;i++)oval(c,'#ffffff24',x-i*s[6]*s[14]/11,y-i*s[7]/11,9-i*.55)
  rect(c,p[8],32,u-a,14,a*2,7);rect(c,white,604,y-39,11,78,6)
  oval(c,'#14112955',x+3,y+5,10);oval(c,white,x,y,10);fx=48;fy=u
 }else{
  const angle=-x/640*tau,rr=65+u/4,rt=65+y/4
  oval(c,p[8],320,180,rr,rr,1.6)
  for(let i=1;i<=24;i++)oval(c,'#fff8',320+cos(angle-i/40)*rt,180+sin(angle-i/40)*rt,4-i/7)
  oval(c,p[2],320+cos(angle)*rt,180+sin(angle)*rt,9)
  fx=320+rr;fy=180
  rect(c,p[8],fx-a/4,177,a/2,6,3)
  for(let sign of [-1,1])rect(c,p[8],fx-5,sign>0?189:154,10,17,1)
  rect(c,white,fx-8,172,16,16,4)
 }
 if(age>=0&&age<27){
  c.globalAlpha=1-age/27
  for(let i=0;i<14;i++){let z=i*tau/14,d=15+age*2.3;oval(c,i%2?white:p[8],fx+cos(z)*d,fy+sin(z)*d,2.8)}
  c.globalAlpha=1
 }
 c.font='bold 17px Space, sans-serif';c.textAlign='left';c.fillStyle=white
 rect(c,'#181a26b5',16,15,98,32,16);oval(c,p[8],33,31,6,6,2.5)
 c.fillStyle=white;c.fillText(String(s[8]).padStart(3,'0'),48,37)
 c.restore()
}
function sizeScreen(c){
 const b=c.getBoundingClientRect(),w=Math.max(1,Math.min(1920,Math.round(b.width*Math.min(devicePixelRatio,2))))
 if(w!==c.width){c.width=w;c.height=Math.round(w*9/16)}
}
