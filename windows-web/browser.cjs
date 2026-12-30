const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base='https://windows.test/'
const probes={
  'love-snake':['src/love-snake/docs','index.html',async p=>{
    await p.click('#solo')
    await p.waitForFunction(()=>mode==='solo' && stepCount>12)
    await p.keyboard.down('Space')
    await p.waitForFunction(()=>stepCount>22)
    await p.keyboard.up('Space')
  }],
  'love-atlas':['src/love-atlas/site','atlas.html',async p=>{
    await p.fill('#query','מה זה ה-love engine?')
    await p.press('#query','Enter')
    await p.waitForSelector('[data-id="turn"]')
    await p.click('#dismiss')
    await p.click('[data-id="turn"] .into')
    assert.match(await p.innerText('#impl'),/priv fn turn/)
  }],
  'love-design':['src/love-design/docs','index.html',async p=>{
    await p.click('[data-do="taskrelay"]')
    await p.click('[data-do="reveal"]')
    assert.ok((await p.innerText('#name0')).length)
    await p.click('[data-do="vote0"]')
    assert.match(await p.innerText('#notice'),/נשמר/)
  }],
  'architecture-filter':['projects/architecture-filter/docs','index.html',async p=>{
    await p.waitForSelector('[data-a="detail"][data-v="W1"]')
    await p.click('[data-a="mode"][data-v="sources"]')
    assert.match(await p.innerText('body'),/See orders offline/)
    assert.match(await p.innerText('body'),/Use SQLite/)
  }],
  'love-flow-studio':['projects/love-flow-studio/docs','index.html',async p=>{
    await p.locator('#tape').filter({hasText:/sales 36/}).waitFor()
    await p.click('#send')
    await p.locator('#tape').filter({hasText:/sales 72/}).waitFor()
  }],
  'love-bridge':['src/love-bridge/docs','index.html',async p=>{
    await p.click('#run')
    assert.equal(await p.innerText('#route'),'bus')
    await p.click('label:has(input[value=index])')
    await p.click('#run')
    assert.equal(await p.innerText('#route'),'No peer route')
  }]
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-background-networking']})
  console.log(process.platform,process.arch,'Chrome',browser.version())
  const results=[]
  try{
    for(const [id,[root,start,probe]] of Object.entries(probes)){
      const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}})
      page.setDefaultTimeout(15000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/*',route=>{
        const url=new URL(route.request().url())
        if(url.origin+'/'!==base)return route.abort()
        const file=path.resolve(root,'.'+url.pathname)
        if(!file.startsWith(path.resolve(root)+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:'Missing'})
        return route.fulfill({path:file})
      })
      try{
        await page.goto(base+start)
        await probe(page)
        assert.deepEqual(errors,[])
        results.push([id,'PASS'])
      }catch(e){
        console.log(id,e.message,errors)
        results.push([id,'FAIL'])
      }finally{await page.close()}
      console.log(...results.at(-1))
    }
  }finally{await browser.close()}
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Windows Chrome\n'+results.map(([id,result])=>'- '+id+' — '+result).join('\n')+'\n')
  if(results.some(([,r])=>r==='FAIL')) process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
