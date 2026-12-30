// Generate a variant, validate it and build a self-contained app using the bundled Love module.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const [title,base='flight',folder='game']=process.argv.slice(2)
const kind=['flight','rally','orbit'].indexOf(base)
if(!title||!title.trim()||title.length>64||kind<0)throw Error('Usage: node new.cjs "Night Flight" flight output-folder')
const project=structuredClone(require('./worlds.json')[kind])
project.title=title;project.rules[4]=(project.rules[4]+1)%3
project.hook=[3,15,530]
fs.mkdirSync(folder)
const file=path.join(folder,'project.love.json')
fs.writeFileSync(file,JSON.stringify(project,null,2))
execFileSync(process.execPath,[path.join(__dirname,'make.cjs'),file,path.join(folder,'index.html')],{stdio:'inherit'})
