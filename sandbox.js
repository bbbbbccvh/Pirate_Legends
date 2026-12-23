import * as T from 'three'
import {createSkyPark} from './skypark.js'
import {skyMoves,spirits} from './skymoves.js'
import {skyView,corsair} from './skyview.js'
import {loadSkin} from './odyskin.js'

const {PI,sin,cos,min,max,hypot}=Math
const packs=[
 ['Hut der Gezeiten','Sammle fünf Himmelssteine und erreiche das Sternentor.','Hut-Boost · Hechten · Dreifachsprung','comp'],
 ['Sonnenrennen','Hol dir 25 Münzen und erreiche das Ziel in 95 Sekunden.','Höheres Lauftempo · Zeitrennen','sailing'],
 ['Geisternacht','Übernimm alle drei Tierarten und bring ihre Kräfte zum Tor.','Tierwechsel · Gleitflug · Panzerstoß','skull']
]
const moves=[
 ['M','Schnellreise auf der Hauptkarte'],['WASD · Shift','Laufen und sprinten'],['Maus ziehen · Pfeile','Kamera drehen, Mausrad zum Zoomen'],
 ['Leertaste','Springen, an Wänden abstoßen oder aus dem Wasser springen'],
 ['3× Sprung im Lauf','Bei jeder Landung wieder springen'],['F halten · Linksklick','Mütze werfen und schweben lassen'],
 ['Sprung → F → Q','Wirf in der Luft, hechte auf die Mütze und spring höher ab. Danach geht Q noch einmal.'],
 ['Q','Am Boden rollen, in der Luft hechten'],['C · Strg','Ducken oder in der Luft stampfen'],
 ['C + Sprung','Im Lauf weit springen, im Stand Rückwärtssalto'],['Richtungswechsel + Sprung','Seitwärtssalto bei schnellem Wechsel'],
 ['C → Sprung','Kurz nach dem Aufprall hochspringen'],['X · I · K','Rundwurf, nach oben oder nach unten werfen'],
 ['W am Mast','Klettern, mit Leertaste abspringen'],['F auf ein Tier · E','Übernehmen und wieder verlassen'],
 ['Krabbe · Rochen · Käfer','Hochsprung, Leertaste zum Gleiten, F für Sprintstoß'],['R · Shift + R','Zur letzten Fundstelle oder zum Start']
]
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const btn=(a,t,c='')=>'<button type="button" class="'+c+'" data-sky="'+a+'">'+t+'</button>'
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export function openSandbox({world,play,exit,toggleSound,muted}){
 const root=document.createElement('div')
 root.id='sky';document.body.append(root)
 const cv=document.createElement('div'),ui=document.createElement('div')
 cv.className='skyCanvas';root.append(cv,ui)
 const {scene,cam}=world,look=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3()
 const signal=new AbortController(),on=(el,event,handler,opts={})=>el.addEventListener(event,handler,{...opts,signal:signal.signal})
 const pirate=corsair()
 let mode=0,game,park,view,phase='menu',actor=pirate,extra=null,busy=false,closed=false,msg='',paused='',expiry=0
 let yaw=0,pitch=.38,zoom=8.1,id,drag=null,acc=0,last=0,age=0,menuAge=0,first=true,winText=''

 const $=sel=>root.querySelector(sel)
 const best=()=>{try{return Number(localStorage.getItem('seas-kronhafen-'+mode))||0}catch{return 0}}
 function use(model){
  actor.model.removeFromParent();actor.hat.removeFromParent()
  actor=model;actor.hat.visible=false;scene.add(actor.model,actor.hat)
 }
 function fx(name,p,text){
  play(name)
  if(name!=='sword')view.spray(p,name==='chest'||name==='victory'?25:7)
  if(text){msg=text;expiry=age+1.6}
 }
 function choose(i){
  mode=i;phase='menu';menuAge=0;expiry=0
  view?.dispose();park?.dispose()
  park=createSkyPark(scene,mode,world)
  game=skyMoves(park,mode,fx)
  view=skyView(scene,park,game)
  game.p.phase=0
  use(actor);first=true;menu()
 }
 async function install(){
  busy=true;msg='Mario wird geladen …';menu()
  try{
   const skin=await loadSkin()
   if(closed){skin.dispose();return}
   extra=skin;use(skin);msg=''
  }catch(e){console.error(e);msg='Mario konnte nicht geladen werden.'}
  finally{busy=false;if(!closed&&phase==='menu')menu()}
 }
 function menu(){
  const ready=!!extra&&extra===actor
  const subtitle=ready?'Mario':'Kapitän Sturmfeder'
  ui.innerHTML='<div class="skyMenu"><div class="skyShelf">'+btn('exit','‹ &nbsp; Hauptmenü','skyReturn')+
   '<div class="skyKicker">Kronhafen &nbsp; / &nbsp; Hauptkarte</div><h1>Sandbox</h1><div class="skyPacks">'+
   packs.map(([name,desc,detail,sym],i)=>btn('pack'+i,icon(sym)+'<span><b>'+name+'</b><small>'+detail+'</small></span><i>0'+(i+1)+'</i>',mode===i?'skySelected':'')).join('')+
   '</div><p>'+packs[mode][1]+(best()?' &nbsp; · &nbsp; Bestzeit '+time(best()):'')+'</p>'+
   '<div class="skyStart">'+btn('start',busy?'Lade Figur …':'Start &nbsp; ›','skyGold')+btn('free','Frei spielen')+btn('guide','Steuerung')+'</div>'+
   '<small>Dein Abenteuer-Spielstand bleibt unverändert.</small></div>'+
   '<aside class="skyOutfit"><b>'+subtitle+'</b><div>'+(extra?btn('switch',ready?'Zum Piraten':'Mario auswählen'):'')+
   '</div><small role="status">'+msg+'</small>'+
   (ready?'<small>© Nintendo · Modell von Random Talking Bush &amp; SciresM</small>':'')+'</aside></div>'
  if(busy)$('[data-sky=free]').disabled=$('[data-sky=start]').disabled=true
 }
 function travel(){
  phase='travel';drag=null;game.keys.clear();game.pressed.clear()
  const labels=world.places.map((a,i)=>btn('jump'+i,a.name))
  ui.innerHTML='<div class="skyVeil"><div class="skyPause skyAtlas"><small>Sandbox · Hauptkarte</small><h2>Schnellreise</h2>'+
    '<div class="skyButtons">'+btn('home','Zum Start des Modpacks','skyGold')+btn('resume','Zurück')+'</div>'+
    '<h3>Kronhafen</h3><div class="skyPlaces">'+labels.slice(0,9).join('')+'</div>'+
    '<h3>Die sieben Meere</h3><div class="skyPlaces">'+labels.slice(9).join('')+'</div></div></div>'
 }
 function warp(i){
  const spot=world.places[i]
  game.checkpoint=spot?park.safe(spot.x,spot.z):{...park.start}
  game.respawn();first=true;yaw=0;pitch=.38;resume()
  msg=spot?spot.name:'Kronhafen · Freihafen';expiry=age+2.6
 }
 function resume(){
  phase='play';msg='';expiry=0;drag=null
  ui.innerHTML='<div class="skyHud"><div class="skyMeter"><b></b><span></span><small></small></div><div class="skyMission"></div>'+
   '<div class="skyTools">'+btn('sound',muted()?'Ton an':'Ton aus')+btn('travel','M · Reise')+btn('pause','Ⅱ &nbsp; Esc')+'</div>'+
   '<div class="skyNotice"></div><div class="skyKeys"><span>WASD &nbsp; Laufen</span><span>Leertaste &nbsp; Sprung</span><span>F &nbsp; Hut</span><span>Q &nbsp; Hechten</span><span>C &nbsp; Stampfen</span><span>H &nbsp; Hilfe</span></div>'+
   '<div class="skyTouch"><span data-touch="KeyW">↑</span><span data-touch="KeyA">←</span><span data-touch="KeyS">↓</span><span data-touch="KeyD">→</span><span data-touch="KeyE">E</span><span data-touch="KeyQ">Q</span><span data-touch="KeyF">F</span><span data-touch="Space">↑</span></div></div>'
  hud();last=performance.now();acc=0
 }
 function start(free=false){
  if(busy)return
  if(free&&!park.free){park.free=true;park.explore()}
  game=skyMoves(park,mode,fx);view.dispose();view=skyView(scene,park,game)
  first=true;yaw=0;pitch=.38;zoom=8.1;resume();play('discovery')
  msg=park.free?'Freies Spiel · M öffnet die Schnellreise zu allen Inseln.':mode===0?'Springe, wirf mit F und hechte mit Q auf die Mütze.':packs[mode][1];expiry=age+5
 }
 function hud(){
  const p=game.p
  $('.skyMeter b').textContent='♥ '.repeat(p.hearts)
  $('.skyMeter span').textContent='✦ '+game.gems.size+' / '+park.stars.length+'    ◉ '+game.coins.size
  $('.skyMeter small').textContent=park.free?'Freies Spiel':(mode===1?'Verbleibend  ':'Zeit  ')+time(mode===1?max(0,95-game.time):game.time)
  let target=park.goal
  if(!game.unlocked){
   if(mode===0)target=park.stars.find((v,i)=>!game.gems.has(i))||target
   if(mode===2)target=game.pets.filter(v=>!game.friends.has(v.kind)).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0]||target
  }
  const theta=Math.atan2(target.x-p.x,p.z-target.z)-yaw,d=hypot(target.x-p.x,target.z-p.z)
  const arrow='↑↗→↘↓↙←↖'[(Math.round(theta*4/PI)+8)&7]
  const progress=game.unlocked?'Sternentor':mode===0?'Himmelssteine  '+game.gems.size+' / 5':mode===1?'Münzen  '+game.coins.size+' / 25':'Tierarten  '+game.friends.size+' / 3'
  $('.skyMission').textContent=park.free?world.places.reduce((a,b)=>hypot(a.x-p.x,a.z-p.z)<hypot(b.x-p.x,b.z-p.z)?a:b).name+'  ·  M Reise':d>250?'M · Zurück zum Freihafen':progress+'  ·  '+arrow+' '+Math.round(d)+' m'
  $('.skyNotice').textContent=age<expiry?msg:p.pet>=0?spirits[game.pets[p.pet].kind]+' · '+['Leertaste zum Hochspringen','Leertaste halten zum Gleiten','F zum Sprintstoß'][game.pets[p.pet].kind]+' · E zurück':p.mode==='swim'?'Leertaste zum Auftauchen · R zurück':game.hat.on?'Q · Zum Hut hechten':game.time<15?'F halten · Hut schweben lassen':''
 }
 function overlay(type){
  if(type==='guide')paused=phase
  phase=type;drag=null;game.keys.clear();game.pressed.clear()
  const guide=type==='guide',over=type==='end',win=game.done
  if(over&&win){
   const record=best()
   winText=(!record||record>game.time)?'Neue Bestzeit':'Deine Zeit'
   if(winText==='Neue Bestzeit')try{localStorage.setItem('seas-kronhafen-'+mode,String(game.time))}catch{}
  }
  ui.innerHTML='<div class="skyVeil"><div class="skyPause"><small>'+packs[mode][0]+'</small><h2>'+
   (guide?'Bewegungen':over?win?'Tor geöffnet!':'Zeit abgelaufen':'Verschnaufpause')+'</h2>'+
   (guide?'<div class="skyGuide">'+moves.map(([key,desc])=>'<div><b>'+key+'</b><span>'+desc+'</span></div>').join('')+'</div>':
    '<p>'+(!over?park.free?'Erkunde die Hauptkarte ohne Zeitlimit. Mit M reist du zu den Inseln.':packs[mode][1]:win?winText+' · '+time(game.time)+' &nbsp; ✦ '+game.gems.size+' &nbsp; ◉ '+game.coins.size:'Versuch es mit einem Weitsprung aus der Rolle.')+'</p>')+
   '<div class="skyButtons">'+(guide?btn('back','Zurück','skyGold'):(over?'':btn('resume','Weiter','skyGold')+btn('guide','Steuerung'))+btn('restart','Neu starten',over?'skyGold':'')+btn('menu','Modpacks')+btn('exit','Hauptmenü'))+'</div></div></div>'
 }
 function back(){
  if(phase==='guide'){if(paused==='menu'){phase='menu';menu()}else if(paused==='play')resume();else overlay('pause')}
  else if(phase==='menu')finish()
  else if(phase==='play')overlay('pause')
  else if(phase==='end')choose(mode)
  else resume()
 }
 function finish(){
  closed=true;signal.abort();cancelAnimationFrame(id)
  view.dispose();park.dispose();pirate.dispose();extra?.dispose()
  root.remove()
  if(DEBUG)delete globalThis.skytest
  exit()
 }
 on(root,'click',e=>{
  const a=e.target.closest('[data-sky]')?.dataset.sky
  if(!a)return
  play('click')
  if(a.startsWith('pack')){if(!busy)choose(+a.at(-1));return}
  if(a==='exit')return finish()
  if(a==='free'||a==='start'||a==='restart')return start(a==='free'||a==='restart'&&park.free)
  if(a==='menu')return choose(mode)
  if(a==='guide'||a==='pause')return overlay(a)
  if(a==='back')return back()
  if(a==='resume')return resume()
  if(a==='sound'){toggleSound();e.target.textContent=muted()?'Ton an':'Ton aus'}
  if(a==='switch'&&!busy){use(actor===extra?pirate:extra);msg='';menu()}
  if(a==='travel')return travel()
  if(a==='home')return warp(-1)
  if(a.startsWith('jump'))return warp(+a.slice(4))
 })
 const press=k=>{game.keys.add(k);game.pressed.add(k)}
 on(window,'keydown',e=>{
  if(e.ctrlKey&&!(e.code==='ControlLeft'||e.code==='KeyF'||e.code==='Space')||e.metaKey||e.altKey)return
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back();return}
  if(e.code==='KeyM'&&!e.repeat&&phase==='travel')return resume()
  if(phase!=='play')return
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyM')return travel()
  if(e.code==='KeyH')return overlay('guide')
  press(e.code)
 })
 on(window,'keyup',e=>game.keys.delete(e.code))
 on(window,'blur',()=>{if(phase==='play')overlay('pause')})
 on(root,'pointerdown',e=>{
  if(phase!=='play')return
  const k=e.target.dataset.touch
  if(k){e.target.setPointerCapture(e.pointerId);press(k);return}
  if(e.target!==cv)return
  cv.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  if(e.button===0&&e.pointerType!=='touch')press('Mouse')
 })
 on(root,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  yaw+=(e.clientX-drag.x)*.005
  pitch=max(.04,min(1.13,pitch+(e.clientY-drag.y)*.005))
  drag.x=e.clientX;drag.y=e.clientY
 })
 const lift=e=>{if(e.target.dataset?.touch)game.keys.delete(e.target.dataset.touch);if(drag?.id===e.pointerId){game.keys.delete('Mouse');drag=null}}
 on(root,'pointerup',lift);on(root,'pointercancel',lift)
 on(cv,'contextmenu',e=>e.preventDefault())
 on(cv,'wheel',e=>zoom=max(4.5,min(14,zoom+e.deltaY*.008)))

 function camera(dt,menu){
  const p=game.p
  if(menu){
   const k=cam.aspect<1?0:1.28
   cam.fov=cam.aspect<1?57:43
   cam.position.set(p.x-k,p.y+1.44,p.z+3.99+.13*cos(menuAge*.46))
   cam.lookAt(p.x-k,p.y+1.04,p.z)
  }else{
   const held=k=>Number(game.keys.has('Arrow'+k))
   yaw+=(held('Right')-held('Left'))*2.15*dt
   pitch=max(.04,min(1.13,pitch+(held('Down')-held('Up'))*1.14*dt))
   cam.fov=54+min(5,max(0,(hypot(p.vx,p.vz)-10)*.6))
   aim.set(p.x,max(.15,p.y+1.08+min(.62,max(-.4,p.vy*.042))),p.z)
   if(first)look.copy(aim)
   else look.lerp(aim,1-Math.exp(-dt*17))
   let d=zoom
   const x=-sin(yaw)*cos(pitch),y=sin(pitch),z=cos(yaw)*cos(pitch)
   for(let j=.85;j<=d;j+=.32){
    const Y=look.y+j*y
    if(park.blocked({x:look.x+x*j,y:Y,z:look.z+z*j})){
     d=max(1.2,j-.36);break
    }
   }
   eye.set(look.x+x*d,look.y+y*d,look.z+z*d)
   cam.position.copy(eye);cam.lookAt(look);first=false
  }
  cam.updateProjectionMatrix()
 }
 function frame(ms){
  if(closed)return
  id=requestAnimationFrame(frame)
  const dt=min(.052,max(0,(ms-last)/1000));last=ms
  if(!['play','menu'].includes(phase))return
  age+=dt
  const menu=phase==='menu'
  if(menu){menuAge+=dt;park.update(menuAge,dt)}
  else{
   acc+=dt
   while(acc>=1/120){
    game.step(1/120,yaw);acc-=1/120
    if(game.reset){game.reset=false;first=true;yaw=0;pitch=.38}
   }
   hud()
  }
  view.update(age,dt,actor,menu)
  camera(dt,menu);world.draw(game.p,dt,mode)
  if(!menu&&(game.done||game.expired))overlay('end')
 }
 choose(0);id=requestAnimationFrame(frame);install()
 if(DEBUG)globalThis.skytest={get phase(){return phase},get mode(){return mode},get run(){return game},get park(){return park},get imported(){return actor!==pirate},cam}
 return {back,finish}
}
