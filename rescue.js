import * as T from 'three'
import {dist,tide} from './world.js'
import {raft} from './salvage.js'
import {pirate} from './characters.js'

// A three-flash distress signal. Rescuing Sela earns the crew its own lantern.
let glow
function lantern(){
 if(!glow){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [u,col] of [[0,'#ffffcd'],[.11,'#ffec93ee'],[.33,'#ff944098'],[.66,'#ff682927'],[1,'#ff600000']])g.addColorStop(u,col)
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  glow=new T.CanvasTexture(c);glow.colorSpace=T.SRGBColorSpace
 }
 const light=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 const lamp=new T.Group()
 const gold=new T.MeshStandardMaterial({color:0xb27636,roughness:.5,metalness:.18})
 const amber=new T.MeshBasicMaterial({color:0xffe98a})
 function piece(top,base,h,y,mat,x=0,z=0){
  const m=new T.Mesh(new T.CylinderGeometry(top,base,h,6),mat)
  m.position.set(x,y,z);lamp.add(m)
 }
 piece(.075,.085,.36,-.38,gold)
 piece(.2,.14,.12,-.2,gold)
 piece(.12,.12,.32,0,amber)
 piece(.065,.23,.15,.23,gold)
 piece(.03,.065,.09,.35,gold)
 for(let i=0;i<6;i++)piece(.013,.013,.34,0,gold,.135*Math.sin(i*Math.PI/3),.135*Math.cos(i*Math.PI/3))
 lamp.add(light)
 lamp.userData.pulse=(k,size)=>{light.material.opacity=k;light.scale.setScalar(size)}
 return lamp
}
export function rescue({S,scene,npcs,toast,play,reward,save,dialogue,choice}){
 S.signal??=0
 const point={name:'Selas Notsignal',icon:'raft',x:48,z:-118}
 const fen=npcs.find(n=>n.port===1&&n.role===2)
 let boat,person,flare,prize,otherLamp
 const target=()=>S.signal===1?point:S.signal===2?fen:null
 function advance(stage){
  if(stage<=S.signal)return
  const old=target()
  if(old&&S.mark?.rescue)S.mark=null
  S.signal=stage
  if(stage===1){
   play('bell');toast('Drei Lichtblitze auf See · Neue Spur im Logbuch mit J',5)
  }else if(stage===2){
   S.mark={x:fen.x,z:fen.z,rescue:true}
   toast('Sela an Bord · Bring sie zu Fen in Port Azura',5)
  }else if(stage===3){
   S.wood+=4
   reward(160,105,'Selas Laterne · 4 Eichenbretter');play('discovery')
  }
  save()
 }
 function update(t,dt,vessel,mate,r){
  if(!S.signal&&S.repairs)advance(1)
  if(boat)boat.visible=false
  if(S.signal===1&&dist(S,point)<360){
   if(!boat){
    boat=raft();person=pirate({coat:4,skin:2,hat:1,hair:1,beard:0})
    person.position.set(.34,.52,.45)
    flare=lantern();flare.position.set(-1.07,4.14,-1.23)
    boat.add(person,flare);scene.add(boat)
   }
   boat.visible=true
   boat.position.set(point.x,tide(point.x,point.z,t),point.z)
   boat.rotation.set(.05*Math.cos(t*1.67),.36,.055*Math.sin(t*1.3))
   person.userData.animate(t,dt,{})
   const cycle=t%4
   const pulse=cycle<1.8?Math.sin(Math.PI*cycle/.6)**4:0
   flare.userData.pulse(.22+pulse*.78,3+pulse*10)
  }
  if(S.signal===3){
   const night=S.clock<6||S.clock>=18,k=night?.96:.44
   if(!prize){prize=lantern();vessel.add(prize)}
   prize.position.set(0,2.95*S.boat.scale,-6.76*S.boat.scale)
   prize.userData.pulse(k,night?3.7+.25*Math.sin(t*3):1.55)
   if(r){
    if(!otherLamp){otherLamp=lantern();mate.boat.add(otherLamp)}
    otherLamp.position.set(0,2.95*(1+r.tier*.1),-6.76*(1+r.tier*.1))
    otherLamp.userData.pulse(k,night?3.7:1.55)
   }
  }
 }
 function use(){
  if(S.signal!==1||!S.aboard||dist(S.boat,point)>18)return
  return {label:'Sela vom Floß retten',run(){
   advance(2)
   dialogue('Drei kurze Blitze','„Du hast mein Zeichen gesehen! Ich sollte die Laternen im Fahrwasser wechseln. Dann kappte jemand meine Takelage. Fen in Port Azura muss erfahren, wer die falschen Feuer setzt.“','Kurs auf Port Azura','Sela · Leuchtfeuerwärterin')
  }}
 }
 function deliver(n){
  if(n!==fen||S.signal!==2)return false
  advance(3)
  dialogue('Licht für die Heimfahrt','„Sela! Drei Nächte habe ich nach dir Ausschau gehalten. Hier, nehmt die Lotsenlaterne. Ich setze sie euch an den Bug. Und das gewachste Segeltuch dichtet eure Lecks auch ohne Holz schneller ab.“','Laterne übernehmen','Käpt’n Fen · Port Azura')
  return true
 }
 function log(){
  if(!S.signal)return ''
  const text=['','Dreimal kurz, dann Stille. Östlich von Port Azura blinkt ein Licht knapp über den Wellen. Nähere dich dem Floß auf 18 m und drücke am Ruder E.','Sela ist gerettet. Bring sie zu Käpt’n Fen in der Werft von Port Azura.','Sela ist in Sicherheit. Die Lotsenlaterne leuchtet am Bug und das gewachste Segeltuch verkürzt Notreparaturen.'][S.signal]
  return '<h3>'+(S.signal===3?'✓ ':'')+'Drei kurze Blitze</h3><p>'+text+'</p>'+(target()?choice('signalRoute','Kurs setzen',S.signal===1?'Notsignal':'Fens Werft'):'')
 }
 function dispose(){
  boat?.removeFromParent();person?.userData.dispose()
  for(const lamp of [flare,prize,otherLamp])if(lamp){
   lamp.removeFromParent()
   lamp.traverse(m=>{if(m.isMesh)m.geometry.dispose();m.material?.dispose()})
  }
 }
 return {target,point,advance,update,use,deliver,log,dispose}
}
