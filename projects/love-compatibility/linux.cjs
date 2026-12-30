#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {gzipSync}=require('node:zlib');
const {parseArgs}=require('node:util');
const assert=require('node:assert/strict');
const {inventory,fileSHA,digest}=require('./test-plan.cjs');
const keys=['stock','love','stock-std','love-std','vm','out','tmp','retry-images','prior-report'];
const {values:opts}=parseArgs({options:Object.fromEntries(keys.map(k=>[k,{type:'string'}]))});
if(!opts.stock||!opts.love||!opts.vm) {
  console.error('node linux.cjs --stock PATH --love PATH --stock-std STORE --love-std STORE --vm DIR [--tmp DIR] [--out NEW_DIR]');
  process.exit(2);
}
if(!!opts['prior-report']!==!!opts['retry-images']) throw Error('Provide both --prior-report and --retry-images');
const prior=opts['prior-report']?JSON.parse(fs.readFileSync(opts['prior-report'],'utf8')):null;
const source=path.join(__dirname,'linux','src');
const llvm=process.env.BLOOD_CC||'clang';
const out=path.resolve(opts.out||'emulation-'+Date.now());
fs.mkdirSync(out);
const scratch=fs.mkdtempSync(path.join(path.resolve(opts.tmp||os.tmpdir()),'guest-'));
const tools=['stock','love'],arches=['aarch64','x86_64'];
const report={schema:1,started:new Date().toISOString(),host:{platform:process.platform,arch:process.arch,kernel:os.release()},
  emulation:'QEMU TCG, one virtual CPU, 256 MiB, no network',inputs:inventory(source),
  oracle:{iterations:128,expectedTotal:5640,lastVisible:57,afterCancel:3000},
  tools:{},targets:{},complete:false,success:false};
function save() { fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n') }
const baseEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('BLOOD_')));
Object.assign(baseEnv,{BLOOD_CC:llvm,BLOOD_JOBS:'1',BLOOD_NO_VERDICT_CACHE:'1',TMPDIR:scratch,
  XDG_CACHE_HOME:scratch,ZIG_GLOBAL_CACHE_DIR:path.join(scratch,'zig-global'),
  ZIG_LOCAL_CACHE_DIR:path.join(scratch,'zig-local')});
function clean(s) { return s.replaceAll(scratch,'<scratch>').replaceAll(process.cwd(),'<workspace>') }
function run(cmd,args,cwd=scratch,env=baseEnv,input=null) {
  const r=spawnSync(cmd,args,{cwd,env,input,maxBuffer:32*1024*1024,timeout:180000,killSignal:'SIGKILL'});
  if(r.error) throw r.error;
  if(r.status!==0) throw Error(path.basename(cmd)+' exit '+r.status+' '+clean((r.stderr+' '+r.stdout).slice(-1200)));
  return r.stdout;
}
function prepare(arch) {
  const base=path.resolve(opts.vm,arch),gnu=path.join(base,'gnu');
  const kernel=path.join(base,'boot','vmlinuz-virt');
  const loader=arch==='aarch64'?'ld-linux-aarch64.so.1':'ld-linux-x86-64.so.2';
  const files=['init','lib/'+loader,'lib64/'+loader,'lib/libc.so.6','lib/libm.so.6',
    'lib/libpthread.so.0','lib/libdl.so.2'];
  const root=path.join(scratch,arch);
  for(const f of files) {
    const file=path.join(root,f);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    const runtime=path.join(gnu,f);
    const fallback=path.join(base,'libc','lib',arch+'-linux-gnu',path.basename(f));
    fs.copyFileSync(!fs.existsSync(runtime)&&['lib/libpthread.so.0','lib/libdl.so.2'].includes(f)?fallback:runtime,file);
  }
  const qemu='qemu-system-'+arch;
  const qemuVersion=String(run(qemu,['--version'])).split('\n')[0];
  const boot={kernel:fileSHA(kernel),qemuVersion,guestFiles:inventory(root)};
  return {arch,root,kernel,qemu,files,boot};
}
function exercise(guest,key,record) {
  const {root,arch,kernel,qemu,files}=guest;
  const work=path.join(scratch,key+'-'+arch);
  const ir=path.join(work,'ir');
  const env={...baseEnv,BLOOD_DB:path.join(work,'db'),BLOOD_STD_STORE:report.tools[key].store};
  const target=arch+'-unknown-linux-gnu';
  fs.mkdirSync(work);
  const bin=path.resolve(opts[key]);
  const probe=path.join(work,'probe');
  if(prior) {
    const prev=prior.targets[arch][key];
    const image=path.resolve(opts['retry-images'],key+'-'+arch);
    assert.equal(fileSHA(image),prev.elf,'Retry must preserve the original guest binary');
    assert.equal(fileSHA(kernel),prior.targets[arch].kernel,'Kernel changed');
    assert.equal(fileSHA(bin),prior.tools[key].sha256,'Compiler changed');
    assert.equal(report.tools[key].sysroot,prior.tools[key].sysroot,'Standard store changed');
    record.shards=prev.shards;
    record.ir=prev.ir;
    fs.copyFileSync(image,probe);
  } else {
    console.log('Building '+key+' '+target);
    run(bin,['build','probe.main','--emit','ir','--target',target,'--offline','-o',ir],source,env);
    const shards=fs.readdirSync(ir).filter(n=>n.endsWith('.ll')).sort().map(n=>path.join(ir,n));
    assert(shards.length>0,'No LLVM shards');
    for(const file of shards)
      assert(fs.readFileSync(file,'utf8').includes('target triple = "'+target+'"'),'Unexpected LLVM target');
    record.shards=shards.length;
    record.ir=digest(JSON.stringify(shards.map(f=>[path.basename(f),fileSHA(f)])));
    run(llvm,['-target',target,'-c','-x','ir',...shards],work);
    const objects=fs.readdirSync(work).filter(n=>n.endsWith('.o')).sort();
    assert.equal(objects.length,shards.length);
    run('zig',['cc','-target',arch+'-linux-gnu.2.28','-s',...objects,'-lm','-o',probe],work);
    }
  record.elf=fileSHA(probe);
  fs.copyFileSync(probe,path.join(root,'probe'));
  const archive=run('cpio',['-o','-H','newc'],root,baseEnv,['lib','lib64',...files,'probe',''].join('\n'));
  const initrd=path.join(work,'ramdisk.cpio.gz');
  fs.writeFileSync(initrd,gzipSync(archive));
  const arm=arch==='aarch64';
  const params=['-M',arm?'virt':'q35','-cpu','max','-accel','tcg,thread=single','-m','256M','-smp','1',
    '-kernel',kernel,'-initrd',initrd,'-append','console='+(arm?'ttyAMA0':'ttyS0')+' quiet panic=1 rdinit=/init',
    '-nodefaults','-serial','stdio','-display','none','-monitor','none','-nic','none','-no-reboot'];
  console.log('Booting offline guest '+arch+' '+key);
  const log=String(run(qemu,params,work)).replace(/\r/g,'');
  fs.writeFileSync(path.join(out,arch+'-'+key+'.log'),log);
  const codes=[...log.matchAll(/^LOVE_GRAPH_EXIT=(\d+)$/gm)].map(m=>Number(m[1]));
  assert.equal(codes.length,1,'No unique normal guest exit');
  record.code=codes[0];
  assert.equal(record.code,0,'Guest check failed with code '+record.code);
  record.success=true;
}
try {
  if(prior) {
    assert(prior.complete);
    assert.deepEqual(report.inputs,prior.inputs);
    assert.deepEqual(report.oracle,prior.oracle);
    report.retryOf=fileSHA(opts['prior-report']);
  }
  let sum=0,last;
  for(let i=0;i<128;i++) {last=(Math.floor(i/3)*17%29+1)*3;sum+=last}
  assert.equal(sum,report.oracle.expectedTotal);
  assert.equal(last,report.oracle.lastVisible);
  report.host.clang=String(run(llvm,['--version'])).split('\n')[0];
  report.host.zig=String(run('zig',['version'])).trim();
  for(const key of tools) {
    const bin=path.resolve(opts[key]),store=path.resolve(opts[key+'-std']||path.join(path.dirname(bin),'std-store'));
    const item=report.tools[key]={sha256:fileSHA(bin),sysroot:fileSHA(path.join(store,'sysroot.k2'))};
    Object.defineProperty(item,'store',{value:store,enumerable:false});
  }
  assert.notEqual(report.tools.stock.sha256,report.tools.love.sha256);
  save();
  for(const arch of arches) {
    const guest=prepare(arch),row=report.targets[arch]={...guest.boot};
    for(const key of tools) {
      const record=row[key]={success:false};
      try { exercise(guest,key,record) } catch(error) {
        record.error=clean(error.message);console.error(record.error);
      }
      save();
    }
    row.bothPassed=row.stock.success&&row.love.success;
    row.identicalIR=!!row.stock.ir&&row.stock.ir===row.love.ir;
    row.identicalELF=!!row.stock.elf&&row.stock.elf===row.love.elf;
  }
  assert.deepEqual(inventory(source),report.inputs);
  report.complete=true;
  report.success=arches.every(arch=>report.targets[arch].bothPassed);
} catch(error) {
  report.error=clean(error.message);
  console.error(report.error);
} finally {
  report.finished=new Date().toISOString();
  save();
  fs.rmSync(scratch,{recursive:true,force:true,maxRetries:3});
  if(!report.success) process.exitCode=1;
}
