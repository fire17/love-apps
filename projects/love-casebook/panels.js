const palette=['Sunrise','Floodlights','Twilight'],models=['Spring','Glide']
const options=(items,sel)=>items.map(([v,n])=>'<option value="'+v+'" '+(v===sel?'selected':'')+'>'+esc(n)+'</option>').join('')
const indexed=a=>a.map((n,i)=>[i,n])
function gallery(){
 openPanel('Library',library.map((w,i)=>'<button id="game'+i+'" class="library"><canvas width="320" height="180"></canvas><span><strong>'+esc(w.title)+'</strong><small>'+esc(w.tag)+'</small>'+(i===index?'<br><span class="chip">Open</span>':'')+'</span></button>').join('')+'<button class="library" id="cases"><span style="width:40%;display:flex;justify-content:center;padding:16px 0;background:#ffe7ce;border-radius:9px;color:#b34723">'+icon('history',38)+'</span><span><strong>Casebook</strong><small>Replay four release experiments</small></span></button><button class="library" id="xoOpen"><span style="width:40%;display:flex;justify-content:center;padding:16px 0;background:#e4efdf;border-radius:9px;color:#14765d">'+icon('route',38)+'</span><span><strong>XO architecture</strong><small>Wire and test a memory graph</small></span></button><hr><div class="row">'+button('create','New game','plus','black')+button('import','Import file','folder','soft')+'</div><p>Switch games and pick up where you left off in this tab. Export a project to keep it.</p>')
 library.forEach((w,i)=>{
  $('game'+i).onclick=()=>selectGame(i)
  scene($('game'+i).querySelector('canvas').getContext('2d'),i===index?live.s:games.get(i)?.state||raw(w))
 })
 $('cases').onclick=()=>{if(document.body.classList.contains('xo'))selectGame(index);openCase(caseExamples[0],'0')};$('xoOpen').onclick=enterXO;$('create').onclick=newGame;$('import').onclick=()=>$('upload').click()
}
function newGame(){
 openPanel('New game','<label>Game name<input id="newName" maxlength="60" value="Cloud Chaser"></label><label>Start from<select id="template">'+options(indexed(library.map(w=>w.title)),index)+'</select></label><label>First request<input id="wish" maxlength="80" value="Make the controls easier to learn."></label>'+button('make','Create and edit','plus','black'))
 $('make').onclick=()=>{
  let i=Number($('template').value),g=copy(i===index?world:games.get(i)?.world||library[i]);g.title=$('newName').value.trim()
  if(!g.title)return $('newName').focus()
  if($('wish').value.trim())g.goals=[...g.goals.slice(0,23),[$('wish').value.trim(),64]]
  library.push(g);selectGame(library.length-1);change('compare');rulesEditor()
 }
}
function mix(){
 const choice=(id,title,opts,v)=>'<label>'+title+'<select id="'+id+'">'+options(indexed(opts),v)+'</select></label>'
 $('mix').innerHTML=choice('model','Steering',models,plan.rules[5])+choice('skin','Palette',palette,plan.rules[4])+'<label>Simulation input<select id="scenario">'+options(indexed(['Shared controls','Guide only','High & low','Hold center']),scenario)+'</select></label>'+button('edit','Rules','tune','soft')+button('discard','Reset','undo','soft')+button('promote','Use live','arrow','black')
 $('model').onchange=e=>{plan.rules[5]=Number(e.target.value);sync();canSwap()}
 $('skin').onchange=e=>{plan.rules[4]=Number(e.target.value);sync();canSwap()}
 $('scenario').onchange=e=>{scenario=Number(e.target.value);sync()}
 $('discard').onclick=()=>{plan=copy(world);scenario=0;mix();sync()}
 $('edit').onclick=rulesEditor;$('promote').onclick=()=>install(plan)
 canSwap()
}
let scenario=0
function canSwap(){$('promote').disabled=JSON.stringify(plan)===JSON.stringify(world)}
function rulesEditor(){
 if(mode!=='compare'){closePanel();change('compare')}
 let p=copy(plan)
 const slider=(i)=>'<label>'+names[i]+'<div class="row"><input id="param'+i+'" class="spacer" type="range" min="'+bounds[i][0]+'" max="'+bounds[i][1]+'" value="'+p.rules[i]+'"><output id="v'+i+'">'+p.rules[i]+'</output></div></label>'
 openPanel('Simulation rules','<p>Try a new motion profile and wire a response to an event. Live play continues.</p><label>Motion module name<input maxlength="36" id="module" value="'+esc(p.roles[0])+'"></label>'+[0,1,2,3,6].map(slider).join('')+'<hr><h3>Event connection</h3><label>When<select id="trigger">'+options([[0,'Off'],[2,'Catch'],[3,'Miss']],p.hook[0])+'</select></label><div id="wire"><label>Change<select id="destination">'+options([[14,'Speed'],[15,'Reach'],[20,'Reward']],p.hook[1])+'</select></label><label>New value<input id="arg" type="number" step="1" value="'+p.hook[2]+'"></label><p id="hint"></p></div>'+button('applyRules','Run in simulation','play','black big'))
 for(let i of [0,1,2,3,6])$('param'+i).oninput=e=>{$('v'+i).textContent=e.target.value;p.rules[i]=Number(e.target.value)}
 function wire(reset){
  $('wire').hidden=!Number($('trigger').value)
  let i=slots.indexOf(Number($('destination').value)),[a,b]=bounds[i];$('arg').min=a;$('arg').max=b
  if(reset)$('arg').value=p.rules[i]
  $('hint').textContent=names[i]+' accepts '+a+' to '+b+'. The change affects the next encounter.'
 }
 $('trigger').onchange=()=>wire(false);$('destination').onchange=()=>wire(true);wire(false)
 $('applyRules').onclick=()=>{
  let name=$('module').value.trim();if(!name)return $('module').focus()
  p.roles[0]=name
  if(!$('wire').hidden&&!$('arg').checkValidity())return $('arg').reportValidity()
  p.hook=$('wire').hidden?[0,14,65]:[Number($('trigger').value),Number($('destination').value),Number($('arg').value)]
  try{verify(p)}catch(e){$('hint').textContent=e.message;return}
  plan=p;closePanel();mix();sync()
 }
}
function inspect(i){
 if(i===6&&!world.hook[0])return rulesEditor()
 let lbl=nodeLabels(),s=back?snapshot().s:live.s
 let msg=['Hold and drag on the game, or use the arrow keys. Input goes to '+lbl[2]+'.','Releasing the controls hands steering back to the guide.',models[s[19]]+' steers toward the target and advances the world.','Distance to target determines each catch or miss.','A catch adds '+s[20]+' to the score. A miss starts another attempt.',palette[s[18]]+' renders the current game state.',(world.hook[0]===2?'Catch':'Miss')+' sets '+names[slots.indexOf(world.hook[1])]+' to '+world.hook[2]+'.'][i]
 const logs=['target = '+s[10],'target = '+s[11],'position = '+s[2]+'  velocity = '+s[3],'reach = '+s[15]+'  speed = '+s[14],'points = '+s[8]+'  misses = '+s[9],'palette = '+s[18],'last event = '+(lastReact>=0?lastReact:'none')]
 const goals=world.goals.filter(g=>i<6&&g[1]&(1<<i))
 openPanel(lbl[i],'<p>'+esc(msg)+'</p><pre>tick '+s[1]+'\n'+logs[i]+'</pre><h3>Current version</h3><p>'+(i<6?executions[i].toLocaleString()+' calls · '+(lastSeen[i]!=null?'last at tick '+lastSeen[i]:'waiting for input'):'Event module')+'</p><h3>Requests</h3>'+(goals.map(g=>'<p>'+esc(g[0])+'</p>').join('')||'<p>No requests linked yet.</p>')+'<div class="row">'+button('modify','Try a change','tune','black')+button('definition','View code','code','soft')+'</div>')
 $('modify').onclick=rulesEditor
 $('definition').onclick=()=>{
  let name=['input','input','motion','contact','contact','scene','react'][i]
  const text=i===5?scene.toString():source.slice(source.indexOf('pub fn '+name+'(')).split('\n}')[0]+'\n}'
  openPanel(name,'<p>'+(i===5?'Browser renderer · art.js':'Love · '+(i===6?'chart':'frame')+'.blood')+'</p><pre>'+esc(text)+'</pre>'+button('back','Back','undo','soft'))
  $('back').onclick=()=>inspect(i)
 }
}
function vision(){
 const labels=nodeLabels()
 $('vision').innerHTML='<section class="board"><div class="spaced"><h1>'+esc(world.title)+'</h1>'+button('more','Request','plus','black')+'</div><p id="evidence"></p>'+world.goals.map(([g,mask],j)=>'<div class="goal"><button id="g'+j+'">'+esc(g)+'</button><div class="path">'+(mask===64?button('link'+j,'Link module','plus','soft'):labels.slice(0,6).map((n,i)=>mask&(1<<i)?'<button data-inspect="'+i+'">'+esc(n)+'</button>':'').filter(Boolean).join(icon('arrow',14)))+'</div><span id="status'+j+'"></span></div>').join('')+'<hr><small>Observed means every linked stage ran in this version. Verify the result separately. Select a request to edit its connections.</small></section>'
 $('more').onclick=()=>goalEditor(-1)
 $('more').disabled=world.goals.length>=24
 world.goals.forEach(([g,mask],j)=>{$('g'+j).onclick=()=>goalEditor(j);if(mask===64)$('link'+j).onclick=()=>goalEditor(j)})
 for(let b of $('vision').querySelectorAll('[data-inspect]'))b.onclick=()=>inspect(Number(b.dataset.inspect))
 facts()
}
function facts(){
 let totals=[0,0,0]
 world.goals.forEach(([g,m],i)=>{
  let status=api.love_evidence(m,seen);totals[status]++
  $('status'+i).innerHTML='<span class="chip '+['orange','wait',''][status]+'">'+['Planned','Waiting','Observed'][status]+'</span>'
 })
 $('evidence').textContent='v'+version+' · '+totals[2]+' observed · '+totals[1]+' waiting · '+totals[0]+' planned'
}
function goalEditor(i){
 const [title,mask]=world.goals[i]||['',64]
 openPanel(i<0?'Add request':'Edit request','<label>What should happen?<input id="words" maxlength="80" value="'+esc(title)+'"></label><p>Choose its stages, or leave all unchecked to keep it in the plan.</p>'+nodeLabels().slice(0,6).map((n,j)=>'<label style="display:flex"><input id="part'+j+'" type="checkbox" '+(mask&(1<<j)?'checked':'')+'>'+esc(n)+'</label>').join('')+'<div class="row">'+button('saveGoal','Save request','plus','black')+(i>=0&&world.goals.length>1?button('removeGoal','Remove','','soft'):'')+'</div>')
 const save=()=>{
  library[index].goals=copy(world.goals);if(plan)plan.goals=copy(world.goals)
  closePanel();vision()
 }
 if($('removeGoal'))$('removeGoal').onclick=()=>{world.goals.splice(i,1);save()}
 $('saveGoal').onclick=()=>{
  let text=$('words').value.trim();if(!text)return $('words').focus()
  let next=0;for(let j=0;j<6;j++)if($('part'+j).checked)next+=1<<j
  world.goals[i<0?world.goals.length:i]=[text,next||64];save()
 }
}
function historyPanel(){
 openPanel('Versions','<p>Use an earlier module set with the current position and score. Each installation creates a new version.</p>'+versions.slice().reverse().map(({at,w,reason},i)=>'<hr><div class="spaced"><h3>v'+(versions.length-i)+' · Tick '+at+'</h3>'+(i===0?'<span class="chip">Current</span>':button('revert'+i,'Restore','undo','soft'))+'</div><p>'+esc(reason)+' · '+esc(w.roles[0])+' · '+models[w.rules[5]]+' · '+palette[w.rules[4]]+'</p><canvas id="past'+i+'" width="480" height="270" style="width:100%;border-radius:10px"></canvas>').join(''))
 versions.slice().reverse().forEach(({state,w},i)=>{
  scene($('past'+i).getContext('2d'),state)
  if(i)$('revert'+i).onclick=()=>install({...w,goals:copy(world.goals)},'Restored v'+(versions.length-i))
 })
}
function saveJSON(name,obj){
 const el=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))
 el.href=u;el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
}
function filePanel(){
 const file=mode==='compare'?plan:world
 openPanel('Project files','<h3>'+esc(world.title)+(mode==='compare'?' · Simulation':' · Live')+'</h3><p>Export the design and rules. Importing or editing a file creates a separate game. Progress stays in this tab.</p><div class="row">'+button('export','Export JSON','download','black')+button('load','Import JSON','folder','soft')+'</div><hr><label>Project source<textarea id="code" spellcheck="false" rows="15">'+esc(JSON.stringify(file,null,2))+'</textarea></label>'+button('testCode','Test and open a copy','play','black big')+'<p id="result"></p><small>Checks two identical 720-tick runs and a 360-tick replacement probe before opening.</small>')
 $('export').onclick=()=>saveJSON('game.love.json',file)
 $('load').onclick=()=>$('upload').click()
 $('testCode').onclick=()=>loadText($('code').value)
}
function loadText(text){
 try{
  if(text.length>65536)throw Error('Use a single game file under 64 KiB.')
  const w=JSON.parse(text);if(w.format==='love.case/1'){recorder().run(w,false);recorder().run(w,true);if(document.body.classList.contains('xo'))selectGame(index);return openCase(w)}if(w.format==='love.workshop/1')return loadBook(w);check(w,mod)
  library.push(w);selectGame(library.length-1);note('Two 720-tick runs matched. Swap probe passed.')
 }catch(e){
  if(!$('result'))filePanel()
  $('result').textContent=e.message;$('result').scrollIntoView(false)
 }
}
$('upload').onchange=async e=>{let file=e.target.files[0];if(file)loadText(file.size>65536?' '.repeat(65537):await file.text());e.target.value=''}

