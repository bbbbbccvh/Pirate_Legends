import * as T from 'three'
import {pirate} from './characters.js'
import {ship} from './ships.js'
import {lerp,wrap,clamp} from './world.js'

// Remote models are visual only and never enter the AI or collision lists.
export function createMate(scene){
 const root=new T.Group(),boat=new T.Group()
 const gem=new T.OctahedronGeometry(.118)
 const ink=new T.MeshBasicMaterial({color:0x50ffdf})
 const mark=new T.Mesh(gem,ink)
 mark.scale.y=1.6
 root.add(boat,mark);root.visible=false;scene.add(root)
 const point=new T.Vector3()
 let actor,hull,style,rig,yaw=0,bearing=0,wet=false,vertical=0
 function update(t,dt,r){
  if(!r){root.visible=false;return}
  const look=[r.coat,r.hat,r.hair,r.skin].join('/')
  const change=look!==style
  if(change){
   actor?.removeFromParent();actor?.userData.dispose()
   actor=pirate({coat:r.coat,hat:r.hat,hair:r.hair,skin:r.skin})
   root.add(actor);style=look
  }
  const snap=!root.visible||change||wet!==!!r.aboard
  root.visible=true
  boat.visible=wet=!!r.aboard&&!!r.boat
  const k=1-Math.exp(-dt*17)
  if(wet){
   const next=r.tier+'/'+r.sail,b=r.boat
   const rebuild=next!==rig
   if(rebuild){
    // Ships share cached geometry. Only the flag material is per instance.
    hull?.children[1].material.dispose();hull?.removeFromParent()
    hull=ship({tier:r.tier,sail:r.sail});boat.add(hull);rig=next
   }
   const delta=Math.hypot(b.x-boat.position.x,b.z-boat.position.z)
   const f=snap||rebuild||delta>14?1:k
   const u=t*1.14+b.x*.083+b.z*.095,w=t*1.57+b.z*.153-b.x*.071
   boat.position.lerp(point.set(b.x,.079*Math.sin(u)+.05*Math.cos(w),b.z),f)
   bearing+=wrap(b.a-bearing)*f
   boat.rotation.set(.018*Math.sin(u+.5)+.01*Math.cos(w*1.11),-bearing,.028*Math.cos(u)+.014*Math.sin(w),'YXZ')
   hull.userData.animate(t,clamp(delta*.74))
  }
  if(wet&&r.helm){
   actor.position.copy(hull.userData.helm).applyQuaternion(boat.quaternion).add(boat.position)
   actor.quaternion.copy(boat.quaternion);yaw=bearing;vertical=0
  }else{
   point.set(r.x,r.y,r.z)
   const f=snap||actor.position.distanceToSquared(point)>16?1:k
   vertical=lerp(vertical,r.air?(r.y-actor.position.y)*14:0,k)
   actor.position.lerp(point,f)
   yaw+=wrap(r.face-yaw)*f
   actor.rotation.set(0,-yaw,0)
  }
  actor.userData.animate(t,dt,{speed:r.walk,sprint:r.walk>.78,swim:!!r.swim,air:!!r.air,
   velocityY:vertical,helm:!!r.helm,shipScale:1+r.tier*.1,attack:r.attack,combo:r.combo,
   dodge:r.roll,block:r.guard})
  mark.position.copy(actor.position)
  mark.position.y+=(r.swim?1.83:2.56)+.055*Math.sin(t*3)
  mark.rotation.y=t*1.8
 }
 function dispose(){
  root.removeFromParent();actor?.userData.dispose()
  hull?.children[1].material.dispose();gem.dispose();ink.dispose()
 }
 return {update,dispose}
}
