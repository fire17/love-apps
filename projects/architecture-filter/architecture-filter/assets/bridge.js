// Host-side memory bridge shared by Node and the offline viewer.
function connect(bytes) {
  const w=new WebAssembly.Instance(new WebAssembly.Module(bytes),{}).exports
  w.__wasm_call_ctors?.()
  const alloc=n=>{let p=w.blood_alloc(n,16);if(!p)throw Error('Allocation failed');return p}
  const paths=alloc(800000),coords=alloc(48),lens=alloc(16)
  const u=(p,n)=>new Uint32Array(w.memory.buffer,p,n)
  const d=(p,n)=>new Float64Array(w.memory.buffer,p,n)
  const pick=(rows,topics)=>{
    const r=alloc(Math.max(24,24*rows.length)),o=alloc(4*(rows.length+12))
    u(r,6*rows.length).set(rows.flatMap(x=>[x.side==='what'?0:1,x.level,['now','gated','later'].indexOf(x.phase),topics.indexOf(x.topic),+(x.state==='active'),+(x.role==='user')]))
    return (side=-1,level=-1,phase=-1,topic=-1)=>{
      u(lens,4).set([side+1,level+1,phase+1,topic+1])
      const n=w.af_select(r,rows.length*6,lens,4,o,rows.length+12)
      if(!n)throw Error('Invalid selection')
      const a=[...u(o,n)]
      return {what:a[10],how:a[11],total:a[10]+a[11],histogram:{what:a.slice(0,5),how:a.slice(5,10)},ids:a.slice(12).map(i=>rows[i].id)}
    }
  }
  return {pick,board:w.af_board,grid:w.af_grid,wayz:w.af_wayz,link:w.af_link,station:w.af_station,town:()=>d(paths,w.wayz_town(paths,100000)).slice(),curve:(...v)=>[...d(coords,w.af_path(...v,coords,6))]}
}
if(typeof module!=='undefined')module.exports=connect
