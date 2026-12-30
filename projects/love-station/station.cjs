'use strict'
// Local launcher. The kit never downloads, uploads or installs dependencies.
const {spawnSync}=require('node:child_process')
const fs=require('node:fs'), path=require('node:path')
const os=require('node:os')
const root=__dirname
const win=process.platform==='win32'
const kit=path.resolve(process.env.LOVE_KIT||path.join(root,'SDK'))
const exe=(name)=>path.join(kit,'bin',name+(win?'.exe':''))
const repo=path.join(root,'Projects','Love','love')
function run(program,args,cwd,env=process.env){
  const child=spawnSync(program,args,{stdio:'inherit',cwd,env})
  if(child.error) throw child.error
  if(child.status!==0) throw Error('The command did not complete. '+(child.signal || child.status))
}
function main(){
 const action=process.argv[2]||'map'
 if(action==='map'||action==='snake'){
   const py=win?'py':'python3'
   const args=win?['-3','-X','utf8']:['-X','utf8']
   if(action==='map') return run(py,[...args,'wayz.py','demo'],path.join(root,'Agent-Wayz'))
   console.log('Open http://127.0.0.1:51983/ to play. Ctrl+C stops the server.')
   return run(py,[...args,'-m','http.server','51983','--bind','127.0.0.1'],path.join(root,'Projects','Snake','docs'))
 }
 if(action==='native'){
   const cwd=path.join(root,'Agent-Wayz','unity')
   if(!fs.existsSync(path.join(cwd,win?'unity-host.exe':'unity-host')))throw Error('Build this host first with node station.cjs build.')
   return run(process.execPath,['launch.cjs','--fast'],cwd)
 }
 if(!['build','compare','test','run'].includes(action)) throw Error('Use map, snake, build, native, compare, test or run.')
 if(!fs.existsSync(exe('lovec')))throw Error('Extract the matching SDK under SDK/ or set LOVE_KIT to its root. See START-HERE.html.')
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'Love-kit-'))
 try{
  const env={...process.env,LOVE_KIT:kit,BLOOD_STD_STORE:path.join(kit,'std-store'),BLOOD_DB:path.join(temp,'db'),BLOOD_JOBS:'2'}
  if(win){env.BLOOD_CPU='x86-64';env.BLOOD_WIN_DIRECT_LLD='1'}
  if(action==='build'){
   const dir=path.join(root,'Agent-Wayz','unity')
   run(process.execPath,['build-native.cjs'],dir,env)
   return run(process.execPath,['test-unity.cjs'],dir,env)
  }
  if(action==='compare'){
    const report=path.join(root,'Verification','results-'+Date.now()+'.json')
    console.log('Local report',report)
    return run(process.execPath,['compare/run.cjs','--check','--love',exe('lovec'),'--love-std',env.BLOOD_STD_STORE,'--blood',path.join(kit,'baseline','bin',win?'blood.exe':'blood'),'--blood-std',path.join(kit,'baseline','std-store'),'--out',report],repo,env)
  }
  if(action==='test'){
    run(exe('lovec'),['test','core','dispatch','drive','flow','supervisor','--timeout','480'],repo,env)
    run(exe('lovec'),['test','game','--timeout','480'],path.join(root,'Projects','Snake'),{...env,BLOOD_DB:path.join(temp,'snake')})
  }
  run(exe('lovec'),['run','studio.main'],repo,env)
 }finally{fs.rmSync(temp,{recursive:true,force:true,maxRetries:3})}
}
try{main()}catch(err){console.error(err.message);process.exitCode=1}
