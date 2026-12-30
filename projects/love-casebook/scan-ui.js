let sweeping=0,searchResult=null
function clearSearch(){
 cancelAnimationFrame(sweeping);sweeping=0;searchResult=null
 if($('scan')){
  $('scan').disabled=false;$('scan').textContent='Test every start'
  $('windows').innerHTML='';$('bands').innerHTML=''
 }
}
function startSearch(){
 clearSearch()
 const test=boundaryExplorer(recorder(),caseData)
 const n=caseData.actions.length
 $('scan').disabled=true
 function batch(){
  const until=performance.now()+5
  do{test.next()}while(test.results.length<n&&performance.now()<until)
  $('scan').textContent='Testing '+test.results.length+' / '+n
  if(test.results.length<n){sweeping=requestAnimationFrame(batch);return}
  sweeping=0
  searchResult=test.spans()
  $('scan').disabled=false;$('scan').textContent='Test every start'
  const count=test.results.filter(k=>k===1).length
  const rest=test.results.filter(k=>k===3).length
  $('bands').innerHTML=searchResult.map(([a,b])=>'<span style="left:'+100*(a-1)/n+'%;width:'+100*(b-a+1)/n+'%"></span>').join('')
  const last=searchResult.at(-1)?.[1]
  $('windows').innerHTML='<div><strong>'+count+' / '+n+' starts passed</strong> · '+(n-count-rest)+' failed · '+rest+' unchecked</div>'+(count?'<div class="row"><span>Passing steps</span>'+searchResult.map(([a,b])=>'<button data-step="'+b+'" title="Take over at step '+b+'">'+a+(b===a?'':'–'+b)+'</button>').join('')+'</div>'+button('useLast','Try latest · '+last,'arrow','soft'):'<span>Change the proposed rules or review the checks.</span>')
  function use(i){
   stopCase();caseData.from=i;$('from').value=i
   revision=recorder().run(caseData,true);receipt=recorder().guard(caseData,caseData.seed)
   cursor=i;renderCase()
  }
  if(count)$('useLast').onclick=()=>use(last)
  for(let el of $('windows').querySelectorAll('[data-step]'))el.onclick=()=>use(Number(el.dataset.step))
 }
 sweeping=requestAnimationFrame(batch)
}
