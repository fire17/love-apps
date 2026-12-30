const xoModule=moduleOf(labBinary)
let engineXO=null,book=memory,activeXO=null,draftXO=null,worldNo=4,xoTab='live',xoTime=0,gamePaused=false
function xoCall(name,value){
 const core=engineXO||(engineXO=boot(xoModule))
 const data=new TextEncoder().encode(JSON.stringify(value)),size=1048576
 if(data.length>65536)throw Error('The design exceeds 64 KiB.')
 const p=core.blood_alloc(data.length,16),q=core.blood_alloc(size,16)
 try{
  new Uint8Array(core.memory.buffer,p,data.length).set(data)
  let n=core[name](p,data.length,q,size)
  if(!n||n>size)throw Error('Love refused the design.')
  let r=JSON.parse(new TextDecoder().decode(new Uint8Array(core.memory.buffer,q,n)))
  if(r.error)throw Error(r.error)
  return r
 }catch(e){if(e instanceof WebAssembly.RuntimeError)engineXO=null;throw e}
 finally{if(engineXO===core){core.blood_free(p,data.length);core.blood_free(q,size)}}
}
function designCheck(d){
 if(!d||!Array.isArray(d.plan?.parts)||d.plan.parts.length>128||!Array.isArray(d.worlds)||d.worlds.length>64)throw Error('Check the plan and its Worlds.')
 return xoCall('love_suite',d)
}
function loadBook(b){
 if(!Array.isArray(b.revisions)||b.revisions.length<1||b.revisions.length>24)throw Error('Supply 1 to 24 revisions.')
 b.revisions.forEach(r=>designCheck(r.design))
 book=copy(b);activeXO=null;draftXO=null;worldNo=0
 enterXO()
}
function enterXO(){
 if(!document.body.classList.contains('xo')){gamePaused=paused;stop();paused=true}
 closePanel();document.body.classList.add('xo')
 if(!activeXO){activeXO=copy(book.revisions[0].design);draftXO=copy((book.revisions[1]||book.revisions[0]).design)}
 $('project').innerHTML=icon('grid',17)+'<b>'+esc(activeXO.plan.name)+'</b>'+icon('chevron',16)
 $('meter').onclick=()=>xoCode();$('files').onclick=xoCode
 $('notice').style.display='none'
 renderXO('live')
}
function exitXO(){
 if(!document.body.classList.contains('xo'))return
 document.body.classList.remove('xo');paused=gamePaused
 $('meter').onclick=performancePanel;$('files').onclick=filePanel
 $('flow').innerHTML=''
}
function readable(v){return v===''?'Empty':esc(v)}
function inspectWorld(d){
 let p=copy(d.plan),w=d.worlds[worldNo-1]
 if(worldNo&&!w)return null
 if(w){p.expected=w.expected;for(let f of w.facts)p.parts.find(v=>v.path===f.path).value=f.value}
 let report=xoCall('love_plan',p)
 const values=new Map()
 for(let n of p.parts){
  if(n.kind==='input'||n.kind==='mock')values.set(n.path,n.value)
  else if(n.path===p.output)values.set(n.path,report.result)
  else if(p.parts.length<=24)values.set(n.path,xoCall('love_plan',{...p,output:n.path}).result)
  else values.set(n.path,n.kind)
 }
 return {p,report,values}
}
function diagram(d,edit){
 const loaded=inspectWorld(d);if(!loaded)return '<div class="xoPane">Missing World in draft</div>';const {p,report,values}=loaded
 const pos=new Map(),parts=new Map(p.parts.map(n=>[n.path,n])),level=new Map(),rows=[]
 function rank(n){
  if(!level.has(n.path))level.set(n.path,n.inputs.length?Math.max(...n.inputs.map(k=>rank(parts.get(k))))+1:0)
  return level.get(n.path)
 }
 for(let n of p.parts)(rows[rank(n)]??=[]).push(n)
 const height=Math.max(...rows.map(r=>r.length))*118,width=rows.length*204-20
 rows.forEach((r,i)=>r.forEach((n,j)=>pos.set(n.path,[10+i*204,14+height/2-r.length*59+j*118])))
 let html='<div class="xoScroll"><div style="position:relative;flex:none;width:'+width+'px;height:'+height+'px"><svg width="'+width+'" height="'+height+'" style="position:absolute">'
 for(let n of p.parts)for(let k of n.inputs){
  const [x,y]=pos.get(k),[tx,ty]=pos.get(n.path)
  const m=(x+tx+164)/2
  const ay=y+44,by=ty+44+12*(n.inputs.indexOf(k)-(n.inputs.length-1)/2)
  const lane=ay>=by?height-8:8
  const path='M'+(x+164)+' '+ay+(tx-x>205?' H'+(x+183)+' V'+lane+' H'+(tx-18)+' V'+by+' H'+tx:' C'+m+' '+ay+' '+m+' '+by+' '+tx+' '+by)
  const diff=edit&&!activeXO.plan.parts.find(x=>x.path===n.path)?.inputs.includes(k)
  html+='<path fill="none" d="'+path+'" stroke="#fffdf5" stroke-width="10"/><path fill="none" d="'+path+'" stroke="'+(diff?'#e95828':'#24836c')+'" stroke-width="4"/>'
 }
 html+='</svg>'
 p.parts.forEach((n,i)=>{
  const [x,y]=pos.get(n.path)
  html+='<button data-x="'+i+'" data-design="'+(edit?'draft':'active')+'" class="xnode '+(n.path===p.output?'out':'')+'" style="left:'+x+'px;top:'+y+'px"><small>'+esc(n.kind)+'</small><strong>'+esc(n.path)+'</strong><span>'+readable(values.get(n.path))+'</span></button>'
 })
 return '<div class="xoPane"><div class="spaced"><h3>'+(edit?'Simulation':'Live design')+'</h3><span class="chip '+(report.passes?'':'orange')+'">'+(report.passes?'Matches':'Mismatch')+'</span></div>'+html+'</div></div><div class="spaced xoResult"><span>Output <b>'+readable(report.result)+'</b></span><span>Expected <b>'+readable(p.expected)+'</b></span><small>'+report.computed+' computed</small></div></div>'
}
function sameTests(a,b){
 const facts=items=>items.map(n=>[n.path,n.value])
 const cases=x=>[x.plan.name,x.vision,x.plan.expected,x.plan.output,facts(x.plan.parts.filter(n=>n.kind==='input')),x.worlds.map(w=>[w.name,w.expected,facts(w.facts)])]
 return JSON.stringify(cases(a))===JSON.stringify(cases(b))
}
function renderXO(tab){
 xoTab=tab
 for(let s of ['live','compare','vision']){$('tab'+s).className=tab===s?'selected':'';$('tab'+s).setAttribute('aria-pressed',s===tab)}
 const t=performance.now(),a=designCheck(activeXO),b=designCheck(draftXO),matching=sameTests(activeXO,draftXO)
 const bindings=d=>JSON.stringify(d.plan.parts.map(n=>[n.path,n.kind,n.value,n.inputs]))
 const may=b.ready&&matching&&bindings(activeXO)!==bindings(draftXO)
 let html='<div class="row"><h2 class="spacer">'+esc(activeXO.plan.name)+'</h2><select id="case">'+options(indexed(a.cases.map(v=>v.name)),worldNo)+'</select>'+button('xoSource','Source','code','soft')+'</div><p>'+esc(activeXO.vision)+'</p>'
 if(tab==='vision'){
  html+='<div class="board"><h2>Acceptance tests</h2><p>Select any World to compare the two implementations on its inputs.</p><table><tr><th>World</th><th>Expected</th><th>Live</th><th>Draft</th></tr>'+a.cases.map((o,j)=>'<tr><td><button data-world="'+j+'">'+esc(o.name)+'</button></td><td>'+readable(j?activeXO.worlds[j-1].expected:activeXO.plan.expected)+'</td>'+[o,b.cases[j]].map(v=>'<td class="'+(v?.passes?'ok':'no')+'">'+(v?readable(v.result):'Missing')+'</td>').join('')+'</tr>').join('')+'</table></div>'
 }else html+='<div class="xoTwins '+(tab==='compare'?'pair':'')+'">'+diagram(activeXO,false)+(tab==='compare'?diagram(draftXO,true):'')+'</div>'
 const passed=r=>r.cases.filter(c=>c.passes).length+' / '+r.cases.length
 html+='<div class="xoTools row"><strong>Live '+passed(a)+' · Draft '+passed(b)+'</strong><span class="spacer">'+(!matching?'Different tests or input contracts':b.mocks.length?'Mock connected':!b.ready?'Resolve failing Worlds':may?'Ready for review':'Same design')+'</span>'+button('xadd','Module','plus','soft')+button('xreset','Copy live','undo','soft')+button('xinstall','Use live','arrow','black')+'</div>'
 $('flow').innerHTML=html
 $('xinstall').disabled=!may
 $('xinstall').onclick=()=>{
  if(!may||!sameTests(activeXO,draftXO)||!designCheck(draftXO).ready)return
  activeXO=copy(draftXO);renderXO('live');note('Installed the tested graph. Same World selected.')
 }
 $('xreset').onclick=()=>{draftXO=copy(activeXO);renderXO('compare')}
 $('xadd').onclick=()=>editXO(-1);$('xoSource').onclick=xoCode
 $('case').onchange=e=>{worldNo=Number(e.target.value);renderXO(tab)}
 for(let el of $('flow').querySelectorAll('[data-world]'))el.onclick=()=>{worldNo=Number(el.dataset.world);renderXO('compare')}
 for(let el of $('flow').querySelectorAll('[data-x]'))el.onclick=()=>{
  const n=Number(el.dataset.x),livePart=activeXO.plan.parts[n]
  if(el.dataset.design==='active'){
   const idx=draftXO.plan.parts.findIndex(x=>x.path===livePart.path)
   if(idx<0){note('This path is absent from the draft. Copy live to start again.');return}
   editXO(idx)
  }else editXO(n)
 }
 xoTime=performance.now()-t;$('meter').innerHTML=icon('code')+'XO'
}
function editXO(i){
 let d=copy(draftXO),n=d.plan.parts[i]||{path:'',kind:'first',inputs:[],value:''}
 openPanel('Draft module','<p>Connect existing paths in order. The changes run in the simulation.</p><label>XO path<input id="xpath" value="'+esc(n.path)+'" maxlength="100"></label><label>Operation<select id="xkind">'+options(['input','mock','first','last','visible','same','choose','present','all','any'].map(s=>[s,s]),n.kind)+'</select></label><div id="inlets"><h3>Connections</h3><div id="wires"></div>'+button('connect','Connect input','plus','soft')+'</div><label id="fixed">Value<input id="xvalue" value="'+esc(n.value)+'"></label><p id="xerror" role="alert"></p><div class="row">'+button('xrun','Simulate','play','black')+(i>=0?button('xremove','Remove','','soft'):'')+'</div>')
 let inputs=n.inputs.slice(),others=d.plan.parts.filter(x=>x!==n).map(m=>[m.path,m.path])
 function wires(){
  const fixed=['mock','input'].includes($('xkind').value)
  $('fixed').hidden=!fixed;$('inlets').hidden=fixed
  $('wires').innerHTML=inputs.map((k,j)=>'<div class="row" style="margin:10px 0;flex-wrap:nowrap"><select id="w'+j+'">'+options(others,k)+'</select>'+button('rm'+j,'Remove','minus')+'</div>').join('')
  inputs.forEach((k,j)=>{$('w'+j).onchange=e=>inputs[j]=e.target.value;$('rm'+j).onclick=()=>{inputs.splice(j,1);wires()}})
  $('connect').disabled=inputs.length>=16||!others.length
 }
 $('xkind').onchange=wires;$('connect').onclick=()=>{inputs.push(others[0][0]);wires()};wires()
 function apply(remove){
  const items=copy(d),fixed=$('inlets').hidden
  if(remove)items.plan.parts.splice(i,1)
  else items.plan.parts[i<0?items.plan.parts.length:i]={path:$('xpath').value.trim(),kind:$('xkind').value,inputs:fixed?[]:inputs,value:fixed?$('xvalue').value:''}
  try{designCheck(items);draftXO=items;closePanel();renderXO('compare')}catch(e){$('xerror').textContent=e.message}
 }
 $('xrun').onclick=()=>apply(false);if($('xremove'))$('xremove').onclick=()=>apply(true)
}
function xoCode(){
 const out={format:'love.workshop/1',title:activeXO.plan.name,revisions:[{title:'Live',note:'Current design',design:activeXO},{title:'Candidate',note:'Simulation',design:draftXO}]}
 openPanel('XO project','<p>Edit the draft, or import a Workshop project from a file. Each simulation builds a local graph. The current result took '+xoTime.toFixed(1)+' ms including layout preparation.</p><div class="row">'+button('xout','Export both','download','soft')+button('xin','Import file','folder','soft')+'</div><label>Draft source<textarea rows="18" spellcheck="false" id="xtext">'+esc(JSON.stringify(draftXO,null,2))+'</textarea></label><p id="xerror"></p>'+button('xtry','Test draft','play','big black'))
 $('xout').onclick=()=>saveJSON('architecture.love.json',out);$('xin').onclick=()=>$('upload').click()
 $('xtry').onclick=()=>{try{const d=JSON.parse($('xtext').value);designCheck(d);draftXO=d;closePanel();renderXO('compare')}catch(e){$('xerror').textContent=e.message}}
}
