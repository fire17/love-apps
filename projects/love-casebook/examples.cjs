const fs=require('fs'),{raw}=require('./engine.js')
const ws=require('./worlds.json')
const controls=n=>Array(n).fill(-1)
const seed=w=>[...raw(w),...w.hook]
const f='love.case/1'
const records=[
 {format:f,title:'The missed ring',seed:seed(ws[0]),from:36,actions:[...controls(35),[1,0,49,150,2,1,1,0,14,65],...controls(238)],profile:[8,71,49,365,1,0,1,...ws[0].hook],checks:[[61,8,0,1],[163,8,0,2],[265,8,0,3]]},
 {format:f,title:'Four points for one return',seed:seed(ws[1]),from:21,actions:[...controls(20),[...ws[1].rules,2,20,4],...controls(315)],profile:[...ws[1].rules,...ws[1].hook],checks:[[48,8,0,1],[184,8,0,2],[320,8,0,3]]},
 {format:f,title:'A fix that came too late',seed:seed(ws[2]),from:281,actions:[...controls(20),[...ws[2].rules,2,20,4],...controls(380)],profile:[...ws[2].rules,...ws[2].hook],checks:[[72,8,0,1],[176,8,0,2],[280,8,0,3],[384,8,0,4]]}
]
records.push({...records[0],title:'Two passing windows',from:140,profile:[3,85,49,100,1,0,1,0,14,65]})
fs.mkdirSync('cases',{recursive:true})
for(let i=0;i<4;i++)fs.writeFileSync('cases/'+['rings','rally','late','windows'][i]+'.love.json',JSON.stringify(records[i],null,2)+'\n')
