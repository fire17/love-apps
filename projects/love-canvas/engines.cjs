const browserTypes=require(process.env.PLAYWRIGHT_CORE||'../build-love/uitest/node_modules/playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
;(async()=>{
 for(let type of (process.env.ENGINE?[process.env.ENGINE]:['firefox','webkit'])){
 let b
 try{
  b=await browserTypes[type].launch({headless:true})
  const p=await b.newPage({viewport:{width:1320,height:840},offline:type!=="webkit"})
  await p.route(/^https?:/i,r=>r.abort());const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,130))})
  const click=id=>p.locator('#'+id).click()
  p.setDefaultTimeout(14000);await p.goto(pathToFileURL('Love-Canvas.html').href)
  await p.locator('#counter').waitFor();await p.waitForTimeout(650)
  await p.screenshot({path:type+'.png'})
  await click('play');await click('tabcompare')
  await p.locator('#skin').selectOption('1')
  let old=await p.locator('#counter').innerText();await click('promote')
  assert.equal(await p.locator('#counter').innerText(),old);assert.match(await p.locator('#versions').innerText(),/v2/)
  await click('project');await click('xoOpen');await click('tabcompare');await click('xinstall')
  assert.match(await p.locator('#flow').innerText(),/Live 9 \/ 9/)
  await click('project');await click('game2');await click('play')
  await p.waitForTimeout(1800);await click('n4');assert.match(await p.locator('#panel').innerText(),/points = [1-9]/)
  assert.deepEqual(errors,[])
  console.log('PASS',type,b.version(),'offline play, pause, change palette, preserve tick, XO swap, Orbit score')
 }catch(e){console.error('FAIL',type,String(e).slice(0,600));process.exitCode=1}
 finally{if(b)await b.close()}
 }
})()
