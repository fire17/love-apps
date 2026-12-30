const {execFileSync:run}=require('node:child_process')
const pins=require('./pins.json')
const {mkdirSync}=require('node:fs')
mkdirSync('src',{recursive:true})
for (const id of process.argv.slice(2)) {
  const {repo,sha}=pins[id]
  if(!/^fire17\/[A-Za-z0-9_-]+$/.test(repo)||!/^[a-f0-9]{40}$/.test(sha))throw Error(id)
  const path='src/'+id
  run('git',['init','-q',path])
  const git=(...args)=>run('git',['-C',path,'-c','core.autocrlf=false',...args],{encoding:'utf8'})
  git('fetch','-q','--depth=1','https://github.com/'+repo+'.git',sha)
  git('checkout','-q','--detach','FETCH_HEAD')
  if(git('rev-parse','HEAD').trim()!==sha)throw Error('Wrong source revision')
  console.log(id,sha)
}
