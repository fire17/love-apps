const remoteDevices=new Map()
function shutdown(){remoteDevices.clear()}
function prune(){
 const keep=new Set([...groups(live.plan),...groups(draft.plan)])
 for(const k of remoteDevices.keys())if(!keep.has(k))remoteDevices.delete(k)
}
function workerCount(){return new Set(remoteDevices.values()).size}
async function dispatch(name,q){
 const response=await fetch('/deliver',{method:'POST',headers:{'content-type':'application/json','x-love-session':'@@TOKEN@@'},body:JSON.stringify({name,q}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(30000)})
 if(!response.ok)throw Error('Local process server unavailable. Reopen the new session URL.')
 const r=await response.json()
 if(r.error)throw Error(r.error)
 remoteDevices.set(name,r.pid)
 return r.receipt
}
