// Original vector illustrations. Pick one with "art", or use a project's initials.
const icons={
snake:'M33 18H16a7 7 0 000 14h29a7 7 0 010 14H26a7 7 0 100 14h5M34 18h2m14-4h1',
bridge:'M4 43h56M12 54V15h4v39m32 0V15h4v39M5 34q6-5 7-13m4 0q15 37 32 0m4 0q3 11 7 13M23 34v9m9-6v6m9-9v9',
dive:'M7 7l43 23-20 4-6 19zM36 39l14 15m-14-2h14V40',
atlas:'M6 15l17-8 18 8 17-8v42l-17 8-18-8-17 8zM23 7v42m18-34v42M15 33l6-7 12 8 13-8',
design:'M10 49L8 57l12-2 32-32-10-10zM35 20l10 10M14 45l7 6M10 22V7m-7 8h14M48 43v16m-8-8h16',
meter:'M6 46a27 27 0 1152 0M18 34a14 14 0 0118-12m-4 19L48 20M35 41a4 4 0 11-8 0 4 4 0 018 0zM12 51h40',
clip:'M20 10h-7q-4 0-4 4v40q0 4 4 4h38q4 0 4-4V14q0-4-4-4H43M22 6h20v11H22zm-2 25h23M20 43h14',
wave:'M6 25v13m9-21v30m9-39v49m9-36v22m9-33v44m9-34v25m8-17v8',
genie:'M5 35h43Q42 51 30 51H22Q13 50 5 35zm8 23h29m4-22q10-13 14-5t-17 13M20 7q-8 6 2 10t1 11M36 3q-8 5-1 10t2 11',
lens:'M43 43l14 14M49 27a21 21 0 11-42 0 21 21 0 0142 0zM14 31l8-6 7 8 11-14',
cart:'M4 9h9l8 32h28l8-23H18m9 36a3 3 0 11-6 0 3 3 0 016 0m22 0a3 3 0 11-6 0 3 3 0 016 0',
plane:'M4 27L59 5 39 58 27 39zM27 39L59 5 18 34v17l10-10',
book:'M32 15Q23 5 5 10v41q16-4 27 4 11-8 27-4V10Q41 5 32 15v40M13 23h11m16 0h10m-37 9h11',
flow:'M5 10h19v16H5zm35 28h19v16H40zM24 18h19q7 0 7 7v13M14 26v14q0 6 7 6h19M34 40l6 6-6 6',
print:'M16 21V6h32v15M14 46H5V21h54v25H48M16 35h32v23H16zm34-7h1m-27 15h16m-16 8h10',
box:'M5 18L32 5l27 13v28L32 59 5 46zM5 18l27 14 27-14M32 32v27M19 12l27 13v8',
cycle:'M10 24a23 23 0 0144 1M54 12v13H41M54 40a23 23 0 01-44-1m0 13V39h13M27 23l14 9-14 9z',
systems:'M7 12h50v13a7 7 0 000 14v13H7V39a7 7 0 000-14zM40 13v6m0 10v6m0 10v6M20 32h8',
plan:'M22 6h20v14H22zM5 44h19v14H5zm35 0h19v14H40zM32 20v12M15 44V32h34v12',
studio:'M24 5h16M27 6v18L7 53q-2 5 4 5h42q6 0 4-5L37 24V6M19 37q8-5 15 0t12 0',
tools:'M14 13h39v40H14zM14 25h39M26 25v28M37 34l7 5-7 6M7 6v12m-6-6h12',
bench:'M7 14h50M7 32h50M7 50h50M18 8v12h6V8zM41 26v12h6V26zM24 44v12h6V44z',
replay:'M13 17a24 24 0 11-3 27M13 5v14h14m5 0v15l10 5',
load:'M5 35h12l7-24 11 44 9-30 5 10h10',
compare:'M5 19h50L45 9m10 10L45 29M59 45H9l10 10M9 45l10-10',
station:'M6 7h21v21H6zm31 0h21v21H37zM6 37h21v21H6zm31 0h21v21H37z'
}
const shades=['#46b4fe','#f78394','#bb93fc','#47e7bd','#9d97ff','#ff9956','#58d7db','#ff9fc9','#a2da68']
export function art(a,i){
 const k=a.art,c=shades[i%shades.length],base=['#102449','#4c162f','#241549','#0b3d3b','#252357','#502516','#103841','#4b1b45','#1c3926'][i%9]
 let body='',seed=991
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const line=(d,stroke=c,width=2,opacity=1)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`
 const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
 let bg=''
 for(let j=0;j<65;j++)bg+=circle(Math.floor(random()*640),Math.floor(random()*320),(random()*1.6).toFixed(2),'#ffffff66')
 if(k==='route'){
    body+='<g transform="rotate(-16 320 160) skewX(7)">'
    for(let j=-7;j<=16;j++)for(let h=-2;h<=8;h++){
      const x=j*48,y=h*54
      body+=`<rect x="${x}" y="${y}" width="${j%4?39:36}" height="${h%3?46:40}" fill="${random()>.5?'#194169':'#255489'}" rx="4" opacity=".55"/>`
    }
    body+='</g>'
    for(let i=0;i<3;i++)body+=line(`M-10 ${220+i*14} Q140 ${134+i*14} 287 ${170+i*14}T668 ${60+i*14}`,'#67caff',3,.44)
    const street='M-35 316L181 253Q197 248 190 230L174 197Q166 178 187 172L276 146Q293 142 299 156L314 181Q320 193 338 188L445 154'
    body+=line(street,'#0a142b',24)+`<g filter="url(#b)">${line(street,c,22)}</g>`+line(street,'#48c3ff',13)+line(street,'#c7fcff',4)+circle(198,169,12,'#efffff')+circle(198,169,6,'#196cea')
    body+=`<ellipse cx="445" cy="156" rx="37" ry="11" fill="#040a29" opacity=".7"/><path d="M445 155Q396 109 396 79a49 49 0 1 1 98 0Q494 111 445 155Z" fill="url(#pin)" stroke="#ffc1c6" stroke-width="2"/>`+circle(445,78,18,'#651f52')+circle(445,76,15,'#381642')
    body+='<g transform="translate(300 164) rotate(19)"><path d="M0-42L37 36 0 20-37 36Z" fill="#0a3170" stroke="#052454" stroke-width="10"/><path d="M0-42L37 36 0 20-37 36Z" fill="#fff"/><path d="M0-42L37 36 0 20Z" fill="#aeeaff"/></g>'
 }else if(k==='browser'){
    for(let j=0;j<15;j++)body+=line(`M-5 ${185+j*15} C200 ${162-j*9} 389 ${361-j*17} 650 ${134+j*11}`,'#ff8fbb',2,.22)
    body+='<g transform="rotate(-8 320 160) skewX(1)">'
    for(let j=2;j>=0;j--)body+=`<rect x="${111+42*j}" y="${77-20*j}" width="323" height="193" rx="19" fill="${['#241124','#8c2b52','#eb6d88'][j]}" stroke="#ff9db1" stroke-width="2"/>`
    body+='<rect x="188" y="86" width="236" height="175" rx="11" fill="url(#pin)"/>'
    for(let j=0;j<3;j++)body+=circle(128+j*14,96,4,['#ff6b8d','#ffca6c','#4fdfbe'][j])
    for(let j=0;j<6;j++)body+=line(`M127 ${125+j*20}h${j%2?37:43}`,j===0?'#ffe0e7':'#89556f',5)
    body+='<circle cx="304" cy="177" r="63" stroke="#ffedd9" stroke-width="4" fill="none"/><path d="M304 114a30 63 0 0 1 0 126a30 63 0 0 1 0-126M241 177h126m-117-31h108m-108 62h108" fill="none" stroke="#ffedd9" stroke-width="4"/><path d="M396 190l73 46-37 5-17 35z" fill="white" stroke="#30152b" stroke-width="6"/></g>'
 }else if(k==='code'){
    for(let j=0;j<20;j++)body+=line(`M-10 ${j*12+72}C161 ${j*9-134} 360 ${j*16+472} 660 ${j*12-40}`,c,1.4,.34)
    body+='<g transform="rotate(-7 320 160)">'+line('M208 102l-67 58 67 58M432 102l67 58-67 58','#e3cfff',16)+'<path d="M320 241Q229 178 229 130C229 79 290 63 320 108C350 63 411 79 411 130Q411 178 320 241Z" fill="url(#pink)" stroke="#f8dcff" stroke-width="3"/>'
    for(let j=0;j<15;j++)body+=`<path d="M320 241Q229 178 229 130C229 79 290 63 320 108C350 63 411 79 411 130Q411 178 320 241Z" fill="none" stroke="#fff" opacity=".42" stroke-width="1.65" transform="translate(320 154)scale(${1-j*.058})translate(-320 -154)"/>`
    body+='</g>'
 }else{
    for(let j=0;j<17;j++){
     const t=(j*11+i*25)%320
     if(i%3===1)body+=line(`M${-280+j*60} 336l345-361M${-280+j*60} -15l345 361`,c,1.3,.16)
     if(i%3===2)body+=`<ellipse cx="320" cy="160" rx="${154+j*18}" ry="${53+j*10}" stroke="${c}" stroke-width="1.4" opacity=".25" fill="none" transform="rotate(${-21+j*.9} 320 160)"/>`
     if(i%3===0)body+=line(`M-12 ${t+90} C177 ${j*8-120} 422 ${j*9+456} 660 ${t-32}`,c,1.5,.33)
    }
    const p=icons[k]?line(icons[k], 'url(#pearl)',4.4):`<text x="32" y="47" font-size="48" font-weight="bold" text-anchor="middle" fill="white">${a.name[0]}</text>`
    body+=`<g transform="rotate(-9 320 160)"><rect x="224" y="64" width="192" height="191" rx="50" fill="${base}" stroke="${c}" stroke-width="2"/><rect x="224" y="57" width="192" height="189" rx="48" fill="url(#glass)" stroke="${c}" stroke-width="3"/><g transform="translate(253 85)scale(2.08)">${p}</g></g>`
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320"><defs>
 <radialGradient id="a" r=".75" cx=".55" cy=".26"><stop stop-color="${c}" stop-opacity=".47"/><stop offset="1" stop-color="${base}"/></radialGradient>
 <linearGradient id="glass" x2=".8" y2="1"><stop stop-color="${c}"/><stop offset=".54" stop-color="${base}"/><stop offset="1" stop-color="#0f0a20"/></linearGradient>
 <linearGradient id="pearl" x2=".4" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="${c}"/></linearGradient>
 <linearGradient id="pin" x2=".65" y2="1"><stop stop-color="#ffb07a"/><stop offset=".53" stop-color="#ff637b"/><stop offset="1" stop-color="#c2205d"/></linearGradient>
 <linearGradient id="pink" x2=".85" y2="1"><stop stop-color="#ffdfce"/><stop offset=".44" stop-color="#ff68cc"/><stop offset="1" stop-color="#6b15f1"/></linearGradient>
 <filter id="b"><feGaussianBlur stdDeviation="14"/></filter></defs><rect width="640" height="320" fill="${base}"/><rect width="640" height="320" fill="url(#a)"/>${bg}${body}</svg>`
}
