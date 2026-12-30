export default function banner(count){
 const heart='M0 138C-27 102-169 29-152-67C-136-153-36-147 0-88C54-176 162-130 152-50C141 35 39 95 0 138Z'
 const orbits=Array.from({length:60},(_,i)=>{
    const u=i/60
    return `<path d="${heart}" transform="translate(${Math.round(32*u)} ${Math.round(21*u)}) rotate(${(u*22).toFixed(1)}) scale(${(1-.86*u).toFixed(3)})" opacity="${(.99-.6*u).toFixed(3)}"/>`
 }).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Built with Love. ${count} projects for people and agents." width="1280" height="355" viewBox="0 0 1280 355">
 <defs><radialGradient id="bg" cx=".78" cy=".55" r=".66"><stop stop-color="#461538"/><stop offset=".44" stop-color="#1b1024"/><stop offset="1" stop-color="#0b0a10"/></radialGradient>
 <linearGradient id="g" x2=".94" y2=".4"><stop stop-color="#ffb090"/><stop offset=".4" stop-color="#ff528c"/><stop offset=".7" stop-color="#f052e5"/><stop offset="1" stop-color="#9d72ff"/></linearGradient></defs>
 <rect width="1280" height="355" rx="24" fill="url(#bg)"/>
 <g fill="#fff8ff" font-family="Verdana,sans-serif">
 <text x="66" y="75" font-size="18" font-weight="bold" letter-spacing="4" fill="#ff89aa">LOVE APPS</text>
 <text x="58" y="201" font-size="100" font-weight="bold" letter-spacing="-6">Built with</text>
 <text x="545" y="202" font-size="123" font-family="Georgia,serif" font-style="italic" letter-spacing="-5" fill="url(#g)">Love.</text>
 <text x="66" y="275" font-size="25" fill="#d5cada">${count} projects for people and agents</text>
 <path d="M67 306h671" stroke="url(#g)"/>
 </g>
 <g transform="translate(1010 179) rotate(-13)" stroke="url(#g)" stroke-width="1.8" fill="none">
 <ellipse rx="245" ry="45" stroke-opacity=".5" transform="rotate(-9)"/>${orbits}</g>
 <path fill="#ffd5ea" d="M837 66l3 12 9 3-9 3-3 12-3-12-9-3 9-3zM1183 244l3 12 9 3-9 3-3 12-3-12-9-3 9-3z"/>
 </svg>`
}
