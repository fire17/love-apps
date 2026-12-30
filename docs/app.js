(()=>{
const $=s=>document.querySelector(s)
const apps=JSON.parse($('#catalog-data').textContent)
const search=$('#search'),panel=$('#panel'),cards=[...document.querySelectorAll('.card')]
const tabs=[...document.querySelectorAll('[data-type]')]
let category='all',focusFrom=null,closeFromURL=false
const params=new URLSearchParams(location.search)
if(tabs.some(b=>b.dataset.type===params.get('type')))category=params.get('type')
search.value=params.get('q')||''
function update(){
  const terms=search.value.trim().toLowerCase().split(/\s+/)
  let n=0
  for(const b of tabs)b.setAttribute('aria-pressed',b.dataset.type===category)
  cards.forEach((card,i)=>{
    const a=apps[i]
    const haystack=[a.name,a.category,a.platform,a.summary,a.id,a.task,a.keywords,a.demo?'web demo':'',a.id==='agent-wayz-love'?'agentic ways wayz rainbow':a.id==='love'?'lovec blood XO SDK compiler':''].join(' ').toLowerCase()
    card.hidden=!(category==='all'||category===a.category)||!terms.every(s=>haystack.includes(s))
    if(!card.hidden)n++
  })
  $('.empty').hidden=!!n
  $('#count').textContent=n+' projects found'
  const url=new URL(location)
  if(search.value)url.searchParams.set('q',search.value);else url.searchParams.delete('q')
  if(category==='all')url.searchParams.delete('type');else url.searchParams.set('type',category)
  if(url.href!==location.href)history.replaceState(history.state,'',url)
}
search.oninput=update
tabs.forEach(b=>b.onclick=()=>{category=b.dataset.type;update()})
$('#clear').onclick=()=>{category='all';search.value='';update();search.focus()}
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!panel.open&&document.activeElement!==search){e.preventDefault();search.focus();search.select()}
})
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=s=>`<svg aria-hidden="true"><use href="#${s}"/></svg>`
const openLink=(url,txt,cls='')=>`<a class="button ${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${txt} ↗</a>`
const copy=id=>`<button class="button" data-copy="${id}">${icon('copy')}Copy prompt</button>`
function render(){
  const id=location.hash.slice(1),a=apps.find(x=>x.id===id)
  if(!a&&id!=='give'){
    if(panel.open){closeFromURL=true;panel.close();if(focusFrom?.isConnected)focusFrom.focus({preventScroll:true});focusFrom=null}
    return
  }
  let markup
  if(a){
    const prompt=`Read ${a.source} on the ${a.branch} branch. ${a.task} ${a.limit} Use a disposable example. Report the revision and what you verified. Ask before changing my setup or using personal data.`
    markup=`<div class="cover"><img src="art/${a.id}.svg" alt=""></div><div class="panel-copy">
      <div class="meta">${esc(a.platform)}</div><h2 id="heading">${esc(a.name)}</h2>
      <p>${esc(a.summary)}</p><div class="actions">${a.demo?openLink(a.demo,'Open demo','pink'):''}${openLink(a.source,a.folder?'Project source':'View GitHub',a.demo?'':'pink')}</div>
      <h3>Try this with your agent</h3><p>${esc(a.task)}</p>${a.first?'<pre>'+esc(a.first)+'</pre>':''}
      <p class="technical">${esc(a.limit)}</p>
      <span id="task" hidden>${esc(prompt)}</span><div class="actions">${copy('task')}<button class="button" data-share="${a.id}">Copy link</button></div>
      </div>`
  }else{
    markup=`<div class="panel-copy"><span class="eyebrow">${icon('bot')} For agents</span><h2 id="heading">Find a project for your agent</h2>
      <p>Describe your goal to get a project and a ready-to-copy prompt. Matching runs in this browser.</p>
      <form id="finder"><label for="goal">What do you want to do?</label>
      <input id="goal" type="text" maxlength="280" autocomplete="off" placeholder="Track my coding agent’s progress">
      <div class="examples"><button type="button">Track an agent</button><button type="button">Connect two sessions</button><button type="button">Inspect browser tabs</button></div></form>
      <div id="matches" aria-live="polite"></div>
    <div class="actions">${copy('draft')}${openLink('llms.txt','Read the guide')}</div><pre id="draft"></pre>
    <p class="technical">For a specific project, open its card and copy the project prompt.</p></div>`
  }
  $('#details').innerHTML=markup
  closeFromURL=false
  if(!panel.open)panel.showModal()
  panel.scrollTop=0;$('#close').focus({preventScroll:true})
  if(!a){
    const inp=$('#goal'), box=$('#matches'), draft=$('#draft')
    const suggest=()=>{
      const goal=inp.value.trim()
      const choices=matchProjects(apps,goal)
      const select=app=>{
        const copyButton=panel.querySelector('[data-copy="draft"]')
        if(copyButton.disabled){copyButton.disabled=false;copyButton.innerHTML=icon('copy')+'Copy prompt'}
        draft.textContent=app?'My goal is '+goal+'. Use '+app.source+' ('+app.branch+'). '+app.task+' '+app.limit+' Report the revision and your evidence. Ask before using personal data or changing my setup.':$('#prompt').textContent
        for(const b of box.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.pick===app?.id)
      }
      box.innerHTML=choices.length?'<div class="choices">'+choices.map(item=>'<button data-pick="'+item.id+'">'+esc(item.name)+'</button>').join('')+'</div>':goal?'<p>No close match. Try another term or copy the general guide.</p>':''
      for(const b of box.querySelectorAll('button'))b.onclick=()=>select(choices.find(x=>x.id===b.dataset.pick))
      select(choices[0])
    }
    $('#finder').onsubmit=e=>{e.preventDefault();suggest()}
    inp.oninput=suggest
    for(const b of document.querySelectorAll('.examples button'))b.onclick=()=>{inp.value=b.textContent;suggest()}
    suggest()
  }
}
function show(id,el){
 focusFrom=el
 history.pushState({popup:id},'', '#'+id)
 render()
}
function dismiss(){
 if(history.state?.popup===location.hash.slice(1))history.back()
 else{history.replaceState(null,'',location.pathname+location.search);render()}
}
panel.oncancel=e=>{e.preventDefault();dismiss()}
panel.onclose=()=>{
 if(!closeFromURL&&location.hash)history.replaceState(null,'',location.pathname+location.search)
}
$('#close').onclick=dismiss
panel.onclick=e=>{if(e.target===panel)dismiss()}
$('#agent-button').onclick=e=>show('give',e.currentTarget)
for(const card of cards)card.querySelector('.open').onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault();show(card.dataset.id,e.currentTarget)
}
window.onpopstate=render
window.onhashchange=()=>{if(!panel.open)render()}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-copy],[data-share]')
 if(!b)return
 const value=b.dataset.share?location.origin+location.pathname+'#'+b.dataset.share:$('#'+b.dataset.copy).textContent
 const label=b.innerHTML; if(b.disabled)return
 try{
   await navigator.clipboard.writeText(value)
   b.textContent='Copied ✓'
   b.disabled=true;setTimeout(()=>{b.innerHTML=label;b.disabled=false},1700)
 }catch{
   const box=document.createElement('textarea')
   box.value=value;box.setAttribute('aria-label','Select and copy this text')
   box.style.cssText='width:100%;height:130px;margin:12px 0;padding:8px'
   b.closest('.actions,.snippet').after(box);box.focus();box.select()
 }
})
update();render()
})()
