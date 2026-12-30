'use strict';
// The private journal commits one ordered command and receipt before the HTTP
// response. A fresh Love process reconstructs state from those commands.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {channel:diagnostics}=require('node:diagnostics_channel');
const {CheckoutChannel}=require('./channel.cjs');
const observations=diagnostics('love.checkout.commit');
const sha=data=>createHash('sha256').update(data).digest('hex');
const digest=(prior,e)=>sha(JSON.stringify([prior,e.order,e.id,e.data,e.sha,e.remember,e.view]));
const validHash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const validID=x=>typeof x==='string'&&/^[A-Za-z0-9:._-]{1,100}$/.test(x);
function privatePath(dir) {
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const file=path.join(dir,'checkout.sqlite');
  const check=(entry,folder)=>{
    const stat=fs.lstatSync(entry);
    if(stat.isSymbolicLink()||stat.uid!==process.getuid()||(stat.mode&0o077)||
       (folder?!stat.isDirectory():(!stat.isFile()||stat.nlink!==1)))
      throw Error('Use a private checkout folder and a regular database file owned by this account.');
  };
  check(dir,true);
  try {fs.closeSync(fs.openSync(file,'wx',0o600))}
  catch(error){if(error.code!=='EEXIST')throw error}
  check(file,false);
  return file;
}
function openStore(dir) {
  let sqlite;
  try {sqlite=require('node:sqlite')}catch{throw Error('Saved carts require Node with node:sqlite. Use node host.cjs for a temporary cart.')}
  return new sqlite.DatabaseSync(privatePath(dir));
}
class DurableCheckout extends CheckoutChannel {
  constructor({directory,...options}) {
    super(options);
    this.database=openStore(directory);
    this.position=0;
    this.tail='';
    try {
      const db=this.database;
      // A second server may not replay and write a stale in-memory cart.
      db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=150; PRAGMA locking_mode=EXCLUSIVE; PRAGMA synchronous=FULL; BEGIN EXCLUSIVE;');
      const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(x=>x.name);
      const binary=sha(fs.readFileSync(this.bin));
      if(!tables.length) {
        db.exec(`CREATE TABLE cart_header (
          format INTEGER PRIMARY KEY CHECK(format=1), binary TEXT NOT NULL,
          entries INTEGER NOT NULL, tail TEXT NOT NULL
        ) STRICT;
        CREATE TABLE cart_commands (
          seq INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, data TEXT NOT NULL,
          reply TEXT NOT NULL, remember INTEGER NOT NULL, view INTEGER NOT NULL
        ) STRICT;`);
        db.prepare("INSERT INTO cart_header VALUES(1,?,0,'')").run(binary);
      } else if(tables.join(',')!=='cart_commands,cart_header') {
        throw Error('Unknown saved cart format.');
      }
      const header=db.prepare('SELECT * FROM cart_header WHERE format=1').get();
      if(!header||header.binary!==binary)throw Error('This saved cart requires its matching Love executable.');
      for(const r of db.prepare('SELECT * FROM cart_commands ORDER BY seq').iterate()) {
        const command=JSON.parse(r.data);
        if(command.action!=='status')this.position++;
        if(r.seq!==this.log.length+1||!validID(r.id)||!validHash(r.reply)||
          typeof command.action!=='string'||typeof command.argument!=='string'||
          JSON.stringify({action:command.action,argument:command.argument})!==r.data||
          Buffer.byteLength(r.data)>=2048||r.view!==this.position||![0,1].includes(r.remember))
          throw Error('Saved checkout record is incomplete.');
        const item={order:r.seq,id:r.id,data:r.data,sha:r.reply,remember:!!r.remember,view:r.view};
        this.tail=digest(this.tail,item);
        this.log.push(item);
        if(item.remember)this.index.set(item.id,item);
      }
      if(header.entries!==this.log.length||this.tail!==header.tail)throw Error('Saved checkout history differs from its recorded state.');
      db.exec('COMMIT');
      this.loaded=this.log.length;
      this.insert=db.prepare('INSERT INTO cart_commands(seq,id,data,reply,remember,view) VALUES(?,?,?,?,?,?)');
      this.advance=db.prepare('UPDATE cart_header SET entries=?,tail=? WHERE format=1 AND entries=? AND tail=?');
    } catch(err) {
      this.database.close();
      if(err.errcode===5)throw Error('Another Checkout server owns this cart. Use its open window or stop it first.');
      throw err;
    }
  }
  commit(job,line) {
    const {action}=JSON.parse(job.data);
    if(action==='status'&&!job.remember)return;
    const entry={order:this.log.length+1,id:job.id,data:job.data,sha:sha(line),
      remember:job.remember,view:this.position+(action==='status'?0:1)};
    const next=digest(this.tail,entry);
    const report=phase=>{
      if(observations.hasSubscribers)observations.publish({phase,order:entry.order,view:entry.view,action});
    };
    const db=this.database;
    db.exec('BEGIN IMMEDIATE');
    try {
      this.insert.run(entry.order,entry.id,entry.data,entry.sha,Number(entry.remember),entry.view);
      if(this.advance.run(entry.order,next,this.log.length,this.tail).changes!==1)throw Error('Checkout journal head changed');
      report('staged');
      db.exec('COMMIT');
    } catch(err) {
      if(db.isTransaction)db.exec('ROLLBACK');
      throw err;
    }
    report('committed');
    this.tail=next;
    this.position=entry.view;
    if(entry.remember){entry.line=line;this.index.set(entry.id,entry)}
    this.log.push(entry);
    this.stats.committed++;
  }
  async close() {
    await super.close();
    if(this.database){
      this.database.close();
      this.database=null;
    }
  }
}
module.exports={DurableCheckout};
