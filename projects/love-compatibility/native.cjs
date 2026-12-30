'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {suites,assemble,inventory,verify,digest,fileSHA}=require('./test-plan.cjs');
const spec=require('./plan.json');
const flags=['tree','stock','love','stock-std','love-std','out','tmp','snapshots'];
const {values:opts}=parseArgs({options:Object.fromEntries(flags.map(k=>[k,{type:'string'}]))});
if(!opts.stock || !opts.love) {
  console.error('node native.cjs --stock PATH --love PATH [--tree DIR] [--stock-std DIR --love-std DIR] [--out NEW_DIR] [--tmp DIR] [--snapshots DIR]');
  process.exit(2);
}
const source=path.resolve(opts.tree||path.join(__dirname,'..','Love'));
const output=path.resolve(opts.out||('native-'+Date.now()));
const temp=path.resolve(opts.tmp||os.tmpdir());
const write=(name,data)=>fs.writeFileSync(path.join(output,name),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');
const saveJSON=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const report={schema:1,started:new Date().toISOString(),host:{platform:process.platform,arch:process.arch,
  kernel:os.release(),node:process.version},upstream:spec.upstream,plan:fileSHA(path.join(__dirname,'plan.json')),
  freshVerdicts:true,compiledCache:opts.snapshots?'private copies of prior per-tool stores':'new per-tool stores',
  jobs:1,tools:{},suites:{},complete:false,success:false};
fs.mkdirSync(output);
const save=()=>write('report.json',report);
save();
function getRun(db) {
  const dir=path.join(db,'test-runs');
  const fn=fs.existsSync(dir)?fs.readdirSync(dir).filter(n=>/^run-\d+\.json$/.test(n)).sort().at(-1):null;
  return fn ? saveJSON(path.join(dir,fn)) : {seq:0};
}
function getTimes(db) {
  const file=path.join(db,'test-runs','timings.json');
  return fs.existsSync(file)?saveJSON(file):{tick:0,entries:[]};
}
const tools=['stock','love'];
function initTools(){
  for(const key of tools) {
    const binary=path.resolve(opts[key]);
    const std=path.resolve(opts[key+'-std']||path.join(path.dirname(binary),'std-store'));
    const info=spawnSync(binary,['--version'],{encoding:'utf8',timeout:30000});
    if(info.status!==0) throw Error('Cannot start '+key+' compiler');
    report.tools[key]={binary:path.basename(binary),sha256:fileSHA(binary),version:info.stdout.trim()||info.stderr.trim(),
      sysroot:fileSHA(path.join(std,'sysroot.k2'))};
  }
  assert.notEqual(report.tools.stock.sha256,report.tools.love.sha256,'Two distinct compiler builds are required');
  save();
}
function execute(suite,key,record) {
  const runDir=fs.mkdtempSync(path.join(temp,'love-check-'));
  const dir=path.join(runDir,'source'),db=path.join(runDir,'db');
  const before=spec.suites[suite],binary=path.resolve(opts[key]);
  const std=path.resolve(opts[key+'-std']||path.join(path.dirname(binary),'std-store'));
  const name=suite+'-'+key;
  let ok=false;
  try {
    const built=assemble(source,dir,suite);
    assert.equal(built.sha256,before.sha256,'Input drift from plan.json');
    record.input=built;
    if(opts.snapshots) {
      const original=path.join(path.resolve(opts.snapshots),suite+'-'+(key==='love'?'lovec':'blood-stock'));
      fs.cpSync(original,db,{recursive:true,mode:fs.constants.COPYFILE_FICLONE});
    }
    const prior=getTimes(db),seq=getRun(db).seq;
    const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('BLOOD_') ||
            ['BLOOD_CC','BLOOD_WASM_LD'].includes(k)));
    Object.assign(env,{BLOOD_DB:db,BLOOD_NO_VERDICT_CACHE:'1',BLOOD_JOBS:'1',
      BLOOD_STD_STORE:suite==='stdlib'?'0':std,TMPDIR:runDir,TMP:runDir,TEMP:runDir,XDG_CACHE_HOME:runDir});
    record.args=['test',...suites[suite].targets,'--offline','--timeout',String(suites[suite].timeout)];
    save();
    console.log('Testing '+name+' ('+before.ids.length+' cases)');
    const result=spawnSync(binary,record.args,{cwd:dir,env,encoding:'utf8',maxBuffer:16*1024*1024,
      timeout:3600000,windowsHide:true});
    const clean=v=>(v||'').replaceAll(runDir,'<scratch>');
    const log=clean(result.stdout),stderr=clean(result.stderr);
    write(name+'.log',log);
    write(name+'.err',stderr);
    record.exit=result.status;
    record.stdout=digest(log);
    record.stderr=digest(stderr);
    if(result.error) throw result.error;
    const run=getRun(db);
    if(run.seq!==seq+1) throw Error('No fresh run record');
    record.run=run;
    if(result.status!==0) throw Error('Compiler exited '+result.status);
    record.observed=verify(run,prior,getTimes(db),before.ids);
    assert.equal(inventory(dir).sha256,before.sha256,'Sources changed during tests');
    ok=true;
  } catch(error) {
    record.error=error.message;
  } finally {
    record.ok=ok;
    save();
    fs.rmSync(runDir,{recursive:true,force:true,maxRetries:3});
  }
  console.log(name+' '+(ok?'passed':record.error));
}
try{
  initTools();
  for(const name of Object.keys(suites)) {
    const s=report.suites[name]={expected:spec.suites[name].ids.length};
    for(const key of tools) execute(name,key,s[key]={});
    s.sameIDs=s.stock.ok&&s.love.ok&&s.stock.observed.executedIDs===s.love.observed.executedIDs;
    s.sameStdout=s.stock.stdout!==undefined&&s.stock.stdout===s.love.stdout;
    s.sameStderr=s.stock.stderr!==undefined&&s.stock.stderr===s.love.stderr;
    s.sameSourceHead=s.stock.ok&&s.love.ok&&s.stock.run.head===s.love.run.head;
    s.success=s.sameIDs&&s.sameSourceHead&&s.sameStdout&&s.sameStderr;
    save();
  }
  report.complete=true;
  report.success=Object.values(report.suites).every(s=>s.success);
} catch(error) {
  report.error=error.message;
  console.error(error.message);
} finally {
  report.finished=new Date().toISOString();
  save();
  console.log(path.join(output,'report.json'));
  if(!report.success) process.exitCode=1;
}
