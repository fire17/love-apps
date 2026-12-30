const quant=(xs,p=.95)=>xs.length?[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1].toFixed(3)+' ms':'—'
function performancePanel(){
 const rows=results.data.map(r=>'<tr><td>'+esc(r.game)+'</td>'+r.median.map(n=>'<td>'+n.toFixed(1)+'</td>').join('')+'</tr>').join('')
 openPanel('Performance','<div id="current"></div><button id="timing" class="soft big"></button><div id="samples"></div><hr><h3>Love and Blood</h3><p>Median nanoseconds per simulation tick. Node on '+esc(results.host.join(' · '))+'.</p><table><tr><th>Game</th><th>Blood</th><th>Love</th><th>Timed Love</th></tr>'+rows+'</table><p>Same source, identical Wasm binaries. 18 measured batches of '+results.n.toLocaleString()+' ticks after six warmups. Includes the JavaScript bridge. No drawing or file operations.</p>'+button('raw','Raw measurements','download','soft')+'<div id="wayz"></div>')
 $('raw').onclick=()=>saveJSON('Love-measurements.json',results)
 $('timing').onclick=()=>{metrics=metrics?null:clockset();report()}
 report();clearInterval(clockTimer);clockTimer=setInterval(report,650)
 function report(){
  if(!$('current'))return
  const row=(n,v)=>'<div class="spaced"><span>'+n+'</span><strong>'+v+'</strong></div>'
  $('current').innerHTML=row('Browser frames',paused?'Paused':rate+' FPS')+row('Simulation clock',paused?'Paused':'60 Hz target')+row('Wasm memory',api.memory.buffer.byteLength/1024+' KiB')+row('JS heap estimate',performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1)+' MiB':'Unavailable')+'<p>FPS counts browser animation callbacks. Browser process CPU and GPU use are unavailable here.</p>'
  $('timing').textContent=metrics?'Disable detailed timing':'Enable detailed timing'
  $('samples').innerHTML=metrics?row('p95 frame interval',quant(metrics.gaps))+row('p95 simulation',quant(metrics.steps))+row('p95 draw submission',quant(metrics.paints))+'<table><tr><th>Stage</th><th>Calls</th><th>Total ms</th></tr>'+[0,1,2,3,5].map(i=>'<tr><td>'+esc(nodeLabels()[i])+'</td><td>'+metrics.n[i]+'</td><td>'+metrics.sum[i].toFixed(2)+'</td></tr>').join('')+'</table><small>Live version only. Up to 240 recent samples for percentiles. Contact includes scoring and event rules. Tiny intervals can round to zero.</small>':'<p>Timing each stage adds overhead. Stage timers are currently off.</p>'
 }
 if(results.wayz)$('wayz').innerHTML='<hr><h3>Earlier Canvas and Agent Wayz</h3><p>'+esc(results.wayz.summary)+'</p>'
}
