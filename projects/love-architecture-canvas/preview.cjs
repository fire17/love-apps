const {chromium}=require(process.env.PLAYWRIGHT_CORE||'../build-love/uitest/node_modules/playwright-core')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--no-first-run']})
try{
 const p=await b.newPage({viewport:{width:1440,height:900},offline:true})
 p.setDefaultTimeout(4000)
 p.on('pageerror',e=>console.log(e.stack?.slice(0,500)))
 await p.goto(require('url').pathToFileURL('Love-Architecture-Canvas.html').href)
 const shot=name=>p.screenshot({path:name+'.png',animations:'disabled'})
 await p.evaluate(()=>document.fonts.ready)
 await shot('initial')
 await p.setViewportSize({width:390,height:844});await shot('small')
 await p.setViewportSize({width:1280,height:780});await shot('laptop')
 await p.locator('[data-node="wiki.lookup"]').click();await shot('inspect')
 await p.locator('#close').click();await p.locator('#suggest').click();await shot('proposal');await p.locator('#stage').click()
 await p.waitForTimeout(4200);await shot('pair')
 await p.locator('#review').click();await shot('release')
}finally{await b.close()}
})().catch(e=>{console.log(e.message.slice(0,450));process.exitCode=1})
