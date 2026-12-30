// Examine every candidate boundary. Changes in discrete dynamics need not be monotone.
function spansOf(status){
 const spans=[]
 for(let j=0;j<status.length;j++){
  if(status[j]!==1)continue
  if(j===0||status[j-1]!==1)spans.push([j+1,j+1])
  else spans[spans.length-1][1]=j+1
 }
 return spans
}
function boundaryExplorer(engine,c){
 const results=[]
 return {
  next(){let from=results.length+1;if(from<=c.actions.length)results.push(engine.guard({...c,from},c.seed).status);return results.length},
  results,spans(){return spansOf(results)}
 }
}
if(typeof module!=='undefined')module.exports={spansOf,boundaryExplorer}
