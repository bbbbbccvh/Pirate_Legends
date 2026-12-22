import * as T from 'three'
import {mainRoads} from './mainland.js'
import {pirate} from './characters.js'
import {footing} from './footwork.js'
import {clamp,dist,smooth,wrap} from './world.js'

// Keep the centre of each square free for its quest giver. Endpoints are
// inside the open cobbles and market ring generated in mainland.js.
const errands=[
 [-5.8,-1.7,-8,-8.7],[5.9,-2.2,6.6,-8.4],[-6,-13,10,-12],
 [-11,5,-15,-12],[-4,9,-10,22],[12,14,15,-5],
 [-21,-7,-19,12],[15,-20,-9,-22]
]
const {abs,min,max,sin,hypot,atan2,PI}=Math
const day=24*36

// A two-dimensional check against the same obstacle index as the player.
// If a lantern or the foot of a tower encroaches on a road, only use the
// longest clear stretch. The route is built once, not on every walk cycle.
function lanes(mainland,localColliders,districts){
 const result=[]
 const town=(x,z)=>districts.some(p=>p.x===mainland.x+x&&p.z===z)
 for(const path of mainRoads)for(let k=1;k<path.length;k++){
  const [x,z]=path[k-1],[u,v]=path[k]
  const length=hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  const offset=k%2?1.54:-1.54
  const start={x:mainland.x+x+dz*offset,z:z-dx*offset}
  const at=d=>({x:start.x+dx*d,z:start.z+dz*d})
  const cuts=[],seen=new Set()
  for(let d=0;d<=length;d+=16){
   for(const c of localColliders(mainland,at(d))){
    if(seen.has(c))continue
    seen.add(c)
    const a=c.x-start.x,b=c.z-start.z,along=dx*a+dz*b
    const r2=(c.r+.94)**2-(a*dz-b*dx)**2
    if(r2>0){const r=Math.sqrt(r2);cuts.push([along-r,along+r])}
   }
  }
  // Leave the central quest markers and the shoreline accessible.
  const end=length-(town(u,v)?29:12),begin=z===1598?39:town(x,z)?29:12
  let lo=begin,first=lo,last=lo
  cuts.sort((a,b)=>a[0]-b[0]).push([end,end])
  for(const [a,b] of cuts){
   if(min(a,end)-lo>last-first){first=lo;last=min(a,end)}
   lo=max(lo,b)
  }
  if(last-first>18)result.push({a:at(first),b:at(last),length:last-first})
 }
 return result.sort((a,b)=>b.length-a.length)
}

function bubbleTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=104
 const g=c.getContext('2d')
 g.beginPath();g.moveTo(32,78);g.lineTo(22,97);g.lineTo(53,82)
 g.bezierCurveTo(139,91,145,7,65,6);g.bezierCurveTo(-2,4,-10,60,32,78)
 g.closePath();g.fillStyle='#0a2b38';g.strokeStyle='#ffda7e';g.lineJoin='round';g.lineWidth=7
 g.fill();g.stroke()
 g.fillStyle='#fff0c7'
 for(let i=0;i<3;i++){g.beginPath();g.arc(39+25*i,45,7,0,PI*2);g.fill()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}

export function residents({S,group,ground,districts,people,attachShade,localColliders,mainland,crew}){
 const roads=lanes(mainland,localColliders,districts)
 const bubbles=bubbleTexture(),active=[],locals=[],pool=[]
 const scene=new T.Group();scene.name='Kronhafen · Bewohner';group.add(scene)
 const runners=people.filter(p=>p.id%16>=errands.length)
 // Trade routes between runners until each district's people tend to work
 // near home. A long cross-island commute is more costly than two short ones.
 roads.length=min(roads.length,runners.length)
 for(const r of roads)r.cost=districts.map(p=>min(dist(p,r.a),dist(p,r.b))**2)
 for(let pass=0;pass<8;pass++){
  let changed=false
  for(let i=0;i<roads.length;i++)for(let j=i+1;j<roads.length;j++){
   const a=roads[i],b=roads[j],u=runners[i].district,v=runners[j].district
   if(a.cost[u]+b.cost[v]>a.cost[v]+b.cost[u]){roads[i]=b;roads[j]=a;changed=true}
  }
  if(!changed)break
 }
 const assignments=new Map(roads.map((r,i)=>[runners[i],r]))
 for(const p of people){
  const square=districts[p.district],i=p.id%16,lane=assignments.get(p)
  const [x,z,u,v]=errands[i%errands.length]
  const a=lane?.a||{x:square.x+x,z:square.z+z},b=lane?.b||{x:square.x+u,z:square.z+v}
  const length=dist(a,b),night=i%4===3
  const shift=(night?18:5)*36+(p.id*29)%78
  const duration=(night?11:14)*36
  const trips=max(1,Math.floor(duration/(2*length/1.82+8+(p.id%5)*1.3)))
  const half=duration/(trips*2),travel=min(half-1.6,length/(1.59+(p.id*13%31)/75))
  locals.push({p,a,length,shift,half,duration,travel,key:(p.id+p.district*6)%16,
   dx:(b.x-a.x)/length,dz:(b.z-a.z)/length,road:!!lane,model:null})
 }
 function acquire(w){
  const k=w.key
  const reuse=pool.find(v=>!v.owner&&v.key===k)
  if(reuse){reuse.owner=w;return reuse}
  const m=pirate({variant:[1,3,4,2][k%4],coat:[2,5,3,0,1,4,5,2,0,1,2,5,4,3,1,0][k],
   hat:(k*5)%3,skin:(k*3+Math.floor(k/4))%4,hair:(k*7+Math.floor(k/3))%4})
  m.scale.setScalar(.93+(k*7%13)*.009)
  const speech=new T.Sprite(new T.SpriteMaterial({map:bubbles,transparent:true,depthWrite:false,toneMapped:false}))
  speech.scale.set(.63,.51,1);m.add(speech)
  attachShade?.(m)
  const shadow=m.children.find(o=>o.isMesh&&o.material.transparent)
  const entry={key:k,owner:w,model:m,speech,shadow,
   shoulder:m.getObjectByName('Shoulder 1'),elbow:m.getObjectByName('Forearm 1'),weapon:m.getObjectByName('Aurum')}
  pool.push(entry);scene.add(m)
  return entry
 }
 function release(w){
  w.model.visible=false;w.slot.owner=null;w.slot=w.model=null
 }
 function schedule(w,now){
  // Derive shifts from the crew's world clock instead of rolling fresh
  // destinations on each client. Off-duty workers wait at their home end.
  const since=(now+day-w.shift)%day
  if(since>=w.duration)return 0
  const step=Math.floor(since/w.half)
  const f=clamp((since%w.half)/w.travel)
  return (step%2?1-f:f)*w.length
 }
 function move(w,now,dt){
  const goal=schedule(w,now)
  const x=w.a.x+w.dx*goal,z=w.a.z+w.dz*goal
  if(!w.model){
   if((x-S.x)**2+(z-S.z)**2>110**2)return
   w.slot=acquire(w);w.model=w.slot.model;w.model.visible=true
   w.along=goal;w.face=atan2(-w.dx,-w.dz);w.wave=0;w.looking=false
  }
  const last=w.along
  const r=crew?.remote,d=dist(w.model.position,S)
  const talking=d<3.65||r&&dist(w.model.position,r)<3.65
  // Stop for a conversation, then catch up along the same unobstructed
  // stretch rather than snapping to the clock position when the player leaves.
  if(!talking)w.along+=clamp(goal-last,-dt*2.52,dt*2.52)
  w.x=w.a.x+w.dx*w.along;w.z=w.a.z+w.dz*w.along
  w.range=dist(w,S)
  if(w.range>121){release(w);return}
  w.y=ground(w)
  const m=w.model
  m.position.set(w.x,w.y,w.z)
  const focus=r&&dist(w,r)<w.range?r:S
  const looking=dist(w,focus)<4.8
  const delta=w.along-last,speed=abs(delta)/max(.001,dt)
  let face=w.face
  if(looking)face=atan2(w.x-focus.x,w.z-focus.z)
  else if(speed>.04)face=atan2(-w.dx*Math.sign(delta),-w.dz*Math.sign(delta))
  else if(!w.road){const p=districts[w.p.district];face=atan2(w.x-p.x,w.z-p.z)}
  w.face+=wrap(face-w.face)*(1-Math.exp(-dt*9))
  m.rotation.y=w.face
  if(looking&&!w.looking)w.wave=1.6
  w.looking=looking;w.wave=max(0,w.wave-dt)
  w.speed=speed
  active.push(w)
 }
 function animate(w,t,dt,closest){
  const {model:m,slot,speed,range}=w
  m.userData.animate(t+w.p.id*.74,dt,{speed:speed/7,metres:speed,
   floor:range<24?footing(w,-w.face,w.y,mainland):null})
  slot.weapon.visible=false
  if(w.wave>0){
   const k=smooth(0,.35,w.wave)*smooth(0,.39,1.6-w.wave)
   slot.shoulder.rotation.z+=(1.63-slot.shoulder.rotation.z)*k
   slot.shoulder.rotation.x+=(.34-slot.shoulder.rotation.x)*k
   slot.elbow.rotation.z+=(1.39+.32*sin(w.wave*11))*k
   slot.elbow.rotation.x*=1-k
  }
  const tag=slot.speech
  tag.visible=range<17
  if(tag.visible){
   const focus=closest===w,k=focus?1.1:.88
   tag.position.y=2.69+.06*sin(t*3+w.p.id)
   tag.scale.set(.63*k,.51*k,1)
   tag.material.opacity=(focus?1:.87)*(1-smooth(13,17,range))
  }
 }
 function nearest(){
  let best=null,range=3.8
  for(const w of active){
   const d=dist(S,w)
   if(d<range&&abs(w.y-ground(S))<1.6){range=d;best=w}
  }
  return best
 }
 function update(t,dt){
  active.length=0
  for(const w of locals)move(w,S.clock*36,dt)
  const closest=nearest()
  for(const w of active)animate(w,t,dt,closest)
 }
 function dispose(){
  for(const {model,speech,shadow} of pool){
   speech.removeFromParent();speech.material.dispose()
   // The geometry and texture of the original contact shadow are shared.
   if(shadow){shadow.removeFromParent();shadow.material.dispose()}
   model.userData.dispose()
  }
  pool.length=locals.length=active.length=0
  scene.removeFromParent();bubbles.dispose()
 }
 return {update,nearest,dispose,get active(){return active}}
}
