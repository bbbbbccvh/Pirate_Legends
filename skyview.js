import * as T from 'three'
import {pirate} from './characters.js'
import {skyPet} from './skypets.js'
const V=T.Vector3,{sin,cos,PI,max,min,hypot}=Math
export function corsair(){
 const model=pirate({hat:2,coat:2,skin:1,hair:0,beard:1,sandboxHat:true})
 const {crown,sword,arms,root}=model.capGear
 const hat=new T.Group(),top=crown.clone()
 top.position.y=-.42;hat.scale.setScalar(1.65);hat.add(top)
 function pose(t,dt,{speed,vy,ground,mode,phase,hasHat}){
  const dive=mode==='dive'
  model.userData.animate(t,dt,{speed:min(speed/10,1),metres:speed,air:!ground,velocityY:vy,moveZ:1,
   dodge:mode==='roll'?phase:0,attack:mode==='throw'?phase:0,sprint:speed>8,swim:mode==='swim',climb:mode==='climb'})
  crown.visible=hasHat;sword.visible=false
  if(dive||mode==='glide'){
   root.rotation.x=dive?-1.31:-.86;root.position.y=.71
   for(const a of arms){a.arm.rotation.x=dive?2.54:-.5;a.arm.rotation.z=a.s*(dive?.12:1.55);a.elbow.rotation.x=0}
  }
  if(mode==='pound'||mode==='crouch'){root.position.y*=.64;root.rotation.x-=.4}
  if(mode==='spin')root.rotation.y+=phase*PI*2
  if(mode==='flip'){root.rotation.x=-phase*2*PI;root.position.y+=.36*sin(phase*PI)}
 }
 return {model,hat,pose,dispose(){model.userData.dispose()}}
}
export function skyView(scene,park,game){
 const group=new T.Group(),tokens=[],pets=[],bits=[]
 scene.add(group)
 const material=(color,emissive=0)=>new T.MeshStandardMaterial({color,emissive,roughness:.43,metalness:.16})
 const brass=material(0xffac20,0x552301),lemon=material(0xffec71,0x946000),sea=material(0x20dac9,0x05697b),white=new T.MeshBasicMaterial({color:0xfff0b5})
 function mesh(geo,mat,parent,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z);parent.add(m);return m
 }
 const orb=new T.OctahedronGeometry(1),circle=new T.RingGeometry(.91,1,48)
 const coin=new T.CylinderGeometry(.325,.325,.098,18).rotateX(PI/2),ring=new T.TorusGeometry(.24,.022,6,20)
 function star(){
  const s=new T.Shape()
  for(let i=0;i<16;i++){
   const a=i*PI/8,l=i%2?.28:i%4?.47:.74
   s[i?'lineTo':'moveTo'](cos(a)*l,sin(a)*l)
  }
  s.closePath()
  return new T.ExtrudeGeometry(s,{depth:.085,bevelThickness:.045,bevelSize:.038,bevelSegments:2}).translate(0,0,-.045)
 }
 const shape=star(),halo=new T.TorusGeometry(.61,.025,5,45)
 function collectible(pos,i,jewel=false){
  const g=new T.Group()
  group.add(g)
  if(jewel){
   mesh(shape,lemon,g)
   mesh(halo,brass,g)
   mesh(orb,sea,g).scale.set(.255,.255,.24)
   for(let j=0;j<4;j++)mesh(orb,white,g,cos(PI*.5*j)*.83,sin(PI*.5*j)*.83,0).scale.setScalar(.05)
  }else{
   mesh(coin,brass,g)
   for(const k of [-1,1])mesh(ring,lemon,g,0,0,k*.052)
   mesh(orb,lemon,g).scale.set(.105,.18,.115)
  }
  tokens.push({g,pos,i,jewel})
 }
 park.coins.forEach((v,i)=>collectible(v,i))
 park.stars.forEach((v,i)=>collectible(v,i,true))
 for(const v of game.pets){
  const m=skyPet(v.kind);pets.push(m);group.add(m)
 }
 const finish=new T.Group()
 finish.visible=!park.free;group.add(finish);finish.position.copy(park.goal);finish.position.y+=1.75
 const portal=material(0x44597e,0x352d4d)
 for(const size of [1.73,2])mesh(new T.TorusGeometry(size,.058,8,56),portal,finish)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  mesh(orb,lemon,finish,1.88*sin(a),1.88*cos(a),0).scale.set(.12,.12,.12)
 }
 const flag=mesh(shape,sea,finish,0,2.1,0)
 const shadowMat=new T.MeshBasicMaterial({color:0x15132a,transparent:true,opacity:.34,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const shadow=mesh(new T.CircleGeometry(1,28).rotateX(-PI*.5),shadowMat,group)
 const hatGlow=mesh(circle,white,group),landing=mesh(circle,sea,group)
 hatGlow.rotation.x=landing.rotation.x=-PI/2
 let next=0,climbY=null,heading=null,lastActor=null
 for(let j=0;j<95;j++){
  const m=mesh(orb,j%2?white:lemon,group);m.visible=false
  bits.push({m,v:new V(),life:0})
 }
 function spray(p,n=8){
  for(let i=0;i<n;i++){
   const v=bits[next++%bits.length],a=PI*2*i/n,k=1.5+Math.random()*3
   v.m.visible=true;v.m.position.copy(p);v.life=.27+Math.random()*.32
   v.v.set(sin(a)*k,1.8+Math.random()*3,cos(a)*k)
  }
 }
 function update(t,dt,actor,menu=false){
  const {p,hat}=game
  for(const {g,pos,i,jewel} of tokens){
   g.visible=!(jewel?game.gems:game.coins).has(i)&&hypot(p.x-pos.x,p.z-pos.z)<65
   if(!g.visible)continue
   g.position.set(pos.x,pos.y+.115*sin(3*t+i),pos.z)
   g.rotation.y=jewel?.52*sin(2*t+i):t*2.7+i*.42
   g.rotation.z=jewel?t*.56:0
  }
  portal.color.setHex(game.unlocked?0x2dffdf:0x777694)
  portal.emissive.setHex(game.unlocked?0x13b392:0x292039)
  flag.rotation.y=t*1.6
  for(const [i,m] of pets.entries()){
   const v=game.pets[i],owned=i===p.pet
   m.visible=owned||v.sleep<=0&&hypot(p.x-v.x,p.z-v.z)<85
   if(!m.visible)continue
   m.position.copy(owned?p:v)
   m.rotation.y=-(owned?p.a:v.a||0)
   m.userData.animate(t,dt,{speed:owned?hypot(p.vx,p.vz):1.1,ground:owned?p.ground:true,owned})
  }
  const {model,hat:cap}=actor
  model.visible=p.pet<0
  model.position.copy(p)
  if(menu||heading===null||actor!==lastActor||p.mode==='throw'||p.mode==='dive')heading=-p.a
  else{
   const delta=-p.a-heading
   heading+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*24))
  }
  lastActor=actor
  model.rotation.y=menu?PI-.38+.16*sin(t*1.5):heading
  const climbDelta=climbY===null?0:p.y-climbY
  climbY=p.mode==='climb'?p.y:null
  actor.pose(t,dt,{speed:hypot(p.vx,p.vz),vy:p.vy,ground:p.ground,mode:p.mode,phase:p.phase||0,hasHat:!hat.on,climbDelta})
  cap.visible=hatGlow.visible=landing.visible=hat.on
  if(hat.on){
   cap.position.copy(hat);cap.rotation.set(.07*sin(t*14),t*19,.09)
   hatGlow.position.copy(hat);hatGlow.scale.setScalar(.92+.045*sin(t*23))
   landing.position.set(hat.x,game.floor(hat)+.04,hat.z)
   landing.scale.setScalar(.84)
  }
  const y=game.floor(p)
  shadow.position.set(p.x,y+.045,p.z)
  const width=max(.28,.65-.038*(p.y-y))
  shadow.scale.set(width,1,width*.84);shadow.visible=y>0
  for(const v of bits)if(v.life>0){
   v.life-=dt;v.m.visible=v.life>0
   v.m.position.addScaledVector(v.v,dt);v.v.y-=dt*9.5
   v.m.rotation.y+=dt*8;v.m.scale.setScalar(max(0,v.life)*.25)
  }
 }
 function dispose(){
  const geo=new Set(),mats=new Set()
  group.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)mats.add(o.material)})
  for(const g of geo)g.dispose()
  for(const m of mats)m.dispose()
  group.removeFromParent()
 }
 return {spray,update,dispose}
}
