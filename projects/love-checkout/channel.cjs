'use strict';
// One owner for a deterministic Love checkout. One in-flight command per worker.
// Only the optional isolated load lab supplies a journal path. The browser host
// keeps its recovery log in memory, so closing a session still clears the cart.
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {createHash,randomUUID}=require('node:crypto');
const {createInterface}=require('node:readline');
const failure=(message,status=503)=>Object.assign(new Error(message),{status});
const digest=line=>createHash('sha256').update(line).digest('hex');
function encode(command) {
  if(!command||typeof command.action!=='string'||typeof command.argument!=='string')
    throw failure('Expected action and argument',400);
  const line=JSON.stringify({action:command.action,argument:command.argument});
  if(Buffer.byteLength(line)>=2048)throw failure('Command too long',413);
  return line;
}
function validID(id) {return typeof id==='string'&&/^[A-Za-z0-9:._-]{1,100}$/.test(id)}
class Worker {
  constructor(bin,timeout) {
    this.timeout=timeout;
    this.child=spawn(bin,[],{stdio:['pipe','pipe','inherit']});
    this.ended=new Promise(resolve=>this.child.once('close',resolve));
    this.dead=false;
    this.reader=createInterface({input:this.child.stdout});
    this.reader.on('line',line=>{
      const active=this.active;
      if(!active)return this.close();
      this.active=null;
      clearTimeout(active.timer);
      active.resolve(line);
    });
    for(const stream of [this.child,this.child.stdin,this.child.stdout,this.reader])
      stream.on('error',()=>this.close());
    this.child.once('exit',()=>this.close());
  }
  ask(data) {
    if(this.dead||this.active) return Promise.reject(failure('Worker unavailable'));
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>this.close(),this.timeout);
      this.active={resolve,reject,timer};
      this.child.stdin.write(data+'\n',err=>{if(err)this.close()});
    });
  }
  close() {
    if(this.dead)return;
    this.dead=true;
    if(this.active) {
      clearTimeout(this.active.timer);
      this.active.reject(failure('Worker interrupted'));
      this.active=null;
    }
    this.reader.close();
    if(this.child.exitCode===null&&this.child.signalCode===null)this.child.kill('SIGKILL');
  }
}
class CheckoutChannel {
  constructor({bin=path.join(__dirname,'checkout'),capacity=16,timeout=10000,journal=null}={}) {
    if(!Number.isInteger(capacity)||capacity<1||capacity>1024)throw TypeError('Invalid channel capacity');
    this.capacity=capacity;
    this.bin=bin;
    this.timeout=timeout;
    this.path=journal;
    this.log=[];
    this.index=new Map();
    this.waiting=new Map();
    this.jobs=[];
    this.stats={starts:0,restores:0,replayed:0,retries:0,committed:0,duplicates:0,rejected:0,peak:0};
    if(journal&&fs.existsSync(journal)) {
      const content=fs.readFileSync(journal,'utf8');
      if(content&&!content.endsWith('\n'))throw Error('Incomplete checkout journal');
      for(const text of content.split('\n').slice(0,-1)) {
        const item=JSON.parse(text);
        if(!validID(item.id)||this.index.has(item.id)||item.order!==this.log.length+1||
           encode(JSON.parse(item.data))!==item.data||!/^[0-9a-f]{64}$/.test(item.sha))
          throw Error('Invalid checkout journal record');
        this.log.push(item);
        if(item.remember)this.index.set(item.id,item);
      }
    }
  }
  get pending() {return this.waiting.size}
  get pid() {return this.worker?.child.pid}
  async start() {
    if(this.worker&&!this.worker.dead)return;
    if(this.worker)await this.worker.ended;
    if(this.closed)throw failure('Channel closed');
    const next=this.worker=new Worker(this.bin,this.timeout);
    this.stats.starts++;
    for(const item of this.log) {
      const line=await next.ask(item.data);
      if(digest(line)!==item.sha) {
        this.blocked=failure('Recovery mismatch');
        next.close();
        throw this.blocked;
      }
      if(item.remember)item.line=line;
      this.stats.replayed++;
    }
    if(this.log.length)this.stats.restores++;
  }
  request(command,id=randomUUID()) {
    if(this.closed||this.blocked)return Promise.reject(this.blocked||failure('Channel closed'));
    const remember=arguments.length>1&&arguments[1]!==undefined;
    if(!validID(id))return Promise.reject(failure('Invalid request ID',400));
    let data;
    try {data=encode(command)}catch(err){return Promise.reject(err)}
    const waiting=this.waiting.get(id),previous=this.index.get(id);
    if((waiting&&waiting.data!==data)||(previous&&previous.data!==data))
      return Promise.reject(failure('Request ID conflict',409));
    if(waiting){this.stats.duplicates++;return waiting.promise}
    if(this.pending>=this.capacity){
      this.stats.rejected++;
      return Promise.reject(failure('Queue full'));
    }
    let resolve,reject;
    const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
    const job={id,data,resolve,reject,promise,remember};
    this.jobs.push(job);
    this.waiting.set(id,job);
    this.stats.peak=Math.max(this.stats.peak,this.pending);
    if(!this.pumping)void this.pump();
    return promise;
  }
  commit(job,line) {
    // The UI does not need to replay its read-only status calls or retain their replies.
    if(!this.path&&!job.remember&&JSON.parse(job.data).action==='status')return;
    const entry={order:this.log.length+1,id:job.id,data:job.data,sha:digest(line),remember:job.remember};
    if(this.path) {
      let fd;
      try {
        fd=fs.openSync(this.path,'a',0o600);
        fs.writeFileSync(fd,JSON.stringify(entry)+'\n');
        fs.fsyncSync(fd);
      } finally {if(fd!==undefined)fs.closeSync(fd)}
    }
    if(job.remember)entry.line=line;
    this.log.push(entry);
    if(entry.remember)this.index.set(entry.id,entry);
    this.stats.committed++;
  }
  async handle(job) {
    if(this.blocked)throw this.blocked;
    for(let attempt=0;attempt<2;attempt++) {
      if(this.closed)throw failure('Channel closed');
      try {
        await this.start();
        if(this.closed)throw failure('Channel closed');
        const prior=this.index.get(job.id);
        if(prior) {this.stats.duplicates++;return prior.line}
        const line=await this.worker.ask(job.data);
        if(this.closed)throw failure('Channel closed');
        const parsed=JSON.parse(line);
        if(typeof parsed.accepted!=='boolean'||!Number.isSafeInteger(parsed.generation))
          throw failure('Invalid checkout output');
        try {this.commit(job,line)}
        catch {this.blocked=failure('Journal unavailable');throw this.blocked}
        return line;
      } catch(err) {
        this.worker?.close();
        if(this.blocked||this.closed||attempt===1)throw err;
        this.stats.retries++;
      }
    }
  }
  async pump() {
    this.pumping=true;
    while(this.jobs.length){
      const job=this.jobs.shift();
      try {job.resolve(await this.handle(job))}
      catch(err){job.reject(err)}
      finally {this.waiting.delete(job.id)}
    }
    this.pumping=false;
  }
  async close() {
    this.closed=true;
    for(const job of this.jobs.splice(0)) {
      this.waiting.delete(job.id);
      job.reject(failure('Channel closed'));
    }
    this.worker?.close();
    if(this.worker)await this.worker.ended;
  }
}
module.exports={CheckoutChannel};
