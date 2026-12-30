// No model, telemetry or remote requests. Score only public project metadata.
function matchProjects(catalog, goal) {
  const ignore = new Set('a an as and any at build can do for from get give help how i in is it like love make me my of on one two three or project please the this to want what which with would use app'.split(' '))
  function words(s) {
    return [...new Set(s.toLowerCase().split(/[^\p{L}\d]+/u)
      .filter(x=>x && !ignore.has(x)).map(x=>x.length>4?x.replace(/s$/,''):x))]
  }
  const query=words(goal)
  const weights=[10,8,4,2,1]
  return catalog.map(app=>{
    const columns=[app.name+' '+app.id,app.keywords||'',app.summary,app.category+' '+app.platform,app.task].map(words)
    const score=query.reduce((sum,word)=>{
      const i=columns.findIndex(list=>list.includes(word))
      return sum+(i<0?0:weights[i])
    },0)
    return {app,score}
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.app)
}
if(typeof module!=='undefined')module.exports=matchProjects

