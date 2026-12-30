const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',timeout:120000,args:['--no-first-run','--disable-background-networking']})
 try{
  const names=['Memory','Checkout','Release'],errors=[],network=[]
  const page=await b.newPage({acceptDownloads:true})
  await page.context().setOffline(true)
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(120000)
  await page.goto(pathToFileURL('Love-Workshop.html').href)
  for(const [i,name] of names.entries()){
   await page.locator('#library').selectOption(String(i))
   const got=page.waitForEvent('download')
   await page.locator('#build').click()
   const d=await got
   await d.saveAs('Love-'+name+'.html')
   console.log('Exported',name,d.suggestedFilename())
  }
  await page.context().close()
  for(const name of names){
   const ctx=await b.newContext({offline:true})
   const app=await ctx.newPage()
   app.on('pageerror',err=>errors.push(err.message));app.on('request',r=>{if(!r.url().startsWith('file:'))network.push(r.url())})
   await app.goto(pathToFileURL('Love-'+name+'.html').href)
   const design=JSON.parse(fs.readFileSync('love/lab/designs/'+name.toLowerCase()+'.json')).revisions.at(-1).design
   for(const [i,w] of [{name:'Base',expected:design.plan.expected},...design.worlds].entries()){
    await app.locator('select').selectOption({index:i})
    assert.equal(await app.locator('output').textContent(),design.plan.output+'  →  '+(w.expected||'∅ Empty'))
    assert.match(await app.locator('p').last().innerText(),/^Matches /)
    console.log(name,w.name,JSON.stringify(w.expected))
   }
   await ctx.close()
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[])
  console.log('PASS fresh offline contexts, every World, no external requests')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
