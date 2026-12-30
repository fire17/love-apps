'use strict';
// One process and a loopback-only page. Requests can send checkout commands,
// never executable text, paths or build arguments. The server dies with the
// terminal. Start.command enables a private local SQLite recovery log.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {spawn}=require('node:child_process'), {randomBytes}=require('node:crypto');
const token=randomBytes(24).toString('hex');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace('name="love-session" content=""','name="love-session" content="'+token+'"');
const {CheckoutChannel}=require('./channel.cjs');
const flags=require('node:util').parseArgs({options:{open:{type:'boolean'},'state-dir':{type:'string'}}}).values;
const persistent=flags['state-dir']!==undefined;
if(persistent&&!flags['state-dir'])throw Error('Choose a private state directory');
let channel;
try {
  channel=persistent?new (require('./durable.cjs').DurableCheckout)({directory:path.resolve(flags['state-dir'])}):new CheckoutChannel();
} catch(error) {
  console.error('Checkout not opened. '+error.message);
  process.exit(1);
}
const loadFile=path.join(__dirname,'..','Love Load','index.html');
let origin='',stopped=false,version=channel.position||0;
function stop(){
  if(stopped)return;
  stopped=true;
  server.close();
  void channel.close();
}
const server=http.createServer((req,res)=>{
  const deny=(code=403)=>{res.writeHead(code);res.end()};
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  if('http://'+req.headers.host!==origin)return deny();
  if(req.method==='GET'&&req.url==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html.replace('../Love%20Load/index.html','/load'))
  }
  if(req.method==='GET'&&req.url==='/load') {
    return fs.readFile(loadFile,(err,body)=>{
      if(err)return deny(404);
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
      res.end(body);
    });
  }
  if(req.method==='GET'&&req.url==='/favicon.ico')return deny(204);
  if(req.method!=='POST'||req.url!=='/apply'||req.headers.origin!==origin||
    req.headers['x-love-session']!==token||req.headers['content-type']!=='application/json')return deny();
  const chunks=[];let size=0;
  req.on('error',()=>{if(!res.writableEnded)deny(400)});
  req.on('data',data=>{size+=data.length;if(size<2048)chunks.push(data)});
  req.on('end',async()=>{
    if(size>=2048)return deny(413);
    if(stopped)return deny(503);
    let command;
    try {command=JSON.parse(Buffer.concat(chunks).toString('utf8'))}
    catch{return deny(400)}
    try {
      if(typeof command?.action!=='string'||typeof command.argument!=='string')return deny(400);
      const id=req.headers['x-love-request'];
      // A write belongs to the exact view rendered by the caller. Guard
      // admission before the first await so two tabs cannot reserve that view.
      // An idempotent retry can only retrieve its original response.
      const duplicate=id&&(channel.index.has(id)||channel.waiting.has(id));
      if(command?.action!=='status'&&!duplicate) {
        const seen=req.headers['x-love-view'];
        if(seen===undefined)return deny(428);
        if(channel.pending||seen!==String(version))return deny(412);
      }
      const line=await channel.request(command,id);
      if(persistent)version=channel.position;
      else if(!duplicate&&command.action!=='status')version++;
      const receipt=channel.index.get(id);
      if(receipt&&!duplicate)receipt.view=version;
      if(res.destroyed)return;
      res.setHeader('X-Love-View',String(receipt?.view??version));
      res.setHeader('X-Love-Storage',persistent?'sqlite':'memory');
      res.setHeader('X-Love-Loaded',String(channel.loaded||0));
      if(duplicate)res.setHeader('X-Love-Replayed','1');
      res.setHeader('X-Love-Recoveries',String(channel.stats.restores));
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});
      res.end(line);
    } catch(error){
      if(res.destroyed)return;
      const code=error.status||503;
      if(code===503)res.setHeader('Retry-After','1');
      if(error.message==='Queue full')res.setHeader('X-Love-Queue','full');
      deny(code);
    }
  });
});
for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.once(signal,stop);
async function listen() {
 if(persistent)await channel.start();
 if(stopped)return;
 server.listen(0,'127.0.0.1',()=>{
  origin='http://127.0.0.1:'+server.address().port;
  console.log(origin+'/');
  if(flags.open)spawn('/usr/bin/open',[origin+'/']);
 });
}
listen().catch(error=>{
  console.error('Checkout could not restore the saved cart. '+error.message);
  process.exitCode=1;
  stop();
});
