import {listAngle} from './carpentry.js'
import * as T from 'three'
import {pirate} from './characters.js'
import {ship} from './ships.js'
import {clamp,dist,isles,lerp,nearest,smooth,tide,wrap} from './world.js'
import {deckHeight} from './collision.js'
import {footing} from './footwork.js'
import {motionEffects} from './motionfx.js'
import {cuts} from './dueling.js'

const {abs,cos,sin,min,max}=Math
const angle=(a,b,k)=>a+wrap(b-a)*k
const scalar=(value,fallback=0)=>Number.isFinite(value)?value:fallback

// Sender and viewer have unrelated clocks. Keep a short timeline of samples
// in the sender's time, estimate the lowest transit offset, and glide the
// playback cursor toward a delay of one tick plus the observed jitter.
function timeline(){
 const frames=[]
 let baseline=0,jitter=0,period=.075,cursor=0
 function clear(){frames.length=0}
 function sample(now,dt,packet){
  const prev=frames.at(-1)
  if(prev?.packet!==packet){
   const time=scalar(packet.vt,now*1000)/1000
   const gap=prev?time-prev.time:0
   const offset=now-time
   const p=prev?.packet
   const cut=!p||gap<=0||gap>.42||now-prev.arrival>.5||p.aboard!==packet.aboard||
    !!p.ride!==!!packet.ride||p.helm!==packet.helm||p.active!==packet.active||
    dist(p,packet)>1.8+gap*(packet.aboard?38:17)||abs(p.y-packet.y)>1.75+gap*14||
    (packet.aboard&&dist(p.boat,packet.boat)>2+gap*36)
   if(cut){
    clear();baseline=offset;jitter=0;cursor=time-period
   }else{
    baseline=min(offset,baseline+.04*gap)
    jitter=lerp(jitter,min(.15,offset-baseline),.16)
    period=lerp(period,clamp(gap,.044,.15),.14)
   }
   frames.push({packet,time,arrival:now})
   if(frames.length>10)frames.shift()
  }
  const last=frames.at(-1)
  const target=now-baseline-clamp(period+.91*jitter,.055,.15)
  const error=target-cursor
  if(error>.32)cursor=target
  else cursor+=dt*clamp(1+(error-dt)*6,.74,1.3)
  while(frames.length>2&&frames[1].time<=cursor)frames.shift()
  const a=frames[0],b=frames[1]||a
  const gap=max(.01,b.time-a.time)
  const k=clamp((cursor-a.time)/gap)
  // Smoothly stop predicting after a lost packet. No continuing to walk
  // through the scenery or sail away from a player who has paused.
  const age=max(0,cursor-last.time)
  const extra=a===b||!b.packet.active?0:min(.115,age)
  const ahead=extra*(1-extra/.23)
  return {a:a.packet,b:b.packet,k,gap,ahead,fade:1-smooth(.03,.16,age)}
 }
 return {sample,clear}
}

// Never blend the follow-through of one slash backwards into the next
// wind-up. Advance each action on its own phase even between packets.
function action(from,to,span,elapsed,duration,changed=false){
 if(!from&&!to)return 0
 if(from&&to&&to>=from&&!changed){
  return clamp(lerp(from,to,min(1,elapsed/span))+max(0,elapsed-span)/duration)
 }
 if(to&&elapsed>=span-duration*to)return clamp(to+(elapsed-span)/duration)
 return from?clamp(from+elapsed/duration):0
}

// Remote models are visual only and never enter the AI or collision lists.
export function createMate(scene){
 const root=new T.Group(),boat=new T.Group(),buffer=timeline()
 const gem=new T.OctahedronGeometry(.108)
 const ink=new T.MeshBasicMaterial({color:0x50ffdf})
 const mark=new T.Mesh(gem,ink),effects=motionEffects(root)
 mark.scale.y=1.45
 root.add(boat,mark);root.visible=false;scene.add(root)
 const deck={x:0,z:0},axis=new T.Vector3(0,1,0),turn=new T.Quaternion()
 let actor,hull,style,rig,swimming=false
 function update(t,dt,r,ownDeck=null,deckView=false){
  if(!r){
   buffer.clear();root.visible=false;swimming=false
   return
  }
  const {a,b,k,gap,ahead,fade}=buffer.sample(t,dt,r)
  const frame=k<.5?a:b,active=frame.active!==false
  const mix=(name,fallback=0)=>lerp(scalar(a[name],fallback),scalar(b[name],fallback),k)
  const look=[r.coat,r.hat,r.hair,r.skin,r.beard,r.ornament,r.hairStyle].join('/')
  if(style!==look){
   actor?.removeFromParent();actor?.userData.dispose()
   const {coat,hat,hair,skin,beard,ornament,hairStyle}=r
   actor=pirate({coat,hat,hair,skin,beard,ornament,hairStyle})
   root.add(actor);style=look
  }
  actor.userData.nick=r.nick
  root.visible=true
  boat.visible=true
  const scale=1+frame.tier*.1
  const xz=k+min(.9,ahead/gap)
  const yaw=angle(a.face,b.face,k)
  let floor=null
  if(boat.visible){
   const next=frame.tier+'/'+frame.sail
   if(next!==rig){
    // Ships share cached geometry. Only the flag material is per instance.
    hull?.children[1].material.dispose();hull?.removeFromParent()
    hull=ship({tier:frame.tier,sail:frame.sail});boat.add(hull);rig=next
   }
   const x=lerp(a.boat.x,b.boat.x,xz),z=lerp(a.boat.z,b.boat.z,xz)
   const bearing=angle(a.boat.a,b.boat.a,xz)
   const speed=active?clamp(dist(a.boat,b.boat)/(gap*17))*fade:0
   const rudder=active?clamp(wrap(b.boat.a-a.boat.a)/gap,-1,1)*fade:0
   const u=t*1.14+x*.083+z*.095,w=t*1.57+z*.153-x*.071
   boat.position.set(x,.079*sin(u)+.05*cos(w),z)
   boat.rotation.set(.018*sin(u+.5)+.01*cos(w*1.11),-bearing,.028*cos(u)+.014*sin(w)-.065*rudder*speed,'YXZ')
   boat.position.y-=r.dock.flood*.004
   boat.rotation.z+=listAngle(r.dock)
   hull.userData.condition(r.dock.open,r.dock.patched,r.dock,t)
   hull.children[1].visible=!deckView&&(!frame.aboard||frame.helm)
   hull.userData.animate(t,speed,rudder)
  }
  if(frame.ride&&ownDeck){
   const u=a.ride||frame.ride,v=b.ride||frame.ride,base=1+frame.ride.tier*.1
   deck.x=lerp(u.x,v.x,k);deck.z=lerp(u.z,v.z,k)
   const local=angle(u.a,v.a,k),h=deckHeight(deck,base)
   actor.position.set(deck.x,h+mix('deckLift'),deck.z).applyQuaternion(ownDeck.quaternion).add(ownDeck.position)
   actor.quaternion.copy(ownDeck.quaternion).multiply(turn.setFromAxisAngle(axis,-local))
   if(!frame.air)floor=footing(deck,local,h,null,base)
  }else if(frame.aboard){
   const bearing=angle(a.boat.a,b.boat.a,xz)
   if(frame.helm){
    actor.position.copy(hull.userData.helm)
    actor.quaternion.copy(boat.quaternion)
   }else{
    const dx=lerp(a.x,b.x,xz)-boat.position.x,dz=lerp(a.z,b.z,xz)-boat.position.z
    deck.x=dx*cos(bearing)+dz*sin(bearing)
    deck.z=-dx*sin(bearing)+dz*cos(bearing)
    const base=deckHeight(deck,scale)
    const lift=frame.air?mix('deckLift',max(0,frame.y-base)):0
    actor.position.set(deck.x,base+lift,deck.z)
    actor.quaternion.copy(boat.quaternion).multiply(turn.setFromAxisAngle(axis,bearing-yaw))
    if(!frame.air)floor=footing(deck,yaw-bearing,base,null,scale)
   }
   actor.position.applyQuaternion(boat.quaternion).add(boat.position)
  }else{
   const pos=actor.position
   pos.set(lerp(a.x,b.x,xz),lerp(a.y,b.y,k),lerp(a.z,b.z,xz))
   if(frame.swim)pos.y=tide(pos.x,pos.z,t)-.88
   else if(frame.air)pos.y+=clamp(mix('fall')*ahead,-.44,.36)
   else if(!frame.climb){
    const isle=nearest(isles,pos)
    if(isle?.env&&dist(pos,isle)<isle.r+4){
     const surface=isle.env.height(pos.x-isle.x,pos.z-isle.z)
     if(abs(pos.y-surface)<.21){
      pos.y=surface
      floor=footing(pos,yaw,surface,isle)
     }
    }
   }
   actor.rotation.set(0,-yaw,0)
  }
  const elapsed=k*gap+ahead
  const changed=a.combo!==b.combo
  const combo=changed&&elapsed<gap-cuts[b.combo].duration*b.attack?a.combo:b.combo
  const slash=active?action(a.attack,b.attack,gap,elapsed,cuts[combo].duration,changed):0
  const roll=active?action(a.roll,b.roll,gap,elapsed,.48):0
  const speed=active?mix('walk')*fade:0
  const vy=mix('fall',(b.y-a.y)/gap)
  actor.userData.animate(t,dt,{
   speed,metres:active?mix('metres',speed*8.2)*fade:0,turn:mix('turnLag'),
   moveX:mix('moveX'),moveZ:mix('moveZ',1),sprint:frame.sprint??speed>.78,
   swim:frame.swim,air:frame.air,climb:frame.climb,rungY:frame.rungY==null?null:mix('rungY',frame.rungY),
   velocityY:vy,landing:mix('landing'),flightY:frame.air?1-smooth(.2,7.6,abs(vy)):0,
   repair:frame.dock.progress,helm:frame.helm,shipScale:scale,attack:slash,combo,sword:frame.sword,
   dodge:roll,dodgeAngle:frame.dodgeAngle,hurt:mix('hurt'),hitSide:frame.hitSide,
   tension:mix('tension'),block:mix('guard'),floor
  })
  effects.update(t,dt,actor,{swimming:frame.swim,walk:speed,phase:actor.userData.motion.phase,
   attack:slash,combo,swimStart:frame.swim&&!swimming,rolling:!!roll})
  swimming=frame.swim
  mark.position.copy(actor.position)
  mark.position.y+=(swimming?1.83:2.56)+.055*sin(t*3)
  mark.rotation.y=t*1.8
 }
 function dispose(){
  root.removeFromParent();actor?.userData.dispose()
  hull?.children[1].material.dispose();gem.dispose();ink.dispose();effects.dispose()
 }
 return {update,dispose,boat,get anchor(){return root.visible?actor?.position??null:null}}
}
