const el=id=>document.getElementById(id), enc=new TextEncoder(), dec=new TextDecoder()
const engine=new WebAssembly.Module(Uint8Array.from(atob(binary),ch=>ch.charCodeAt(0)))
if(WebAssembly.Module.imports(engine).length)throw Error('Unexpected imports')
let api,active=0,revision=0,state,file='',callback
function boot(){api=new WebAssembly.Instance(engine,{}).exports;api.__wasm_call_ctors?.()}
boot()
function call(method,object){
 const input=enc.encode(JSON.stringify(object)),cap=2097152
 if(input.length>524288)throw Error('Session too large')
 const instance=api
 const p=api.blood_alloc(input.length,16)>>>0,q=api.blood_alloc(cap,16)>>>0
 if(!p||!q){boot();throw Error('Not enough space for this session')}
 try{
  new Uint8Array(api.memory.buffer,p,input.length).set(input)
  const n=api[method](p,input.length,q,cap)
  if(!n||n>cap)throw Error('Love refused this request. Check the project size.')
  const r=JSON.parse(dec.decode(new Uint8Array(api.memory.buffer,q,n)))
  if(r.error)throw Error(r.error)
  return r
 }catch(e){if(e instanceof WebAssembly.RuntimeError){boot();throw Error('Love stopped this operation. The previous revision is intact.')}throw e}
 finally{if(api===instance&&p&&q){api.blood_free(p,input.length);api.blood_free(q,cap)}}
}
function tell(text=''){el('error').textContent=text}
function attempt(fn){try{tell();fn()}catch(e){tell(e.message)}}
function options(id,names,index){
 const node=el(id);node.replaceChildren(...names.map((v,i)=>new Option(v,i)));node.value=index
}
function menu(){
 options('project',books.map(b=>b.title),active)
 options('rev',books[active].revisions.map((r,i)=>'v'+(i+1)+' · '+r.title),revision)
}
const pending=()=>el('source')&&el('source').value!==state.draft
const dirty=()=>pending()||state.draft!==baseline
let baseline=''
function paint(v){
 state=v.state;file=v.file
 el('export').disabled=!file
 el('app').innerHTML=v.html
 if(previous)el('app').querySelectorAll('#why,#example,[data-op=apply],.actions .accent').forEach(x=>x.remove())
 if(el('source'))el('source').oninput=()=>{
  el('export').disabled=pending()||!file
  const apply=el('app').querySelector('[data-op=apply]')
  if(apply)apply.disabled=!!pending()
  tell(pending()?'Source changed. Run draft to update results.':'')
 }
}
function start(d){
 return call('love_workbench',{design:d,draft:'',focus:'',world:'',selected:[],mode:'Hybrid',op:'start',arg:''})
}
function loadBook(i,j=books[i].revisions.length-1){
 if(state&&dirty()&&!confirm('Discard the current draft and open another revision?'))return menu()
 try{
  const v=start(books[i].revisions[j].design)
  active=i;revision=j;baseline=v.state.draft;menu();paint(v);tell()
 }catch(e){menu();throw e}
}
function addBook(b){
 if(b.format!=='love.workshop/1'||typeof b.title!=='string'||!Array.isArray(b.revisions)||!b.revisions.length||b.revisions.length>100)throw Error('Choose a Love Workshop history with 1–100 revisions.')
 for(const r of b.revisions){
  if(typeof r.title!=='string'||typeof r.note!=='string'||!r.design)throw Error('Incomplete revision')
  start(r.design)
 }
 books.push(b);loadBook(books.length-1)
}
function send(op,arg=''){
 tell()
 if(pending()&&op!=='type'&&op!=='reset')throw Error('Run draft before continuing, or reset it.')
 if(op==='locate'){
  const source=el('source')
  const n=source.value.slice(0,source.selectionStart).split('\n').length-1
  arg=source.value.split('\n')[n]||''
 }
 if(op==='connect')arg=el('port').value
 if(op==='value')arg=el('scalar').value
 if(op==='type')arg=el('source').value
 const v=call('love_workbench',{...state,op,arg})
 if(v.applied){
  if(previous)throw Error("Return to your project to write a revision.")
  const b=books[active]
  if(b.revisions.length>=100)throw Error('History full. Save before making a new project.')
  const title=op==='distinguish'?'Introduce '+arg:op==='example'?'Add '+v.state.world:'Revise '+v.state.focus
  const note='Based on v'+(revision+1)+'. '+(op==='distinguish'?'New fact true for '+state.selected.join(', ')+'.':op==='example'?'Added a test World.':'Reviewed with '+state.selected.join(', ')+'.')
  b.revisions.push({title,note,design:v.state.design})
  revision=b.revisions.length-1;baseline=v.state.draft;menu()
 }
 const y=window.scrollY,scroll=el('source')?.scrollTop
 paint(v)
 if(el('source')&&scroll)el('source').scrollTop=scroll
 if((op==='focus'||op==='locate')&&el('source')){
  let offset=0
  for(let line of state.draft.split('\n')){
   if(line.trim().startsWith('put xo.'+state.focus+'(')||line.trim().startsWith('derive xo.'+state.focus+'(')){
    el('source').focus({preventScroll:true});el('source').setSelectionRange(offset,offset+line.length);break
   }
   offset+=line.length+1
  }
 }
 if(op==='locate')el('app').querySelector('.node.current')?.scrollIntoView({block:'nearest'})
 else if(['suggest','apply','type','distinguish'].includes(op))el('app').querySelector('.decision,.problem')?.scrollIntoView({block:'nearest'})
 else window.scrollTo(0,y)
 if((op==='example'||op==='distinguish')&&!v.applied)throw Error(el('app').querySelector('[aria-live]')?.innerText||'Could not add this World')
}
function show(title,template,label,fn){
 el('heading').textContent=title
 el('fields').replaceChildren()
 if(template)el('fields').append(el(template).content.cloneNode(true))
 el('warn').textContent='';el('submit').textContent=label;callback=fn
 el('cancel').hidden=!fn;el('modal').showModal()
}
el('form').onsubmit=e=>{
 e.preventDefault()
 try{callback?.(Object.fromEntries(new FormData(e.target)));el('modal').close()}
 catch(error){el('warn').textContent=error.message}
}
el('cancel').onclick=()=>el('modal').close()
el('guide').onclick=()=>show('One program, three ways to edit','help','Got it')
el('new').onclick=()=>show('Start with a promise','brief','Create project',data=>{
 const d=call('love_origin',data)
 addBook({format:'love.workshop/1',title:d.plan.name,revisions:[{title:'First examples',note:d.vision,design:d}]})
})
function example(){
 if(dirty())throw Error('Apply or reset this draft before adding a World.')
 const paths=state.design.plan.parts.filter(p=>p.kind==='input')
 show('Add a World',null,'Add test',o=>send('example',JSON.stringify({name:o.name,expected:o.expected,facts:paths.map((p,i)=>({path:p.path,value:o['v'+i]}))})))
 function field(label,name,value){
  const row=document.createElement('label'),input=document.createElement('input')
  row.textContent=label;input.name=name;input.value=value;input.maxLength=4096
  row.append(input);el('fields').append(row)
 }
 field('World name','name','');paths.forEach((p,i)=>field(p.path,'v'+i,p.value));field('Expected answer','expected','')
 el('fields').querySelector('input').focus()
}
let previous
function inspect(){
 if(pending())throw Error('Run draft before inspecting a decision.')
 const view=call('love_workbench',{...state,op:'inspect'})
 const v=start(view.design)
 const local=call('love_workbench',{...v.state,op:'world',arg:view.world})
 previous={state,baseline,y:window.scrollY}
 baseline=v.state.draft
 el('sandbox').hidden=false
 el('bar').hidden=true
 paint(local);window.scrollTo(0,0)
}
el('back').onclick=()=>attempt(()=>{
 const v=call('love_workbench',{...previous.state,op:'mode',arg:previous.state.mode})
 baseline=previous.baseline
 el('sandbox').hidden=true;el('bar').hidden=false
 const y=previous.y;previous=null;paint(v);window.scrollTo(0,y)
})
el('app').onclick=e=>attempt(()=>{
 const node=e.target.closest('[data-op]')
 if(e.target.id==='why')inspect()
 else if(node)send(node.dataset.op,node.dataset.arg)
 else if(e.target.id==='snapshot'){
  if(pending())throw Error('Run draft first.')
  const d=call('love_workbench',{...state,op:'snapshot'})
  const b=currentHistory()
  b.title+=' · experiment'
  if(b.revisions.length>=100)b.revisions=b.revisions.slice(-99)
  b.revisions.push({title:'Unapproved experiment',note:'Saved for further work. This copy has its own history.',design:d})
  save('Experiment.love.json',JSON.stringify(b))
 }
 else if(e.target.id==='example')example()
 else if(e.target.id==='distinguish'){
  show('Name the missing fact','fact','Add fact',o=>send('distinguish',o.path))
  el('marked').textContent=state.selected.join(', ')||'No Worlds selected'
 }
 else if(e.target.id==='add')show('Add a path','path','Add to draft',o=>{
  const before=state.draft
  send('add',JSON.stringify({...o,inputs:o.inputs.trim()?o.inputs.split(',').map(s=>s.trim()):[]}))
  if(before===state.draft)throw Error('Check the path, inputs and rule. The draft did not change.')
 })
})
el('app').onkeydown=e=>{
 if(e.target.id==='source'&&e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();attempt(()=>send('type'))}
}
el('project').onchange=e=>attempt(()=>loadBook(+e.target.value))
el('rev').onchange=e=>attempt(()=>loadBook(active,+e.target.value))
function save(name,data){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
el('save').onclick=()=>attempt(()=>{
 if(dirty())throw Error('Apply or reset the draft before saving this history.')
 const b=books[active];save('History.love.json',JSON.stringify(currentHistory()))
})
el('export').onclick=()=>{if(file&&!dirty())save('main.blood',file)}
el('import').onclick=()=>el('choose').click()
el('choose').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 if(f.size>10485760)return tell('Choose a history under 10 MiB.')
 try{addBook(JSON.parse(await f.text()))}catch(error){tell(error.message)}
}
attempt(()=>loadBook(0))


function currentHistory(){
 const b=books[active]
 return {format:b.format,title:b.title,revisions:b.revisions.slice(0,revision+1)}
}
const room=el('stageRoom'),frame=el('workshop')
let requested=false
el('rehearse').onclick=()=>attempt(()=>{
 if(dirty())throw Error('Apply or reset the draft before opening a release rehearsal.')
 const base=dec.decode(Uint8Array.from(atob(workshopHTML),ch=>ch.charCodeAt(0)))
 const payload=JSON.stringify([currentHistory()]).replaceAll('<','\\u003c')
 el('stageError').textContent=''
 room.showModal();frame.srcdoc=base.replace('__CURRENT_HISTORY__',()=>payload)
})
el('return').onclick=()=>room.close()
room.onclose=()=>{requested=false;frame.removeAttribute('srcdoc')}
el('bring').onclick=()=>{
 requested=true;frame.contentWindow.postMessage('copy-current-design','*')
}
window.addEventListener('message',event=>{
 if(!requested||!room.open||event.source!==frame.contentWindow||event.data?.action!=='workshop-copy')return
 requested=false
 try{
  const b=event.data.payload
  b.title+=' · rehearsal'
  addBook(b);room.close()
 }catch(error){el('stageError').textContent=error.message}
})
