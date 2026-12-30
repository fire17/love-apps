'use strict'
const $=s=>document.querySelector(s),el=id=>document.getElementById(id),main=el('main'),sidePanel=el('side'),dialog=el('dialog')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15',play:'M8 4l12 8-12 8Z',book:'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 2v14',export:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',back:'M4 12h16m-7-7 7 7-7 7',go:'m15 5-7 7 7 7',plus:'M4 12h16M12 4v16',minus:'M4 12h16',fit:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',swap:'M3 7h17l-4-4M21 17H4l4 4',clear:'M6 6l12 12M18 6 6 18',source:'m9 5-7 7 7 7m6-14 7 7-7 7',restart:'M3 11a9 9 0 1 1 2 7M3 4v7h7',tree:'M5 5h5v14h9m-9-7h9m-9-7h9',pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0'}
const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
const btn=(a,t,cl='',v='',aria='')=>'<button data-a="'+a+'" data-v="'+esc(v)+'" class="'+cl+'" '+(aria?'aria-label="'+esc(aria)+'" title="'+esc(aria)+'"':'')+'>'+t+'</button>'
const core=connect(bytes),run=kernel(bytes),{sources,claims,topics}=data,select=core.pick(claims,topics),byId=new Map(claims.map(x=>[x.id,x])),source=new Map(sources.map(x=>[x.id,x]))
const phases=['now','gated','later'],phaseNames=['עכשיו','באישור','בהמשך'],lv=['השערה','מרומז','משתמע','מפורש חלקית','מפורש'],sides=['what','how'],names=['מה','איך'],colors=['#7746d4','#009680']
const mobile=()=>innerWidth<=620,stack=()=>innerWidth<=900
let mode='map',topic=-1,phase=-1,axis=-1,level=-1,detail='',search='',group='all',camera={x:0,y:0,k:1},timer
const pct=(a,n)=>n?Math.round(a/n*100)+'%':'—'
const answer=()=>select(axis,level,phase,topic)
const getRows=sel=>sel.ids.map(id=>byId.get(id))
const scopeLabel=()=>[topic<0?'כל הנושאים':topics[topic],axis<0?'':names[axis],level<0?'':lv[level]].filter(Boolean).join(' · ')
const activeClass=ok=>ok?' on':''
const info=(s)=>{el('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>el('toast').textContent='',3100)}
const pop=(title,content)=>{dialog.innerHTML='<div class="between"><h2>'+esc(title)+'</h2>'+btn('close',icon('clear'),'','','סגירה')+'</div>'+content;if(!dialog.open)dialog.showModal()}
function save(name,value){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
const town=core.town(),city=el('city')
function paint(){
 const w=innerWidth,h=innerHeight,k=Math.min(devicePixelRatio||1,2),ctx=city.getContext('2d'),p=Array.from({length:5},()=>new Path2D())
 city.width=w*k;city.height=h*k;ctx.scale(k,k);ctx.fillStyle='#dfe7f3';ctx.fillRect(0,0,w,h)
 const f=Math.max(.34,w/4400,h/3000)
 ctx.translate(w*.49-410*f,h*.82-750*f);ctx.scale(f,f)
 for(let i=0;i<town.length;){let a=town[i++],q=p[Math.floor(a/10)],op=a%10,amount=[0,2,2,0,4,6][op];q[['','moveTo','lineTo','closePath','rect','bezierCurveTo'][op]](...town.subarray(i,i+amount));i+=amount}
 ctx.fillStyle='#c2e4c4';ctx.fill(p[2]);ctx.fillStyle='#d2dbea';ctx.fill(p[3])
 for(const [i,c,b] of [[4,'#a5d2f3',74],[1,'#eef2f9',7],[0,'#f8fafe',15]]){ctx.strokeStyle=c;ctx.lineWidth=b;ctx.stroke(p[i])}
}
const hit=(a,v,label,children)=>'<g class="hit" tabindex="0" role="button" data-a="'+a+'" data-v="'+esc(v)+'" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title>'+children+'</g>'
const txt=(x,y,t,size=16,cl='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" class="'+cl+'">'+esc(t)+'</text>'
const dot=(x,y,r,c,stroke='none',sw=0,cl='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'" class="'+cl+'"/>'
const box=(x,y,w,h,r=13,fill='#fff',stroke='#d5dfed',cl='rim')=>'<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.6" class="'+cl+'"/>'
const path=(d,c,width,dash='',extra='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+dash+'" '+extra+'/>'
const road=(d,c,size=10,live=false)=>path(d,'#36487026',size+8)+path(d,'#fff',size+5)+path(d,c,size)+(live?path(d,'#fff',3,'4 16','class="pulse"'):path(d,'#ffffff8c',1.8,'4 9'))
const canvas=(w,h,g,cls='')=>'<div class="mapbox '+cls+'" style="--mh:'+Math.min(548,h+8)+'px"><svg class="map" viewBox="0 0 '+w+' '+h+'" aria-label="מפה אינטראקטיבית"><defs><filter id="shadow" x="-40%" y="-50%" width="180%" height="210%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#162d62" flood-opacity=".18"/></filter></defs><g id="zoom">'+g+'</g></svg></div>'
const toolsBar=()=>'<div class="tools float" dir="ltr">'+btn('zoom',icon('plus'),'',1,'הגדלה')+btn('zoom',icon('minus'),'',-1,'הקטנה')+btn('fit',icon('fit'),'','','התאמה למסך')+'</div>'
function metro(){
 const narrow=mobile(),n=topics.length,w=narrow?336:139*n+110,h=narrow?76*n+65:416
 let a='',b='',c=''
 const point=(i,s)=>[0,1].map(q=>core.station(i,n,s,+narrow,q)).map((v,q)=>narrow?v+(q?54:0):q?v:w-v)
 for(let s=0;s<2;s++){
  const color=axis>=0&&s!==axis?'#7688a1':colors[s]
  let [x,y]=point(0,s),last=narrow?[x,28]:[w-58,y],d='M'+last.join(' ')
  for(let i=0;i<n;i++){
    const loc=point(i,s),[X,Y]=loc;d+=' C'+core.curve(...last,...loc,+narrow).join(' ');last=loc
    const pick=select(s,level,phase,i),count=pick.total,t=topics[i],chosen=topic===i&&(axis<0||axis===s)
    const hist=pick.histogram[sides[s]],dots=hist.flatMap((z,i)=>Array(z).fill(i))
    let mini=''
    if(!narrow&&dots.length<=9)mini=dots.map((l,j)=>dot(X+10*(j-(dots.length-1)/2),Y+(s?42:-42),4,['','#bed0df','#edb32c','#478deb',color][l],'white',1)).join('')
    c+=hit('station',i+'-'+s,t+' · '+names[s]+' · '+count,(chosen?dot(X,Y,narrow?26:34,'#ffffff99',color,2):'')+'<g filter="url(#shadow)">'+dot(X,Y,narrow?20:25,count?color:'#99aabd','#fff',4,'rim')+txt(X,Y+1,count,narrow?19:23,'white')+'</g>'+mini)
    if(s===0){
      const [u,v]=point(i,1),mx=narrow?168:X,my=narrow?Y:(Y+v)/2
      a+=path('M'+X+' '+Y+'L'+u+' '+v,'#fff',5)+path('M'+X+' '+Y+'L'+u+' '+v,'#8195b5',2.3,'4 6')
      c+=hit('topic',i,t,'<g filter="url(#shadow)">'+box(mx,my,narrow?116:121,38,12,topic===i?'#1c5ece':'white')+txt(mx,my+1,t.length>13?t.slice(0,12)+'…':t,t.length>10?13:17,topic===i?'white':'')+'</g>')
    }
  }
  b+=road(d,color,narrow?8:11)
  const lx=narrow?x:w-58,ly=narrow?28:y
  c+=hit('axis',s,names[s],box(lx,ly,76,40,19,color,'white')+txt(lx,ly,names[s],20,'white'))
 }
 return canvas(w,h,a+b+c)
}
const chip=(x)=>'<span class="tag '+x.side+'">'+names[sides.indexOf(x.side)]+' · '+x.level+'</span>'
function card(x){return btn('detail',chip(x)+'<span class="body"><small>'+esc(x.topic)+' · '+esc(x.kind)+' · '+phaseNames[phases.indexOf(x.phase)]+(x.role==='agent'?' · סוכן':x.role==='analyst'?' · ניתוח':x.state!=='active'?' · היסטורי':'')+'</small>'+esc(x.title)+'</span>'+icon('go'),'claim',x.id)}
function evidence(x){
 const other=claims.filter(y=>x.links?.includes(y.id)||y.links?.includes(x.id))
 const blocks=[]
 for(const id of x.refs){
   const last=blocks.at(-1)
   if(last&&source.get(id).message===source.get(last.at(-1)).message&&/^P\d+$/.test(id)&&Number(id.slice(1))===Number(last.at(-1).slice(1))+1)last.push(id)
   else blocks.push([id])
 }
 return '<div class="between sidehead">'+btn('back',icon('back')+'חזרה','back')+'<bdi class="eyebrow">'+esc(x.id)+'</bdi></div><div class="pad detail">'+chip(x)+'<span class="tag">'+esc(lv[x.level])+'</span><span class="tag">'+phaseNames[phases.indexOf(x.phase)]+'</span><h2>'+esc(x.title)+'</h2><p class="eyebrow">'+esc(x.topic)+' · '+esc(x.kind)+' · '+(x.role==='agent'?'סוכן':x.role==='analyst'?'השערת הניתוח':'משתמש')+'</p><p class="reason">'+esc(x.why)+'</p><h3>במילים המקוריות</h3>'+blocks.map(g=>'<blockquote class="'+x.side+'"><bdi>'+esc(g.map(z=>source.get(z).text).join(' '))+'</bdi><small>'+esc(source.get(g[0]).message)+' · '+esc(g[0])+(g.length>1?'–'+esc(g.at(-1)):'')+'</small></blockquote>').join('')+btn('context','למיקום במקור '+icon('book'),'link',x.refs[0])+'</div>'+(other.length?'<div class="section pad"><h3>רעיונות קשורים</h3>'+other.map(card).join('')+'</div>':'')
}
function panel(){
 if(detail)return evidence(byId.get(detail))
 const base=select(-1,-1,phase,topic),m=answer(),rows=getRows(m),max=Math.max(1,...Object.values(base.histogram).flat()),custom=topic>=0||axis>=0||level>=0||phase>=0
 const scores=sides.map((s,i)=>btn('axis','<span>'+names[i]+' · '+['חזון','ארכיטקטורה'][i]+'</span><b dir="ltr">'+pct(base[s],base.total)+'</b><small>'+base[s]+' מתוך '+base.total+'</small>',s+activeClass(axis===i),i)).join('')
 const spec=[1,2,3,4].map(l=>btn('level','<span class="bars">'+sides.map(s=>{let count=base.histogram[s][l];return '<b class="'+s+'">'+count+'<i style="height:'+Math.round(37*count/max)+'px"></i></b>'}).join('')+'</span><small>'+l+' · '+['','רמוז','משתמע','חלקי','מפורש'][l]+'</small>',activeClass(l===level),l,lv[l])).join('')
 const opts=['כל השלבים',...phaseNames].map((x,i)=>'<option value="'+(i-1)+'" '+(phase===i-1?'selected':'')+'>'+x+'</option>').join('')
 return '<div class="pad"><div class="between"><h2>'+esc(topic<0?'תמונת השיחה':topics[topic])+'</h2><select id="phase" aria-label="שלב">'+opts+'</select></div><div class="score">'+scores+'</div><p class="note">'+base.total+' רעיונות ייחודיים מדברי המשתמש. כל רעיון נספר פעם אחת, גם אם חזר בשיחה.</p></div><div class="section pad"><div class="between"><h3>עד כמה זה מפורש?</h3>'+btn('method','שיטת הספירה','link')+'</div><div class="spec">'+spec+'</div><div class="between"><small>מפורש</small><div class="line"><b class="what">● מה</b><b class="how">● איך</b></div><small>מרומז</small></div></div><div class="section pad" id="matches"><div class="between"><h3>'+esc(scopeLabel())+' · '+m.total+'</h3>'+(custom?btn('clear','ניקוי סינון','link'):btn('library','כל המקורות','link'))+'</div>'+(rows.length?rows.map(card).join(''):'<p class="reason">אין רעיונות בסינון הזה.</p>'+btn('clear','להציג הכול','pale'))+'</div>'
}
function mapPage(){
 const a=answer(),b=select(-1,level,phase,topic),w=getRows(a)
 const preferred=(data.demo&&w.find(x=>x.id==='W19'))||w.find(x=>x.side==='what'&&claims.some(y=>y.links?.includes(x.id)))||w[0]
 const other=preferred&&claims.find(x=>x.role==='user'&&x.state==='active'&&a.ids.includes(x.id)&&(x.links?.includes(preferred.id)||preferred.links?.includes(x.id)))
 let text=preferred?esc(preferred.title):'אין תחנות פעילות בסינון הזה'
 if(other)text+=' &nbsp;←&nbsp; '+esc(other.title)
 if(data.demo&&preferred?.id==='W19'&&other?.id==='H19')text='להמשיך לעבוד בלי הפעלה מחדש ← להחליף רכיבים בזמן ריצה'
 const expl=btn(preferred?'detail':'clear','<span class="badge">'+icon('tree')+'</span><span class="body"><small>'+(other?'מה מחבר בין המטרה למנגנון?':preferred?'פתיחת ההסבר והמקור':'ניקוי הסינון')+'</small><strong>'+text+'</strong></span>'+icon('go'),'float explain',preferred?.id)
 return '<div class="mast"><h1>'+esc(data.title)+'</h1><p>'+esc(data.scope)+'</p>'+(stack()?'<div class="phoneMetrics">'+btn('axis','מה · '+pct(b.what,b.total),'what',0)+btn('axis','איך · '+pct(b.how,b.total),'how',1)+btn('jump','סינון ↓','pale')+'</div>':'')+'</div>'+metro()+expl+'<div class="bottom"><div class="float legend">'+btn('axis','● מה · '+b.what,'what'+activeClass(axis===0),0)+btn('axis','● איך · '+b.how,'how'+activeClass(axis===1),1)+btn('method','מקרא')+'</div>'+toolsBar()+'</div>'
}
function library(){
 const options=[['all','כל הרעיונות'],['user','משתמש'],['agent','סוכן'],['analyst','השערות'],['raw','הטקסט המקורי']]
 return '<div class="library float"><div class="pad"><div class="between"><h2>מקורות ופרשנות</h2><span class="eyebrow" id="num"></span></div><input type="search" id="query" placeholder="חיפוש בציטוטים, בנושאים ובנימוקים" aria-label="חיפוש במקור" value="'+esc(search)+'"><div class="chips">'+options.map(([k,t])=>btn('group',t,'chip'+activeClass(k===group),k)).join('')+'</div></div><div class="results" id="results"></div></div>'
}
function results(){
 const contains=s=>s.toLowerCase().includes(search.toLowerCase())
 const raw=group==='raw'
 const found=raw?sources.filter(z=>contains(z.id+' '+z.text)):claims.filter(x=>(group==='all'||group===x.role)&&contains([x.id,x.topic,x.title,x.why,x.kind,...x.refs.map(r=>source.get(r).text)].join(' ')))
 el('num').textContent=found.length+(raw?' מקטעים':' רשומות')
 el('results').innerHTML=found.length?found.map(x=>raw?btn('source','<small>'+esc(x.id)+' · '+(x.role==='agent'?'סוכן':'מקור')+'</small><bdi>'+esc(x.text)+'</bdi>','raw'+(byId.get(detail)?.refs.includes(x.id)?' active':''),x.id):card(x)).join(''):'<p class="pad">אין תוצאות לחיפוש הזה</p>'
}
const cmd=(action,src='',generation=0,value=4,name='sample')=>({action,source:src,name,value,generation,owner:'Recovery',incident:1})
const execute=events=>{const r=run('af_run',events);if(!r.ok)throw Error(r.message);return r}
const demo=data.demo,plan=data.flow?run('love_plan',data.flow):null
let log=demo?[cmd('swap',demo.base)]:[],current=log.length?execute(log):null,report=null,chosen=claims.find(x=>x.id==='H04')?.id||data.metrics.all.ids[0],fault=0,version=1,scenario='',entry=plan?.inputs[0]?.name,entered=plan?.inputs[0]?.value||0,probe=null,highlight=''
const state=(r,key)=>r?.states.find(x=>x.name==='xo.'+key)?.value||0
function action(a){
 const x=byId.get(chosen)
 const number=demo?(x.side==='how'?10:0)+x.level+fault:Number(entered)
 if(a==='restart'){log=demo?[cmd('swap',demo.base)]:[];current=demo?execute(log):null;report=null;scenario='';version=1;fault=0;probe=null;return}
 if(a==='batch'){
  if(current.revision!==0)throw Error('כדי להריץ את כל השיחה בנפרד, אפסו תחילה את ההרצה.')
  const extra=getRows(select()).map(x=>cmd('send','',current.generation,x.level+(x.side==='how'?10:0)))
  const r=execute([...log,...extra])
  if(state(r,'what')!==data.metrics.all.what||state(r,'how')!==data.metrics.all.how)throw Error('תוצאות ההרצה לא התאימו לסיווג')
  report=current=r;log.push(...extra);probe=null;scenario=a;return
 }
 if(a==='recover'){
  const arr=[cmd('swap',demo.base),cmd('send','',1,4),cmd('swap',demo.fault,1),cmd('send','',2,14)]
  const saved=execute(arr)
  arr.push(cmd('claim','',3));const assigned=execute(arr)
  arr.push(cmd('resolve','',3));const closed=execute(arr)
  if(!saved.healed||closed.open||saved.revision!==2||state(saved,'what')!==1||state(saved,'how')!==1)throw Error('Recovery invariant')
  probe={generation:saved.generation,owner:assigned.owner,closed:!closed.open,attempt:saved.fault}
  report=saved;scenario='recover';return
 }
 probe=null
 if(a==='mock'||!demo){
   if(!Number.isSafeInteger(number)||Math.abs(number)>1000000000)throw Error('נדרש מספר שלם בטווח של מיליארד')
   report=execute([cmd('simulate',data.flow,0,number,demo?'sample':entry)])
   scenario='mock';return
 }
 if(log.length>=120)throw Error('הגעת למגבלת ההדגמה. שמרו את העקבות ואפסו את ההרצה.')
 const change=a==='swap'
 const next=change?cmd('swap',version===1?demo.upgrade:demo.base,current.generation):cmd('send','',current.generation,number)
 const r=execute([...log,next])
 if(change&&JSON.stringify(r.states)!==JSON.stringify(current.states))throw Error('State mismatch')
 log.push(next);report=current=r
 if(change)version=3-version
 scenario=a
}
const serviceInfo={extract:['קליטה','הקלט הוא רעיון שכבר סווג. המוק מחזיר את הקוד שהוזן.','H01'],check:['בדיקת סיווג','בדיקת הצד והדרגה לפני העברת האירוע לספירה.','H04'],publish:['ניתוב','אירוע תקין ממשיך ישירות למונים.','H14'],monitor:['ניטור','התרעה מתרחשת רק כשהקלט מסמן כשל.','H17'],repair:['תיקון','תקלה חולפת מפעילה ניסיון יחיד. הכלל מדמה סוכן.','H18'],isolate:['בידוד','כשל חוזר נשאר מחוץ לספירה.','H21'],count:['מה ואיך','ספירת הרעיונות שהגיעו בהרצה הנוכחית בלבד.','W05'],display:['תצוגה','הגרסה הראשונה מציגה כמות מפורשת. השנייה מחשבת את שיעורה.','W19']}
function simulationMap(){
 const vert=mobile(),p=report?.plan||current?.plan||plan,seen=new Set(report?.trace.filter(e=>['emit','set','fault'].includes(e.kind)).map(e=>e.service))
 const rows=vert?[[167,39],[167,116],[251,200],[79,200],[76,296],[79,397],[250,296],[250,397]]:[[78,100],[265,100],[464,100],[265,256],[464,256],[265,395],[654,100],[840,100]]
 const coords=Object.fromEntries(Object.keys(serviceInfo).map((s,i)=>[s,rows[i]]))
 let a='',b='',w=vert?336:920,h=vert?455:455
 if(!demo){
    let cols=vert?2:4
    p.services.forEach((s,i)=>coords[s.name]=[w/cols*(.5+i%cols),58+110*Math.floor(i/cols)])
    h=110*Math.ceil(p.services.length/cols)
 }
 for(const r of p.routes){
   if(!r.sender||!r.receiver)continue
   const u=coords[r.sender],v=coords[r.receiver]
   if(!u||!v)continue
   const fired=seen.has(r.receiver)&&report?.trace.some(e=>e.service===r.sender&&e.topic===r.signal&&['emit','set'].includes(e.kind))
   const color=fired?(r.signal==='fault'?'#dc7528':'#00967c'):'#92a7c9'
   const d='M'+u.join(' ')+' C'+core.curve(...u,...v,+(u[0]===v[0]||vert)).join(' ')
   a+=road(d,color,7,fired)
   const dx=v[0]-u[0],dy=v[1]-u[1],ang=Math.atan2(dy,dx)*180/Math.PI
   a+='<g transform="translate('+((u[0]+v[0])/2)+' '+((u[1]+v[1])/2)+') rotate('+ang+')"><path d="M-7 -7L6 0 -7 7Z" fill="'+color+'" stroke="white" stroke-width="1.4"/></g>'
 }
 for(const s of p.services){
   const [x,y]=coords[s.name],t=demo?serviceInfo[s.name][0]:s.name,ok=seen.has(s.name),color=ok?'#007e69':'#254875',failed=report?.trace.some(e=>e.kind==='fault'&&e.service===s.name)
   b+=hit('service',s.name,t+' · '+s.name,'<g filter="url(#shadow)">'+box(x,y,vert?132:145,62,15,ok?'#e0f8f0':'#fff',failed?'#d35d32':ok?'#079a78':'#c5d2eb')+txt(x,y-9,t.length>15?t.slice(0,14)+'…':t,17)+txt(x,y+12,(s.mock?'mock · ':'')+(demo?s.name:s.process).slice(0,17),12)+dot(x+(vert?53:60),y-18,5,failed?'#e58220':ok?'#019977':'#a5b6ce','white',1.5)+'</g>')
 }
 return canvas(w,h,a+b,'run')
}
function runPage(){
 const r=report||current,results=state(r,'what')+state(r,'how')
 const frame=Object.fromEntries((r?.frame||[]).map(f=>[f.name,f.value]))
 const tiles=[['מה',state(r,'what')],['איך',state(r,'how')],['מפורש',frame.style===2?(results?frame.detail+'%':'—'):frame.detail??state(r,'direct')],['לבדיקה',state(r,'review')],['התראות',state(r,'alerts')],['תיקונים',state(r,'repairs')]]
 return '<div class="mast"><h1>'+esc(plan.title)+'</h1><p>'+[scenario==='mock'?'מוק מבודד':scenario==='recover'?'מבחן שחזור מבודד':demo?'הרצה מקומית · גרסה '+version:'סימולציה מבודדת',pcount()+' שירותים','Love Flow'].join(' · ')+'</p>'+(stack()?'<div class="phoneMetrics">'+btn('jump','לשליחת אירוע ↓','pale')+'</div>':'')+'</div>'+simulationMap()+(demo?'<div class="flowbar float">'+tiles.map(([k,z])=>'<span class="stat">'+k+' <b dir="ltr">'+z+'</b></span>').join('')+'</div>':'')+'<div class="bottom"><div class="float legend">'+btn('code',icon('source')+'קוד Love')+btn('tests','בדיקות · '+data.tests.length)+'</div>'+toolsBar()+'</div>'
}
const pcount=()=>plan.services.length
function status(){
 if(probe)return 'תקלה בחישוב התצוגה. השינויים בגרסה 2 נזרקו. גרסה 1 עיבדה את האירוע מחדש. נשמרו 2 אירועים בלבד. בדיקת השחזור עברה והתקרית נסגרה.'
 if(scenario==='batch')return 'כל הרעיונות עברו במנוע. מוני המה והאיך תואמים למפה. היומן מציג את האירוע האחרון.'
 if(scenario==='swap')return 'הוחלפו החישוב והתצוגה בלי איפוס. '+report.tests+' בדיקות עברו. כעת מוצג '+(version===2?'אחוז הרעיונות המפורשים. מעכשיו דרגות 1–2 יסומנו לבדיקה.':'מספר הרעיונות המפורשים. מעכשיו רק דרגה 1 תסומן לבדיקה.')
 if(!report)return demo?'בחרו רעיון מהשיחה ושלחו אותו למודל. כל שליחה היא אירוע חדש בסימולציה.':'בחרו קלט להפעלת המודל. המוק מתחיל ממצב התחלתי.'
 let msg=scenario==='mock'?'בדיקת מוק עצמאית. המצב הקודם נשמר. ':''
 if(report.trace.some(e=>e.topic==='isolated'))return msg+'הפריט בודד. מוני הרעיונות נשארו ללא שינוי.'
 if(report.trace.some(e=>e.topic==='xo.repairs'))return msg+'התקלה זוהתה. ניסיון חוזר אחד הצליח והפריט נספר פעם אחת.'
 return msg+(demo?'האירוע הגיע לתצוגה ולמונים.':'ההרצה הושלמה.')
}
function runPanel(){
 const options=getRows(select()).map(x=>'<option value="'+esc(x.id)+'" '+(chosen===x.id?'selected':'')+'>'+esc(x.id+' · '+x.title)+'</option>').join('')
 const alt=plan.inputs.map(i=>'<option '+(entry===i.name?'selected':'')+'>'+esc(i.name)+'</option>').join('')
 const points=report?.trace||[],cut=points.findIndex(e=>e.kind==='retry')
 return '<div class="pad simulation"><div class="between"><h2>מעבדת אירועים</h2>'+btn('restart',icon('restart')+'איפוס','link')+'</div>'+(demo?'<label for="chosen" class="eyebrow">רעיון שכבר סווג</label><select id="chosen">'+options+'</select><select id="fault" aria-label="סוג אירוע">'+['אירוע רגיל','תקלה חולפת','כשל מתמשך'].map((v,i)=>'<option value="'+i*100+'" '+(fault===i*100?'selected':'')+'>'+v+'</option>').join('')+'</select><div class="row">'+btn('send',icon('play')+'שליחת אירוע','primary wide')+btn('mock','ניסוי במוק','pale')+'</div><div class="row">'+btn('swap',icon('swap')+'לגרסה '+(3-version),'switch wide')+btn('recover','מבחן שחזור','switch wide')+'</div>'+(current.revision===0&&data.metrics.all.total<=110?btn('batch','הרצת כל השיחה · '+data.metrics.all.total+' רעיונות','pale'):''):'<select id="entry">'+alt+'</select><input id="entered" aria-label="ערך הקלט" type="number" value="'+esc(entered)+'">'+btn('mock','הפעלת מוק','primary'))+'<div class="note subtle '+(report?(points.some(e=>e.topic==='isolated')?'alert':'ok'):'')+'" role="status">'+esc(status())+'</div>'+(demo?'<small>הרצה מקומית · '+current.revision+' אירועים נשמרו · v'+version+'<br>סוכן התיקון מדומה. אין חיבור למערכת חיצונית.</small>':'')+'</div><div class="section pad"><div class="between"><h3>יומן האירוע</h3>'+btn('trace','ייצוא JSON','link')+'</div>'+(points.length?points.map((e,i)=>'<div class="log '+(e.kind==='fault'||i<cut?'alert':'')+'"><b>'+esc(e.wave+' · '+(e.service||'Supervisor')+' / '+e.kind)+'</b><small>'+esc(e.topic+' = '+e.value+' · L'+e.line)+(i<cut?' · discarded':'')+'</small></div>').join(''):'<p class="reason">בחרו תחנה על המפה כדי לראות את החיבור לקוד. לאחר הרצה יופיעו כאן הערכים לפי סדר המסירה.</p>')+'</div>'
}
function openService(name){
 const s=(report?.plan||current?.plan||plan).services.find(z=>z.name===name),meta=demo?serviceInfo[name]:null
 const src=(report?.source||current?.source||data.flow).split('\n')
 pop(meta?meta[0]:name,'<p>'+esc(meta?.[1]||plan.purposes.find(z=>z.target===name)?.text||s.process)+'</p><pre>'+esc(src.slice(s.line-1,s.steps.at(-1).line).join('\n'))+'</pre>'+(meta&&byId.has(meta[2])?btn('related','לרעיון בשיחה','pale',meta[2]):''))
}
function method(){
 const m=data.metrics.all,d=data.metrics.direct
 pop('איך נספרו הרעיונות?','<p>יחידת הספירה היא רעיון אחד של המשתמש. פיצלתי ניסוחים שהכילו גם תוצאה וגם דרך להשיג אותה, ואיחדתי חזרות. זו פרשנות של הטקסט, לא מדידת זמן או מילים.</p><p><b class="what">מה</b> כולל מטרה, משאלה או חוויה רצויה. <b class="how">איך</b> כולל מנגנון, חלוקה לרכיבים או בחירת טכנולוגיה. המספר בתחנה מציין כמה רעיונות עברו את הסינון.</p><p>הנקודות הקטנות מסמנות רעיונות לפי מידת המפורשות.</p>'+['השערת המנתח, מחוץ לספירה','רמז דרך דוגמה או תוצאה','שילוב של כמה רמזים','הליבה נאמרה והגבולות פתוחים','כל הטענה נאמרה ישירות'].map((z,i)=>'<p><i class="dot" style="background:'+['#ddd','#bed0df','#edb32c','#478deb','#7746d4'][i]+'"></i><b>'+i+' · '+lv[i]+'</b> — '+z+'</p>').join('')+'<p>הצעה יכולה להיות מפורשת גם אם עדיין לא אושרה. צבע הדרגה הרביעית תואם למסלול. טענות של הסוכן, השערות והחלטות שבוטלו מופיעות במקורות בנפרד.</p><p class="subtle">בכל השלבים יחד נספרו '+m.total+' רעיונות. אם משאירים רק דרגה 4, נשארים '+d.what+' ב״מה״ ו־'+d.how+' ב״איך״.</p>')
}
let pickedNode='',pickedEdge=-1
function modelPage(){
 const {nodes,edges}=data.graph,narrow=mobile(),cols=Math.max(...nodes.map(n=>n.col))+1,rows=Math.max(...nodes.map(n=>n.row))+1
 const w=narrow?Math.max(350,rows*113):Math.max(554,cols*190),h=narrow?cols*122+25:Math.max(rows*133,355)
 const coords=new Map(nodes.map(n=>[n.id,narrow?[(n.row+.5)*w/rows,(n.col+.5)*h/cols]:[w-(n.col+.5)*w/cols,(n.row+.5)*h/rows]]))
 let g=''
 for(const [i,r] of edges.entries()){
   const u=coords.get(r.from),v=coords.get(r.to),selected=i===pickedEdge||[r.from,r.to].includes(pickedNode),d='M'+u.join(' ')+' C'+core.curve(...u,...v,+(v[0]===u[0]||narrow)).join(' ')
   const around=r.from==='atlas'&&r.to==='map'&&!data.index
   const color=r.kind==='uncertain'?'#9ba9c3':selected?'#ed8a17':r.to==='intent'||r.from==='intent'?'#794bdb':r.to==='design'||r.from==='design'?'#00967e':'#4b7add'
   const theta=Math.atan2(v[1]-u[1],v[0]-u[0])*180/Math.PI
   const route=around?(narrow?'M'+u.join(' ')+' V'+(v[1]-20)+' Q'+u[0]+' '+v[1]+' '+(u[0]-20)+' '+v[1]+' H'+v[0]:'M'+u.join(' ')+' H'+(v[0]+24)+' Q'+v[0]+' '+u[1]+' '+v[0]+' '+(u[1]-24)+' V'+v[1]):d
   const ax=around?(narrow?u[0]:v[0]):(u[0]+v[0])/2,ay=(u[1]+v[1])/2
   g+=hit('edge',i,r.label,road(route,color,selected?10:7)+path(route,'transparent',24)+'<g transform="translate('+ax+' '+ay+') rotate('+(around?(narrow?90:-90):theta)+')"><path d="M-7 -7L6 0 -7 7Z" fill="'+color+'" stroke="white" stroke-width="1.4"/></g>')
 }
 for(const n of nodes){
   const [x,y]=coords.get(n.id),is=pickedNode===n.id,col=n.id==='intent'?'#7848cd':n.id==='design'?'#007e69':is?'#165bcb':'#fff'
   g+=hit('node',n.id,n.title,'<g filter="url(#shadow)">'+box(x,y,narrow?102:154,narrow?61:75,15,col,is?'#1b347b':'white')+txt(x,y-10,n.title.length>(narrow?16:16)?n.title.slice(0,narrow?14:15)+'…':n.title,narrow?(n.title.length>12?11:13):17,col==='#fff'?'':'white')+txt(x,y+13,n.status.length>14?n.status.slice(0,13)+'…':n.status,narrow?10:13,col==='#fff'?'':'white')+'</g>')
 }
 return '<div class="mast"><h1>'+(data.index?'קשרים בין מקורות':'מודל הארכיטקטורה')+'</h1><p>בחרו רכיב או קו כדי לראות את הבסיס שלו בשיחה</p></div>'+canvas(w,h,g)+'<div class="bottom"><div class="legend float">'+btn('pseudo',icon('source')+'פסאודו־קוד')+btn('overview','כל הקשרים')+'</div>'+toolsBar()+'</div>'
}
function modelPanel(){
 const {nodes,edges}=data.graph,get=k=>nodes.find(n=>n.id===k)
 const n=get(pickedNode),r=edges[pickedEdge],item=n||r
 return '<div class="pad"><div class="between"><h2>'+esc(n?.title||r?.label||'רכיבים וקשרים')+'</h2>'+(item?btn('overview','חזרה','link'):'')+'</div>'+(item?'<p class="reason">'+esc(item.note)+'</p>':'<p class="reason">'+(data.index?'הקשרים נשענים על זוגות של ראיות. קשר לא מוכרע נשמר בנפרד.':'זהו תכנון מוצע מתוך הבקשה. החצים מציגים קשרים בין הרכיבים. הסימולציה מריצה את מסלול הסיווג והטיפול בתקלות.')+'</p>')+(r?'':nodes.filter(z=>!item||z.id===pickedNode).map(z=>btn('node','<span class="body">'+esc(z.title)+'</span><span class="tag">'+esc(z.status)+'</span>'+icon('go'),'claim',z.id)).join(''))+'</div><div class="pad section"><h3>קשרים</h3>'+edges.map((z,i)=>!item||r===z||[z.from,z.to].includes(pickedNode)?btn('edge','<span class="body"><small>'+esc(z.label)+'</small>'+esc(get(z.from).title)+' ← '+esc(get(z.to).title)+'</span>'+icon('go'),'claim',i):'').join('')+'</div>'+(item?'<div class="pad section"><h3>הבסיס במקור</h3>'+item.refs.map(k=>card(byId.get(k))).join('')+'</div>':'')
}

function resetView(){camera={x:0,y:0,k:1}}
function move(){
 const node=el('zoom')
 if(!node)return
 const rect=node.ownerSVGElement.viewBox.baseVal
 node.setAttribute('transform','translate('+(camera.x+rect.width/2)+' '+(camera.y+rect.height/2)+') scale('+camera.k+') translate('+(-rect.width/2)+' '+(-rect.height/2)+')')
}
function draw(scroll=false){
 const tabs=[['map','map','מפת הרעיונות'],...(data.graph?[['model','tree','מודל']]:[]),...(data.flow?[['run','play','סימולציה']]:[]),['sources','book','מקורות']]
 el('tabs').innerHTML=tabs.map(([k,i,v])=>btn('mode',icon(i)+v,activeClass(mode===k),k)).join('')
 el('save').innerHTML=icon('export')+'ייצוא'
 const y=el('results')?.scrollTop||0
 main.innerHTML=mode==='map'?mapPage():mode==='model'?modelPage():mode==='run'?runPage():library()
 sidePanel.innerHTML=mode==='run'?runPanel():mode==='model'&&!detail?modelPanel():panel()
 sidePanel.scrollTop=0
 if(mode==='sources'){results();if(detail)el('results').scrollTop=y}
 move()
 if(scroll&&stack())sidePanel.scrollIntoView({block:'start'})
}
function clear(){topic=axis=level=phase=-1;detail=''}
function navigate(to){mode=to;detail='';resetView();search='';group='all';clear();window.scrollTo(0,0)}
let drag=null,suppress=false
document.addEventListener('click',e=>{
 const node=e.target.closest('[data-a]')
 if(!node)return
 if(suppress&&node.closest('.mapbox')){suppress=false;return}
 const {a,v}=node.dataset
 let scroll=false
 try{
 switch(a){
 case 'jump':return sidePanel.scrollIntoView({block:'start'})
 case 'mode':navigate(v);break
 case 'library':navigate('sources');break
 case 'overview':case 'node':case 'edge':pickedNode=a==='node'?v:'';pickedEdge=a==='edge'?+v:-1;detail='';scroll=a!=='overview';break
 case 'pseudo':return pop('פסאודו־קוד של הקשרים','<p>תיאור מבני. הקוד שניתן להריץ נמצא במודל Love.</p><pre>'+esc(data.graph.nodes.map(n=>n.id+' = '+n.title+' ['+n.status+']').join('\n')+'\n\n'+data.graph.edges.map(r=>r.from+' -> '+r.to+'   // '+r.label+'  '+r.refs.join(', ')).join('\n'))+'</pre>')
 case 'method':return method()
 case 'detail':detail=v;scroll=true;break
 case 'related':dialog.close();navigate('map');detail=v;scroll=true;break
 case 'back':detail='';if(stack())window.scrollTo(0,0);break
 case 'axis':axis=axis===+v?-1:+v;detail='';scroll=true;break
 case 'topic':topic=topic===+v?-1:+v;axis=level=-1;detail='';scroll=true;break
 case 'station':{const [t,s]=v.split('-').map(Number);if(t===topic&&axis===s){topic=axis=-1}else{topic=t;axis=s}detail='';scroll=true;break}
 case 'level':level=level===+v?-1:+v;detail='';scroll=true;break
 case 'clear':clear();break
 case 'close':return dialog.close()
 case 'zoom':camera.k=Math.max(.75,Math.min(3,camera.k*(+v>0?1.23:1/1.23)));return move()
 case 'fit':resetView();return move()
 case 'group':group=v;search='';detail='';break
 case 'context':mode='sources';group='raw';search='';draw();window.scrollTo(0,0);{const first=[...document.querySelectorAll('.raw')].find(x=>x.dataset.v===v);if(first)el('results').scrollTop=first.offsetTop-el('results').offsetTop-35}return
 case 'source':{
   const rows=claims.filter(x=>x.refs.includes(v)),r=source.get(v)
   sidePanel.innerHTML='<div class="pad"><div class="between"><h2>קטע '+esc(v)+'</h2>'+btn('back','חזרה','link')+'</div><blockquote>'+esc(r.text)+'</blockquote><p class="reason">'+esc(r.disposition||'רעיונות שנשענים על הקטע הזה')+'</p>'+rows.map(card).join('')+'</div>'
   sidePanel.scrollTop=0;if(stack())sidePanel.scrollIntoView();return
 }
 case 'save':return pop('שמירה מקומית','<p>הקובץ כולל את קטעי המקור, פרשנות, קשרים ומדדים. השמירה מקומית.</p><div class="chips">'+btn('json','ניתוח מלא · JSON','primary')+(data.flow?btn('love','מודל Love','pale')+btn('trace','הרצה · JSON','pale'):'')+'</div>')
 case 'json':dialog.close();return save('Architecture.json',data)
 case 'love':dialog.close();return save('Architecture.love',data.flow)
 case 'trace':dialog.close();return save('Trace.json',{version,scenario,log,report,probe,active:current})
 case 'code':return pop('Love Flow','<p>הקוד של המודל המוצג. בגרסת המוק, שלב הסיווג הסמנטי מקבל כקלט רעיון שכבר נותח.</p><pre>'+esc(report?.source||current?.source||data.flow)+'</pre>'+btn('love','שמירת מודל הבסיס','pale'))
 case 'tests':return pop('בדיקות המודל','<p>בדיקות הבסיס על מצב התחלתי נפרד לכל קלט.</p>'+data.tests.map((t,i)=>'<div class="log"><b>✓ '+esc(data.flow.split('\n')[t.line-1])+'</b><small>actual '+t.actual+' · line '+t.line+'</small></div>').join(''))
 case 'service':return openService(v)
 case 'batch':case 'send':case 'mock':case 'swap':case 'restart':case 'recover':action(a);scroll=true;break
 }
 draw(scroll)
 if(['station','level','topic','axis'].includes(a)){
   const part=el('matches');if(stack()&&part&&a!=='level')sidePanel.scrollIntoView({block:'start'});else if(!stack()&&part)sidePanel.scrollTop=Math.max(0,part.offsetTop-sidePanel.offsetHeight/2)
 }
 }catch(err){info(err.message)}
})
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('g.hit')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}if(e.key==='Escape'&&!dialog.open&&detail){detail='';draw()}})
document.addEventListener('input',e=>{if(e.target.id==='query'){search=e.target.value;results()}})
document.addEventListener('change',e=>{
 const {id,value}=e.target
 if(id==='phase'){phase=+value;axis=level=-1;draw()}
 if(id==='chosen')chosen=value
 if(id==='fault')fault=+value
 if(id==='entry'){entry=value;entered=plan.inputs.find(x=>x.name===entry).value;el('entered').value=entered}
 if(id==='entered')entered=Number(value)
})
main.addEventListener('pointerdown',e=>{
 suppress=false
 const svg=e.target.closest('.map')
 if(!svg||mobile()&&camera.k<=1)return
 drag={x:e.clientX,y:e.clientY,prev:{...camera},scale:svg.getScreenCTM().a,svg}
})
window.addEventListener('pointermove',e=>{
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)<5)return
 suppress=true
 camera.x=drag.prev.x+dx/drag.scale;camera.y=drag.prev.y+dy/drag.scale;move()
})
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{drag=null;setTimeout(()=>suppress=false,150)})
let width=innerWidth
addEventListener('resize',()=>{paint();if(width!==innerWidth){width=innerWidth;resetView();draw()}})
paint();draw()
