import * as T from 'three'
import {samples,speaker} from './speech.js'
import {empire} from './empire.js'
import {loadVoyage,prepareVoyage,joinVoyage,saveVoyage} from './expedition.js'
import {studio} from './studio.js'
import {openWorkshop} from './workshop.js'
import {openSandbox} from './sandbox.js'
let sandbox=null
import {cabinet} from './cabinet.js'
let invincible=false,adminPaused=false
let workshop=null
import {radio,alias} from './radio.js'
import {strongholds} from './strongholds.js'
import {huntAtReef} from './hunt.js'
import {territory,mainland,loadLand,localColliders,east,districts} from './kronhafen.js'
import {shipWake} from './shipwake.js'
import {rescue} from './rescue.js'
import {shipyard} from './shipyard.js'
import {carpentry,breach,leakNear,listAngle,stations} from './carpentry.js'
import {damagePanel} from './damagepanel.js'
import {coopStory} from './coopstory.js'
import {sharedSea} from './fleet.js'
import {online} from './online.js'
import {createMate} from './mate.js'
import {footing} from './footwork.js'
import {cuts} from './dueling.js'
import {motionEffects} from './motionfx.js'
import {bloodEffects} from './blood.js'
import {boatPoint,localPoint,scaleOf,hullClearance,boomLimit,separate,deckHeight,repel,deckClamp} from './collision.js'
import {base,isles,ports,beasts,arc,ships,milestones,ranks,factions,clamp,smooth,dist,az,wrap,lerp,nearest,tide} from './world.js'
import {pirate} from './characters.js'
import {ship,monster,wreck} from './ships.js'
import {island,chest} from './islands.js'
import {createSea} from './sea.js'
import {floatHull,weatherAt,setOceanTime,waterForce} from './weather.js'
import {drawMap} from './map.js'
import {aftermath,holdPosition} from './aftermath.js'
import {adventure,hints} from './adventure.js'
import {fishing} from './fishing.js'
import {finish} from './lighting.js'
import {item} from './items.js'
import {audio} from './audio.js'
const $=id=>document.getElementById(id),icon=id=>'<svg><use href="#'+id+'"/></svg>',key=s=>'<kbd>'+s+'</kbd>',V=T.Vector3
const {sin,cos,abs,min,max,PI,hypot}=Math
const SLOT='pirate-legends-v3',PREF='pirate-seas-settings'
function read(id){try{return JSON.parse(localStorage.getItem(id))}catch{}}
let lock=0,follow=true,ladder=null,watch=[],contact,preview=null
let seabed=null,combo=0,chain=0,guard=0,parry=0,volley=0,autoHold=false,track=null,storySet=null,hiddenUi=false
let stroll=null,mx=0,mz=0,moveX=0,moveZ=0,turnGoal=0,visualY=0,impact=false,landing=0,leap=0,camEase=0,sprintActive=false,turnLag=0,canJump=0,holdJump=0,footMode=false
let effects,metres=0,deckLift=0,loadTime=0,hang=0,landPower=0,swimStart=false,lastStroke=-1
let threat=0,bufferedCut=0,bufferedRoll=0,opener=0,riposte=0,hitSide=1
let S,mode='menu',page='',inGame=false,dirty=false,saving=true,slot=read(SLOT),opts={quality:2,blood:1,master:.72,music:.56,sfx:.8,voices:.85,muted:false,sensitivity:1,...read(PREF)}
const sound=audio(),play=name=>sound.play(name)
function levels(){sound.set(opts.muted?0:opts.master,opts.music,opts.sfx,opts.voices);$('mute').classList.toggle('muted',opts.muted)}
levels()
let finalDraw,scene,cam,renderer,water,hero,vessel,hull,party=[],ghost,land=[],trophies=[],npcs=[],enemies=[],foes=[],balls=[],crates=[],pool=[],bobs=[],challenge=null
let t=0,tour=0,fall=0,air=false,swimming=false,climbing=false,grounded=0,velocity=0,turn=0,walk=0,face=0,pitch=.29,zoom=1,orbit=0,attack=0,roll=0,hurt=0,boost=0,invul=0,gunwait=0,quake=0,battle=0,stepTimer=0,notice=0,autoSave=0,events=56,lastLand=0,progress=0,drag=null,acc=0,avg=.016,quality=2,autoQ=2,fade=0,anim=0,last=0,instant=false,windTimer=0
let keys=new Set(),focus=new V(),camTarget=new V(),aim=new V(),dodgeDir=0,ready=false,ff=0,oldChapter=0
const down=k=>keys.has(k),rank=()=>milestones.filter(v=>S.xp>=v).length-1,life=()=>100+S.skill[1]*20,armor=()=>130+S.tier*60+S.hull*35+(S.ending==='Hüter des Lichts'?80:0),pts=()=>rank()-S.skill.reduce((a,b)=>a+b,0)
const titles=['Gestrandet','Freibeuter','Korsar','Kapitän','Seeheld','Legende','Flottenmeister','Admiral','Meeresfürst','Sternensegler']
let catchGame=null
let realm,estate
function islandAt(p){if(east(p)){loadLand(scene);return mainland}return nearest(isles,p)}
function warp(p){
 if(challenge||stroll)return toast('Zuerst ans Ruder zurückkehren.')
 clearMotion();challenge=stroll=ladder=null;S.aboard=false;S.x=p.x;S.z=p.z+3;S.angle=face=orbit=velocity=0;pitch=.31;zoom=1
 S.mark=null;swimming=air=false;grounded=visualY=ground(S);invul=4;instant=true;syncActor(0);save()
}
function toCity(){
 if(challenge||stroll)return toast('Erst zurück ans Ruder')
 close();realm.init();warp(districts[0]);toast('Kronhafen · E Gespräche · J Aufträge · L Rückfahrt',5)
}
function backToSea(){if(challenge||stroll)return toast('Zuerst ans Ruder.');close();warp({x:0,z:-24});S.boat.x=10;S.boat.z=-39;save()}
let multi=false,sea=null,signalQuest=null,wake,friendWake
let forts,raid,altSail=false
function sailColor(){return altSail?(S.sail+2)%4:S.sail}
function riding(){return !!stroll?.ride}
function canRide(){
 const r=crew.remote
 return !!(r?.helm&&r.active&&!challenge&&!stroll&&!ladder&&!air&&dist(S,r.boat)<24)
}
function boardMate(){
 if(riding())return independentDeck()
 if(!canRide())return toast('Komm bis auf 24 m an das Schiff der Crew. Der andere muss am Ruder stehen.')
 const r=crew.remote
 clearMotion();orbit=lock=velocity=0
 const scale=1+r.tier*.1
 S.aboard=true;pitch=.47;zoom=.88
 S.angle=face=-mate.boat.rotation.y
 stroll={x:-.98*scale,z:1.75*scale,ride:true,bearing:face}
 instant=true;syncActor(0);save();toast('Gemeinsam an Deck · F feuern · G zurück',3)
}
let lastHit=null,fireView=[],remoteShot=0
let blood,cutSerial=0,seenCut=0,recentCuts=[]
function bladeHit(victim,attacker,i=0){
 if(!opts.blood&&!crew.connected)return
 const {x,y,z}=victim.position,ship=challenge?.ship
 const height=cuts[i].poses[1][1]*Math.min(1.17,victim.scale.y)
 const mark={n:++cutSerial,x,y:y+height,z,a:az(attacker.position,victim.position),i,deck:ship?.uid||0}
 blood.emit(mark,opts.blood,ship)
 if(crew.connected){
  recentCuts.push({mark,until:performance.now()+460})
  if(recentCuts.length>3)recentCuts.shift()
 }
}
function outgoingCuts(){
 const now=performance.now()
 while(recentCuts.length&&recentCuts[0].until<now)recentCuts.shift()
 return recentCuts.length?recentCuts.map(c=>c.mark):undefined
}
// Cosmetic events are independent of damage, including the last hit before a
// defender leaves the ship. Each client chooses its own particle intensity.
function receiveCuts(events){
 if(!Array.isArray(events)||events.length>3)return
 for(const h of events){
  if(!h||!Number.isSafeInteger(h.n)||h.n<=seenCut||!Number.isInteger(h.i)||h.i<0||h.i>=cuts.length||
     ![h.x,h.y,h.z,h.a].every(Number.isFinite)||Math.abs(h.a)>PI||!Number.isSafeInteger(h.deck))continue
  seenCut=h.n
  if(!opts.blood||mode!=='play'||dist(h,hero.position)>35||abs(h.y-hero.position.y)>12)continue
  const ship=h.deck?enemies.find(e=>e.uid===h.deck&&!e.dead&&dist(h,e)<14):null
  if(!h.deck||ship)blood.emit(h,opts.blood,ship)
 }
}
const enemyKey=f=>f.realm?500+f.id:f.i*5+(f.fort?f.fort.state.stage+1:0)
function deckId(p){return -4*p.ship.uid-p.ship.left}
function liveFoe(){
 if(challenge?.enemy){
  const f=challenge.enemy
  return {id:deckId(challenge),x:f.x,z:f.z,yaw:f.yaw??PI,wind:f.wind,combo:f.combo||0,walk:f.walk||0,
   px:challenge.x,pz:challenge.z,dealt:f.localDamage||0}
 }
 if(S.aboard)return
 const f=nearest(foes,S)
 if(f&&dist(f,S)<32)return {id:enemyKey(f),x:f.x,z:f.z,yaw:f.yaw??PI,wind:f.wind,combo:f.combo||0,walk:f.walk||0}
}
function defeatGuard(f){
 if(f.realm)return realm.guard.death(f)
 if(!foes.includes(f))return
 seabed.landDeath(f);foes.splice(foes.indexOf(f),1)
 if(f.fort)forts.down(f)
 else{S.kills.push(f.i);reward(0,42,'Wache besiegt · Beutel mit B bergen')}
}
function deckDuel(dt,p){
 const f=p.enemy,r=crew.remote,h=r?.foe
 if(!r?.active||!h||h.id!==deckId(p))return duel(dt,f,p,true)
 // Each pirate reports cumulative damage against this particular defender.
 const delta=h.dealt-(f.partnerDamage||0)
 if(delta>0){
  f.partnerDamage=h.dealt;f.hp-=delta;f.stun=max(f.stun,.16)
  play('hit');burst(p.rival.position.clone().add(new V(0,1.3,0)),opts.blood?3:8,'gold')
  if(f.hp<=0)return finishDefender(p,f)
 }
 if(crew.host){
  const other={x:h.px,z:h.pz}
  duel(dt,f,dist(other,f)+.3<dist(p,f)?other:p,true)
 }else{
  const prev=f.wind,k=1-Math.exp(-dt*22)
  f.x=lerp(f.x,h.x,k);f.z=lerp(f.z,h.z,k);f.yaw=h.yaw
  f.wind=h.wind;f.combo=h.combo;f.walk=h.walk;f.ready=1;f.stun=max(0,f.stun-dt)
  battle=3
  if(prev>.196&&f.wind<=.196&&dist(f,p)<2.32&&abs(wrap(az(f,p)-h.yaw))<1.3&&deckLift<1.3){
   if(parry>0){riposte=.77;play('hit');toast('Parade · Jetzt kontern!',1.25)}
   else if(guard>.55)harm(3)
   else harm(18,false,f)
  }
 }
}
function shareCombat(r){
 const h=r.hit
 if(h){
  const f=foes.find(v=>enemyKey(v)===h.id)
  if(f){
   const delta=h.total-(f.partnerDamage||0)
   if(delta>0){
    f.partnerDamage=h.total;f.hp-=delta;f.stun=max(f.stun,.16)
    if(dist(f,S)<35){burst(f.model.position.clone().add(new V(0,1.15,0)),opts.blood?3:8,'gold');play('hit')}
    if(f.hp<=0)defeatGuard(f)
   }
  }
 }
 for(const p of r.salvos){
  if(p.n<=remoteShot)continue
  remoteShot=p.n
  const target=enemies.find(e=>e.uid===p.id&&dist(e,p)<106)
  if(crew.host&&target||dist(p,S)<175){
   volley++
   const to=target||{x:p.tx,z:p.tz},a=az(p,to)
   const damage=crew.host?16+5*p.gun:0
   barrage(new V(p.x,1.74,p.z),to,a,p.tier,damage,max(.1,dist(p,to)/62),target)
   if(dist(p,S)<175)play('cannon')
  }
 }
}
let gunSignal=0,gunReceived=0,gunReady=0,care=null
function reef(limit=Infinity){
 const f=raid?.boss
 return f?.active&&!f.dead&&dist(riding()?crew.remote.boat:S.boat,f)<limit?f:null
}
const PROFILE='pirate-portrait-v1'
let portraitSave=read(PROFILE),studioDispose,returnFromStudio
const inviteLocation='https://bbbbbccvh.github.io/Pirate_Legends/'
let invitation=(location.hash.match(/^#crew=([A-HJ-NP-Z2-9]{8})$/i)?.[1]||'').toUpperCase()
let mate,altLook=false,aid=0,received=0,nextAid=0,lastAid=0
function look(){
 return {coat:altLook?(S.coat+1)%6:S.coat,hat:altLook?(S.hat+1)%3:S.hat,hair:S.hair,skin:S.skin,
  beard:S.beard??2,ornament:S.ornament??0,hairStyle:S.hairStyle??0}
}
function teamLook(){
 const r=crew.remote
 const different=!!(r&&!crew.host&&r.coat===S.coat&&r.hat===S.hat)
 const otherSail=!!(r&&!crew.host&&r.sail===S.sail)
 if(otherSail!==altSail){altSail=otherSail;launchShip()}
 if(different!==altLook){altLook=different;styleHero()}
}
function assist(){
 const r=crew.remote
 if(!r)return
 if(!r.active||dist(S,r)>8)return toast('Geh bis auf 8 m an deinen Mitspieler heran.')
 if(!r.maxHp||r.hp>=r.maxHp)return toast('Keine Heilung nötig.')
 if(nextAid>performance.now())return toast('Heilung bereit in '+Math.ceil((nextAid-performance.now())/1000)+' s')
 aid++;nextAid=performance.now()+12000;play('heal');toast('Hilfe gesendet · 35 Leben')
}
const talkBox=radio({play,getSelf:()=>S,freeKeys(){keys.clear();drag=null;bufferedCut=bufferedRoll=0},canType:()=>mode==='play'&&!page})
function ownName(){return alias(portraitSave?.nick||S?.nick)||(crew.active&&!crew.host?'Rotfink':'Seewolf')}
const crew=online(()=>{
 const p=hero.position,b=S.boat
 return {estate:estate.pack(),realm:realm.pack(),world:sea.pack(crew.host,challenge?.ship,storySet.pack()),x:p.x,y:p.y,z:p.z,face,walk,swim:swimming,air,attack:attack?1-attack/cuts[combo].duration:0,combo,roll:roll?1-roll/.48:0,guard,
  ride:riding()?{x:stroll.x,z:stroll.z,a:wrap(face-stroll.bearing),tier:crew.remote.tier}:null,
  foe:liveFoe(),hit:lastHit,cutFx:outgoingCuts(),salvos:fireView,gunSignal,dock:care.pack(),hull:S.boat.hp,maxHull:armor(),boarding:!!challenge,helm:S.aboard&&!stroll&&!challenge,reefed:reefing(),aboard:S.aboard&&!challenge&&!riding(),boat:{x:b.x,z:b.z,a:b.a},tier:S.tier,sail:sailColor(),hunt:raid?.snapshot(),post:forts?.snapshot(),
  ...look(),nick:ownName(),...talkBox.outgoing(),vt:performance.now(),
  metres,fall,turnLag,moveX,moveZ,dodgeAngle:wrap(dodgeDir-face),hurt:clamp(hurt*3),sword:S.sword,climb:climbing,sprint:sprintActive,
  landing:landPower*smooth(0,.225,landing),rungY:ladder?grounded-ladder.base:null,tension:threat,deckLift,hitSide,
  hp:S.hp,maxHp:life(),aid,mark:S.mark||null,clock:S.clock,oceanTime:S.oceanTime,weather:S.weather,active:mode==='play'}
},joined=>{
 lastHit=null;fireView=[];remoteShot=0;recentCuts=[];seenCut=0
 for(const f of foes)f.localDamage=f.partnerDamage=0
 gunSignal=gunReceived=gunReady=0
 if(riding())independentDeck()
 aid=received=nextAid=lastAid=0;teamLook();talkBox.reset(joined)
 if(raid){
  for(const ball of balls)if(ball.owner===raid.boss||ball.target===raid.boss)ball.model.removeFromParent()
  balls=balls.filter(ball=>ball.owner!==raid.boss&&ball.target!==raid.boss)
  raid.dispose();raid=null
 }
 if(joined){
  if(joinVoyage(S,crew.host,crew.remote)){
   launchShip();face=turnGoal=S.angle;grounded=visualY=ground(S)
   if(S.aboard)grounded=visualY=0
   else blockHulls()
   instant=true;syncActor(0)
  }
  raid=huntAtReef(scene,shot,play,burst,toast,()=>{
   if(!S.crownWon){S.crownWon=true;S.pearls+=2;reward(220,120,'Korallenkrone besiegt · 2 Mondperlen')}
   else toast('Korallenkrone besiegt!',4)
  })
  if(page==='online')close()
  if(!crew.host&&(dist(S,crew.remote)<1.9||S.aboard&&dist(S.boat,crew.remote.boat)<10))rendezvous(true)
  toast('Die falschen Feuer · J Logbuch · Enter Crewchat',3)
 }else{
  $('crewLink').hidden=true
  mate?.update(0,0,null)
  if(multi&&!crew.active&&inGame){
   const reason=crew.status
   returnToTitle()
   if(reason)crewPanel()
  }else if(page==='online')crewPanel()
 }
},()=>{
 if(!S.onlineRoute){S.onlineRoute=true;reward(150,90,'Drei Küsten · Koop-Reise geschafft');save()}
 else toast('Drei Küsten · Koop-Reise geschafft!',5)
},r=>{
 talkBox.receive(r)
 if(!crew.host&&Number.isFinite(r.oceanTime)){
  const delta=r.oceanTime-S.oceanTime
  S.oceanTime+=abs(delta)>1?delta:delta*.24
 }
 realm.receive(r.realm)
 estate.receive(r.estate,r)
 care.receive(r)
 signalQuest.advance(r.dock.signal)
 sea.receive(r,crew.host,challenge)
 receiveCuts(r.cutFx)
 storySet.merge(r.world.story)
})
function editPirate(){
 const previous=page,modal=$('modal')
 talkBox.close();keys.clear();drag=null
 if(inGame){mode='pause';save()}
 page='studio';modal.replaceChildren();modal.hidden=false
 const box=document.createElement('div')
 modal.appendChild(box)
 returnFromStudio=()=>{
  close()
  if(previous==='online')crewPanel()
  if(previous==='journal')journal('bag')
 }
 studioDispose=studio(box,portraitSave||(inGame?S:slot)||{},profile=>{
  portraitSave=profile
  try{localStorage.setItem(PROFILE,JSON.stringify(profile))}catch{}
  if(inGame){
   Object.assign(S,profile);teamLook();styleHero();launchShip()
   syncActor(.016);render(.016);save()
  }
  play('bell');returnFromStudio()
 },returnFromStudio)
}
async function copyInvite(){
 if(!crew.room)return
 const url=inviteLocation+'#crew='+crew.room
 try{
  await navigator.clipboard.writeText(url)
  if($('netStatus'))$('netStatus').textContent='Link kopiert · Nur mit deiner Crew teilen.'
 }catch{
  const field=$('inviteText')
  if(field){field.hidden=false;field.value=url;field.select();$('netStatus').textContent='Markierten Einladungslink kopieren'}
 }
}
function crewPanel(){
 const r=crew.remote
 const seats='<div id="crewSeats"><div class="crewSeat">'+icon('sailing')+'<div><small>Dein Pirat</small><b id="localAlias"></b></div></div><div class="crewSeat guest">'+icon(r?'anchor':'comp')+'<div><small>'+(r?'Deine Crew':'Zweiter Platz')+'</small><b id="remoteAlias"></b></div></div></div>'
 const waiting=crew.room?'<div class="codeLine"><div id="roomCode">'+crew.room+'</div><button data-a="invite">Link kopieren</button></div><input id="inviteText" aria-label="Einladungslink" readonly hidden>':''
 const saved=loadVoyage()
 const start='<p class="note">Der Gastgeber speichert die gemeinsame Welt in diesem Browser. Zum Weiterspielen erstellt ihr einen neuen Code. Solo bleibt getrennt.</p>'+(saved?choice('resumeCrew','Koop fortsetzen',saved.estate?.claimed?'Freiwind · '+saved.estate.buildings.length+' Bauwerke':'Die falschen Feuer'):'')+choice('host',saved?'Neue Koop-Reise':'Raum erstellen','+ Einladen')+'<div id="joinBox"><input id="joinCode" maxlength="8" autocomplete="off" placeholder="Raumcode" aria-label="Raumcode">'+gold('join','Beitreten')+'</div>'
 const controls=r?(riding()?choice('crewBoard','Zurück zum eigenen Schiff',key('G')):canRide()?choice('crewBoard','An Bord der Crew',key('K')):'')+choice('crewMeet','Zur Crew reisen',Math.round(dist(S,r))+' m')+choice('chat','Crewchat',key('Enter'))+
  (!raid?.boss.dead?choice('hunt',raid?.boss.active?'Kurs zum Riff':'Korallenkrone','Jagdziel'):'')+choice('map','Seekarte',key('M')):''
 panel('Online-Koop','<div class="chartline">'+(r?'Unter einer Flagge':invitation?'Einladung erhalten':'Zusammen auf See')+'</div>'+seats+
  (!crew.active?start:!r?waiting:'')+'<p id="netStatus"></p><div id="crewOptions">'+controls+
  choice('crewLook','Piraten gestalten',icon('wheel'))+(r?choice('signal','Standort rufen',key('N')):'')+'</div>'+
  (r?'<p class="note">Die falschen Feuer · Mit J lest ihr eure Geschichte. Einer steuert, der andere steigt mit K zu. Beide feuern mit F. Am Ruder entert ihr mit E gemeinsam.</p>':'')+
  '<p class="small">Nur für zwei. Teile Code und Link privat. Spieldaten und Chat laufen verschlüsselt über den öffentlichen HiveMQ-Testserver. Der Chat bleibt nur bis zum Verlassen des Raums.</p>'+
  (crew.active?'<button class="disconnect" data-a="leaveCrew">'+(r?'Verbindung trennen':'Abbrechen')+'</button>':'')+(r||!crew.active?gold('close',inGame?'Zum Spiel':'Zurück'):''),'online','cabin')
 $('localAlias').textContent=ownName()
 $('remoteAlias').textContent=r?alias(r.nick)||'Verbündet':crew.active?'Warte …':'Frei'
 $('netStatus').textContent=r?'':crew.status
 if($('joinCode'))$('joinCode').value=invitation
}
function rendezvous(automatic=false){
 const r=crew.remote
 if(!r||!crew.connected)return
 if(challenge||stroll||ladder||!automatic&&(battle>0||S.race?.gate))return toast('Reise erst nach Kampf oder Rennen und außerhalb des Decks.')
 if(east(r)&&!r.aboard){realm.init();warp(r);return}
 const a=nearest(isles,r),sail=r.aboard||r.swim
 if(r.boarding||r.climb||r.air&&!sail)return toast('Warte, bis dein Mitspieler wieder festen Boden unter den Füßen hat.')
 let spot=null
 if(!sail){
  for(let n=0;n<24;n++){
   const yaw=r.face+2*PI*n/12
   const gap=n<12?2.45:4.15
   const p={x:r.x+cos(yaw)*gap,z:r.z+sin(yaw)*gap}
   if(ground(p)<.12||abs(ground(p)-r.y)>1.65||a.env.colliders.some(o=>dist(o,p)<o.r+.65)||
    npcs.some(o=>dist(o,p)<1.1)||trophies.some(o=>dist(o,p)<1.5)||foes.some(o=>dist(o,p)<1.8))continue
   spot=p;break
  }
  if(!spot)return toast('Kein freier Platz. Versucht es am Strand.')
 }
 const beside=sail?r.aboard?r.boat:r:dist(r.boat,a)<a.r+40?r.boat:{x:a.x,z:a.z+a.r+10}
 let berth=null
 for(let n=0;n<24;n++){
  const yaw=r.boat.a+PI*n/12
  const p={x:beside.x+cos(yaw)*17,z:beside.z+sin(yaw)*17}
  if(coast(p)||dist(p,r.boat)<14||enemies.some(e=>dist(p,e)<15)||ground(p)>-1)continue
  berth=p;break
 }
 if(!berth)return toast('Hier ist kein Platz für dein Schiff.')
 clearMotion();orbit=velocity=lock=0;pitch=.29;zoom=1
 Object.assign(S.boat,berth,{a:r.boat.a})
 S.aboard=!!sail;S.angle=face=sail?r.boat.a:r.face
 S.x=(spot||berth).x;S.z=(spot||berth).z;visualY=grounded=ground(S)
 instant=true;syncActor(0);save()
 if(!automatic)toast('Bei deiner Crew angekommen')
}
function openCrew(){crewPanel()}
async function startRoom(code,resume=false){
 if(crew.active||mode==='loading')return
 await begin(true,true,resume?loadVoyage():null,!code)
 if(!inGame)return
 crewPanel()
 crew.start(code)
}
function returnToTitle(){
 admin.hide();invincible=false
 save();inGame=false
 if(crew.active)crew.stop()
 catchGame?.dispose();catchGame=null
 close();mode='menu';$('title').hidden=false;$('hud').hidden=true
 menuTitle()
}
function setupStory(){
 signalQuest?.dispose()
 signalQuest=rescue({S,scene,npcs,toast,play,reward,save,dialogue,choice})
 storySet?.dispose()
 if(multi){
  storySet=coopStory({S,enemies,trophies,npcs,forts,dialogue,reward,toast,play,crew,raid:()=>raid})
  return
 }
 storySet=adventure({scene,S,enemies,trophies,watch,npcs,foes,spawn:spawnRaider,play,reward,toast,save,dialogue,panel,choice,close,burst,ground,wreck:flag=>seabed.sinking.find(d=>d.e.flag===flag&&!d.released)?.base})
}
function takeSeal(flag){storySet.got(flag)}
function storyStep(dt){storySet.update(t,dt)}
function fish(){
 if(riding())return toast('Zum Angeln brauchst du dein eigenes Schiff.')
 if(!S.aboard||challenge||seabed.haul||mode!=='play')return
 if(battle>0||S.race?.gate)return toast('Zum Angeln brauchst du ruhiges Fahrwasser.')
 velocity=0;turn=0;keys.clear();drag=null
 mode='pause';page='fish';$('modal').hidden=false
 catchGame=fishing({container:$('modal'),state:S,play,exit:result=>{
  catchGame?.dispose();catchGame=null;close()
  if(!result)return
  S.fish=(S.fish||0)+1;S.lastFish=result.name;S.pearls+=result.pearls||0;S.fruit+=result.fruit||0
  reward(result.gold,result.xp,result.name)
 }})
}
function save(){
 if(sandbox||!S||!ready||mode==='intro'||mode==='loading')return
 S.atop=!S.aboard&&watch.some(w=>onPlatform(w,S)&&grounded>=w.top-.1)
 S.unsalvaged=seabed?.pending()||[]
 S.patrol=enemies.map(({uid,i,hp,x,z,a,home,open,boss,type,cleared,disabled,defeated,lootMask,left,flag,sealTaken,maxhp,name})=>({uid,i,hp,x,z,a,home,open,boss,type,cleared,disabled,defeated,lootMask,left,flag,sealTaken,maxhp,name}))
 if(multi){
  autoSave=0
  if(!saveVoyage(S,!!(challenge||stroll))&&saving){toast('Koop-Speicher in diesem Browser nicht verfügbar.');saving=false}
  return
 }
 slot=structuredClone(S)
 if(challenge||stroll){slot.x=slot.boat.x;slot.z=slot.boat.z;slot.angle=slot.boat.a}
 try{localStorage.setItem(SLOT,JSON.stringify(slot))}catch{if(saving){toast('Browser-Speicher gesperrt · Spielstand nur für diese Sitzung');saving=false}}
 autoSave=0
}
function pref(){
 levels();try{localStorage.setItem(PREF,JSON.stringify(opts))}catch{}
 if(renderer)resize()
}
function toast(text,secs=3){$('toast').textContent=text;notice=secs;$('toast').animate([{opacity:0},{opacity:1}],250)}
function reward(gold,xp,extra=''){
 let prev=rank();S.gold+=gold;S.xp+=xp
 toast((prev!==rank()?'Rangaufstieg!  ·  ':'')+(extra?extra+'  ·  ':'')+(gold?'+'+gold+' Gold   ':'')+'+'+xp+' Ruhm',4)
 play(prev!==rank()?'victory':'coin');save()
}
function resize(){
 if(!renderer)return
 quality=opts.quality===2?autoQ:opts.quality===3?2:opts.quality
 let scale=[.7,1,1.3][quality]
 renderer.setPixelRatio(min(devicePixelRatio,scale,Math.sqrt([760000,1670000,2850000][quality]/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 renderer.shadowMap.enabled=quality>0
}
addEventListener('resize',resize)
const ground=p=>{let a=islandAt(p);return dist(p,a)>a.r*1.25?-4:a.env.height(p.x-a.x,p.z-a.z)}
function place(o,p,y=ground(p)){o.position.set(p.x,y,p.z);return o}
function styleHero(){
 if(hero){hero.removeFromParent();hero.userData.dispose()}
 hero=pirate(look());scene.add(hero)
}
function launchShip(){
 S.boat.scale=1+S.tier*.1
 if(hull)hull.removeFromParent()
 hull=ship({tier:S.tier,sail:sailColor()});vessel.add(hull)
 party.forEach(g=>{g.removeFromParent();g.userData.dispose?.()})
 party=S.crew.map((idx,i)=>{
  let g=pirate({variant:[3,4,2][idx]});g.scale.setScalar(.91)
  g.position.set(i===1?-1.27:1.26,hull.userData.deckY,i===2?-2.8:1.28);g.rotation.y=i===1?.83:-.83;vessel.add(g);return g
 })
}
const menuTitle=()=>{let m=$('menu');m.innerHTML=(slot?button('resume','Solo fortsetzen','sailing',true):'')+button('new','Neue Solo-Reise',slot?'anchor':'sailing',!slot)+button('city','Kronhafen','comp')+button('sandbox','Sandbox · Modpacks','skull')+button('online','Online-Koop','anchor')+button('workshop','Eigene Werft','sailing')+button('studio','Piraten erstellen','skull')+button('settings','Einstellungen','wheel')+button('help','Steuerung','book')}
function button(a,label,ic,primary=false){return '<button data-a="'+a+'" class="'+(primary?'primary':'')+'">'+icon(ic)+label+'</button>'}
for(let i=0;i<41;i++){
 let n=document.createElement('i');n.style.cssText='left:'+Math.random()*100+'%;top:'+(37+Math.random()*75)+'%;animation-delay:-'+Math.random()*10+'s;animation-duration:'+(4+Math.random()*9)+'s';$('sparks').append(n)
}
menuTitle()
const frame=()=>new Promise(r=>requestAnimationFrame(r))
// The modpacks reuse the adventure renderer, ocean, terrain and actors.
async function enterSandbox(){
 sandbox={loading:true}
 $('title').hidden=true
 function leave(){
  if(hero)hero.visible=true
  if(cam){cam.fov=56;cam.updateProjectionMatrix()}
  ready=false;inGame=false;mode='menu';sandbox=null
  $('load').hidden=$('hud').hidden=$('film').hidden=true
  $('title').hidden=false;menuTitle()
 }
 try{
  const fresh=base()
  Object.assign(fresh,{x:3300,z:1368,clock:10.35,aboard:false})
  await begin(false,false,fresh)
  if(!ready||!inGame){leave();return}
  const world={
   scene,cam,terrain:ground,colliders:p=>localColliders(islandAt(p),p),surface:p=>tide(p.x,p.z,t),
   hulls(p){
    bound(p)
    if(east(p)||p.y>4)return
    if(dist(p,S.boat)<12)hullClearance(p,S.boat,.65)
    for(const b of enemies)if(!b.boss&&dist(p,b)<13)hullClearance(p,b,.65)
   },
   places:[...districts.map(d=>({...d,z:d.z+(d.i===8?212:5)})),...isles.map(d=>({...d,z:d.z+(d.i?d.r*.45:-21)}))],
   draw(p,dt,pack){
    S.x=p.x;S.z=p.z;S.angle=p.a;grounded=p.y
    S.clock=pack===2?20.5:pack===1?16.8:10.35
    hero.position.copy(p);hero.visible=contact.visible=false
    t+=dt;advanceSea(dt);animateWorld(dt)
    floatBoat(vessel,S.boat);hull.userData.animate(t,0,0,false)
    cam.updateMatrixWorld()
    render(dt)
   }
  }
  sandbox=openSandbox({world,play,muted:()=>opts.muted,toggleSound(){opts.muted=!opts.muted;pref()},exit:leave})
 }catch(e){
  console.error(e);document.getElementById('sky')?.remove();leave()
  panel('Sandbox nicht verfügbar','<p>Die Hauptkarte konnte nicht geladen werden. Öffne das Spiel erneut.</p>','error')
 }
}
async function begin(fresh,coop=false,voyage=null,host=false){
 invincible=false
 close();multi=coop;mode='loading';$('load').hidden=false
 await frame();await frame()
 S=voyage||(fresh?base():structuredClone(slot))
 if(multi)prepareVoyage(S,host)
 if(!Number.isFinite(S.oceanTime))S.oceanTime=0
 advanceSea(0)
 care=carpentry(S,armor,{toast,play,save,hammer:patchBurst})
 if(multi)fresh=false
 if(portraitSave)Object.assign(S,portraitSave)
 S.towers??=[];combo=chain=guard=parry=0;hiddenUi=autoHold=false;ladder=stroll=null;clearMotion();swimming=climbing=false;lock=0;drag=null;keys.clear()
 if(!renderer){
  try{renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}
  catch{mode='menu';$('load').hidden=true;return panel('Grafik nicht verfügbar','<p>Dieses Spiel benötigt WebGL 2. Öffne die Datei in Chrome oder Edge mit aktivierter Hardwarebeschleunigung.</p>','error')}
  renderer.shadowMap.type=T.PCFSoftShadowMap
  scene=new T.Scene();cam=new T.PerspectiveCamera(56,1,.11,1400);resize()
  water=createSea(scene,renderer,cam)
  for(const a of isles){
   let env=a.env=island(a)
   env.group.position.set(a.x,0,a.z);scene.add(env.group)
   if(env.tower)watch.push({...env.tower,x:a.x+env.tower.x,z:a.z+env.tower.z,i:a.i})
   env.colliders.forEach(c=>{c.x+=a.x;c.z+=a.z;c.base=env.height(c.x-a.x,c.z-a.z)})
   if(!ports.includes(a.i)&&a.kind!=='haven'){
    let pos={x:a.x+(a.i?0:1),z:a.z-(a.i?0:26)},model=place(chest(),pos)
    trophies.push({...pos,model,i:a.i});scene.add(model)
   }
   if(a.i%3===0)await frame()
  }
  let ruins=wreck();ruins.position.set(-11,.06,-27.5);ruins.rotation.y=-.83;scene.add(ruins)
  for(let i=0;i<3;i++){let p={x:-11+(i-1)*2,z:-27.5-(i-1)*2};isles[0].env.colliders.push({...p,r:2.1,h:4,base:0})}
  vessel=new T.Group;scene.add(vessel)
  initParticles()
  effects=motionEffects(scene);mate=createMate(scene);blood=bloodEffects(scene,ground)
  wake=shipWake(scene);friendWake=shipWake(scene)
  finalDraw=finish(scene,cam,renderer,isles)
  let sheet=document.createElement('canvas');sheet.width=sheet.height=128
  let ctx=sheet.getContext('2d'),g=ctx.createRadialGradient(64,64,5,64,64,63)
  g.addColorStop(0,'rgba(49,20,36,.59)');g.addColorStop(.63,'rgba(54,24,46,.24)');g.addColorStop(1,'rgba(45,28,47,0)')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  contact=new T.Mesh(new T.PlaneGeometry(1.43,1.04).rotateX(-PI*.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(sheet),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  scene.add(contact)
 }
 ready=false
 estate?.dispose()
 enemies.concat(foes,npcs,balls,crates).forEach(n=>n.model.removeFromParent())
 if(challenge?.rival)challenge.rival.removeFromParent()
 enemies=[];foes=[];npcs=[];balls=[];crates=[];challenge=null;pool.forEach(p=>p.life=0);blood.clear()
 wake.reset();friendWake.reset()
 styleHero();launchShip()
 seabed?.dispose()
 seabed=aftermath(scene,S,play,burst,reward,takeSeal)
 for(let p of ports){
  let a=isles[p]
  for(let j=0;j<3;j++){
   let x=a.x+[-1.85,2,-1.7][j],z=a.z+[.66,.47,.23][j]*a.r,model=pirate({variant:[1,3,2][j]})
   model.rotation.y=PI;scene.add(model);attachShade(model)
   npcs.push({model,x,z,home:z,port:p,role:j,name:[({1:'Mira Venn',4:'Nela Rotfink',10:'Inés Dorn',16:'Solveig',20:'Enna Glut',25:'Taví',30:'Asha'})[p],'Basko', 'Käpt’n Fen'][j]})
  }
 }
 for(let a of isles){
  if((a.kind==='cave'||a.kind==='temple')&&!S.kills.includes(a.i)){
   let model=pirate({variant:5+a.i%2});scene.add(model);attachShade(model)
   foes.push({model,i:a.i,x:a.x,z:a.z+5,hp:110+a.i*3,maxhp:110+a.i*3,wait:.75,wind:0,stun:0,name:a.kind==='temple'?'Goldene Wache':'Dornklinge'})
  }
 }
 forts=strongholds({scene,S,foes,attachShade,place,reward,save,toast,play,burst,shot,death:seabed.landDeath})
 const routes=[[-151,-228],[-275,-155],[105,-242],[320,80],[-362,320],[80,267],[292,-480],[-335,-410],[436,345]]
 if(!S.outerPatrol){S.outerPatrol=true
  let outer=[[-202,-690],[-632,-720],[-881,-556],[-688,410],[94,663],[705,647],[892,-142],[467,-753]]
  if(S.patrol)outer.forEach(([x,z],i)=>spawnRaider(x,z,i+9));else routes.push(...outer)
 }
 if(!S.patrol)routes.forEach(([x,z],i)=>spawnRaider(x,z,i))
 else for(let e of S.patrol)if(!e.boss){spawnRaider(e.x,e.z,e.i);Object.assign(enemies.at(-1),e)}
 beasts.forEach((b,i)=>{if(!S.won.includes(i)){let model=monster(i);scene.add(model);enemies.push({...b,model,type:i,maxhp:b.hp,home:b,a:0,wait:2.8,wind:0,boss:true,...S.patrol?.find(f=>f.boss&&f.type===i)})}})
 if(multi&&!S.patrol)spawnRaider(-95,-110,18)
 for(let e of enemies)if(!e.boss){e.open??=0;seabed.restore(e)}
 sea=multi?sharedSea({S,enemies,spawnRaider,foes,forts,defeatGuard,crates,seabed,spawnCrate,sink,leaveDeck,play,toast,incoming,hold:()=>{autoHold=true}}):null
 estate=empire({scene,S,crew,foes,ground,save,play,toast,panel,close,warp,canGo:()=>!challenge&&!stroll,forts:()=>forts.forts.filter(f=>f.state.stage===4).length,attachShade,floatBoat,burst})
 setupStory()
 realm?.dispose()
 realm=territory({worldMap:mapView,sound,keepTalk:fn=>talkCleanup=fn,weather:()=>localWeather.storm,scene,S,crew,foes,toast,reward,save,play,ground,panel,choice,close,warp,back:backToSea,attachShade,harm,burst,avoid:()=>roll>0||air,dialogue})
 trophies.forEach(o=>o.model.userData.lid.rotation.x=S.loot.includes(o.i)?-1.85:0)
 t=5;lastLand=nearest(isles,S).i
 attack=roll=fall=velocity=turn=walk=orbit=gunwait=quake=notice=battle=invul=hurt=autoSave=0;air=false;zoom=1;pitch=.29;events=42
 $('toast').textContent='';$('hud').hidden=fresh;$('title').hidden=true;inGame=true;ready=true
 face=turnGoal=S.angle;grounded=S.atop?(watch.find(w=>onPlatform(w,S))?.top??ground(S)):ground(S);tour=0;mode=fresh?'intro':'play';$('film').hidden=!fresh
 if(!S.aboard){blockHulls();if(grounded<-.78){grounded=tide(S.x,S.z,t)-.88;swimming=true}}
 visualY=grounded;anim=0;instant=true;syncActor(0)
 if(sandbox?.loading){
  mode='sandbox';$('hud').hidden=true
  realm.init();hero.visible=contact.visible=false
  $('load').hidden=true;last=performance.now();return
 }
 if(fresh)intro(0);animateWorld(.01);view(.01);render(.01)
 await frame()
 $('load').hidden=true;last=performance.now()
}
function attachShade(model){
 let o=contact.clone();o.visible=true;o.material=contact.material.clone();o.material.opacity=.89;o.position.set(0,.031,0);o.rotation.set(0,0,0)
 model.add(o)
}
function spawnRaider(x,z,i){
 let model=ship({tier:i%3,sail:2,enemy:true});scene.add(model)
 let hp=92+i%3*25
 enemies.push({model,open:0,x,z,i,hp,maxhp:hp,home:{x,z},a:(x+z)%6.28,wait:3,wind:0,name:i%2?'Dornbund · Natter':'Rote Flotte · Blutfink'})
 return enemies.at(-1)
}
function introEnd(){
 tour=20;mode='play';$('film').hidden=true;$('hud').hidden=false;instant=true
 save()
}
function intro(dt){
 advanceSea(dt)
 tour+=dt
 const lines=['','Man sagt, das Meer vergisst keinen Namen.','Nur den meiner Mannschaft hat es verschluckt.','Und dort, jenseits der Brandung …','… läutet die Glocke meines gesunkenen Schiffs.','']
 let i=[.75,4.4,8.35,11.3,15.2].filter(v=>tour>=v).length
 if($('line').textContent!==lines[i]){$('line').textContent=lines[i];$('line').animate([{opacity:0},{opacity:1}],650);if(i===4)play('bell')}
 hero.userData.animate(t,dt,{lie:1-smooth(5.4,9.5,tour)})
 if(tour>=16)introEnd()
}
function view(dt){
 let u=tour,y=hero.position.y
 if(mode==='intro'){
  if(u<4.4){
   let k=smooth(-1,5,u)
   cam.position.set(-21+k*15,13-k*7,-7-k*9)
   aim.set(-6+k*5,1.7,-26+k*4)
  }else if(u<9.5){
   let k=smooth(4.4,10,u)
   cam.position.set(1.7+k*1.5,y+1.23+k*1.45,-23.3+k*3)
   aim.set(0,y+.34+k*1.01,-20.4-k*.6)
  }else{
   let k=smooth(9.5,16,u)
   cam.position.set(2.2*(1-k),y+2.7+.5*sin(k*PI)+k*.62,-19.2+4*k)
   aim.set(-4*(1-k),lerp(2.6,y+1.53,k),lerp(-50,-21,k))
  }
  cam.lookAt(aim);cam.updateMatrixWorld();return
 }
 let sailing=S.aboard&&!challenge&&!stroll,heading=S.angle+orbit
 const passenger=riding()?lock:0
 let len=(sailing?20+S.tier*1.6+abs(velocity)*.12:challenge?6.6:6.1)*zoom
 if(sailing){
  let offset=lock*len*.31
  focus.set(S.boat.x+cos(heading)*offset,3.8+S.tier*.4+vessel.position.y*.66,S.boat.z+sin(heading)*offset)
 }
 else focus.copy(hero.position).y+=lerp(1.53,1.14,hero.userData.motion.water||0)-hang*.17
 if(challenge||stroll)focus.y+=.12
 // Pull out beyond the sails when the gunner has a target. Blend back
 // to the shoulder camera on deck when combat ends or C is pressed.
 if(passenger){
  const pos=mate.boat.position,tier=crew.remote.tier
  len=lerp(len,(23+tier*1.6)*zoom,passenger)
  focus.x=lerp(focus.x,pos.x+cos(heading)*len*.31,passenger)
  focus.z=lerp(focus.z,pos.z+sin(heading)*len*.31,passenger)
  focus.y=lerp(focus.y,3.8+tier*.4+pos.y*.66,passenger)
 }
 const elevation=pitch-passenger*.14
 camTarget.set(-sin(heading)*cos(elevation)*len,sin(elevation)*len,cos(heading)*cos(elevation)*len).add(focus)
 camTarget.y=max(.58,camTarget.y,tide(camTarget.x,camTarget.z,t)+.95)
 if(!sailing&&!challenge&&!stroll){
  let a=islandAt(S),d=new V()
  if(dist(a,S)<a.r+12)for(let k=.18;k<1.;k+=.04){
   d.lerpVectors(focus,camTarget,k)
   if(ground(d)>d.y-.17||localColliders(a,d).some(o=>o.base+o.h>d.y&&dist(o,d)<o.r+.18)){
    camTarget.lerpVectors(focus,camTarget,max(.18,k-.07));break
   }
  }
  for(const b of [S.boat,...enemies]){
   if(b.boss||dist(S,b)>21)continue
   let k=boomLimit(focus,camTarget,b,.48)
   if(k<1){
    camTarget.lerpVectors(focus,camTarget,max(0,k-.025))
    camTarget.y+=max(0,2.4-k*len)
   }
  }
 }
 cam.position.lerp(camTarget,instant?1:1-Math.exp(-dt*17));instant=false
 cam.position.y=max(cam.position.y+quake*(Math.random()-.5),tide(cam.position.x,cam.position.z,t)+.48)
 if(!S.aboard)for(const b of [S.boat,...enemies]){
   if(!b.boss&&dist(S,b)<21&&boomLimit(focus,cam.position,b,.24)<1)cam.position.copy(camTarget)
 }
 let targetFOV=sailing?59+abs(velocity)*.32:lerp(56+(swimming?3:5)*smooth(.56,1,walk),62,passenger)
 cam.fov=lerp(cam.fov,targetFOV,1-Math.exp(-dt*5));cam.updateProjectionMatrix()
 cam.lookAt(focus);cam.updateMatrixWorld()
}
function floatBoat(obj,b){
 const bank=obj===vessel?-.065*turn*clamp(velocity/15,-1,1):0
 floatHull(obj,b.x,b.z,b.a,b.scale||scaleOf(b),bank,t,isles)
}
const tiltAxis=new V(0,1,0),yawRotation=new T.Quaternion()
function alignToDeck(o,root,a){
 o.quaternion.copy(root.quaternion).multiply(yawRotation.setFromAxisAngle(tiltAxis,-a))
}
function syncActor(dt){
 let b=S.boat,floor=null
 floatBoat(vessel,b)
 vessel.position.y-=b.flood*.004
 vessel.rotation.z+=listAngle(b)
 hull.userData.animate(t,abs(velocity)/17,turn,reefing())
 hull.userData.condition(b.open,b.patched,S,t)
 party.forEach((g,i)=>g.userData.animate(t+i,dt,{shipScale:b.scale}))
 let deck=challenge||stroll
 if(deck){
  let p=deck,root=challenge?p.ship.model:p.ride?mate.boat:vessel
  const s=challenge?scaleOf(p.ship):p.ride?1+crew.remote.tier*.1:b.scale,a=challenge?p.ship.a:p.ride?p.bearing:b.a
  if(challenge)floatBoat(root,p.ship)
  function loc(o){return new V(o.x,deckHeight(o,s)+(o===p?deckLift:0),o.z).applyQuaternion(root.quaternion).add(root.position)}
  hero.position.copy(loc(p))
  alignToDeck(hero,root,face-a)
  if(!air)floor=footing(p,face-a,deckHeight(p,s),null,s)
  if(challenge&&p.rival){
   p.rival.position.copy(loc(p.enemy));alignToDeck(p.rival,root,p.enemy.yaw??PI)
   animateFoe(p.rival,p.enemy,dt,footing(p.enemy,p.enemy.yaw??PI,deckHeight(p.enemy,s),null,s))
  }
  S.x=hero.position.x;S.z=hero.position.z
 }else if(S.aboard){
  S.x=b.x;S.z=b.z;S.angle=b.a;hero.position.copy(hull.userData.helm).applyQuaternion(vessel.quaternion).add(vessel.position)
  hero.quaternion.copy(vessel.quaternion);face=b.a;swimming=climbing=false
 }else{
  let lag=swimming?13:air||ladder?42:26
  visualY=instant||abs(visualY-grounded)>2?grounded:lerp(visualY,grounded,1-Math.exp(-dt*lag))
  if(!swimming&&!air&&!climbing)visualY=clamp(visualY,grounded-.034,grounded+.085)
  hero.position.set(S.x,visualY,S.z);hero.rotation.set(0,-face,0)
  if(!swimming&&!air&&!climbing){
   const isle=islandAt(S),top=grounded-ground(S)>.15?grounded:null
   floor=footing(S,face,visualY,isle,0,top)
  }
 }
 contact.visible=!S.aboard&&!swimming&&!climbing
 if(contact.visible){
  let y=air?ground(S):grounded
  contact.position.set(S.x,y+.035,S.z);contact.material.opacity=clamp(1-(grounded-y)*.34)
  contact.rotation.z=clamp((ground({x:S.x+.2,z:S.z})-ground({x:S.x-.2,z:S.z}))/.4,-.54,.54)
  contact.rotation.x=clamp((ground({x:S.x,z:S.z-.2})-ground({x:S.x,z:S.z+.2}))/.4,-.54,.54)
 }
 if(mode==='intro')return
 const slash=attack?1-attack/cuts[combo].duration:0
 hero.userData.animate(t,dt,{
  repair:care.job?.progress,helm:S.aboard&&!deck,speed:walk,sprint:sprintActive,air,swim:swimming,climb:climbing,attack:slash,
  dodge:roll?1-roll/.48:0,hurt:clamp(hurt*3),velocityY:fall,moveX,moveZ,dodgeAngle:wrap(dodgeDir-face),
  shipScale:b.scale,sword:S.sword,combo,block:guard,rungY:ladder?grounded-ladder.base:null,
  landing:landPower*smooth(0,.225,landing),floor,turn:turnLag,tension:threat,metres,
  load:loadTime?sin(PI*(1-loadTime/.068)):0,flightY:hang,hitSide
 })
 const sig=hero.userData.motion
 effects.update(t,dt,hero,{swimming,walk,phase:sig.phase,attack:slash,combo,swimStart,rolling:!!roll})
 if(swimming){
  const stroke=Math.floor(sig.phase/PI)
  if(walk>.44&&lastStroke!==-1&&stroke!==lastStroke){
   const side=stroke?-.36:.36,x=S.x+cos(face)*side+.94*sin(face),z=S.z+sin(face)*side-.94*cos(face)
   burst(new V(x,tide(x,z,t)+.01,z),3,'spray');play('paddle')
  }
  lastStroke=stroke
 }else{
  lastStroke=-1
  if(sig.step&&metres>.5&&!roll&&!air&&!climbing&&!landing){
   const shallows=!deck&&grounded<.08
   play(shallows?'paddle':deck?'plank':'step')
   if(shallows)burst(new V(S.x,.015,S.z),3,'spray')
  }
 }
 swimStart=false
}
function animateFoe(model,f,dt,floor){
 model.userData.animate(t,dt,{attack:f.wind>0?1-f.wind/.7:0,speed:f.walk||0,metres:(f.walk||0)*8.2,
  moveZ:f.forward??1,moveX:f.side??0,hurt:f.stun*4,hitSide:f.sideHit,combo:f.combo||0,tension:f.ready||0,floor})
}
function clearMotion(){
 mx=mz=moveX=moveZ=attack=roll=turn=turnLag=walk=fall=holdJump=canJump=landing=0
 loadTime=metres=deckLift=hang=threat=bufferedCut=bufferedRoll=riposte=0
 swimStart=false;lastStroke=-1
 guard=parry=chain=0;impact=air=climbing=swimming=sprintActive=false;ladder=null
}
function blockHulls(){
 for(let n=0;n<3;n++){
  let hit=false
  for(let b of [S.boat,...enemies]){
   if(dist(b,S)>12||b.boss)continue
   if(hullClearance(S,b,.84)<.84)hit=true
  }
  if(!hit)break
 }
}
function independentDeck(){
 care.cancel()
 if(!S.aboard||challenge)return
 clearMotion()
 if(stroll){
  stroll=null;hull.children[1].visible=true;S.angle=face=S.boat.a;S.x=S.boat.x;S.z=S.boat.z
  pitch=.32;zoom=1;toast('Am Ruder',1.2)
 }else{
  let s=S.boat.scale
  stroll={x:.87*s,z:3.58*s};hull.children[1].visible=false
  S.angle=face=S.boat.a;pitch=.47;zoom=.88;toast('An Deck · G bringt dich zurück ans Ruder',2.4)
 }
 orbit=lock=velocity=0;instant=true;syncActor(0);save()
}

let debris,ballGeo=new T.SphereGeometry(.26,8,7),ballMat=new T.MeshBasicMaterial({color:0xff9d36}),black=new T.MeshBasicMaterial({color:0x282231})
function initParticles(){
 debris=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),360);debris.frustumCulled=false;debris.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(debris)
 for(let i=0;i<360;i++)pool.push({v:new V(),pos:new V(),life:0})
}
let particle=0
function burst(pos,n,type='foam'){
 for(let j=0;j<n;j++){
  const p=pool[particle++%pool.length],r=Math.random(),a=Math.random()*6.28,sm=type==='smoke',gold=type==='gold',fire=type==='fire'
  p.pos.copy(pos);let speed=(sm?1.8:fire?6:gold?2:2.6)*r
  p.v.set(sin(a)*speed,(sm?2:gold?5:fire?7:4)*Math.random(),cos(a)*speed)
  p.life=p.total=.38+r*(sm?1.5:.57);p.radius=(sm?.65:fire?.25:gold?.077:type==='spray'?.044:.15)*(.45+r);p.type=type
  p.color=new T.Color(sm?(r>.55?0x9e9b91:0xd9d3be):gold?(r>.5?0xffd24b:0xfffbc3):fire?(r>.4?0xff721d:0xffea65):r>.45?0xd4fffe:0xffffff)
 }
}
const matrix=new T.Matrix4()
function updateParticles(dt){
 let count=0
 for(let p of pool)if(p.life>0){
  p.life-=dt;p.pos.addScaledVector(p.v,dt);let sm=p.type==='smoke',foam=p.type==='foam'
  if(!sm)p.v.y-=dt*10
  let k=clamp(p.life/p.total),r=p.radius*(sm?sin(k*PI):k)
  if(foam&&p.pos.y<0){p.pos.y=.12;p.v.y=0;r*=2}
  matrix.makeScale(r,foam?r*.5:r,r).setPosition(p.pos);debris.setMatrixAt(count,matrix);debris.setColorAt(count++,p.color)
 }
 debris.count=count;debris.instanceMatrix.needsUpdate=true;if(debris.instanceColor)debris.instanceColor.needsUpdate=true
}
function collideLand(pos,r,py){
 let a=islandAt(pos)
 if(dist(pos,a)>a.r+13)return
 for(let c of localColliders(a,pos)){
  let d=dist(c,pos)
  if(d<c.r+r&&py<c.base+c.h-.12){
   if(py>c.base+c.h-1.6&&down('Space')&&pos===S&&!swimming){climbing=true;continue}
   let q=(c.r+r)/(d||.001);pos.x=c.x+(pos.x-c.x)*q;pos.z=c.z+(pos.z-c.z)*q
  }
 }
}
function onPlatform(w,p){return abs(w.x-p.x)<2.03&&p.z>=w.z-3.85&&p.z<=w.z+.15}
function atLadder(){return !S.aboard&&watch.find(w=>abs(S.x-w.x)<1.17&&S.z>w.z-.08&&S.z<w.z+1.94&&grounded<w.base+2)}
function ascend(w){
 clearMotion();ladder={...w,startX:S.x,startZ:S.z,startY:grounded,age:0}
 climbing=true
}
function terrain(p){
 for(let w of watch)if(onPlatform(w,p)&&grounded>=w.top-.19)return w.top
 let a=islandAt(p),h=ground(p)
 if(dist(p,a)<a.r+8)for(let c of localColliders(a,p))if(c.h<6&&dist(p,c)<c.r+.28&&(grounded>=c.base+c.h-.25||climbing))h=max(h,c.base+c.h)
 return h
}
function bound(p){p.x=clamp(p.x,-1195,5190);p.z=clamp(p.z,-1880,1880)}
function pushFrom(pos,c,d){
 let r=dist(pos,c)
 if(r>=d)return false
 let a=az(c,pos)
 pos.x=c.x+sin(a)*d;pos.z=c.z-cos(a)*d;return true
}
function coast(pos){
 bound(pos);let a=islandAt(pos),d=dist(pos,a)
 if(d>a.r+15)return false
 let dx=(pos.x-a.x)/d||0,dz=(pos.z-a.z)/d||1
 let r=a.r+5.4
 for(let s=a.r+8;s>a.r-7;s-=1)if(a.env.height(dx*s,dz*s)>-.5){r=s+6;break}
 return pushFrom(pos,a,r)
}
function onFoot(dt){
 if(ladder){
  let w=ladder;w.age+=dt
  let enter=smooth(0,.27,w.age),leave=smooth(2.62,3.05,w.age)
  S.x=lerp(w.startX,w.x,enter);S.z=lerp(w.startZ,w.z+.59,enter)-leave*1.35
  S.angle+=wrap(-S.angle)*(1-Math.exp(-dt*9));face+=wrap(-face)*(1-Math.exp(-dt*13));pitch=lerp(pitch,.11+.18*leave,1-Math.exp(-dt*8))
  walk=.68*enter*(1-leave)
  grounded=lerp(w.startY,w.base,enter)+clamp((w.age-.19)/2.45)*(w.top-w.base)+sin(leave*PI)*.18
  climbing=leave<.55
  if(leave===1){
   grounded=w.top;climbing=false;ladder=null
   if(!S.towers.includes(w.i)){
    S.towers.push(w.i);reward(35,38,'Aussichtspunkt entdeckt');play('discovery')
   }
  }
  return
 }
 let x=+down('KeyD')-down('KeyA'),z=+down('KeyW')-down('KeyS')
 let moving=x||z,sprint=down('ShiftLeft')||down('ShiftRight'),swimBefore=swimming,deck=challenge||stroll
 S.angle+=((+down('ArrowRight'))-(+down('ArrowLeft')))*2*dt
 if(riding())trackShip(crew.remote.boat,S.angle,dt)
 let dir=S.angle+(riding()?orbit:0)+Math.atan2(x,z)
 let target=challenge?.enemy||(!S.aboard&&nearest(foes,S))
 let p=deck||S,a=deck?(challenge?challenge.ship.a:deck.ride?deck.bearing:S.boat.a):0
 threat=target&&dist(p,target)<5.3?1:0
 if(care.job&&stroll)turnGoal=az(stroll,care.job)+a
 else if(target&&(attack>.07||guard>.16)&&dist(p,target)<4.4)turnGoal=az(p,target)+a
 else if(moving&&!roll)turnGoal=dir
 else turnGoal=face
 const angleDelta=wrap(turnGoal-face)
 turnLag=lerp(turnLag,clamp(angleDelta*1.14,-1,1),1-Math.exp(-dt*12))
 face+=angleDelta*(1-Math.exp(-dt*(attack?24:swimming?10:17)))
 let speed=(east(S)&&sprint&&!deck?1.7:1)*(swimming?sprint?6.05:4.65:deck?sprint?4.7:3.15:sprint?8.2:4.7)*(deck?1:1+.09*S.skill[2])
 if(attack>.09)speed*=.54
 if(guard>.2)speed*=.53
 const reversing=moving&&mx*sin(dir)-mz*cos(dir)<-.1
 let rate=1-Math.exp(-dt*(air?moving?7.8:2.9:swimming?moving?7.6:5.3:reversing?23:moving?15.6:26))
 mx=lerp(mx,moving?sin(dir)*speed:0,rate)
 mz=lerp(mz,moving?-cos(dir)*speed:0,rate)
 if(!moving&&hypot(mx,mz)<.12)mx=mz=0
 let q=roll?sin(PI*roll/.48):0
 let dx=(roll?sin(dodgeDir)*q*14.25:mx)*dt,dz=(roll?-cos(dodgeDir)*q*14.25:mz)*dt
 let ox=p.x,oz=p.z
 p.x+=dx*cos(a)+dz*sin(a);p.z+=-dx*sin(a)+dz*cos(a)
 if(deck){
  let s=challenge?scaleOf(challenge.ship):deck.ride?1+crew.remote.tier*.1:S.boat.scale
  if(challenge?.enemy){
   deckDuel(dt,deck)
   if(!challenge?.enemy)return
   deckClamp(deck.enemy,s);repel(p,deck.enemy.x,deck.enemy.z,.8)
  }
  if(challenge?.ship.cleared)for(let i=0;i<2;i++){
   let c=holdPosition(challenge.ship,i);repel(p,c.x,c.z,.62)
  }
  deckClamp(p,s,stroll&&!deck.ride?party:[])
  canJump=air?0:.1
  deckLift=verticalMotion(dt,deckLift,0)
 }else{
  bound(S);climbing=false
  for(let n=0;n<2;n++){
   collideLand(S,.38,grounded)
   for(let o of npcs)if(dist(S,o)<.78)repel(S,o.x,o.z,.78)
   for(let o of trophies)if(dist(S,o)<1.02&&grounded<o.model.position.y+.89)repel(S,o.x,o.z,.98)
   for(let o of foes)if(dist(S,o)<.85)repel(S,o.x,o.z,.85)
   blockHulls()
  }
  let h=terrain(S)
  if(h>grounded+1.85&&!swimming&&!climbing){S.x=ox;S.z=oz;h=terrain(S)}
  let level=tide(S.x,S.z,t)-.88
  swimming=h<(swimming?-.61:-.83)&&(swimming||grounded<max(-.51,level+.35))&&fall<=0
  if(swimming){grounded=level;air=false;fall=0;roll=attack=0;impact=false;holdJump=canJump=loadTime=hang=landing=0}
  else if(climbing){grounded=min(h,grounded+dt*3.1);fall=0;air=false}
  else grounded=verticalMotion(dt,grounded,h)
  if(swimming!==swimBefore){swimStart=swimming;burst(new V(S.x,.1,S.z),swimming?15:7);play('splash')}
 }
 let vx=(p.x-ox)/max(dt,.00001),vz=(p.z-oz)/max(dt,.00001),actual=min(speed,hypot(vx,vz))
 if(!moving&&actual<.24)actual=0
 if(roll)actual=0
 metres=lerp(metres,actual,1-Math.exp(-dt*32))
 walk=lerp(walk,clamp(actual/(swimming?6.05:8.2)),1-Math.exp(-dt*26))
 sprintActive=swimming?walk>.87:walk>.77
 let diff=face-a,n=max(.3,hypot(vx,vz))
 moveX=lerp(moveX,(vx*cos(diff)+vz*sin(diff))/n,rate)
 moveZ=lerp(moveZ,(vx*sin(diff)-vz*cos(diff))/n,rate)
}
// Jump anticipation, coyote time, variable rise and a softer apex.
// While walking down a grade, remain grounded across small height deltas.
function verticalMotion(dt,y,h){
 if(!loadTime&&holdJump>0&&canJump>0&&!roll){
  loadTime=.068;holdJump=0;landing=0
 }
 if(loadTime){
  loadTime=max(0,loadTime-dt)
  if(!loadTime){
   fall=7.65;air=true;canJump=0;play('jump')
  }
 }
 if(!air&&fall<=0&&y-h<=.125){
  fall=0;hang=0;canJump=.107
  return h
 }
 const gravity=fall>1&&!down('Space')?31:abs(fall)<1.3?15.8:fall>0?20.5:23.4
 y+=fall*dt-.5*gravity*dt*dt;fall-=gravity*dt
 air=true;hang=1-smooth(.2,7.6,abs(fall))
 if(y<=h&&fall<=0){
  if(fall<-3.1){landing=.225;landPower=clamp(-fall/10,.4,1);play('land')}
  air=false;fall=hang=0;canJump=.107;y=h
 }
 return y
}
function reefing(){return !!(S.aboard&&!stroll&&!challenge&&rough>.08&&down('Space'))}
function sail(dt){
 const b=S.boat
 let steer=+down('KeyD')+down('ArrowRight')-down('KeyA')-down('ArrowLeft')
 const {windX,windZ}=localWeather
 const cross=cos(b.a)*windX+sin(b.a)*windZ,along=sin(b.a)*windX-cos(b.a)*windZ
 const reefed=reefing(),force=rough*(reefed?.26:1)
 const phase=b.x*.067+b.z*.047-S.oceanTime*.89
 const gust=.65+.23*sin(S.oceanTime*1.83)+.12*sin(S.oceanTime*3.4)
 const sailLoad=clamp(abs(velocity)/6)
 turn=lerp(turn,clamp(steer,-1,1)*(1.27-S.tier*.09)*(1-.36*force),1-Math.exp(-dt*(4-2.1*force)))
 b.a+=(turn+force*sailLoad*(cross*(.16*gust+.21*cos(phase))+.063*sin(phase*1.86)))*dt;S.angle=b.a
 const speed=care.speed*(15+S.tier*2+S.skill[2]*1.4+(S.crew.includes(0)?3:0))*(down('ShiftLeft')||down('ShiftRight')?1.24:1)*(S.ending==='Freie Strömung'?1.15:1)
 const drag=rough*(reefed?.50:.29-.16*along+.102*cos(phase)*abs(along))
 let throttle=(down('KeyW')?speed:down('KeyS')?-6:0)*(1-drag)
 velocity=lerp(velocity,throttle,1-Math.exp(-dt*(throttle?.91:2.55)))
 b.x+=sin(b.a)*velocity*dt;b.z-=cos(b.a)*velocity*dt
 if(force>0){
  const drift=force*sailLoad*(1.55*gust+.63*sin(phase))
  b.x+=windX*drift*dt;b.z+=windZ*drift*dt
 }
 if(coast(b)){if(abs(velocity)>8)play('splash');velocity*=.55}
 if(reef(12))pushFrom(b,raid.boss,12)
 for(let e of enemies)if(e.hp>0)pushFrom(b,e,e.boss?10:7.7)
 coast(b);walk=0
 if(abs(velocity)>2&&(windTimer-=dt)<0){
  windTimer=.066-.021*rough
  for(let i of [-1,1])burst(new V(i*1.78,.11,-2.62).applyQuaternion(vessel.quaternion).add(vessel.position),3+Math.round(rough*max(0,cos(phase))*6))
 }
 trackShip(b,b.a,dt)
}
function trackShip(b,heading,dt){
 const passenger=riding()
 let e=reef(96)||nearest(enemies,b,e=>!e.cleared)
 const rescueClose=S.signal===1&&dist(b,signalQuest.point)<39&&(!e||dist(b,e)>62)
 if(rescueClose)e=signalQuest.point
 let target=follow&&!drag&&e&&dist(b,e)<99&&!(passenger&&crew.remote.dock.open)
 lock=lerp(lock,target?1:0,1-Math.exp(-dt*(passenger?6:4.3)))
 if(!drag){
  let desired=target?wrap(az(b,e)-heading)-.57-.4*clamp((38-dist(b,e))/30):0
  orbit=wrap(orbit+wrap(desired-orbit)*(1-Math.exp(-dt*(passenger?6:3.4))))
 }
}
function actJump(){
 let w=atLadder()
 if(w&&!ladder)return ascend(w)
 if((!S.aboard||stroll||challenge)&&!swimming&&!climbing&&!roll)holdJump=.16
}
function dodge(){
 if(air||loadTime||ladder||climbing||roll||boost||swimming||S.aboard&&!challenge&&!stroll)return
 bufferedRoll=bufferedCut=0
 roll=.48;invul=.55;boost=1.07;attack=0;impact=false;mx=mz=0
 let x=+down('KeyD')-down('KeyA'),z=+down('KeyW')-down('KeyS')
 dodgeDir=S.angle+(x||z?Math.atan2(x,z):PI)
 play('sword')
}
function queueStrike(){
 if(attack>0&&attack<.19)bufferedCut=.2
 strike()
}
function strike(){
 if(climbing||ladder||attack||roll||swimming||guard>.2||challenge?.ship.cleared)return
 if(riding()){
  if(gunwait>0)return
  if(reef(96))return cannon()
  gunwait=1.42;gunSignal++;return
 }
 if(S.aboard&&!challenge&&!stroll)return cannon()
 if(riposte)combo=3
 else if(chain>0)combo=(combo+1)%cuts.length
 else{
  // Even separate taps start with different lead cuts.
  combo=[0,3,1,4][opener++%4]
  if(air)combo=2
 }
 riposte=bufferedCut=0;chain=cuts[combo].duration+.465;attack=cuts[combo].duration;impact=true
 play(combo===2||combo===5?'heavy':combo===3?'thrust':'sword')
}
function contactHit(){
 impact=false
 const f=challenge?challenge.enemy:nearest(foes,S),p=challenge||S,action=cuts[combo]
 if(!f||stroll||dist(f,p)>action.reach||(!challenge&&abs(ground(f)-grounded)>1.65))return
 const target=az(p,f)+(challenge?challenge.ship.a:0)
 if(abs(wrap(target-face))>(combo===3?.73:1.28))return
 const damage=(26+S.sword*14+S.skill[0]*9+(S.crew.includes(1)?7:0))*action.power
 if(f.raidId)estate.hit(f.raidId,damage)
 else if(f.realm)realm.guard.strike(f,damage)
 else f.hp-=min(damage,f.maxhp*.46)
 if(crew.connected&&!f.realm&&!f.raidId){
  f.localDamage=(f.localDamage||0)+min(damage,f.maxhp*.46)
  if(!challenge)lastHit={id:enemyKey(f),total:f.localDamage}
 }
 f.sideHit=combo===1||combo===5?-1:1
 f.stun=max(f.stun,action.power>1.3?.315:.154);play('hit');quake=action.power>1.3?.151:.075
 const model=challenge?challenge.rival:f.model
 bladeHit(model,hero,combo)
 burst(model.position.clone().lerp(hero.position,.15).add(new V(0,action.poses[1][1],0)),opts.blood?3:9,'gold')
 if(f.hp<=0&&!f.raidId){
  if(challenge)finishDefender(challenge,f)
  else defeatGuard(f)
 }
}
function finishDefender(p,f){
 const e=p.ship
 seabed.deckDeath(e,f,p.rival,p.variant)
 p.rival=p.enemy=null;e.left--
 if(e.left>0){
  p.next=1.5;toast('Verstärkung aus dem Laderaum!',2)
 }else{
  e.cleared=e.disabled=true;S.boarded++;seabed.showHold(e)
  reward(0,82,'Deck erobert · Durchsuche die Truhen')
 }
 sea?.prize(e)
 save()
}
function harm(d,shipHit=false,from=null,to=null){
 if(invincible&&(!multi||crew.host))return
 if((invul>0&&(!shipHit||from))||mode!=='play')return
 invul=shipHit?.45:.76;hurt=.42;quake=shipHit?.55:.31
 if(shipHit){
  if(from){
   const o=care.hit(d,from,to)
   const p=boatPoint(S.boat,o.x*S.boat.scale,o.z*S.boat.scale)
   burst(new V(p.x,1.3,p.z),21,'fire');burst(new V(p.x,1.1,p.z),12,'smoke')
   save()
  }else S.boat.hp=0
 }else{
  S.hp=max(0,S.hp-d)
  if(from)bladeHit(hero,challenge?.rival||from.model,from.combo)
 }
 play('hurt')
 if(!S.hp||!S.boat.hp){
  if(challenge)leaveDeck()
  if(stroll)independentDeck()
  clearMotion();orbit=0
  let a=islandAt(S);S.x=a.x;S.z=a.z+a.r*.7;S.angle=0;S.aboard=false;S.hp=life();care.refit()
  if(a===mainland){S.x=3300;S.z=363}
  S.boat.x=a.x;S.boat.z=a.z+a.r+9;S.boat.a=PI
  S.gold=max(0,S.gold-20);grounded=ground(S);velocity=fall=0;invul=6;instant=true;save()
  dialogue('Zurück an Land','Die Strömung hat dich nach '+a.name+' getragen. Bis zu 20 Gold sind verloren. Deine Crew hat das Schiff wieder flottgemacht.','Weiter')
 }
}
function deckDamage(){
 return riding()?crew.remote.dock:S.boat
}
function leak(){
 return stroll&&leakNear(deckDamage(),stroll,riding()?1+crew.remote.tier*.1:S.boat.scale)
}
function hammerSpot(o,scale){
 const model=riding()?mate.boat:vessel
 return new V(o.x,deckHeight(o,scale)+.14,o.z).applyQuaternion(model.quaternion).add(model.position)
}
function patchBurst(o,scale){
 const p=hammerSpot(o,scale)
 burst(p,6,'gold')
}
function heal(){
 if(S.aboard&&!challenge){
  const d=deckDamage()
  if(!d.open)return toast(d.patched?'Alle Lecks dicht · Die Werft ersetzt geflickte Planken.':'Der Rumpf ist intakt.')
  if(!stroll)independentDeck()
  const o=leak()
  if(!o)return
  if(o.ready)notice=0
  if(!o.ready){
   S.angle=wrap(az(stroll,o)+(riding()?stroll.bearing:S.boat.a));orbit=0
   toast(o.name+' · Zur Markierung gehen und R halten',2)
  }
  return
 }else{
  if(S.hp>=life())return toast('Du bist bei voller Gesundheit.')
  if(!S.fruit)return toast('Kaufe Obst bei Basko.')
  S.fruit--;S.hp=min(life(),S.hp+45);toast('Kraft geschöpft')
 }
 play('heal');save()
}
function duel(dt,f,p,onDeck=false){
 let d=dist(p,f),angle=az(f,p),ox=f.x,oz=f.z
 f.stun=max(0,f.stun-dt);f.wait-=dt;f.ready=0
 if((d>(f.commander?26:15)||swimming||ladder||f.realm&&!f.engage)&&!onDeck){
  let home=isles[f.i],target=f.home||{x:home.x,z:home.z+5}
  if(dist(f,target)>.4){angle=az(f,target);f.x+=sin(angle)*dt*2;f.z-=cos(angle)*dt*2}
  else angle=PI
  f.wind=0
 }else{
  battle=3;f.ready=d<5.4?1:0
  if(f.wind>0){
   let prev=f.wind;f.wind=max(0,f.wind-dt)
   if((onDeck?p===challenge:p===S)&&prev>.196&&f.wind<=.196&&d<2.32&&abs(wrap(angle-f.yaw))<1.3&&(onDeck?deckLift<1.3:abs(ground(f)-grounded)<1.6)){
    if(parry>0||guard>.55){
     let perfect=parry>0
     f.stun=perfect?1.24:.23;f.wait=perfect?2.36:1.04
     if(!perfect)harm(3)
     else{riposte=.77;toast('Parade · Jetzt kontern!',1.25)}
     burst(hero.position.clone().add(new V(0,1.3,0)),18,'gold');play('hit')
    }else{hitSide=f.combo%2?1:-1;harm(f.commander?32:f.realm?21:onDeck?20:17,false,f)}
   }
  }else if(!f.stun){
   if(d<2.15&&f.wait<=0){f.wind=.7;f.wait=1.86;f.combo=((f.combo??(onDeck?2:0))+1)%cuts.length}
   else{
    let m=d>1.8?2.45:d<1.38?-1.98:0
    f.x+=sin(angle)*dt*m;f.z-=cos(angle)*dt*m
   }
  }
  repel(f,p.x,p.z,.8)
  if(!onDeck)collideLand(f,.36,ground(f))
 }
 f.walk=lerp(f.walk||0,clamp(hypot(f.x-ox,f.z-oz)/max(dt*8.2,.001)),1-Math.exp(-dt*18))
 f.yaw??=PI;f.yaw+=wrap(angle-f.yaw)*(1-Math.exp(-dt*12))
 const length=hypot(f.x-ox,f.z-oz)
 if(length>.00001){
  f.forward=((f.x-ox)*sin(f.yaw)-(f.z-oz)*cos(f.yaw))/length
  f.side=((f.x-ox)*cos(f.yaw)+(f.z-oz)*sin(f.yaw))/length
 }
 if(!onDeck)f.model.rotation.y=-f.yaw
}
function leaveDeck(){
 if(!challenge)return
 clearMotion()
 let e=challenge.ship;sea?.prize(e);e.model.children[1].visible=!e.disabled&&!e.cleared
 challenge.rival?.removeFromParent();challenge=null;S.angle=face=S.boat.a;S.x=S.boat.x;S.z=S.boat.z;pitch=.32;zoom=1;invul=2;instant=true;syncActor(0);save()
}
function nextDefender(){
 let p=challenge,e=p.ship
 p.next=0;p.variant=e.left>1?5:6
 p.rival=pirate({variant:p.variant});scene.add(p.rival)
 let hp=e.left>1?110:e.flag?240:150
 p.enemy={x:multi?-.82:p.x>.1?-.82:.82,z:p.z>0?-2.12:2.55,hp,maxhp:hp,wait:.92,wind:0,stun:0,name:e.left>1?'Deckwache':e.flag==='crown'?'Admiral Falk':'Kapitän der Prise'}
}
function board(e,passenger=false){
 if(!e||e.dead)return
 clearMotion();e.model.children[1].visible=false
 e.left??=e.cleared?0:e.flag?3:e.disabled?1:2
 challenge={ship:e,x:passenger?-.73:.54,z:2.22,enemy:null,rival:null,next:0}
 if(!e.cleared)nextDefender()
 S.angle=e.a;face=e.a;velocity=0;orbit=lock=0;pitch=.62;zoom=.88;instant=true
 toast(e.cleared?'Verlassenes Deck':'Enterkampf · F angreifen · X parieren',2)
 syncActor(0)
}
function plunder(e,i){
 if(e.lootMask&(1<<i))return
 e.lootMask=(e.lootMask||0)|(1<<i)
 sea?.prize(e)
 let o=holdPosition(e,i),p=boatPoint(e,o.x,o.z)
 burst(new V(p.x,2.4,p.z),29,'gold');play('chest')
 if(!i){S.wood+=5;S.fruit+=3;reward(53,21,'5 Holz · 3 Mangos')}
 else{S.pearls+=3;reward(117,36,'3 Mondperlen')}
 if(e.lootMask===3){
  S.plundered=(S.plundered||0)+1
  if(e.flag&&!e.sealTaken){e.sealTaken=true;takeSeal(e.flag)}
  else toast('Laderaum leer · E versenken · G zurückkehren',4)
 }
 save()
}
function boardChoice(){
 let p=challenge,e=p.ship
 if(!e.cleared)return {label:'Rückzug · F kämpfen · X parieren',run:leaveDeck}
 let slots=[0,1].filter(i=>!(e.lootMask&(1<<i))).map(i=>({...holdPosition(e,i),i}))
 if(!slots.length)return {label:'Prise versenken · G zum eigenen Schiff',run:()=>{leaveDeck();sink(e,true)}}
 let c=nearest(slots,p)
 if(dist(c,p)<=2.24)return {label:(c.i?'Kapitänstruhe':'Vorräte')+' plündern · G zurück',run:()=>plunder(e,c.i)}
 return {label:'Zum eigenen Schiff · Beute an Deck bleibt erhalten',run:leaveDeck}
}
function hookAction(){
 if(challenge||ladder||stroll)return
 if(S.aboard||swimming){
  let p=seabed.best();if(p){seabed.cast(p);return true}
 }else{
  let f=nearest(S.fallen,S,f=>!f.looted&&dist(f,S)<3.7)
  if(f){f.looted=true;S.fruit++;reward(35,9,'Beutel · 1 Mango');return true}
 }
}
function shot(from,to,owner,damage,span,target=null){
 from.y+=tide(from.x,from.z,t)
 let model=new T.Mesh(ballGeo,owner?ballMat:black)
 scene.add(model);model.position.copy(from)
 balls.push({model,from,to,owner,damage,span,age:0,volley,target})
 burst(from,15,'smoke');burst(from,10,'fire')
}
function barrage(start,to,a,tier,damage,span,target){
 for(let j=0;j<2+tier;j++){
  const shift=(j-.5-tier*.5)*1.25,dx=cos(a)*shift,dz=sin(a)*shift
  shot(start.clone().add(new V(dx,0,dz)),new V(to.x+dx,1.2,to.z+dz),null,damage,span,target)
 }
}
function cannon(support=false){
 if(!support&&gunwait>0)return
 let b=riding()?crew.remote.boat:S.boat,e=reef(96)||nearest(enemies,b,f=>!f.dead&&!f.cleared&&dist(f,b)<96)
 if(e?.disabled&&(autoHold||support))return
 if(raid&&e===raid.boss)raid.launch()
 volley++
 let a=e?az(b,e):b.a+orbit
 let len=e?dist(b,e):75
 let start=new V(b.x+sin(a)*3,1.74,b.z-cos(a)*3)
 const to={x:b.x+sin(a)*len,z:b.z-cos(a)*len}
 if(crew.connected&&(!e||e!==raid?.boss)){
  fireView.push({n:volley,id:e?.uid||0,gun:S.gun,tier:S.tier,x:start.x,z:start.z,tx:to.x,tz:to.z})
  if(fireView.length>3)fireView.shift()
 }
 if(!support)gunwait=1.58-.18*S.gun-.13*S.tier
 play('cannon');quake=.48
 barrage(start,to,a,S.tier,16+S.gun*5,len/62,e)
}
function sink(e,boarding=false,mirrored=false){
 if(!e||e.dead||challenge?.ship===e)return
 if(multi&&!mirrored){
  if(!crew.host){if(boarding)sea.prize(e,true);return}
  sea.wreck(e,boarding)
 }
 e.dead=true;enemies.splice(enemies.indexOf(e),1);seabed.sink(e,boarding)
 if(e.boss){
  S.won.push(e.type);S.pearls+=4
  if(e.type===0&&S.chapter===4)S.chapter=5
  reward(240,190,e.name+' besiegt');play('victory')
 }else{
  S.sunk++;reward(0,boarding?18:48,'Schiff sinkt · Fässer mit B bergen')
 }
 save()
}
function projectiles(dt){
 for(let j=balls.length-1;j>=0;j--){
  let b=balls[j],u=clamp((b.age+=dt)/b.span)
  let p=b.model.position.lerpVectors(b.from,b.to,u);p.y+=sin(u*PI)*b.span*(b.owner?5.8:3.1)+u*tide(b.to.x,b.to.z,t)
  if(u<1)continue
  let hit=false
  if(raid&&b.target===raid.boss){
   if(!b.target.dead){
    hit=true;battle=4
    b.target.damage=Math.min(b.target.maxhp,b.target.damage+b.damage)
   }
  }else if(b.owner){
   if(b.owner.dead&&b.owner===raid?.boss||b.owner.state?.stage===4)b.damage=0
   if(b.damage&&S.aboard&&!riding()&&!challenge&&dist(S.boat,p)<5.5){harm(b.damage,true,b.from,p);hit=true}
  }else{
   const e=b.target
   if(e&&!e.dead&&!e.cleared&&e!==challenge?.ship&&dist(e,p)<(e.boss?9:5.7)){
    hit=true;battle=4
    if(b.damage&&(!multi||crew.host&&e.uid!==crew.remote?.world.board)&&e.safeVolley!==b.volley){
     e.hp-=b.damage
     if(!e.boss&&e.scarVolley!==b.volley){breach(e,b.from,p);e.scarVolley=b.volley}
    }
    if(!e.boss&&!e.disabled&&e.hp<=e.maxhp*.42){
     e.disabled=true;e.safeVolley=b.volley;e.hp=max(1,e.hp);autoHold=true
     e.model.children[1].visible=false;toast('Manövrierunfähig · Entern oder erneut F drücken',4);play('bell')
    }else if(e.hp<=0)sink(e)
   }
  }
  play(hit?'boom':'splash');burst(p,12,hit?'fire':'foam');b.model.removeFromParent();balls.splice(j,1)
 }
}
function incoming(f,b,harmLocal,from=f){
 const a=az(from,b),side=f.boss?4.1:0
 if(dist(S,from)<165)play(f.boss?'thunder':'cannon')
 for(const i of (f.boss?[-1,0,1]:[0])){
  shot(new V(from.x,f.boss?5:2,from.z),new V(b.x+side*i*cos(a),1,b.z+side*i*sin(a)),f,harmLocal?(f.boss?19+f.type*4:14):0,1.45)
 }
}
function shipsAI(dt){
 const r=crew.remote
 if(multi&&!crew.host){
  sea.follow(dt)
  if(!S.aboard)blockHulls()
  else if(!stroll&&!challenge)for(const e of enemies)if(!e.boss&&dist(e,S.boat)<21)separate(S.boat,e,1)
  return
 }
 const own=S.aboard&&!challenge&&!riding()&&mode==='play'
 const other=r?.aboard&&r.active?r.boat:null
 for(let f of enemies){
  if(f.disabled||f.cleared||challenge?.ship===f||r&&f.uid===r.world.board)continue
  if(!f.model.visible&&(!r||dist(r,f)>350))continue
  const guest=!!other&&(!own||dist(f,other)<dist(f,S.boat))
  const b=guest?other:S.boat,active=(own||guest)&&dist(b,f)<(f.boss?113:77)
  let d=dist(b,f),target=active?b:f.home
  let theta=az(f,target),drift=f.boss?(!active&&dist(f,f.home)>5?3:0):1.75
  if(active){
   if(!guest||riding())battle=3
   f.wait-=dt
   if(d<60&&!f.boss)theta+=1.38*(f.i%2?1:-1)
   drift=f.boss?(d>17?4.6:.4):(d>26?5.2:2.1)
   if(f.wait<=0&&d<85){
    f.wait=f.boss?3.7:5.2
    incoming(f,b,!guest)
    sea?.salvo(f,b,guest)
   }
  }else if(!f.boss&&dist(f.home,f)<19)theta=f.a+.2
  let yawRate=f.boss?2.36:.79;f.a+=clamp(wrap(theta-f.a),-dt*yawRate,dt*yawRate)
  f.x+=sin(f.a)*dt*drift;f.z-=cos(f.a)*dt*drift
  if(!f.boss&&coast(f))f.a+=.07
  if(f.boss){
   let a=nearest(isles,f);pushFrom(f,a,a.r+12);bound(f)
   if(active&&Math.random()<dt*7)burst(new V(f.x+sin(t*3)*6,.38,f.z+cos(t*3)*6),6)
  }
  if(f.boss&&active)pushFrom(f,b,11)
 }
 let list=[S.boat,...enemies.filter(v=>!v.boss)]
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=list[i],b=list[j]
  if(dist(a,b)>21)continue
  let locked=v=>v===challenge?.ship||r&&v.uid===r.world.board||v===S.boat&&(!S.aboard||stroll||challenge)
  if(locked(a)&&locked(b))continue
  if(separate(a,b,locked(a)?0:locked(b)?1:.5)&&i===0&&abs(velocity)>4)velocity*=.89
 }
 if(!S.aboard)blockHulls()
}

function checkStory(){
 if(S.chapter===2&&S.loot.includes(2))S.chapter++
 if(S.chapter===3&&S.loot.includes(3))S.chapter++
 if(S.chapter===4&&S.won.includes(0))S.chapter++
}
function quest(){
 if(east(S))return realm.jobs.goal()
 if(multi)return storySet.goal()
 const i=S.chapter
 if(i===0)return trophies[0]
 if(i===1||i===5)return npcs[0]
 if(i===2||i===3)return trophies.find(o=>o.i===i)
 if(i===4)return enemies.find(o=>o.boss&&o.type===0)
 return storySet.goal()
}
function navigation(){
 let q=estate.target()||S.mark||reef()||quest()
 if(estate.objective()&&dist(S,isles.at(-1))<93)return estate.target()||S.mark
 if(!east(S)&&!S.aboard&&q&&dist(S,q)>90&&dist(S,S.boat)<dist(S,q)-10)return S.boat
 return q
}
function interaction(){
 if(ladder)return
 let w=atLadder()
 if(w)return {label:'Wachturm erklimmen',run:()=>ascend(w)}
 if(stroll)return {label:riding()?'Zum eigenen Schiff':'Zurück ans Ruder',run:independentDeck}
 if(challenge)return boardChoice()
 if(east(S)&&!S.aboard){S.jumpTest=air;const local=realm.use();if(local)return local}
 const localAction=estate.interaction()
 if(localAction)return localAction
 const fortAction=forts.action()
 if(fortAction)return fortAction
 let special=signalQuest.use()||storySet.use()
 if(special)return special
 let b=S.boat
 if(S.aboard){
  let e=nearest(enemies,b,f=>!f.boss)
  if(e&&dist(b,e)<20)return {label:e.cleared?'Prise durchsuchen':'Schiff entern',run:()=>board(e)}
  let a=islandAt(b),near=dist(a,b)<a.r+18&&!down("ShiftLeft")
  return {label:near?'Anlegen · '+a.name:'Ins Wasser springen',run:()=>{
   let angle=near?az(b,a):b.a+PI*.5,d=near?dist(a,b)-a.r*.79:4.7
   if(near&&a===mainland){
    const ang=az(a,b)
    b.x=a.x+sin(ang)*1606;b.z=a.z-cos(ang)*1606
    S.x=a.x+sin(ang)*1575;S.z=a.z-cos(ang)*1575;S.angle=face=ang+PI
    if(S.mark?.coast)S.mark=null
    toast('Kronhafen · J Bezirke und Aufträge · M Weltkarte',4)
   }else if(near){
    let side=b.z<a.z&&!a.env.fort?-1:1
    b.x=a.x;b.z=a.z+side*(a.r+7);b.a=side===1?PI:0
    S.x=a.x;S.z=a.z+side*a.r*.81;S.angle=face=side===1?0:PI
   }else{S.x=b.x+sin(angle)*d;S.z=b.z-cos(angle)*d;S.angle=face=angle}
   clearMotion();S.aboard=false;grounded=ground(S);collideLand(S,.48,grounded);grounded=max(ground(S),-.7)
   blockHulls();if(!near){swimming=swimStart=true;grounded=tide(S.x,S.z,t)-.88;play('splash');burst(new V(S.x,.12,S.z),18)}
   instant=true;orbit=lock=0;pitch=.29;zoom=1;velocity=0;fall=0;save()
  }}
 }
 let n=nearest(npcs,S),o=nearest(trophies,S,p=>!S.loot.includes(p.i)),ch=nearest(crates,S)
 if(n&&dist(n,S)<3.6)return {label:'Mit '+n.name+' sprechen',run:()=>{talk(n);if(page==='shop'||page==='yard')sound.speak(n.name)}}
 if(o&&dist(S,o)<3.45)return {label:'Truhe öffnen',run:()=>{
  if(foes.some(f=>f.i===o.i))return toast('Besiege zuerst die Wache!')
  S.loot.push(o.i);S.pearls+=o.i?2:0;S.fruit+=2;S.wood+=2
  play('chest');burst(o.model.position.clone().add(new V(0,1.14,0)),48,'gold')
  if(!o.i&&!multi){
   if(S.chapter===0)S.chapter=1
   dialogue('Eine wasserdichte Nachricht','„Wenn du das hier liest, hat Orvo unser Schiff geholt. Die Seeschwalbe liegt östlich vom Wrack. Komm nach Port Azura, zur südlichen Hafenstraße. Bring den goldenen Klöppel mit.“','Zu Miras Schiff','Mira Venn · Kartografin')
  }
  checkStory();reward(o.i?84:48,o.i?62:42,'Truhe geplündert')
 }}
 if(dist(b,S)<max(9.7,8.35*b.scale+2.6))return {label:'An Bord der '+ships[S.tier],run:()=>{
  clearMotion();S.aboard=true;S.angle=face=b.a;fall=0;air=false;velocity=0;instant=true;pitch=.32;zoom=1;orbit=0;syncActor(0);play('bell');save()
 }}
}
function animateWorld(dt){
 realm.update(t,dt)
 for(let a of isles){
  let d=dist(S,a);a.env.group.visible=d<480
  if(a.env.group.visible)a.env.animate(t)
 }
 for(let o of trophies){
  o.model.visible=dist(S,o)<85
  if(o.model.visible&&S.loot.includes(o.i))o.model.userData.lid.rotation.x=lerp(o.model.userData.lid.rotation.x,-1.85,clamp(dt*5))
 }
 for(let n of npcs){
  let d=dist(S,n),m=n.model;m.visible=d<79
  let night=S.clock<6||S.clock>=19,to=n.home-(night?6:0)+sin(S.clock*.72+n.role)*2.65
  let k=d>3.7?clamp(to-n.z,-dt*1.1,dt*1.1):0;n.z+=k
  if(m.visible){
   m.rotation.y+=wrap((d<4?-az(n,S):k<-.002?0:PI)-m.rotation.y)*clamp(dt*5)
   place(m,n)
   const speed=abs(k)/max(dt,.001)
   m.userData.animate(t+n.role,dt,{speed:speed/8.2,metres:speed,moveZ:k?-Math.sign(k)*cos(m.rotation.y):1,
    floor:d<24?footing(n,-m.rotation.y,m.position.y,isles[n.port]):null})
  }
 }
 for(let f of foes){
  let d=dist(f,S),m=f.model;m.visible=d<80
  if(!m.visible)continue
  if(!S.aboard&&mode==='play'){
   const r=crew.remote,frame=f.realm&&r?.realm.p.find(p=>p[0]===f.id),h=frame?{id:enemyKey(f),x:frame[1],z:frame[2],yaw:frame[3],wind:frame[4],combo:frame[5],walk:frame[6]}:r?.foe,shared=r?.active&&h&&h.id===enemyKey(f)&&dist(r,S)<28&&dist(h,f)<24
   const other=shared&&!r.swim&&dist(r,f)+.3<d
   if(shared&&!crew.host){
    const blend=1-Math.exp(-dt*20),prev=f.wind
    f.x=lerp(f.x,h.x,blend);f.z=lerp(f.z,h.z,blend);f.yaw=h.yaw;m.rotation.y=-h.yaw
    f.combo=h.combo;f.wind=h.wind;f.walk=h.walk;f.ready=d<6?1:0;f.stun=max(0,f.stun-dt)
    if(d<15)battle=3
    if(prev>.196&&f.wind<=.196&&d<2.32&&!swimming&&abs(wrap(az(f,S)-h.yaw))<1.3&&abs(ground(f)-grounded)<1.6){
     if(parry>0){riposte=.77;play('hit');toast('Parade · Jetzt kontern!',1.25)}
     else if(guard>.55)harm(3)
     else harm(15,false,f)
    }
   }else duel(dt,f,other?r:S)
  }
  place(m,f);animateFoe(m,f,dt,d<25?footing(f,-m.rotation.y,m.position.y,f.realm?mainland:isles[f.i]):null)
 }
 for(let f of enemies){
  let d=dist(S,f),m=f.model;m.visible=d<(f.boss?260:350)
  if(!m.visible)continue
  if(f.boss){place(m,f,tide(f.x,f.z,t));m.rotation.y=-f.a;m.userData.animate(t,d<100?1:.16)}
  else{floatBoat(m,f);m.userData.animate(t,.38);if(f.open)m.userData.condition(f.open,0,null,t)}
 }
 for(let c of crates){
  place(c.model,c,.22+tide(c.x,c.z,t));c.model.rotation.y=t*.27
  if(dist(c,S)<6){
   sea?.pick(c);c.model.removeFromParent();crates.splice(crates.indexOf(c),1);S.wood+=2;S.fruit++;reward(30,18,'Treibgut geborgen')
  }
 }
 blood.update(dt)
}
function spawnCrate(x,z){
 const model=chest();model.scale.setScalar(1.7);scene.add(model)
 const c={x,z,model};crates.push(c);return c
}
function randomEvent(){
 events=35+Math.random()*40
 const r=crew.remote
 const b=S.aboard&&!challenge&&!stroll?S.boat:r?.helm&&r.active?r.boat:null
 if(!b||S.race?.gate)return
 let a=b.a,p={x:b.x+sin(a)*39,z:b.z-cos(a)*39}
 if(dist(nearest(isles,p),p)<68)return
 if(Math.random()<.32&&enemies.length<48&&enemies.filter(f=>!f.disabled).length<21){
  const e=spawnRaider(p.x,p.z,Math.floor(t)%8);sea?.identify(e);toast('Hinterhalt! Segel voraus.')
 }else{
  const c=spawnCrate(p.x,p.z);sea?.identify(c);toast('Treibgut voraus · Fahre darüber, um es zu bergen.')
  if(crates.length>6)crates.shift().model.removeFromParent()
 }
}
let localWeather=weatherAt(0,0),rough=0
function advanceSea(dt){
 S.oceanTime+=dt
 setOceanTime(S.oceanTime)
 const p=S.aboard&&!stroll&&!challenge?S.boat:S
 localWeather=weatherAt(p.x,p.z,S.oceanTime)
 rough=waterForce(p.x,p.z,localWeather.storm,isles)
 S.weather=localWeather.storm>.4?2:localWeather.mist>.45?1:0
}
function update(dt){
 advanceSea(dt)
 estate.update(t,dt)
 if(challenge?.next>0&&(challenge.next-=dt)<=0)nextDefender()
 
 let count=max(1,Math.ceil(dt*70))
 for(let i=0;i<count&&mode==='play';i++)simulate(dt/count)
 forts.update(t,dt,crew.remote,S.aboard&&!challenge&&!stroll)
 if(crew.remote)shareCombat(crew.remote)
 if(raid){
  raid.update(dt,t,riding()?{x:S.x,z:S.z,aboard:false,boat:crew.remote.boat}:S,crew.remote,crew.host)
  if(reef(96)&&S.aboard)battle=3
 }
 syncActor(dt)
 seabed.update(t,dt);storyStep(dt)
 signalQuest.update(t,dt,vessel,mate,crew.remote)
}
function simulate(dt){
 chain=max(0,chain-dt);parry=max(0,parry-dt)
 guard=lerp(guard,down('KeyX')&&!attack&&!roll&&!swimming&&!ladder&&(!S.aboard||challenge)?1:0,1-Math.exp(-dt*21))
 holdJump=max(0,holdJump-dt);canJump=max(0,canJump-dt);landing=max(0,landing-dt)

 S.clock=(S.clock+dt/36)%24

 if((!multi||crew.host)&&(events-=dt)<0)randomEvent()
 if(!invincible&&S.aboard&&!riding()&&!challenge&&care.flood(dt)){harm(0,true);return}
 const working=down('KeyR')&&!air&&!roll&&!attack&&!['KeyW','KeyS','KeyA','KeyD','KeyF','Mouse','Space'].some(down)
 care.work(dt,crew.remote,stroll,working)
 hurt=max(0,hurt-dt);invul=max(0,invul-dt);gunwait=max(0,gunwait-dt);attack=max(0,attack-dt);boost=max(0,boost-dt);roll=max(0,roll-dt);battle=max(0,battle-dt)
 if(impact&&attack<=cuts[combo].duration*(1-cuts[combo].beat))contactHit()
 bufferedCut=max(0,bufferedCut-dt);bufferedRoll=max(0,bufferedRoll-dt);riposte=max(0,riposte-dt)
 if(bufferedRoll)dodge()
 if(bufferedCut||down('KeyF')||down('Mouse'))strike()
 if(S.aboard&&!challenge&&!stroll)sail(dt)
 else onFoot(dt)
 shipsAI(dt);projectiles(dt)
 if(S.aboard&&!challenge&&!stroll){S.x=S.boat.x;S.z=S.boat.z}
 let a=islandAt(S)
 if(dist(S,a)<a.r+12&&!S.visit.includes(a.visitId??a.i)){S.visit.push(a.visitId??a.i);reward(0,28,a.name+' entdeckt');play('discovery')}
 if(S.mark&&!S.mark.rescue&&dist(S.mark,S)<12){S.mark=null;toast('Wegpunkt erreicht')}
 if((autoSave+=dt)>9)save()
}
function render(dt){
 water(t,dt,S,hero.position,quality,play)
 finalDraw(S,t,quality)
}
const html=(id,s)=>{if($(id).__text!==s){$(id).__text=s;$(id).innerHTML=s}}
function compass(){
 let labels=['N','NO','O','SO','S','SW','W','NW']
 $('dial').innerHTML=Array.from({length:25},(_,i)=>'<span>'+labels[(i+4)%8]+'</span>').join('')
}
compass()
function marker(id,p,label,custom=false){
 let el=$(id)
 el.hidden=!p;if(!p)return
 let a=wrap(az(S,p)-S.angle-orbit),d=dist(S,p)
 let v=new V(p.x,p===S.boat?6:Math.max(0,ground(p))+2.6,p.z).project(cam)
 let off=abs(a)>PI*.48||v.z>1||abs(v.x)>.89||abs(v.y)>.9
 let left=off?(a>0?94:6):clamp(50+v.x*50,7,93),top=off?47:clamp(50-v.y*50,26,78)
 el.style.left=left+'%';el.style.top=top+'%'
 html(id,'<small>'+label+'</small><b style="color:'+(custom?'#91f7ff':'#ffce64')+'">'+(off?(a>0?'❯':'❮'):custom?'✦':'◆')+'</b>')
}
function hud(dt){
 if((notice-=dt)<=0)$('toast').textContent=''
 let sailing=S.aboard&&!challenge&&!stroll
 $('hp').style.width=S.hp/life()*100+'%';$('hull').hidden=!S.aboard||!!challenge;$('hull').firstElementChild.style.width=100*(riding()?crew.remote.hull/crew.remote.maxHull:S.boat.hp/armor())+'%'
 html('coins',item('gold')+S.gold+'  '+(S.aboard&&!challenge?item('wood')+S.wood:item('fruit')+S.fruit))
 html('rank',sailing?ships[S.tier]:titles[rank()])
 $('dial').style.transform='translateX('+(-4.5*.93*(12.5+wrap(S.angle+orbit)/(PI/4)))+'em)'
 let objective=S.chapter===20&&S.won.length===2&&S.loot.length===trophies.length&&S.towers.length===watch.length&&S.visit.filter(i=>i!==32).length===isles.length?['Alle Schätze geborgen','Die sieben Meere gehören dir.']:arc[S.chapter]
 if(multi)objective=storySet.objective()
 if(east(S))objective=realm.jobs.objective()
 if(S.mark?.rescue&&S.signal===1)objective=['Drei kurze Blitze','Folge dem Licht und rette Sela am Ruder mit E.']
 if(S.mark?.rescue&&S.signal===2)objective=['Sela an Bord','Bringe Sela zu Fen in der Werft von Port Azura.']
 if(S.chapter===12||S.training)objective=['Feuerstraße · '+S.race.gate+'/8',S.race.gate?'Noch '+Math.ceil(85-S.race.time)+' Sekunden':'Fahr durch das erste Tor, um die Zeit zu starten.']
 const post=forts.near()
 if(post&&(post.state.stage!==4||dist(post,S)<=10)){
  const stage=post.state.stage
  objective=[post.name,stage===4?'Dein Gebiet · Kasse '+Math.floor(post.state.stock)+'/100 Gold':stage===3?'Betritt den Innenhof und hisse deine Flagge mit E.':'Verteidiger besiegt · '+stage+'/3 · Eingang im Süden']
 }
 objective=estate.objective()||objective
 html('goal','<b>'+objective[0]+'</b><span>'+(S.chapter===1&&!S.aboard&&dist(S,isles[1])<75?'Sprich mit Mira an der Hafenstraße.':objective[1])+'</span>')
 let a=interaction(),q=challenge||ladder||stroll?null:navigation(),d=q?dist(S,q):0
 let tag=q===S.boat?'Schiff':q===S.mark?'Wegpunkt':q?.name||(q?isles[q.i]?.name:'')
 marker('marker',d>3.4&&!(q?.boss&&lock>.2&&d<99)?q:null,(d<35?'':(tag||'Ziel')+' · ')+Math.round(d)+' m',q===S.mark)
 let n=nearest(npcs,S),p=nearest(trophies,S,o=>!S.loot.includes(o.i))
 let w=nearest(watch,S)
 if(post&&post.state.stage<4&&!ladder){
  const guard=post.guard
  marker('poi',guard&&dist(S,guard)<5?null:guard||post,guard?guard.name:'Flagge hissen',!guard)
 }else if(!S.aboard&&!ladder&&w&&dist(w,S)<14&&grounded<w.top-.5)marker('poi',w,'Leiter',true)
 else if(!sailing&&!challenge&&!stroll&&n&&dist(n,S)<24&&n!==q)marker('poi',n,n.name+' · '+['Hafen','Handel','Werft'][n.role],true)
 else if(!sailing&&!stroll&&p&&dist(p,S)<13&&p!==q)marker('poi',p,'Truhe',true)
 else if(sailing&&S.signal===1&&dist(S,signalQuest.point)<85)marker('poi',signalQuest.point,'Notsignal · '+Math.ceil(dist(S,signalQuest.point))+' m',true)
 else marker('poi',null)
 const boat=riding()?crew.remote.boat:S.boat
 let e=challenge?challenge.enemy:(sailing||riding())?reef(96)||nearest(enemies,boat,f=>!f.cleared):nearest(foes,S)
 let show=e&&(challenge||(sailing||riding()?dist(e,boat)<97:dist(e,S)<16))
 html('boss',show?(e===raid?.boss?raid.label:e.name)+(e.disabled?' · ENTERBEREIT':'')+'<div class="bar"><i style="width:'+clamp(e.hp/e.maxhp)*100+'%"></i></div>':'')
 let prompt=a&&(!sailing||a.label!=='Ins Wasser springen')?key('E')+' '+a.label:show&&sailing?((gunwait>0?'Nachladen …':key('F')+' Kanonen feuern')+' &nbsp; '+key('C')+' Kamera'):show&&!sailing?key('F')+' Angriff &nbsp; '+key('X')+' Parieren &nbsp; '+key('Q')+' Ausweichen':''
 let cargo=(sailing||swimming)&&seabed.best(),f=!S.aboard&&nearest(S.fallen,S,f=>!f.looted&&dist(S,f)<3.7)
 if(seabed.haul)prompt='Haken einholen …'
 else if(cargo){
  if(!show||!a||a.label==='Ins Wasser springen')prompt=''
  prompt=key('B')+' '+(cargo.story?'Kapitänsfass':'Fass')+' bergen · '+Math.ceil(dist(S,cargo))+' m'+(prompt?'　'+prompt:'')
  if(cargo!==q)marker('poi',cargo,cargo.story?'Kapitänsfass':'Treibgut',true)
 }else if(f&&!swimming)prompt=key('B')+' Beutel bergen'+(prompt?'　'+prompt:'')
 if(challenge?.ship.cleared){
  let ship=challenge.ship,i=ship.lootMask&1?1:0,c=holdPosition(ship,i)
  if(ship.lootMask!==3&&dist(challenge,c)>2.24)marker('poi',boatPoint(ship,c.x,c.z),i?'Kapitänstruhe':'Vorräte',true)
 }
 if(e?.disabled&&!challenge&&show&&dist(S,e)>=20&&!cargo)prompt='Auf 20 m nähern · '+key('E')+' Entern　'+key('F')+' Versenken'
 if(canRide())prompt=(prompt?prompt+'　':'')+key('K')+' Crew-Schiff'
 if(riding())prompt=key('F')+' Feuern　'+key('G')+' Zurück'
 const onboard=S.aboard&&!challenge,damage=deckDamage(),o=leak()
 damagePanel(onboard,damage,o,care,S.wood,cam,o&&hammerSpot(o,riding()?1+crew.remote.tier*.1:S.boat.scale),t)
 if(stroll&&o)prompt=care.pending?'Crew bestätigt Reparatur …':care.job?'Flicken · '+Math.floor(100*care.job.progress)+' %':o.ready?key('R')+' Halten · '+(S.wood?'1 Eichenbrett':'Segeltuch · langsamer'):o.name+' · '+Math.ceil(o.distance)+' m　'+key('R')+' Leck zeigen'
 if(show&&e.wind>.196&&e.wind<.48)prompt=key('X')+' Jetzt parieren!'
 html('action',prompt)
 {
 const w=localWeather
 let flag=w.storm>.12?(w.storm>.68?'Gewitter':'Regenfront'):w.mist>.22?'Nebel':''
 if(sailing&&rough>.08){
  const gust=cos(S.boat.a)*w.windX+sin(S.boat.a)*w.windZ
  const label=abs(gust)>.48?(gust>0?'Abdrift rechts':'Abdrift links'):sin(S.boat.a)*w.windX-cos(S.boat.a)*w.windZ>0?'Rückenwind':'Gegenwind'
  flag='<b>'+(down('Space')?'Gerefft':rough>.65?'Sturm':'Seegang')+'</b>'+label
 }
 html('weatherFlag',flag)
 }
 let tips=sailing?[['W S','Fahrt'],['A D','Ruder'],['F','Feuer'],['R','Reparatur'],['G','Deck'],[show?'E':'T',show?'Entern':'Angeln']]:
 riding()?[['WASD','Deck'],['F','Kanonen'],['C','Kamera'],['G','Zurück']]:challenge||stroll?[['WASD','Deck'],['G','Zurück'],[stroll?'T':'X',stroll?'Angeln':'Parieren']]:
 [['WASD','Bewegen'],['Shift','Sprint'],['R','Heilen']]
 if(sailing&&rough>.08)tips[5]=['Leertaste',down('Space')?'Gerefft':'Reffen']
 html('shortcuts',tips.map(([k,label])=>'<span>'+key(k)+' '+label+'</span>').join(''))
 html('inventoryKeys','<span>'+key('Y')+' Imperium</span><span>'+key('M')+' Karte</span><span>'+key('I')+' Inventar</span><span>'+key('Esc')+' Menü</span>')
 $('damage').style.opacity=clamp(hurt*2)
}
function loop(ms){
 requestAnimationFrame(loop)
 let raw=last?(ms-last)/1000:0,dt=clamp(raw,0,.065)
 last=ms
 let live=mode==='play'||mode==='intro'
 sound.update(dt,{battle:battle>0&&live,storm:live&&S.weather===2,rainPower:live?localWeather.storm:0,sea:live&&S.aboard,night:live&&(S.clock<6||S.clock>19),menu:!inGame&&!workshop&&!sandbox})
 if(catchGame)catchGame.update(dt)
 if(page==='journal'&&tab==='look'&&preview)showPortrait(ms,dt)
 if(!live&&ready&&mode==='pause'&&(page==='empire'||crew.connected))estate.update(t,dt,true)
 if(!live&&ready&&crew.connected&&mode==='pause'){
  advanceSea(dt)
  if(crew.host){shareCombat(crew.remote);shipsAI(dt);projectiles(dt)}
  else sea.follow(dt)
 }
 if(!live||!ready)return
 avg=lerp(avg,raw,.033)
 if(opts.quality===2&&mode==='play'&&++ff%180===0){
  let newQ=avg>.031?max(0,autoQ-1):avg<.015?min(2,autoQ+1):autoQ
  if(autoQ!==newQ){autoQ=newQ;resize()}
 }
 t+=dt;quake=max(0,quake-dt*1.36)
 if(riding()&&!crew.remote?.aboard){
  const r=crew.remote,prize=enemies.find(e=>e.uid===r?.world.board)
  independentDeck()
  if(r?.boarding&&prize)board(prize,true)
  else if(r&&!r.aboard&&!r.boarding)rendezvous(true)
 }
 if(riding()){
  mate.update(t,dt,crew.remote,vessel,!!crew.remote.dock.open)
  const next=-mate.boat.rotation.y,change=wrap(next-stroll.bearing)
  S.angle+=change;face+=change;stroll.bearing=next
 }
 if(mode==='intro')intro(dt)
 else update(dt)
 if(crew.connected){
  const r=crew.remote
  teamLook()
  if(r?.aid>received){
   received=r.aid
   if(dist(S,r)<11&&performance.now()>=lastAid&&S.hp<life()){
    lastAid=performance.now()+11000;S.hp=min(life(),S.hp+35);play('heal');toast('Dein Mitspieler hat dich geheilt!');save()
   }
  }
  if(!riding())mate.update(t,dt,r,vessel)
  if(r?.ride&&S.aboard&&!challenge&&dist(S.boat,r)<13){
   if(r.gunSignal>gunReceived){
    gunReceived=r.gunSignal
    if(ms>gunReady&&!reef(96)){gunReady=ms+1170;cannon(true)}
   }

  }
  if(r&&!crew.host)S.clock=r.clock
 }
 wake.update(t,dt,vessel,S.boat.scale,dist(S,S.boat)<250)
 const friend=crew.remote
 friendWake.update(t,dt,mate.boat,1+(friend?.tier||0)*.1,!!friend&&dist(S,friend.boat)<250)
 animateWorld(dt);updateParticles(dt);view(dt);render(dt)
 if(crew.connected)talkBox.update(ms,crew.remote,reef()||crew.target,crew.leg,!!reef(),S.angle+orbit,mate.anchor,cam,nextAid)
 if(mode==='play')hud(dt)
}
requestAnimationFrame(loop)


let repeatLine=null,talkCleanup=null
function endLine(){
 estate?.hide()
 talkCleanup?.();talkCleanup=null
 sound.stopVoice()
 repeatLine=null
}
let actions={},tab='',activeNpc=null
function close(){
 if(mode==='loading')return
 endLine()
 talkBox.close();studioDispose?.();studioDispose=null
 page='';$('modal').hidden=true;$('modal').innerHTML='';keys.clear();drag=null
 mode=inGame?'play':'menu'
 if(inGame){save();last=performance.now()}
}
function panel(title,content,id,classes=''){
 endLine()
 talkBox.close();studioDispose?.();studioDispose=null
 if(inGame){mode='pause';save()}
 page=id;keys.clear();drag=null
 $('modal').hidden=false
 $('modal').innerHTML='<div class="panel '+classes+'"><button class="close" data-a="back" aria-label="Schließen"></button><h2>'+title+'</h2>'+content+'</div>'
 const voice=id==='treaty'?'Asha':id==='ending'?'Mira Venn':id==='post'?speaker(title):''
 if(voice)sound.speak(voice,$('modal').querySelector('p')?.textContent)
}
const symbols={'Gold':'gold','Mangofrüchte':'fruit','Eichenholz':'wood','Mondperlen':'pearls','Schatzkarte':'chart','Klinge':'sword','Leben':'heart','Kanonen':'cannon','Rumpf':'hull','Ruheort':'anchor'}
function row(name,value){
 if(symbols[name])name=item(symbols[name])+name
 return '<div class="row"><span>'+name+'</span><span>'+value+'</span></div>'}
function choice(id,name,cost='',disabled=false){
 let ic={skill0:'sword',skill1:'heart',skill2:'boot',fruit:'fruit',wood:'wood',blade:'sword',chart:'chart',buy:'pearls',sell:'pearls',gun:'cannon',upgrade:'hull',hull:'anchor'}[id]
 if(ic)name=item(ic)+name
 return '<button class="choice" data-a="'+id+'" '+(disabled?'disabled':'')+'><span>'+name+'</span><span>'+cost+'</span></button>'}
function gold(id,name){return '<button class="goldBtn" data-a="'+id+'">'+name+'</button>'}
function dialogue(name,text,ok='Weiter',who=''){
 const actor=speaker(name,who)
 const repeat=actor?'<button class="repeatVoice" data-a="repeatVoice">'+icon('sound')+' Noch einmal hören</button>':''
 panel(name,(who?'<h4>'+who+'</h4>':'')+'<p>'+text+'</p>'+repeat+(name==='Das rote Banner'?choice('askLina','Lina eine Frage stellen'):'')+gold('close',ok),'dialog','dialogue')
 if(actor){
  repeatLine=()=>sound.speak(actor,text)
  repeatLine()
 }
}
function pause(){
 panel('Ankerpause',row('Standort',nearest(isles,S).name+' · '+timeText())+choice('close','Weiterspielen',key('Esc'))+choice('empire','Piratenimperium · Freiwind',key('Y'))+choice('ferry',east(S)?'Zurück zum Möwenstrand':'Zur Hauptinsel Kronhafen',key('L'))+choice('online','Online-Koop',key('P'))+choice('map','Seekarte',key('M'))+choice('bag','Inventar & Logbuch',key('I'))+choice('settings','Einstellungen')+choice('help','Steuerung')+(!S.aboard?choice('summon','Schiff zur nächsten Küste rufen'):'')+choice('main',multi?'Koop beenden & zum Hauptmenü':'Speichern & zum Hauptmenü')+'<p class="small">'+(multi?'Koop · Die Welt wird im Browser des Gastgebers gespeichert.':saving?'Automatischer Spielstand · lokal in diesem Browser':'Speichern ist nur in dieser Sitzung möglich.')+'</p>','pause')
}
function timeText(){return String(Math.floor(S.clock)).padStart(2,'0')+':'+String(Math.floor(60*(S.clock%1))).padStart(2,'0')+' Uhr'}
function settings(){
 const bloodMenu='<label class="row">Bluteffekte<select id="blood">'+['Aus','Normal','Stark'].map((label,i)=>'<option value="'+i+'" '+(i===opts.blood?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'
 const demo='<div class="voiceSamples"><small id="sampleHint" aria-live="polite">Hafensprache · Hörproben</small><div>'+samples.map((n,i)=>'<button data-a="voice'+i+'">'+icon('sound')+n+'</button>').join('')+'</div></div>'
 panel('Einstellungen','<label class="row">Grafik<select id="quality">'+['Sparsam','Ausgewogen','Automatisch','Hoch'].map((l,i)=>'<option value="'+i+'" '+(i===opts.quality?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+bloodMenu+['master','music','sfx','voices','sensitivity'].map((k,i)=>'<label class="row">'+['Gesamtlautstärke','Musik','Effekte & Umwelt','Stimmen','Mausempfindlichkeit'][i]+'<input type="range" min="'+(k==='sensitivity'?.2:0)+'" max="'+(k==='sensitivity'?2:1)+'" step=".05" id="'+k+'" value="'+opts[k]+'"></label>').join('')+demo+choice('mute',opts.muted?'Ton einschalten':'Stummschalten',icon('sound'))+choice('full','Vollbild umschalten',icon('full'))+choice('credits','Mitwirkende & Lizenzen')+gold('back','Zurück'),'settings')
}
function help(){
 panel('Steuerung','<div class="split"><div><h3>An Land</h3>'+[['Bewegen · Schwimmen','W A S D'],['Sprint · Schneller schwimmen','Shift'],['Sprunghöhe · Klettern halten','Leertaste'],['Sprechen · Öffnen · An Bord','E'],['Säbelkombination · Konter','F / Linksklick'],['Ausweichen','Q'],['Blocken · rechtzeitig parieren','X'],['Beutel einsammeln','B'],['Obst essen','R']].map(([l,k])=>row(l,key(k))).join('')+'</div><div><h3>Auf See</h3>'+[['Fahrt · Rückwärts','W / S'],['Ruder legen','A / D'],['Deck erkunden · ans Ruder','G'],['Volle Segel','Shift'],['Kanonen · Zielautomatik','F / Linksklick'],['Entern · Von Bord','E'],['Zum Leck · Vor Ort halten','R'],['Kampfkamera ein / aus','C'],['Angeln · Haken einholen','T / B'],['Kamera drehen','Maus ziehen']].map(([l,k])=>row(l,key(k))).join('')+'</div></div><p>R bringt dich vom Ruder aufs Deck. Lauf zum markierten Leck und halte dort R. Ein Brett dichtet es ab. Ohne Holz geht es mit Segeltuch langsamer. G bringt dich ans Ruder zurück. In der Werft ersetzt Fen geflickte Planken.</p><p>Sobald ein Schiff manövrierunfähig ist, stoppt das Dauerfeuer. Fahre auf 20 m heran und drücke E. Besiege die Besatzung und öffne beide Truhen. G bringt dich zurück. Mit einem weiteren Feuerbefehl versenkst du die Prise. B birgt Fässer in 33 m Reichweite.</p><p>Halte die rechte Maustaste gedrückt und ziehe zum Umsehen. Nutze das Mausrad zum Zoomen, an Land auch ← und → zum Drehen. Mit Umschalt + E springst du auch nahe der Küste direkt ins Wasser. Niedrige Felsen lassen sich mit gedrückter Leertaste erklimmen.</p><p>'+key('M')+' Seekarte &nbsp; '+key('I')+' Inventar &nbsp; '+key('J')+' Logbuch &nbsp; '+key('Esc')+' Pause &nbsp; '+key('H')+' Anzeigen ausblenden</p>'+gold('back','Zurück'),'help','wide')
}
function mapView(){
 panel('Die vergessenen Meere','<div class="mapLayout"><canvas id="chart" width="1320" height="1060"></canvas><div class="chartTools"><h3>Kartenkurs</h3><div id="mapHint"></div><div class="scale"><button id="minus" aria-label="Verkleinern">−</button><b id="factor"></b><button id="plus" aria-label="Vergrößern">+</button></div><button class="choice" id="landMap">Kronhafen · Kurs setzen</button><button class="choice" id="landDetails">Bezirke &amp; Aufträge</button><button class="choice" id="centerMap">Mein Standort</button><button class="choice" id="focusMap">Aufgabe zeigen</button><button class="choice" id="fortMap">Festungen · '+forts.forts.filter(f=>f.state.stage===4).length+'/7</button>'+(crew.connected?'<button class="choice" id="mateMap">Crew zeigen · Violett</button><button class="choice" id="matePin">Crew-Ziel übernehmen</button>':'')+'<button class="choice" data-a="unmark">Markierung löschen</button><small>Zum Markieren klicken, zum Verschieben ziehen. Mausrad zum Zoomen.</small><h4>Legende</h4><small>Rote Burg · Feind<br>Türkise Burg · Dein Gebiet<br>Gold · Aufgabe<br>Türkis · Eigene Position<br>Rot · Gegner und Wegpunkt<br>Goldenes Schiff · Enterbereit<br>Fass · Bergungsgut</small></div></div>','map','wide')
 let canvas=$('chart'),view={x:1997.5,z:0,zoom:1},pin,dragMap
 function redraw(){
  let mx=max(0,3192.5-618/(.19*view.zoom)),mz=max(0,1880-488/(.19*view.zoom))
  view.x=clamp(view.x,1997.5-mx,1997.5+mx);view.z=clamp(view.z,-mz,mz)
  if($('matePin'))$('matePin').disabled=!crew.remote?.mark
  pin=drawMap(canvas,{...S,districts,mate:crew.remote,mapExtras:storySet.extras().concat(S.signal===1?[signalQuest.point]:[])},quest(),enemies,view)
  $('factor').textContent=view.zoom+'×'
  $('mapHint').textContent=S.mark?'Wegpunkt · '+Math.round(dist(S,S.mark))+' m':S.visit.length+' / '+(isles.length+1)+' Inseln'
 }
 function center(p,z){view={x:p.x,z:p.z,zoom:clamp(z,1,9)};redraw()}
 function zoomAt(dir,p=view){
  let z=clamp(view.zoom+dir,1,9),factor=view.zoom/z
  center({x:lerp(p.x,view.x,factor),z:lerp(p.z,view.z,factor)},z)
 }
 $('landDetails').onclick=()=>realm.chart()
 $('landMap').onclick=()=>{
  const a=az(mainland,S)
  S.mark=east(S)&&!S.aboard?{x:3300,z:1350}:{x:3300+sin(a)*1606,z:-cos(a)*1606,coast:true}
  save();view={x:1997.5,z:0,zoom:1};redraw()
  $('mapHint').textContent='Kronhafen · '+Math.round(dist(S,S.mark))+' m'
 }
 $('minus').onclick=()=>zoomAt(-1);$('plus').onclick=()=>zoomAt(1)
 $('centerMap').onclick=()=>center(S,3);$('focusMap').onclick=()=>center(quest()||S,3)
 const list=forts.forts.slice().sort((a,b)=>(a.state.stage===4)-(b.state.stage===4)||dist(a,S)-dist(b,S))
 let selected=0
 $('fortMap').onclick=()=>{
  const f=list[selected++%list.length]
  S.mark={x:f.x,z:f.z};center(f,3);save()
  $('mapHint').textContent=f.name+(f.state.stage===4?' · Dein Gebiet':' · Eingang im Süden')
 }
 if($('mateMap')){
  $('mateMap').onclick=()=>center(crew.remote||S,4)
  $('matePin').onclick=()=>{if(crew.remote?.mark){S.mark={x:crew.remote.mark.x,z:crew.remote.mark.z};save();center(S.mark,3)}}
  const refresh=()=>{if(canvas.isConnected){if(!dragMap)redraw();setTimeout(refresh,600)}}
  setTimeout(refresh,600)
 }
 canvas.onwheel=e=>{e.preventDefault();zoomAt(e.deltaY<0?1:-1,pin(e)||view)}
 canvas.onpointerdown=e=>{dragMap={x:e.clientX,y:e.clientY,v:{...view}};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!dragMap)return
  let dx=e.clientX-dragMap.x,dy=e.clientY-dragMap.y
  if(hypot(dx,dy)>5)dragMap.moved=true
  if(!dragMap.moved)return
  view.x=dragMap.v.x-dx*1320/(canvas.clientWidth*.19*view.zoom)
  view.z=dragMap.v.z-dy*1060/(canvas.clientHeight*.19*view.zoom)
  redraw()
 }
 canvas.onpointerup=e=>{
  if(dragMap&&!dragMap.moved){let p=pin(e);if(p){S.mark=p;play('click');save();redraw()}}
  dragMap=null
 }
 canvas.onpointercancel=()=>dragMap=null
 redraw()
}
function portrait(boat=false){
 if(!preview){
  let r=new T.WebGLRenderer({alpha:true,antialias:true}),s=new T.Scene(),c=new T.PerspectiveCamera(32,1,.05,94),l=new T.DirectionalLight(0xffefd6,2.1)
  r.setSize(520,520,false);l.position.set(4,4,-3)
  s.add(l,new T.HemisphereLight(0xfffaff,0xffba82,2.1));preview={r,s,c}
 }
 let p=preview
 $('mirror').replaceChildren(p.r.domElement)
 if(p.m){p.m.removeFromParent();p.m.userData.dispose?.()}
 p.boat=boat
 p.m=boat?ship({tier:S.tier,sail:S.sail}):pirate({coat:S.coat,hat:S.hat,hair:S.hair,skin:S.skin})
 p.s.add(p.m);let h=boat?5.1:1.04
 p.c.position.set(0,h+(boat?4:.23),boat?34:4.15)
 p.c.lookAt(0,h,0)
}
function showPortrait(ms,dt){
 let {s,r,m,c,boat}=preview
 m.rotation.y=PI+(boat?1.1:.35)*sin(ms*.0013)
 if(boat)m.userData.animate(ms*.001,.84)
 else m.userData.animate(ms*.001,dt,{})
 r.render(s,c)
}
const crewNames=['Lio, der Segelmacher','Runa, die Fechterin','Oldo, der Zimmermann']
function journal(id='bag'){
 if(id==='look')return editPirate()
 let tabs=[['bag','Inventar'],['story','Logbuch'],['skills','Fähigkeiten'],['look','Aussehen'],['fleet','Schiff & Crew']]
 let s='<div class="tabs">'+tabs.map(([a,l])=>'<button data-a="'+a+'" class="'+(id===a?'sel':'')+'">'+l+'</button>').join('')+'</div>'
 const left='<div class="split"><div>',right='</div><div>',end='</div></div>'
 let next=milestones[rank()+1]
 if(id==='bag')s+=left+'<h3>Reisegepäck</h3>'+row('Gold',S.gold)+row('Mangofrüchte',S.fruit)+row('Eichenholz',S.wood)+row('Mondperlen',S.pearls)+row('Schatzkarte',S.chart?'Vollständig':'Fragmente')+right+'<h3>Ausrüstung</h3>'+row('Klinge',['Entersäbel','Korallenklinge','Nachtstahl'][S.sword])+row('Leben',S.hp+' / '+life())+row('Kanonen','Stufe '+(S.gun+1))+row('Rumpf',S.boat.hp+' / '+armor())+row('Ruheort',nearest(isles,S).name)+end+'<p>Finde Basko auf der Hafenstraße, um Klingen zu tauschen, Vorräte zu kaufen und Perlen zu verkaufen.</p>'+choice('use',S.aboard&&!challenge?'Leck an Deck suchen':'Eine Mango essen',key('R'))
 if(id==='story')s+=signalQuest.log()
 if(id==='story'&&multi)s+=storySet.journal()+choice('map','Seekarte öffnen',key('M'))
 else if(id==='story'){
  let pieces=[S.loot.includes(0)?'Goldener Klöppel':'',S.loot.includes(2)?'Siegel der Tiefe':'',S.loot.includes(3)?'Siegel des Lichts':'',S.won.includes(0)?'Glocke der Morgenrot':''].filter(Boolean)
  s+='<h3>'+arc[S.chapter][0]+'</h3><p>'+arc[S.chapter][1]+' '+hints[S.chapter]+'</p>'+row('Geborgen',pieces.join(' · ')||'Noch nichts')+row('Schätze',S.loot.length+' / '+trophies.length)+row('Aussichtspunkte',S.towers.length+' / '+watch.length)+row('Seeungeheuer',S.won.length+' / 2')+row('Versenkt · Geentert · Ausgeräumt',S.sunk+' · '+S.boarded+' · '+(S.plundered||0))+row('Fässer geborgen · Fische gefangen',(S.hauled||0)+' · '+(S.fish||0))+(S.ending?row('Ausgang',S.ending):'')+(S.contract?row('Kurierfahrt',isles[S.contract.to].name):'')+(S.lastFish?row('Letzter Fang',S.lastFish):'')+(S.record?row('Bestzeit Feuerstraße',S.record.toFixed(1)+' s'):'')+'<h3>Nebenaufträge</h3><p>'+(S.job===2?'✓ Die rote Prise':S.job===1?'Die rote Prise · Entere ein Schiff und melde dich bei Nela in Krähenwacht.':'Sprich mit Nela in Krähenwacht.')+'<br>'+(S.delivery===2?'✓ Perlen für Inés':S.delivery===1?'Perlen für Inés · Bringe 5 Mondperlen nach Nebelwacht.':'Inés in Nebelwacht sucht einen Kurier.')+'</p>'+choice('map','Seekarte öffnen',key('M'))
 }
 if(id==='skills')s+=row('Ruhm',S.xp+(next?' / '+next:' · Höchster Rang'))+row('Verfügbare Punkte',pts())+'<p>Du erhältst mit jedem neuen Rang einen Punkt. Jede Stufe setzt die vorige voraus.</p>'+['Klingenkunst · +9 Schaden','Zähigkeit · +20 Leben','Rückenwind · schneller laufen und segeln'].map((l,i)=>choice('skill'+i,l,'◆'.repeat(S.skill[i])+'◇'.repeat(3-S.skill[i]),!pts()||S.skill[i]>=3)).join('')+'<h4>Rangfolge</h4>'+titles.map((l,i)=>i===rank()?'<b style="color:var(--gold)">'+l+'</b>':l).join(' · ')
 if(id==='fleet')s+='<h3>'+ships[S.tier]+'</h3>'+row('Geschütze',2+S.tier+' pro Salve')+row('Rumpfstärke',armor())+row('Ausbau der Kanonen',S.gun+' / 3')+row('Panzerung',S.hull+' / 3')+row('Takelage',S.rig+' / 3')+row('Schutzplatten',S.plate+' / 3')+row('Werkzeug',S.kit+' / 3')+row('Lecks geflickt',S.repairs||0)+'<h3>Besatzung</h3>'+(S.crew.map(i=>row(crewNames[i],['+3 Knoten','+7 Schaden','+25 Reparatur'][i])).join('')||'<p>Du segelst allein. Käpt’n Fen vermittelt dir in jedem Hafen eine Crew.</p>')+'<p>Ein neues Schiff und Verbesserungen erhältst du in der Werft. Deine Ausrüstung zieht mit um.</p>'
 panel('Kapitänsbuch',s,'journal','wide');tab=id;if(id==='look')portrait()
}
function talk(n){
 activeNpc=n
 if(n.role===1)return shop()
 if(signalQuest.deliver(n))return
 if(n.role===2)return yard()
 if(storySet.talk(n))return
 if(n.port===4){
  if(S.job===0){S.job=1;return dialogue(n.name,'„Die Flotte kassiert Zoll für mein eigenes Wasser! Entere eines ihrer Schiffe. Komm danach zu mir und hol dir 140 Gold.“','Auftrag annehmen','Die rote Prise')}
  if(S.job===1&&S.boarded){S.job=2;reward(140,90);return dialogue(n.name,'„So viel zu ihrem Zoll. Nimm die 140 Gold. Bald wird jeder Hafen deinen Namen kennen.“')}
  return dialogue(n.name,S.job===1?'„Segle bis auf 18 Meter an eine feindliche Mannschaft heran und drücke E. Besiege dann ihren Kapitän.“':'„Du hast hier einen Platz am Kai, solange ich das Sagen habe.“')
 }
 if(n.port===10){
  if(!S.delivery){S.delivery=1;return dialogue(n.name,'„Mein Leuchtturm ist erloschen. Mit fünf Mondperlen kann ich das Glas wieder zum Singen bringen. Dafür gehören dir 250 Gold.“','Auftrag annehmen','Perlen für Inés')}
  if(S.delivery===1&&S.pearls>=5){S.delivery=2;S.pearls-=5;reward(250,110);return dialogue(n.name,'„Hörst du, wie das Licht summt? Endlich finden die Fischer heim. Hier sind deine 250 Gold.“')}
  return dialogue(n.name,S.delivery===1?'„In den Truhen der Inseln und im Frachtraum der Flotte findest du die Perlen.“':'„Heute Nacht leuchtet das Feuer für dich.“')
 }
 if(!S.chapter)return dialogue(n.name,'„Du lebst! Hol den goldenen Klöppel aus der Truhe neben dem Wrack am Möwenstrand. Dann erkläre ich dir alles.“')
 if(S.chapter===1){
  S.chapter=2;checkStory()
  return dialogue('Das Lied der Morgenrot','„Unsere Glocke schlägt noch immer unter Wasser. Bei jedem Schlag vergisst einer von uns seinen Namen. Orvo hat die Crew in ihrem Klang gefangen. Öffne zuerst die Truhe in der Flüsterklippe. Dort liegt das Siegel der Tiefe.“','Zur Flüsterklippe','Mira Venn')
 }
 if(S.chapter===5){
  S.chapter=6;reward(400,400);play('victory')
  return dialogue('Der zweite Polarstern','Du setzt den Klöppel ein. Ein Glockenschlag und hundert Stimmen antworten. Deine Mannschaft kehrt heim. Mira zeigt nach Norden. Dort stehen zwei Polarsterne. „Einer davon ist eine Falle. Suche Solveig in Nordlicht.“','Nach Norden','Die Glocke der Morgenrot · Ende des ersten Akts')
 }
 if(S.chapter>=6)return dialogue(n.name,S.ending?'„Seit diesem Glockenschlag gehört die See wieder uns.“':'„'+arc[S.chapter][1]+' Im Logbuch findest du meine Notizen.“')
 dialogue(n.name,['','','„Die Flüsterklippe liegt westlich von hier.“','„Hol jetzt das Siegel des Lichts im Tempel von Sonnenstufen.“','„Die Siegel weisen den Weg zu Orvo. Halte die Kanonen bereit und bleib in Fahrt!“','','„Alle Namen sind wieder da. Selbst den des Schiffsjungen habe ich mir gemerkt.“'][S.chapter])
}
function offer(id,name,cost,fn,disabled=false){
 actions[id]=()=>{if(disabled||S.gold<cost)return;S.gold-=cost;fn();save();play('coin');talk(activeNpc)}
 return choice(id,name,cost+' Gold',disabled||S.gold<cost)
}
function shop(){
 actions={}
 let price=activeNpc.port===4?52:activeNpc.port===1?35:43
 panel('Baskos Markt',row(isles[activeNpc.port].name,S.gold+' Gold')+offer('fruit','2 Mangofrüchte · je +45 Leben',12,()=>S.fruit+=2)+offer('wood','3 Eichenbretter',18,()=>S.wood+=3)+(S.sword<2?offer('blade',['Korallenklinge','Nachtstahl'][S.sword]+' · +14 Schaden',95+S.sword*130,()=>S.sword++):row('Klinge','Nachtstahl'))+(!S.chart?offer('chart','Schatzkarte · alle Fundorte',60,()=>S.chart=1):row('Schatzkarte','Vollständig'))+offer('buy','1 Mondperle kaufen',price+5,()=>S.pearls++)+offer('sell','1 Mondperle verkaufen · Vorrat '+S.pearls,-price,()=>S.pearls--,!S.pearls).replace('-'+price+' Gold','+'+price+' Gold')+gold('close','Markt verlassen'),'shop')
}
function yard(){
 actions={}
 shipyard({S,ships,crewNames,armor,offer,launchShip,panel,gold,row,refit:care.refit})
}

function handle(a){
 if(a==='askLina')return realm.chat(0)
 if(a==='repeatVoice')return repeatLine?.()
 if(page==='settings'&&/^voice[0-3]$/.test(a)){
  const name=samples[+a.slice(5)]
  const hint=$('sampleHint')
  if(opts.muted||!opts.master||!opts.voices){
   hint.textContent=opts.muted?'Schalte zuerst den Ton ein.':!opts.master?'Erhöhe zuerst die Gesamtlautstärke.':'Erhöhe zuerst die Lautstärke der Stimmen.'
   return
  }
  hint.textContent='Hafensprache · '+name
  return sound.speak(name)
 }
 if(a==='sandbox'&&!inGame&&!sandbox)return enterSandbox()
 if(a==='workshop'&&!inGame&&!workshop){
  $('title').hidden=true
  try{
   workshop=openWorkshop({play,speak:sound.speak,stopVoice:sound.stopVoice,muted:()=>opts.muted,toggleSound(){opts.muted=!opts.muted;pref()},exit(){workshop=null;$('title').hidden=false;menuTitle()}})
  }catch(e){console.error(e);$('title').hidden=false;panel('Werft nicht verfügbar','<p>Die Werft braucht WebGL 2. Öffne das Spiel in Chrome oder Edge mit Hardwarebeschleunigung.</p>','error')}
  return
 }
 if(a==='ferry')return east(S)?backToSea():toCity()
 if(a==='city')return begin(!slot).then(()=>{if(!inGame)return;if(mode==='intro')introEnd();toCity()})
 if(a==='signalRoute'){
  const p=signalQuest.target()
  if(p)S.mark={x:p.x,z:p.z,rescue:true}
  close();return
 }
 if(a==='hunt'&&raid){close();raid.start();S.mark={x:raid.boss.x,z:raid.boss.z};return}
 if(a==='studio'||a==='crewLook')return editPirate()
 if(a==='crewBoard'){close();return boardMate()}
 if(a==='crewMeet'){close();return rendezvous(false)}
 if(a==='invite')return copyInvite()
 if(a==='signal'){close();return talkBox.signal()}
 if(a==='chat'){close();return talkBox.start()}
 if(a==='online')return openCrew()
 if(a==='empire')return estate.open()
 if(a==='resumeCrew'){invitation='';return startRoom('',true)}
 if(a==='host'){
  if(loadVoyage())return panel('Neue Koop-Reise','<p>Wenn dein Mitspieler beitritt, ersetzt diese Reise eure bisherige Koop-Welt. Dein Solo-Spielstand bleibt erhalten.</p>'+choice('newCrew','Neue Welt beginnen')+choice('online','Zurück'),'confirmCrew')
  invitation='';return startRoom('')
 }
 if(a==='newCrew'){invitation='';return startRoom('')}
 if(a==='join'){
  const code=$('joinCode').value.trim().toUpperCase()
  if(!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return $('netStatus').textContent='Gib die acht Zeichen des Raumcodes ein.'
  return startRoom(code)
 }
 if(a==='leaveCrew'||page==='online'&&crew.active&&!crew.connected&&(a==='back'||a==='close'))return crew.stop()
 if(['rune','post','treaty','ending'].includes(page)&&a!=='close'&&a!=='back')return storySet.click(a)
 if(a==='new'){if(slot)return panel('Neue Reise', '<p>Eine neue Reise ersetzt deinen bisherigen Spielstand nach dem Intro.</p>'+choice('fresh','Neu beginnen')+choice('close','Abbrechen'),'new');return begin(true)}
 if(a==='fresh'||a==='resume')return begin(a==='fresh')
 if(a==='main')return returnToTitle()
 if(a==='close')return close()
 if(a==='back'){
  if(page==='studio')return returnFromStudio()
  if(page==='credits')return settings()
  if(inGame&&['settings','help'].includes(page))return pause()
  return close()
 }
 if(a==='skip')return introEnd()
 if(a==='full')return (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})
 if(a==='mute'){opts.muted=!opts.muted;pref();if(page==='settings')settings();return}
 if(a==='settings')return settings()
 if(a==='help')return help()
 if(a==='credits'){
  panel('Impressum & Lizenzen','<p>PIRATE LEGENDS – The Forgotten Seas</p><p>Die Glocke der Morgenrot · Originalgeschichte, 3D-Modelle und Musik für dieses Spiel. Titelillustration mit OpenAI Imagegen. 3D-Grafik mit Three.js.</p><pre id="rights"></pre>','credits')
  $('rights').textContent=$('licenses').content.textContent;return
 }
 if(a==='map')return mapView()
 if(a==='unmark'){S.mark=null;return mapView()}
 if(a==='summon'){
  let b=S.boat,n=nearest(isles,S),a=az(n,S)
  b.x=n.x+sin(a)*(n.r+6);b.z=n.z-cos(a)*(n.r+6);b.a=a;coast(b);velocity=0
  close();return toast('Schiff vor '+n.name+' vor Anker')
 }
 if(a==='use'){heal();close();return}
 if(a.startsWith('skill')&&a!=='skills'){
  let i=Number(a.slice(-1));if(pts()&&S.skill[i]<3){S.skill[i]++;if(i===1)S.hp+=20;play('heal')}
  return journal('skills')
 }
 if(['bag','story','skills','look','fleet'].includes(a))return journal(a)
 if(actions[a])actions[a]()
}
document.addEventListener('pointerdown',()=>sound.start(),{passive:true})
document.addEventListener('click',e=>{
 let button=e.target.closest('button[data-a]')
 if(catchGame)return
 if(button){play('click');handle(button.dataset.a)}
 else if(e.target===$('modal'))handle('back')
})
document.addEventListener('input',e=>{
 let id=e.target.id,v=Number(e.target.value)
 if(id==='blood'&&v===0)blood?.clear()
 if(id in opts){opts[id]=v;if(id==='master')opts.muted=false;pref()}
 if(['hat','coat','skin','hair','sail'].includes(id)){
  S[id]=v;if(id==='sail')launchShip();else styleHero();portrait(id==='sail');syncActor(.016);render(.01);save()
 }
})
const admin=cabinet({
 start(){
  if(talkBox.open||catchGame||mode==='loading'||page&&page!=='pause')return
  if(workshop)return workshop.admin()?'yard':null
  if(mode==='menu'&&!inGame)return 'title'
  if(!inGame||!ready||mode!=='play'&&page!=='pause')return
  if(multi&&(!crew.connected||!crew.host)){toast('Nur die Raumleitung kann dieses Menü öffnen.');return}
  adminPaused=mode==='play'
  keys.clear();drag=null;mode='pause'
  return multi?'host':'solo'
 },
 finish(context){
  if((context==='solo'||context==='host')&&adminPaused&&inGame&&mode==='pause'&&!page){
   mode='play';keys.clear();last=performance.now()
  }
  adminPaused=false
 },
 inspect(c){
  if(c==='title')return !inGame&&mode==='menu'?{location:'Pirate Legends',resume:!!slot}:null
  if(c==='yard')return workshop?.admin()
  if(!inGame||!ready||(multi?c!=='host'||!crew.host||!crew.connected:c!=='solo'))return null
  return {location:multi?'Koop · Raumleitung':'Solo-Reise',god:invincible,
   stats:Math.ceil(S.hp)+' Leben　·　'+Math.ceil(S.boat.hp)+' Rumpf　·　'+S.gold+' Gold　·　'+timeText()}
 },
 run(action,c){
  if(c==='title'){
   if(action==='yard'){handle('workshop');return !!workshop}
   if(action==='solo')return begin(!slot).then(()=>{if(mode==='intro')introEnd();return mode==='play'})
   return false
  }
  if(c==='yard'){play('coin');return workshop.admin(action)?.message}
  if(multi&&(!crew.host||!crew.connected))return
  if(action==='city'||action==='home'){
   if(challenge||stroll||ladder||S.race?.gate||seabed.haul)return toast('Beende zuerst die aktuelle Aktion und geh gegebenenfalls ans Ruder.')
   return action==='city'?toCity():backToSea()
  }
  let message
  if(action==='gold'){S.gold+=1000;message='1.000 Gold erhalten.'}
  if(action==='supply'){S.wood+=20;S.fruit+=10;S.pearls+=5;message='Holz, Mangos und Mondperlen erhalten.'}
  if(action==='fame'){S.xp+=250;message='250 Ruhm erhalten · '+titles[rank()]}
  if(action==='heal'){S.hp=life();hurt=0;care.refit();message='Volle Gesundheit. Dein Schiff ist repariert.'}
  if(action==='god'){invincible=!invincible;message=invincible?'Schutz für dich und dein Schiff aktiv.':'Schutz aufgehoben.'}
  if(action==='guns'){gunwait=0;autoHold=false;message='Kanonen geladen.'}
  if(['noon','night','dusk'].includes(action)){S.clock={noon:12,night:0,dusk:18}[action];message='Uhrzeit geändert · '+timeText()}
  if(action==='weather'){advanceSea(120);message='Wetter vorgezogen · '+['Ruhiges Wetter','Nebel','Gewitter'][S.weather]}
  if(message){save();play(action==='gold'?'coin':'click')}
  return message
 }
})
addEventListener('keydown',e=>{
 if(sandbox||admin.key(e))return
 let code=e.code
 if(workshop){
  if(code==='Escape'&&!e.repeat){e.preventDefault();workshop.back()}
  return
 }
 if(talkBox.open){
  if(e.code==='Escape'){e.preventDefault();talkBox.close()}
  return
 }
 if(page==='studio'){
  if(code==='Escape'){e.preventDefault();returnFromStudio()}
  return
 }
 if(code==='Enter'&&e.target.id==='joinCode'){e.preventDefault();return handle('join')}
 if(catchGame||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
 sound.start()
 if(code==='Escape'){e.preventDefault();if(page)handle('back');else if(mode==='play')pause();else if(mode==='intro')introEnd();return}
 if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'&&!['KeyM','KeyJ','KeyI'].includes(code))return
 if(mode==='intro'&&(code==='Space'||code==='Enter')){e.preventDefault();introEnd();return}
 if(mode==='menu'&&!page&&code==='Enter'&&e.target.tagName!=='BUTTON'){handle(slot?'resume':'new');return}
 if(!inGame||!['play','pause'].includes(mode))return
 if(code==='KeyY'&&(mode==='play'||page==='empire'||page==='pause'))return page==='empire'?close():estate.open()
 if(['KeyI','KeyM','KeyJ'].includes(code)){
  if(page&&page!=='journal'&&page!=='map'&&page!=='mainchart'&&page!=='pause')return
  if(code==='KeyJ'&&east(S))return page==='mainchart'?close():realm.chart()
  if(code==='KeyM')return page==='map'||page==='mainchart'?close():mapView()
  let target=code==='KeyI'?'bag':'story'
  return page==='journal'&&tab===target?close():journal(target)
 }
 if(mode!=='play')return
 if(['Space','ArrowLeft','ArrowRight'].includes(code))e.preventDefault()
 keys.add(code)
 if(code==='Enter'&&crew.connected){e.preventDefault();keys.clear();$('hud').hidden=hiddenUi=false;return talkBox.start()}
 if(code==='KeyK'&&crew.connected)return boardMate()
 if(code==='KeyN'&&crew.connected)return talkBox.signal()
 if(code==='KeyV'&&crew.connected)return assist()
 if(code==='KeyL'&&(challenge||stroll))return toast('Zuerst ans Ruder zurückkehren.')
 if(code==='KeyL')return east(S)?backToSea():toCity()
 if(code==='KeyP')return crewPanel()
 if(code==='KeyG')challenge?leaveDeck():independentDeck()
 if(code==='KeyB')hookAction()
 if(code==='KeyT')fish()
 if(code==='KeyH'){$('hud').hidden=hiddenUi=!hiddenUi}
 if(code==='KeyX'&&!roll&&!attack&&!swimming&&!ladder)parry=.26
 if(code==='KeyF')autoHold=false
 if(code==='KeyC'&&S.aboard){follow=!follow;toast(follow?'Kampfkamera aktiv':riding()?'Deckkamera aktiv':'Kamera folgt dem Ruder')}
 if(code==='KeyE')interaction()?.run()
 if(code==='Space')actJump()
 if(code==='KeyQ'){bufferedRoll=.14;dodge()}
 if(code==='KeyR')heal()
 if(code==='KeyF')queueStrike()
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();drag=null;talkBox.close();if(mode==='play')pause()})
addEventListener('pagehide',save)
$('view').oncontextmenu=e=>e.preventDefault()
$('view').onpointerdown=e=>{
 if(talkBox.open){talkBox.close();return}
 if(mode!=='play')return
 $('view').setPointerCapture(e.pointerId)
 if(e.button===0){autoHold=false;keys.add('Mouse');queueStrike()}
 else drag=[e.clientX,e.clientY]
}
$('view').onpointermove=e=>{
 if(mode!=='play'||!drag)return
 let dx=(e.clientX-drag[0])*.005*opts.sensitivity,dy=(e.clientY-drag[1])*.004*opts.sensitivity
 if(S.aboard&&!challenge&&!stroll)orbit+=dx;else S.angle+=dx
 pitch=clamp(pitch+dy,-.07,1.08);drag=[e.clientX,e.clientY]
}
addEventListener('pointerup',e=>{drag=null;keys.delete('Mouse')})
$('view').onwheel=e=>{if(mode==='play')zoom=clamp(zoom+e.deltaY*.001,.51,1.58)}
if(invitation){try{history.replaceState(null,'',location.href.split('#')[0])}catch{}openCrew()}
if(DEBUG)globalThis.testgame={get estate(){return estate?.state},get blood(){return blood?.count||0},get weather(){return {...localWeather,rough,velocity}},weatherAt,tide,get realm(){return realm},hitShip(damage,side,index){
 const b=S.boat,z=stations[index].z*b.scale
 harm(damage,true,boatPoint(b,side*33,z),boatPoint(b,0,z))
},get job(){return care.job},fleet:()=>enemies.map(({uid,x,z,hp,disabled,i})=>({uid,x,z,hp,disabled:!!disabled,i})),coop:()=>multi&&inGame,get forts(){return forts.forts},get hunt(){return raid?.boss},get remote(){return crew.remote},get state(){return S},get mode(){return mode},get data(){return {t,tour,grounded,mode,challenge:!!challenge,stroll:!!stroll,swimming,walk,air,landing,fall,roll,attack,combo,metres,deckLift,climbing,stats:renderer?.info.render}},step:(count,dt=1/60)=>{for(let i=0;i<count&&mode==='play';i++){t+=dt;update(dt);animateWorld(dt);view(dt)}hud(dt)},render:()=>{instant=true;syncActor(.016);view(.016);render(.016)},isles,keys,get actors(){return {storySet,watch,seabed,hero,foes,npcs,enemies,trophies,challenge,stroll,vessel,hull}},tele(x,z,a=0){S.x=x;S.z=z;S.angle=face=a;if(S.aboard){S.boat.x=x;S.boat.z=z;S.boat.a=a}velocity=0;grounded=ground(S);instant=true},handle,interaction,close,save,hullClearance,boomLimit,deckClamp,independentDeck,ground,coast,quest,begin,board,heal,strike,progress,draw:()=>renderer.domElement.toDataURL(),cam:()=>cam}

