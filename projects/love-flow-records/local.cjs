const http=require('node:http'),crypto=require('node:crypto')
const {fork}=require('node:child_process')
function serve(page){
 const nonce=crypto.randomBytes(24).toString('hex')
 const content=Buffer.from(page.replaceAll('@@TOKEN@@',nonce))
 const pool=createPool()
 let port,idle,count=0,closed=false
 const done=()=>{
  if(closed)return
  closed=true;clearTimeout(idle)
  pool.close();server.close();server.closeAllConnections()
 }
 const touch=()=>{clearTimeout(idle);idle=setTimeout(done,30*60*1000);idle.unref()}
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('Referrer-Policy','no-referrer')
  const reject=(code=404)=>{res.writeHead(code);res.end()}
  const host='127.0.0.1:'+port
  if(req.headers.host!==host||req.socket.remoteAddress!=='127.0.0.1')return reject()
  if(req.method==='GET'&&req.url==='/'){
   touch()
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(content);return
  }
  if(req.method!=='POST'||req.url!=='/deliver'||req.headers.origin!=='http://'+host||req.headers['x-love-session']!==nonce||req.headers['content-type']!=='application/json')return reject()
  if(count>=64)return reject(429)
  count++
  try{
   let length=0,chunks=[]
   for await(const chunk of req){length+=chunk.length;if(length>262144)return reject(413);chunks.push(chunk)}
   const {name,q}=JSON.parse(Buffer.concat(chunks).toString('utf8'))
   if(typeof name!=='string'||!/^[a-zA-Z_][a-zA-Z_0-9.]{0,71}$/.test(name)||q?.service?.process!==name)return reject(400)
   touch()
   const receipt=await pool.dispatch(name,q)
   res.writeHead(200,{'Content-Type':'application/json'})
   res.end(JSON.stringify({pid:pool.pids()[name],receipt}))
  }catch(e){
   if(!res.headersSent){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}))}
  }finally{count--}
 })
 server.listen(0,'127.0.0.1',()=>{port=server.address().port;touch();console.log('Love Flow Studio · http://127.0.0.1:'+port+'/');console.log('Local processes only. Ctrl+C stops this session. Idle timeout is 30 minutes.')})
 process.once('SIGINT',done);process.once('SIGTERM',done)
}
if(process.argv[2]==='--child'&&process.send){
 const call=kernel(Buffer.from(wasm,'base64'))
 process.on('message',({id,q})=>{
  try{process.send({id,data:call('love_deliver',q)})}catch(e){process.send({id,error:e.message})}
 })
 process.on('disconnect',()=>process.exit(0))
}else serve(html)
