const $=id=>document.getElementById(id)
const make=(tag,cls,str)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==undefined)e.textContent=str;return e}
const label=(t,id)=>{let v=make('label','',t);v.htmlFor=id;return v}
const button=(str,cb,cls='small')=>{let b=make('button',cls,str);b.type='button';b.onclick=()=>safe(cb);return b}
const val=s=>s===''?'∅ Empty':s
const needs=(ok,msg)=>{if(!ok)throw Error(msg)}
const option=(name,v)=>new Option(name,v)
const kinds={input:'Input',mock:'Mock',first:'First nonempty',last:'Last nonempty',visible:'Visible if allowed',same:'Equal values',present:'Has a value',choose:'Choose by condition',all:'All true',any:'Any true'}
const rules={input:'A fact that a World can change.',mock:'An unfinished producer. Mocks keep a design out of release.',first:'Take the first nonempty value in order.',last:'Take the last nonempty value in order.',visible:'Show the second value when the first is “allow”. Otherwise return empty.',same:'Compare two strings. Return “true” when equal, otherwise “false”.',present:'Return “true” when the value is nonempty.',choose:'Choose the second input if the first equals “true”. Otherwise choose the third.',all:'Return “true” only when every input equals “true”.',any:'Return “true” if at least one input equals “true”.'}
const counts={input:0,mock:0,visible:2,same:2,present:1,choose:3}
const source=k=>k==='input'||k==='mock'
const lenses=['Flow','Outcome','Ability','Pseudocode','Calls','Code','Host','User I/O']
const locations=['Staging','Beta','Production']
let book,rev=0,chosen,focus=0,lens=0,which=0,revision,d,report,activePlan,observation
let saved=[],envs={},timer,action,latest
const key='love-workshop-projects-1'
const ping=m=>{clearTimeout(timer);$('toast').textContent=m;timer=setTimeout(()=>$('toast').textContent='',3600)}
function error(m){if($('dialog').open)$('dialogError').textContent=m;else{$('error').textContent=m;if(m)$('error').scrollIntoView({block:'nearest'})}}
function safe(f){try{error('');f()}catch(e){error(e.message)}}
function tabs(id,names,pick,select){
 $(id).replaceChildren(...names.map((s,i)=>{let b=button(s,()=>select(i),'plain');b.setAttribute('aria-pressed',i===pick);return b}))
}
function download(name,data,type='application/json'){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a')
 a.href=url;a.download=name;a.click();ping("Requested download · "+name);setTimeout(()=>URL.revokeObjectURL(url),10000)
}
function tabName(r){return r.plan.name.trim().replace(/[^A-Za-z0-9_.-]/g,'-').slice(0,65)||'Design'}
const timelineReports=new WeakMap()
function stepReport(x){if(!timelineReports.has(x))timelineReports.set(x,suite(x));return timelineReports.get(x)}
function validBook(x){
 needs(x?.format==='love.workshop/1'&&typeof x.title==='string'&&Array.isArray(x.revisions)&&x.revisions.length>0&&x.revisions.length<=100,'Open a Love Workshop file with up to 100 revisions.')
 for(const item of x.revisions){
    needs(typeof item.title==='string'&&typeof item.note==='string','Each revision needs a title and a note.')
    stepReport(item.design)
 }
 return x
}
function memory(){
 try{
   const rows=JSON.parse(localStorage.getItem(key)||'[]')
   if(Array.isArray(rows))saved=rows.filter(x=>x?.format==='love.workshop/1'&&Array.isArray(x.revisions))
 }catch{}
}
function persist(){
 let i=saved.findIndex(b=>b.id===book.id)
 if(i<0)saved.push(book);else saved[i]=book
 try{localStorage.setItem(key,text(saved));$('saveState').textContent='Saved in this browser. Use Save file to keep a portable copy.'}
 catch{$('saveState').textContent='This session is in memory. Save the file before closing.'}
}
function catalog(){
 let entries=[...gallery,...saved]
 $('library').replaceChildren(...entries.map((x,i)=>option((i<gallery.length?'Example · ':'My design · ')+x.title,i)))
 $('library').value=which
}
function load(index){
 let target=copy([...gallery,...saved][index]);validBook(target)
 book=target;which=index;catalog()
 $('saveState').textContent=index<gallery.length?'Select a step to replay it. Editing an example automatically creates your own copy.':'Edits add revisions. Save a copy to keep it outside this browser.'
 focus=0;chosen=null;lens=0;rev=book.revisions.length-1;refresh()
}
function forkRecord(b,title){
 b.title=title;b.id=crypto.randomUUID();book=b;which=gallery.length+saved.length
 persist();catalog()
}
function branch(labelText){
 const parent=which
 const b=copy(book);b.revisions=b.revisions.slice(0,rev+1)
 forkRecord(b,labelText||b.title+' · copy')
 for(let j=0;j<locations.length;j++)if(envs[parent+'-'+j])envs[which+'-'+j]=copy(envs[parent+'-'+j])
}
function commit(next,title,note,index=focus,path=chosen){
 const r=suite(next)
 needs(book.revisions.length<100||rev<99,'Save and fork an earlier revision to continue. This file has 100 revisions.')
 if(which<gallery.length||rev!==book.revisions.length-1)branch(next.plan.name+' · branch')
 book.revisions.push({title,note,design:next})
 rev=book.revisions.length-1;chosen=path;focus=index
 persist();catalog();refresh()
 ping('Revision '+(rev+1)+' saved · '+r.cases.filter(c=>c.passes).length+'/'+r.cases.length+' checks pass')
}
function refresh(){
 revision=book.revisions[rev];d=revision.design;report=suite(d)
 if(!d.plan.parts.some(p=>p.path===chosen))chosen=d.plan.parts.find(p=>p.kind==='mock')?.path||d.plan.output
 if(focus>=report.cases.length)focus=0
 activePlan=snapshot(d,focus)
 observation=run('love_plan',activePlan)
 needs(observation.result===report.cases[focus].result,'The batch result differs from an isolated run. This rehearsal cannot be trusted.')
 $('name').textContent=d.plan.name;$('vision').textContent=d.vision
 $('position').textContent=(rev+1)+' / '+book.revisions.length
 $('note').textContent=revision.note
 $('prev').disabled=rev===0;$('next').disabled=rev===book.revisions.length-1
 const oldTop=$('steps').scrollTop,oldLeft=$('steps').scrollLeft
 $('steps').replaceChildren(...book.revisions.map((item,i)=>{
   const b=button('',()=>select(i),'step')
   const body=make('span','',item.title)
   const result=stepReport(item.design),n=result.cases.filter(c=>!c.passes).length
   body.append(make('small','muted',n?n+' failed':result.mocks.length?'Pass · mock present':'All pass'))
   b.append(make('span','n',String(i+1).padStart(2,'0')),body)
   b.setAttribute('aria-pressed',rev===i);return b
 }))
 $('steps').scrollTop=oldTop;$('steps').scrollLeft=oldLeft
 $('cases').replaceChildren(...report.cases.map((c,i)=>{
   const b=button('',()=>{focus=i;refresh()},'case')
   b.setAttribute('aria-pressed',i===focus);b.append(make('span','',c.name),make('span','',val(snapshot(d,i).expected)),make('span','',val(c.result)),make('span',c.passes?'badge':'badge bad',c.passes?'Pass':'Fail'));return b
 }))
 const item=report.cases[focus]
 $('score').textContent=report.cases.filter(c=>c.passes).length+' / '+report.cases.length
 $('actual').textContent=val(item.result);$('worldKey').textContent=item.name+' · '+d.plan.output
 $('verdict').textContent=item.passes?'Pass':'Mismatch';$('verdict').className=item.passes?'badge':'badge bad'
 $('counter').textContent=item.computed+' recomputed'
 const info=$('explain')
 info.replaceChildren(make('h3','',focus===0?'Base inputs':item.name+' · changes from Base'))
 const changes=focus?d.worlds[focus-1].facts:d.plan.parts.filter(p=>p.kind==='input')
 const buttons=make('div','row separate')
 changes.forEach(f=>buttons.append(button(f.path+' = '+val(f.value),()=>pick(f.path))))
 if(!changes.length)buttons.append(make('p','help','This World uses all Base values.'))
 info.append(buttons,make('p','help','The count measures formulas evaluated since the preceding World. Every World starts from Base inputs.'))
 draw();inspector();showRelease()
}
function select(i){rev=i;focus=0;refresh()}
function pick(name){chosen=name;draw();inspector();if(innerWidth<780)$('editor').scrollIntoView({block:'center'})}
function draw(){
 tabs('lenses',lenses,lens,i=>{lens=i;draw()})
 $('map').hidden=lens!==0;$('lens').hidden=lens===0
 if(lens!==0){detail();return}
 const host=$('map'),by=new Map(activePlan.parts.map(p=>[p.path,p])),depths=new Map(),cols=[]
 function rank(p){if(!depths.has(p.path))depths.set(p.path,p.inputs.length?1+Math.max(...p.inputs.map(k=>rank(by.get(k)))):0);return depths.get(p.path)}
 for(let p of activePlan.parts){(cols[rank(p)]??=[]).push(p)}
 const width=Math.max(host.clientWidth,cols.length*188+6),height=Math.max(305,Math.max(...cols.map(c=>c.length))*99+27)
 const w=153,delta=(width-197)/Math.max(cols.length-1,1)
 const body=make('div','layout');body.style.width=width+'px';body.style.height=height+'px'
 const coords=new Map(),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('width',width);svg.setAttribute('height',height);svg.setAttribute('aria-hidden','true');body.append(svg)
 cols.forEach((col,i)=>col.forEach((p,j)=>{
   let x=cols.length===1?(width-w)/2:22+delta*i,y=height/2+(j-(col.length-1)/2)*99
   coords.set(p.path,{x,y})
   let buttonNode=button('',()=>pick(p.path),'box'+(p.path===activePlan.output?' output':'')+(p.kind==='mock'?' mock':'')+(p.path===chosen?' selected':''))
   buttonNode.style.left=x+'px';buttonNode.style.top=y-38+'px'
   buttonNode.setAttribute('aria-label','Edit '+p.path);buttonNode.title=p.path
   buttonNode.append(make('b','',p.path),make('small','',source(p.kind)?p.kind+' · '+val(p.value):kinds[p.kind]+' · '+p.inputs.length))
   body.append(buttonNode)
 }))
 for(let p of activePlan.parts){
   const to=coords.get(p.path)
   p.inputs.forEach((k,idx)=>{
     let from=coords.get(k),x=from.x+w,y=from.y,dy=to.y+Math.max(-24,Math.min(24,(idx-(p.inputs.length-1)/2)*10)),end=to.x-4,m=(x+end)/2
     let cmd='M'+x+','+y+' C'+m+','+y+' '+m+','+dy+' '+end+','+dy
     if(rank(p)-rank(by.get(k))>1)cmd='M'+x+','+y+' H'+(x+12)+' V'+(height-10-(idx%4)*2)+' H'+(end-12)+' V'+dy+' H'+end
     let line=document.createElementNS(ns,'path');line.setAttribute('fill','none');line.setAttribute('d',cmd+' m-5,-3 l5,3 -5,3')
     let active=k===chosen||p.path===chosen;line.setAttribute('stroke',active?'#b91d51':'#b5aaaf');line.setAttribute('stroke-width',active?'1.9':'1.3');svg.append(line)
   })
 }
 const left=host.scrollLeft,top=host.scrollTop;host.replaceChildren(body);host.scrollLeft=left;host.scrollTop=top
}
function detail(){
 const el=$('lens');el.replaceChildren()
 const p=activePlan.parts.find(k=>k.path===chosen),selected=report.cases[focus]
 const heading=t=>el.append(make('h2','',t)),para=t=>el.append(make('p','',t)),code=t=>el.append(make('pre','lines',t))
 if(lens===1){heading(d.vision);para(selected.name+' expects “'+val(activePlan.expected)+'” at '+d.plan.output+'.');para('Observed “'+val(selected.result)+'”.');el.append(button('Edit vision and outcome',editVision))}
 if(lens===2){heading(chosen);para(rules[p.kind]);para('Consumed by '+(activePlan.parts.filter(x=>x.inputs.includes(chosen)).map(x=>x.path).join(', ')||'no other paths')+'.');para('Unfinished producers · '+(report.mocks.join(', ')||'none'))}
 if(lens===3){heading('Rules in the selected World');code(activePlan.parts.map(p=>p.path+' ← '+(source(p.kind)?p.kind+' '+text(p.value):p.kind+'('+p.inputs.join(', ')+')')).join('\n')+'\n\nobserve '+activePlan.output+'\nexpect '+text(activePlan.expected))}
 if(lens===4){heading('Isolated evaluation · '+observation.computed+' formulas');para('Select a formula to see its binding. These are dependency edges and evaluation flags.');for(const a of observation.graph.filter(x=>x.formula)){let b=button(a.path+'  ←  '+a.inputs.join(', '),()=>pick(a.path));let row=make('div','row separate');row.append(b,make('span',a.evaluated?'badge':'badge flag',a.evaluated?'Ran':'Idle'));el.append(row)}}
 if(lens===5){const src=sourceView[p.kind];heading(p.path+' · '+kinds[p.kind]);para(src.file+' · '+src.line);code(src.code);para('This is the rule compiled into this module. Change its binding in the inspector.')}
 if(lens===6){heading('Love · WebAssembly');para('The local module rebuilt the graph once for the suite and ran a separate copy to verify the selected World.');para('Current WebAssembly memory · '+api.memory.buffer.byteLength/65536+' pages of 64 KiB, including reserved space.');code('SHA-256\n'+hash);para('No network imports. Rehearsals use synthetic data.')}
 if(lens===7){heading(selected.name+' → '+val(selected.result));para('This is the value returned to the caller. The input values below belong to this World.');for(const a of activePlan.parts.filter(x=>x.kind==='input'))el.append(button(a.path+' = '+val(a.value),()=>pick(a.path)));para('Press Edit selected under Worlds to change this scenario.')}
}
function field(parent,title,id,value='',type='input',list=[]){
 let el=make(type);el.id=id
 if(type==='select')for(let [k,v] of list)el.add(option(v,k))
 el.value=value
 if(type!=='select'){el.autocomplete='off';el.maxLength=4096}
 parent.append(label(title,id),el);return el
}
function modal(title,apply,remove=null){
 let parent=$('fields');parent.replaceChildren();$('dialogTitle').textContent=title;$('dialogError').textContent=''
 action=apply;$('remove').hidden=!remove
 $('remove').onclick=()=>safe(()=>{remove();$('dialog').close()})
 $('dialog').showModal();return parent
}
$('form').onsubmit=e=>{e.preventDefault();safe(()=>{action();$('dialog').close()})}
$('close').onclick=()=>$('dialog').close()
function pathFields(el,item,isNew){
 const prefix=isNew?"add-":""
 const original=item.path
 const nm=field(el,'Path name',prefix+'pathName',original)
 const kind=field(el,'Binding',prefix+'kind',item.kind,'select',Object.entries(kinds))
 const help=make('p','help');el.append(help)
 const opts=make('div');el.append(opts)
 const refs=d.plan.parts.map(p=>p.path).filter(key=>isNew||key!==original)
 let args=[...item.inputs],scalar=item.value,editors=[]
 function configure(){
   opts.replaceChildren();editors=[];const k=kind.value
   help.textContent=rules[k]
   if(source(k)){
     const v=field(opts,'Base value',prefix+'baseValue',scalar)
     v.oninput=()=>scalar=v.value
     return
   }
   let fixed=counts[k]
   if(!fixed&&!args.length)args.push(refs[0]||'')
   if(fixed){
      args=args.slice(0,fixed)
      while(args.length<fixed)args.push(refs[args.length]||refs[0]||'')
   }
   args.forEach((key,j)=>{
     let line=make('div',prefix+'edge')
     let tag=k==='choose'?['Condition','If true','If false'][j]:k==='visible'?['Permission','Value'][j]:'Input '+(j+1)
     let target=make('select');target.id=prefix+'edge'+j
     target.append(option('Select path',''),...refs.map(x=>option(x,x)))
     target.value=refs.includes(key)?key:''
     target.onchange=()=>args[j]=target.value
     editors.push(target);line.append(target)
     if(!fixed&&args.length>1)line.append(button('Remove',()=>{args.splice(j,1);configure()}))
     opts.append(label(tag,target.id),line)
   })
   if(!fixed&&args.length<16)opts.append(button('＋ Connect input',()=>{args.push('');configure()},'small spaced'))
 }
 kind.onchange=configure;configure()
 const out=make('label','check');out.append(make('input'),document.createTextNode(' Use as observed output'));out.firstChild.type='checkbox';out.firstChild.id=prefix+'isOutput';out.firstChild.checked=original===d.plan.output;out.firstChild.disabled=out.firstChild.checked;el.append(out)
 if(!isNew&&focus&&item.kind==='input'){
   const fact=activePlan.parts.find(p=>p.path===original)
   el.append(make('p','help','Selected World value · '+val(fact.value)+'. This form changes Base. Use Edit selected for a World override.'))
 }
 const note=field(el,'Reason for this change',prefix+'reason','','textarea');note.placeholder='Optional note for the build history'
 return ()=>{
   let target=nm.value.trim(),k=kind.value
   needs(target&&target.split('.').every(a=>a.trim()===a&&a.length),'Use a path with nonempty parts, such as cart.total.')
   needs(!d.plan.parts.some(p=>p.path===target&&(isNew||p.path!==original)),'This path already exists.')
   const args=editors.map(x=>x.value)
   needs(args.every(Boolean),'Select a path for every connection.')
   const next=copy(d),part={path:target,kind:k,inputs:source(k)?[]:args,value:source(k)?scalar:''}
   if(isNew)next.plan.parts.push(part)
   else{
     next.plan.parts[next.plan.parts.findIndex(p=>p.path===original)]=part
     for(const p of next.plan.parts)p.inputs=p.inputs.map(x=>x===original?target:x)
     for(const w of next.worlds)for(const f of w.facts)if(f.path===original)f.path=target
   }
   if(out.firstChild.checked)next.plan.output=target
   let title=(isNew?'Add ':target===original?'Change ':'Rename ')+target
   commit(next,title,note.value.trim()||kinds[k]+' · '+(source(k)?val(scalar):args.join(' → ')),focus,target)
 }
}
function inspector(){
 const panel=$('editor');panel.replaceChildren()
 const item=d.plan.parts.find(p=>p.path===chosen)
 panel.append(make('h2','',item.path));panel.firstChild.id='selectedTitle'
 const submit=pathFields(panel,item,false),buttons=make('div','row spaced')
 buttons.append(button('Run changes',submit,'action'),button('Delete',()=>{
   needs(d.plan.parts.length>1,'Keep at least one path.')
   needs(d.plan.output!==chosen,'Choose another output before deleting this path.')
   needs(!d.plan.parts.some(p=>p.inputs.includes(chosen)),'Disconnect consumers first. The current design was preserved.')
   needs(!d.worlds.some(w=>w.facts.some(f=>f.path===chosen)),'Remove World overrides first.')
   const next=copy(d);next.plan.parts=next.plan.parts.filter(p=>p.path!==chosen)
   commit(next,'Remove '+chosen,'Removed an unused source.',focus,d.plan.output)
 },'plain danger'))
 panel.append(buttons,make('p','help','Changing a name also updates its wires and World overrides. The current revision survives a rejected edit.'))
}
function addPath(){
 let save
 const el=modal('Add a path',()=>save())
 save=pathFields(el,{path:'',kind:'input',value:'',inputs:[]},true)
 $('add-pathName').focus()
}
function newPlan(){
 const el=modal('Start an architecture',()=>{
   let title=$('title').value.trim(),goal=$('goal').value.trim()
   const first=$('initial').value
   let design={vision:goal,plan:{name:title,parts:[{path:'input.value',kind:'input',inputs:[],value:first}],output:'input.value',expected:first},worlds:[{name:'Empty input',facts:[{path:'input.value',value:''}],expected:''}]}
   suite(design);forkRecord({format:'love.workshop/1',title,revisions:[{title:'First intention',note:'One editable value and a first test. Connect another path to add behavior.',design}]},title)
   select(0);ping('Design created')
 })
 field(el,'Name','title').placeholder='What are you building?'
 field(el,'Vision','goal','','textarea').placeholder='What should always be true for the user?'
 field(el,'First input and expected output','initial')
 el.append(make('p','help','Start with one editable input and an empty-input test. Add new paths, connect them and mark one as your observed output.'))
 $('title').focus()
}
function editVision(){
 const el=modal('Edit vision and outcome',()=>{
  const next=copy(d)
  next.vision=$('goal').value;next.plan.name=$('title').value;next.plan.output=$('out').value;next.plan.expected=$('expect').value
  commit(next,'Revise the outcome',next.vision,0,next.plan.output)
  if(which>=gallery.length){book.title=next.plan.name;persist();catalog()}
 })
 field(el,'Title','title',d.plan.name);field(el,'Vision','goal',d.vision,'textarea')
 field(el,'Observed path','out',d.plan.output,'select',d.plan.parts.map(p=>[p.path,p.path]))
 field(el,'Base expectation','expect',d.plan.expected)
 el.append(make('p','help','Changing the output keeps every named World and its existing expectation.'))
}
function worldDialog(create){
 const base=!focus&&!create,w=create?{name:'',facts:[],expected:activePlan.expected}:base?{name:'Base',facts:[],expected:d.plan.expected}:d.worlds[focus-1]
 let edits=[]
 const parent=modal(create?'New World':base?'Base values':'Edit World',()=>{
    const next=copy(d)
    if(base){
      next.plan.expected=$('want').value
      for(const e of edits)next.plan.parts.find(p=>p.path===e.path).value=e.input.value
      commit(next,'Revise Base','Updated the default state and its expected result.',0)
    }else{
      const changes=edits.filter(e=>e.use.checked).map(e=>({path:e.path,value:e.input.value}))
      const world={name:$('worldName').value.trim(),expected:$('want').value,facts:changes}
      if(create)next.worlds.push(world);else next.worlds[focus-1]=world
      commit(next,(create?'Add World · ':'Edit World · ')+world.name,'Expect '+val(world.expected)+' after '+changes.length+' overridden inputs.',create?next.worlds.length:focus)
    }
 },create||base?null:()=>{
   const next=copy(d);next.worlds.splice(focus-1,1)
   commit(next,'Remove World · '+w.name,'Removed this test from the draft.',0)
 })
 if(!base)field(parent,'World name','worldName',w.name)
 field(parent,'Expected '+d.plan.output,'want',w.expected)
 parent.append(make('p','help',base?'These values apply whenever a World has no override.':'Check an input to override Base. Checked empty strings deliberately clear a value.'))
 for(const p of d.plan.parts.filter(p=>p.kind==='input')){
   let line=make('div','row check'),use=make('input')
   const existing=w.facts.find(f=>f.path===p.path)
   let input=make('input');input.id='worldField'+edits.length;input.value=existing?existing.value:p.value
   use.type='checkbox';use.checked=!!existing||base;use.setAttribute('aria-label','Override '+p.path)
   input.disabled=!use.checked;use.onchange=()=>{input.disabled=!use.checked}
   if(!base)line.append(use)
   line.append(input);parent.append(label(p.path,input.id),line);edits.push({input,use,path:p.path})
 }
}
function destination(){
 const id=which+'-'+latest
 return envs[id]??={generation:0,active:null,previous:null,pending:null,pinned:false,log:[],tape:[],live:[],answer:'',revision:0}
}
function showRelease(){
 tabs('destinations',locations,latest,i=>{latest=i;showRelease()})
 const env=destination()
 $('generation').textContent='Generation '+env.generation
 $('pin').checked=env.pinned
 $('pin').disabled=!env.active&&!env.pending
 $('serving').textContent=env.active?'Serving revision '+(env.active.rev+1):'No active revision'
 $('serving').className=env.active?'badge':'badge flag'
 $('inspectLive').disabled=!env.active
 $('traceSave').disabled=!env.tape.length
 $('observe').textContent=env.active?env.active.design.plan.output+' → '+val(env.answer)+' · data revision '+env.revision:''
 const shown=env.pending
 $('stageInfo').textContent=(shown?'Staged revision '+(shown.rev+1)+(shown.reviewed?' · local review recorded. ':' · awaiting review. '):'No staged revision. ')+(report.ready?'Selected design passes its own Worlds and contains no mocks.':report.mocks.length?'Unresolved mocks · '+report.mocks.join(', '):'Resolve failing expectations to stage this design.')
 $('trace').replaceChildren(...env.log.slice(-16).reverse().map(s=>make('div','trail',s)))
}
function sendStation(env,op,arg='',ticket=0){
 const command={op,arg:typeof arg==='string'?arg:text(arg),env:locations[latest],ticket}
 const tape=[...env.tape,command]
 const follow=op==='promote'||op==='rollback'
 const trial=follow?[...tape,{op:'read',env:command.env,ticket:0,arg:''}]:tape
 const rs=run('love_stations',trial)
 needs(rs.length===trial.length,'Incomplete replay. The current reader was preserved.')
 const r=rs[tape.length-1]
 needs(r.ok,r.answer==='failed contract'?'Check the original Worlds, current contract, mocks and input names.':r.answer==='failed activation'||r.answer==='failed rollback'?'The candidate disagrees with the active facts or contract. The original reader remains active.':r.answer)
 if(follow){needs(rs.at(-1).ok,'Could not read the new output.');env.answer=rs.at(-1).answer}
 if(op==='put')env.answer=r.answer
 env.tape=tape;env.generation=r.generation;env.revision=r.revision
 return r
}
function release(op){
 const env=destination()
 const log=msg=>{env.log.push(msg);showRelease();ping(msg)}
 try{
  if(op==='stage'){
   const r=sendStation(env,'stage',d)
   env.pending={design:copy(d),rev,reviewed:false,ticket:r.ticket}
   log('Staged revision '+(rev+1)+' · ticket '+r.ticket);return
  }
  if(op==='pin'){
   const on=$('pin').checked;sendStation(env,on?'pin':'unpin')
   env.pinned=on;log(on?'Destination pinned':'Pin removed');return
  }
  if(op==='rollback'){
   needs(env.previous,'No earlier reader in this destination.')
   sendStation(env,op,'',env.generation)
   env.active=env.previous;env.previous=null;env.pending=null
   log('Restored the previous reader with the current data.');return
  }
  const q=env.pending
  needs(q,'Stage a revision first.')
  needs(q.rev===rev&&text(q.design)===text(d),'The selected revision changed. Stage or select the reviewed design.')
  if(op==='review'){
   sendStation(env,op,'local reviewer',q.ticket)
   q.reviewed=true;log('Local review recorded for revision '+(q.rev+1));return
  }
  sendStation(env,op,'',q.ticket)
  if(!env.active)env.live=q.design.plan.parts.filter(x=>x.kind==='input').map(({path,value})=>({path,value}))
  env.previous=env.active;env.active=q;env.pending=null
  log('Activated revision '+(rev+1)+' in '+locations[latest])
 }catch(e){log('Refused · '+e.message)}
}
function inspectLive(){
 let e=destination(),controls=[]
 const node=modal('Live inputs · '+locations[latest],()=>{
   if(!controls.length)return
   const facts=controls.map(({path,el})=>({path,value:el.value}))
   const r=sendStation(e,'put',facts)
   e.live=facts;e.log.push('Updated live inputs · '+r.computed+' formulas evaluated in this generation.')
   showRelease();ping('Serving '+val(e.answer))
 })
 const project=e.active.design
 node.append(make('h3','',project.plan.name),make('p','help','Apply sends one batch to this destination. The design and its tests stay unchanged. All serving state is local to this tab.'))
 const pick=field(node,'Load synthetic inputs','fixture','-1','select',[['-1','Live values'],['0','Base'],...project.worlds.map((w,i)=>[String(i+1),w.name])])
 for(const [i,f] of e.live.entries())controls.push({path:f.path,el:field(node,f.path,'liveField'+i,f.value)})
 const preview=make('h3');node.append(preview)
 function update(){
  try{
   const plan=copy(project.plan)
   for(const {path,el} of controls)plan.parts.find(p=>p.path===path).value=el.value
   preview.textContent='Preview → '+val(run('love_plan',plan).result)
  }catch(err){preview.textContent=err.message}
 }
 pick.onchange=()=>{
  const facts=pick.value==='-1'?e.live:snapshot(project,+pick.value).parts
  for(const {path,el} of controls)el.value=facts.find(f=>f.path===path).value
  update()
 }
 for(const {el} of controls)el.oninput=update
 update()
}
function runApp(){
 connect(Uint8Array.from(atob(binary),ch=>ch.charCodeAt(0)))
 const project=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0))))
 const root=document.querySelector('main')
 const add=(name,str)=>{let el=document.createElement(name);el.textContent=str;root.append(el);return el}
 add('small','LOVE  /  LOCAL APPLICATION');add('h1',project.plan.name);add('p',project.vision)
 const worlds=add('select','');worlds.setAttribute('aria-label','Load World')
 for(const name of ['Base',...project.worlds.map(w=>w.name)])worlds.add(new Option(name))
 const form=add('section',''),out=add('output',''),note=add('p','')
 add('small','Standalone rehearsal · Synthetic inputs · No network access')
 function loadWorld(){
   let plan=snapshot(project,worlds.selectedIndex)
   function refresh(){
     try{
       const r=run('love_plan',plan)
       out.textContent=plan.output+'  →  '+(r.result||'∅ Empty')
       note.textContent=(r.passes?'Matches ':'Differs from ')+worlds.value+' expectation · '+r.computed+' formulas evaluated'
     }catch(e){out.textContent='Input refused';note.textContent=e.message}
   }
   form.replaceChildren()
   for(const p of plan.parts.filter(p=>p.kind==='input')){
      let label=document.createElement('label');label.textContent=p.path
      let input=document.createElement('input');input.value=p.value
      input.oninput=()=>{p.value=input.value;refresh()};label.append(input);form.append(label)
   }
   refresh()
 }
 worlds.onchange=loadWorld;loadWorld()
}
function app(){
 const check=suite(d);needs(check.ready,'Resolve all failing Worlds and mocks before building a standalone application.')
 const encoded=btoa(Array.from(new TextEncoder().encode(text(d)),x=>String.fromCharCode(x)).join(''))
 const code="const binary='"+binary+"',encoded='"+encoded+"';\n"+engineSource+"\n("+runApp.toString()+')()'
 const head='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'wasm-unsafe-eval\';style-src \'unsafe-inline\'"><title>Love app</title><style>body{background:#f7f6f2;color:#28242a;font:16px/1.5 system-ui;margin:0}main{max-width:660px;padding:clamp(22px,5vw,60px);margin:auto}h1{font:44px/1.1 Georgia;letter-spacing:-1px}h1,p,label,output{overflow-wrap:anywhere}label,output{display:block}input,select{font:inherit;width:100%;box-sizing:border-box;padding:11px 13px;border:1px solid #ddd6d7;border-radius:8px;margin:6px 0 17px;background:white;color:inherit}small{color:#ac184c;font:13px monospace}output{margin-top:13px;background:#29232a;border-radius:12px;padding:21px;color:#fff;font:25px Georgia}p{color:#756e72}</style><main></main>'
 download(tabName(d)+'.html',head+'<script>'+code+'<\/script></html>','text/html')
}
function boot(){
 connect(Uint8Array.from(atob(binary),ch=>ch.charCodeAt(0)))
 latest=0;memory();load(0);$('status').textContent='● Love ready'
 $('new').onclick=()=>safe(newPlan);$('add').onclick=()=>safe(addPath)
 $('intent').onclick=()=>safe(editVision)
 $('addWorld').onclick=()=>safe(()=>worldDialog(true))
 $('editWorld').onclick=()=>safe(()=>worldDialog(false))
 $('library').onchange=()=>safe(()=>load(+$('library').value))
 $('prev').onclick=()=>safe(()=>select(rev-1));$('next').onclick=()=>safe(()=>select(rev+1))
 $('copy').onclick=()=>safe(()=>{branch();refresh();ping('Fork saved to My designs')})
 $('test').onclick=()=>safe(()=>{refresh();ping('Ran '+report.cases.length+' Worlds · '+(report.ready?'No failures or mocks':'Inspect the World results'))})
 $('export').onclick=()=>safe(()=>download(tabName(d)+'.love.json',JSON.stringify({format:book.format,title:book.title,revisions:book.revisions},null,2)+'\n'))
 $('build').onclick=()=>safe(app)
 $('open').onclick=()=>$('file').click()
 $('file').onchange=async()=>{
  try{
    const file=$('file').files[0];if(!file)return
    needs(file.size<10*1024*1024,'File exceeds 10 MiB.');const x=validBook(JSON.parse(await file.text()))
    forkRecord(x,x.title+' · imported');focus=0;chosen=null;select(x.revisions.length-1);ping('Imported a local copy.')
  }catch(e){error(e.message)}finally{$('file').value=''}
 }
 for(let key of ['stage','review','promote','pin','rollback'])$(key).onclick=()=>safe(()=>release(key))
 $('inspectLive').onclick=()=>safe(inspectLive)
 $('traceSave').onclick=()=>safe(()=>download(tabName(d)+'-'+locations[latest]+'.commands.json',text(destination().tape)+'\n'))
 $('resetStation').onclick=()=>{if(confirm('Clear this local destination and its command history? Your design and Worlds will remain.')){delete envs[which+'-'+latest];showRelease()}}
 window.onresize=()=>{if(report&&lens===0)draw()}
}
safe(boot)

window.addEventListener('message',event=>{
 if(event.source!==window.parent||event.data!=='copy-current-design'||!book)return
 window.parent.postMessage({action:'workshop-copy',payload:{format:book.format,title:book.title,revisions:book.revisions.slice(0,rev+1)}},'*')
})
