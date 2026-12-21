import * as T from 'three'
import {deckHeight,scaleOf,hullClearance} from './collision.js'
import {cuts} from './dueling.js'
import {clamp} from './world.js'

// Hand-shaped droplets. The narrow end trails behind the direction of travel.
// Baked highlights keep the small silhouettes readable at night and in fog.
function drop(){
 const shape=new T.BufferGeometry(),positions=[],colors=[],index=[]
 const bands=[[-1,.025,0x82112a],[-.17,.71,0xbe0a28],[.38,1,0xf71836],[.81,.69,0xff2642],[1,.02,0xae112c]]
 for(const [j,[y,r,base]] of bands.entries())for(let i=0;i<8;i++){
  const a=i*Math.PI/4,n=j*8+i,k=j*8+(i+1)%8
  positions.push(Math.sin(a)*r,y,Math.cos(a)*r)
  const c=new T.Color(base)
  if(i===2&&j===3)c.set(0xff9a86)
  else if(i>=4&&i<=6)c.multiplyScalar(.47)
  colors.push(c.r,c.g,c.b)
  if(j)index.push(n-8,k-8,n,n,k-8,k)
 }
 shape.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 shape.setIndex(index)
 return shape
}

export function bloodEffects(scene,ground){
 const limit=160,up=new T.Vector3(0,1,0)
 const mesh=new T.InstancedMesh(drop(),new T.MeshBasicMaterial({vertexColors:true}),limit)
 mesh.name='Säbeltreffer'
 mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const pool=Array.from({length:limit},()=>({pos:new T.Vector3(),v:new T.Vector3(),life:0}))
 const q=new T.Quaternion(),m=new T.Matrix4(),scale=new T.Vector3(),dir=new T.Vector3()
 const inv=new T.Quaternion(),origin=new T.Vector3(),forward=new T.Vector3(),point=new T.Vector3()
 const flatDeck={x:0,z:0,a:0,scale:1},sample={x:0,z:0}
 let cursor=0,active=0
 function clear(){
  for(const p of pool){p.life=0;p.ship=null}
  mesh.visible=false;mesh.count=active=cursor=0
 }
 function emit(hit,level,ship){
  if(!level)return
  const {x,y,z,a,i}=hit,heavy=cuts[i].power>1.3,more=level===2
  // Backhand, descending cut and thrust have different fans.
  const bias=[-1.10,1.10,0,.84,-1,1.08][i]
  const count=(more?23:14)+(heavy?5:0)
  forward.set(Math.sin(a),0,-Math.cos(a))
  origin.set(x,y,z).addScaledVector(forward,-.24)
  if(ship){
   inv.copy(ship.model.quaternion).invert()
   origin.sub(ship.model.position).applyQuaternion(inv)
   forward.applyQuaternion(inv)
  }
  const angle=Math.atan2(forward.x,-forward.z)
  // Use a local generator: visual settings must not change the gameplay RNG.
  let seed=(hit.n*137+113)>>>0
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let j=0;j<count;j++){
   const p=pool[cursor++%limit]
   const major=j%4===0
   const side=i===3?(j%2?1:-1):j%3===0?-1:1
   const fan=angle+side*bias+(rand()-.5)*(i===2?4.7:1.62)
   const speed=(2.18+rand()*3.62)*(heavy?1.13:1)
   p.pos.copy(origin)
   p.pos.y+=rand()*.19-.095
   p.v.set(Math.sin(fan)*speed,(i===2?-.95:i===4?1.55:.45)+rand()*2.9,-Math.cos(fan)*speed)
   p.size=(major?.074:.034)*(.73+rand()*.55)*(more?1.18:1)
   p.life=.53+rand()*.31
   p.stamp=(more||major)&&j%2===0
   p.linger=more?1.55+rand()*.85:.35+rand()*.33
   p.ship=ship;p.landed=false
  }
  active=Math.min(limit,active+count)
 }
 function surface(p,x,z){
  sample.x=x;sample.z=z
  return p.ship?deckHeight(sample,scaleOf(p.ship)):ground(sample)
 }
 function land(p,y){
  const pos=p.pos
  if(p.ship){
   flatDeck.scale=scaleOf(p.ship)
   if(hullClearance(pos,flatDeck)>-.13)return false
  }else if(y<.03)return false
  // Align each short-lived mark with the slope, including raised stern decks.
  const {x,z}=pos,e=.055
  p.v.set(surface(p,x-e,z)-surface(p,x+e,z),2*e,surface(p,x,z-e)-surface(p,x,z+e)).normalize()
  if(p.v.y<.59)return false
  pos.y=y+.018
  p.landed=true;p.life=p.linger
  return true
 }
 function update(dt){
  if(!active)return
  let n=0
  for(const p of pool){
   if(p.life<=0)continue
   const ship=p.ship
   if((p.life-=dt)<=0||ship&&(ship.dead||!ship.model.parent)){p.ship=null;p.life=0;continue}
   const {pos,v}=p
   if(!p.landed){
    v.y-=dt*12.7
    const drag=Math.exp(-dt*2.15)
    v.x*=drag;v.z*=drag
    pos.addScaledVector(v,dt)
    if(v.y<0){
     const y=surface(p,pos.x,pos.z)
     if(pos.y<=y+.02&&(!p.stamp||!land(p,y))){p.life=0;p.ship=null;continue}
    }
   }
   const size=p.size*clamp(p.life/(p.landed?.34:.17))
   if(p.landed)scale.set(size*1.52,size*.19,size*1.09)
   else scale.set(size,size*(1.08+v.length()*.34),size)
   point.copy(pos);dir.copy(v).normalize()
   if(ship){
    point.applyQuaternion(ship.model.quaternion).add(ship.model.position)
    dir.applyQuaternion(ship.model.quaternion)
   }
   q.setFromUnitVectors(up,dir)
   mesh.setMatrixAt(n++,m.compose(point,q,scale))
  }
  mesh.count=active=n;mesh.visible=n>0
  if(n)mesh.instanceMatrix.needsUpdate=true
 }
 return {emit,clear,update,get count(){return active}}
}
