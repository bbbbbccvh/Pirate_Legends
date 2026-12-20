import {stations} from './carpentry.js'
let el,points,water,level,heading,note,pointer,meter
function init(){
 el=document.createElement('aside');el.id='bilge'
 el.innerHTML=`<svg viewBox="0 0 64 105" aria-hidden="true">
 <path d="M32 3Q4 17 10 69L15 96Q32 102 49 96L54 69Q60 17 32 3Z" fill="#204051" stroke="#dcaa63" stroke-width="2"/>
 <path d="M32 9Q9 26 15 68L19 91Q32 95 45 91L49 68Q55 26 32 9Z" fill="#563635" stroke="#efcc8d"/>
 <path d="M32 13V95M15 42H49M15 66H49M20 86H44" stroke="#d8a663" opacity=".8" fill="none"/>
 <circle cx="32" cy="48" r="4" stroke="#e9b55b" fill="#311e27"/>
 ${stations.map(o=>`<g transform="translate(${32+(o.i<3?-1:1)*[14,21,18][o.i%3]} ${[29,54,78][o.i%3]})"><circle r="5.8"/><path d="M-3 -3L3 3M-3 3L3 -3" stroke-width="2.1" /></g>`).join('')}
 </svg><div><b></b><small></small><div class="tide"><i></i></div><strong></strong></div>`
 pointer=document.createElement('div');pointer.id='leakPin'
 pointer.innerHTML='<svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21" fill="#0b1825" stroke="#f98946" stroke-width="2"/><circle cx="25" cy="25" r="21" pathLength="100" stroke-width="5" fill="none" stroke="#71ffe0" transform="rotate(-90 25 25)"/><path d="M13 18L25 28 37 18V25L25 35 13 25Z" fill="#ffdb8c"/></svg>'
 document.getElementById('hud').append(el,pointer)
 points=el.querySelectorAll('g');water=el.querySelector('i');level=el.querySelector('small')
 heading=el.querySelector('b');note=el.querySelector('strong');meter=pointer.querySelector('circle:last-of-type')
}
function write(el,s){if(el.textContent!==s)el.textContent=s}
export function damagePanel(show,d,o,care,wood,cam,spot,t){
 if(!el)init()
 pointer.hidden=true;el.hidden=!show||!d.open
 if(el.hidden)return
 let n=0
 for(const p of stations){
  const hit=!!(p.bit&d.open)
  if(hit)n++
  points[p.i].classList.toggle('breached',hit)
  points[p.i].classList.toggle('sealed',!!(p.bit&d.patched))
 }
 el.classList.toggle('critical',d.flood>=65)
 write(heading,n===1?'1 Leck':n+' Lecks')
 write(level,'Wasser · '+Math.floor(d.flood)+' %')
 water.style.width=d.flood+'%'
 write(note,care.job?'Flicken · '+Math.floor(care.job.progress*100)+' %':o?o.ready?wood?'R halten · 1 Holz':'R halten · Tuch':o.name:'R · An Deck')
 if(!o||care.pending)return
 spot.y+=.75+.09*Math.sin(t*4)
 spot.project(cam)
 if(spot.z>1||spot.z< -1||Math.abs(spot.x)>.95||Math.abs(spot.y)>.9)return
 pointer.hidden=false;pointer.style.left=50+50*spot.x+'%';pointer.style.top=50-50*spot.y+'%'
 meter.setAttribute('stroke-dasharray',100*(care.job?.progress||0)+' 100')
}
