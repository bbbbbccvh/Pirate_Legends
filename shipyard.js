import {item} from './items.js'

// Bow points left. The lower edge is port, the upper edge starboard.
function dockPlan(boat,tier){
 const planks=Array.from({length:9},(_,i)=>'<path d="M37 '+(36+i*8)+'h240" />').join('')
 const marks=Array.from({length:6},(_,i)=>{
  const mask=1<<i,x=[90,143,224][i%3],y=68+(i<3?1:-1)*(i%3===0?32:38)
  let mark='<circle r="4.3" fill="#6ef2d4" stroke="#102832" stroke-width="2.4"/>'
  if(boat.open&mask)mark='<circle r="11" fill="#ef5435" stroke="#ffc46d" stroke-width="1.5"/><path d="M-5-5L5 5M-5 5L5-5" fill="none" stroke="#fff7d9" stroke-width="3"/>'
  else if(boat.patched&mask)mark='<g transform="rotate(-20)" fill="#efbc66" stroke="#493021" stroke-width="1.6"><path d="M-10-6H10V6H-10Z M-10 0H10"/><path d="M-7-3h1M6 3h1" stroke-width="2.5"/></g>'
  return '<g transform="translate('+x+' '+y+')">'+mark+'</g>'
 }).join('')
 const sides=[1,-1].map(s=>{
  let ports=''
  for(let i=0;i<3+tier;i++)ports+='<path d="M'+(108+i*92/(2+tier))+' 26v14" stroke="#2b2229" stroke-width="8"/><path d="M'+(108+i*92/(2+tier))+' 26v12" stroke="#8ca7a9" stroke-width="4"/>'
  return '<g transform="translate(0 '+(s<0?136:0)+') scale(1 '+s+')">'+ports+
   '<path d="M30 68Q60 34 119 31Q187 26 256 35" fill="none" stroke="#ffd484" stroke-width="2.3"/><path d="M57 60Q90 34 220 44" fill="none" stroke="#fdd888" stroke-width="1.6"/><path d="M220 38l4 15h28l-1-12Z" fill="#572e26"/><circle cx="248" cy="37" r="3" fill="#ffdd77"/></g>'
 }).join('')
 const masts=[95,167,...(tier>0?[209]:[])].map(x=>
  '<g transform="translate('+x+' 68)"><path d="M0-29V29" stroke="#452421" stroke-width="5"/><path d="M0-29V29" stroke="#cda463" stroke-width="2"/><circle r="10" stroke="#eac375" stroke-width="2" fill="#502d25"/><circle r="5" fill="#c59859"/></g>').join('')
 return `<svg class="dockPlan" viewBox="0 0 280 136" aria-hidden="true">
  <defs>
   <path id="dockShape" d="M29 68Q62 31 115 26Q182 20 261 31Q267 68 261 105Q182 116 115 110Q62 105 29 68Z"/>
   <clipPath id="dockMask"><use href="#dockShape"/></clipPath>
   <linearGradient id="oakDeck" x2="0" y2="1"><stop stop-color="#613726"/><stop offset=".45" stop-color="#dd9147"/><stop offset=".65" stop-color="#c47536"/><stop offset="1" stop-color="#512a21"/></linearGradient>
  </defs>
  <g stroke-linejoin="round" stroke-linecap="round">
   <path d="M10 68H270M145 19V116" stroke="#7ab4ae" stroke-width="1" stroke-dasharray="2 6" opacity=".8"/>
   <use href="#dockShape" stroke="#041821" stroke-width="9"/>
   <use href="#dockShape" fill="url(#oakDeck)" stroke="#d3a257" stroke-width="3"/>
   <g clip-path="url(#dockMask)" stroke="#512e28" stroke-width="1.2" opacity=".6">${planks}</g>
   <path d="M8 68H76" stroke="#40261d" stroke-width="7"/><path d="M8 67H76" stroke="#d7a85a" stroke-width="3"/>
   ${sides}
   <path d="M130 53H115V83H130Z M198 56H182V79H198Z" fill="#3c2925" stroke="#e5b865" stroke-width="2"/>
   <path d="M118 59h9m-9 5h9m-9 5h9m-9 5h9" stroke="#aa673d" stroke-width="2"/>
   ${masts}
   <circle cx="238" cy="68" r="8" stroke="#513127" stroke-width="3" fill="#ce9842"/>
   <path d="M227 68h22M238 57v22M230 60l16 16M230 76l16-16" stroke="#674427" stroke-width="2"/>
   ${marks}
  </g>
 </svg>`
}

const icons={
 rig:'<path fill="#cb373d" d="M22 4h27l-6 6 6 5H22z"/><path d="M21 5v47" stroke="#dda45c" stroke-width="5"/><path fill="#fff2b0" d="M26 17Q48 28 54 47Q37 43 26 48Z"/><path fill="#e1a454" d="M16 23L4 48l12-3Z"/><path fill="#119693" d="M5 51Q31 54 56 49L45 59H15Z"/>',
 plate:'<path fill="#f3b245" d="M6 14L32 4l26 10Q58 47 32 60Q6 47 6 14Z"/><path fill="#50819b" d="M13 18L32 11l19 7Q49 42 32 52Q15 42 13 18Z"/><path fill="#d2f3ed" d="M16 20L31 14v33Q19 37 16 20" stroke="none"/><path fill="#fee293" d="M32 20l8 10-8 12-8-12Z"/>',
 kit:'<path fill="#d88936" d="M39 21l8 6L18 60l-9-7Z"/><path fill="#8ca6b7" d="M10 18Q26 2 38 9l21 18-11 13-21-19Q19 16 10 18Z"/><path d="M54 23L44 36" stroke="#ffce6b" stroke-width="6"/><path d="M22 13q10-6 20 3" stroke="#fff4dd" fill="none" stroke-width="2"/>'
}
const emblem=id=>icons[id]?'<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#281a29" stroke-linejoin="round" stroke-width="3">'+icons[id]+'</svg>':''
const pips=n=>'<i class="dockPips" aria-label="Stufe '+n+' von 3">'+[1,2,3].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'</i>'
const seconds=n=>((240-45*n)/100).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:2})+' s'

export function shipyard({S,ships,crewNames,armor,offer,launchShip,panel,gold,refit}){
 const b=S.boat,hp=Math.ceil(b.hp),max=armor(),water=Math.ceil(b.flood||0)
 const holes=(b.open||0).toString(2).split('1').length-1
 const needsDock=holes||b.patched||water||hp<max
 const rate=10+Math.ceil((max-hp)/2)+holes*5
 const ship=S.tier,coin=item('gold')
 const label=(title,note)=>'<b>'+title+'</b><small>'+note+'</small>'
 const done=(title,note='')=>'<div class="dockDone">'+title+(note?'<small>'+note+'</small>':'')+'</div>'
 const tierOffer=ship===2?done(ships[ship],'Größtes Schiff der Werft'):
  offer('upgrade',label(ships[ship+1]+' kaufen','+60 Rumpf · +1 Kugel pro Salve'),280+ship*240,()=>{S.tier++;refit();launchShip()})
 const repairs=needsDock?
  offer('refit',item('wood')+label('Trockendock','Rumpf erneuern und Wasser abpumpen'),rate,refit):
  done('✓ Seetüchtig','Kein Schaden am Rumpf')
 const stats=`<div class="dockStats">
  <div class="dockStatus"><b>${ships[ship]}</b><span>${2+ship} Kugeln pro Salve</span></div>
  <div class="dockChart"><small>Steuerbord</small>${dockPlan(b,ship)}<small>Backbord</small></div>
  <div class="dockStatus"><strong>Rumpf</strong><strong>${hp} / ${max}</strong></div>
  <div class="dockBar"><i style="width:${100*hp/max}%"></i></div>
  <div class="dockStatus ${holes||water?'alarm':''}"><span>${holes===1?'1 Leck':holes+' Lecks'}</span><span>${water} % Wasser</span></div>
  <div class="dockOrders">${repairs}${tierOffer}</div>
 </div>`
 function upgrade(id,title,cost,value,unit,apply){
  const lvl=S[id]||0,full=lvl===3
  const detail=value(lvl)+(full?'':' → '+value(lvl+1))+' '+unit
  const name=emblem(id)+label(title+' '+pips(lvl),detail)
  const button=offer(id,name,cost,apply||(()=>{S[id]=lvl+1}),full)
  return full?button.replace(cost+' Gold','Max.'):button
 }
 const gear=[
  upgrade('gun','Kanonen',105+S.gun*65,n=>16+5*n,'Schaden pro Kugel'),
  upgrade('hull','Eichenspanten',80+S.hull*52,n=>max+35*(n-S.hull),'Rumpfstärke',()=>{S.hull++;b.hp+=35}),
  upgrade('rig','Takelage',90+(S.rig||0)*70,n=>(n?'+':'')+9*n+' %','Geschwindigkeit'),
  upgrade('plate','Schutzplatten',115+(S.plate||0)*80,n=>12*n+' %','Schutz vor Kanonen'),
  upgrade('kit','Werkzeug',65+(S.kit||0)*45,seconds,'pro Leck')
 ].join('')
 const crew=crewNames.map((name,i)=>{
  const [person,role]=name.split(', ')
  const bonus=['+3 Knoten','+7 Schwertschaden','+25 Reparatur'][i]
  return S.crew.includes(i)?done(person+' · An Bord',bonus):
    offer('crew'+i,label(person,bonus),120+i*15,()=>{S.crew.push(i);launchShip()}).replace('<button','<button title="'+role+'"')
 }).join('')
 const body=stats+`<div class="dockShop">
  <div class="dockStatus"><h3>Ausbau</h3><b>${coin} ${S.gold} Gold</b></div>
  <div class="dockGear">${gear}</div>
  <h3>Crew anheuern</h3><div class="dockCrew">${crew}</div>
 </div>`
 const previous=document.querySelector('.panel.shipyard')
 const y=previous?.scrollTop
 panel('Fens Werft','<div class="dockLayout">'+body+'</div>'+gold('close','Werft verlassen'),'yard','wide shipyard')
 if(previous){
  const next=document.querySelector('.panel.shipyard')
  next.style.animation='none'
  next.scrollTop=y
 }
}
