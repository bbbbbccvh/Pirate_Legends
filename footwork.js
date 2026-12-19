import {clamp,smooth,lerp} from './world.js'
import {deckHeight} from './collision.js'

const {cos,sin,abs,min,max,hypot,atan,atan2}=Math

// All points are in the same frame as the actor. On board, lock the foot
// to the deck, so rolling and pitching the whole vessel can't slide it.
export function footing(actor,heading,base,isle,scale=0,platform=null){
 const c=cos(heading),s=sin(heading),x=actor.x,z=actor.z
 const at=scale?(u,v)=>deckHeight({z:z+s*u+c*v},scale)-base:
  platform!==null?()=>platform-base:
  (u,v)=>isle.env.height(x-isle.x+c*u-s*v,z-isle.z+s*u+c*v)-base
 return {x,z,c,s,at,key:scale?actor:isle}
}

// Determine a plane under the sole from heel, toe, instep and both edges.
// A major drop at an edge is not a slope. Keep supporting the boot on
// the higher tread, then release it as the foot lifts.
export function fitBoot(step,floor,x,z,plant,amount,lift,dt){
 let grade=0,bank=0,rise=0
 if(floor&&amount>.001){
  const {c,s,at}=floor
  const wx=floor.x+c*x-s*z,wz=floor.z+s*x+c*z
  if(plant&&step.lock===floor.key){
   let dx=step.wx-wx,dz=step.wz-wz
   const len=hypot(dx,dz),k=amount*min(1,.055/max(.0001,len))*(1-smooth(.11,.29,len))
   x+=k*(c*dx+s*dz);z+=k*(-s*dx+c*dz)
  }else if(plant){
   step.wx=wx;step.wz=wz
  }
  step.lock=plant?floor.key:null
  const h=clamp(at(x,z),-.24,.24)
  const sample=(dx,dz)=>{
   const y=at(x+dx,z+dz)
   return abs(y-h)<.19?y:h
  }
  const front=sample(0,-.214),heel=sample(0,.085),right=sample(.08,-.06),left=sample(-.08,-.06)
  const side=clamp((right-left)/.16,-.76,.76)
  bank=atan(side)
  grade=clamp(atan2((front-heel)/.299,hypot(1,side)),-.69,.69)
  const follow=amount*(1-.82*lift)
  bank*=follow;grade*=follow
  const centre=max(h,lerp(heel,front,.085/.299),(left+right)*.5-.06*Math.tan(grade))
  rise=clamp(centre,-.21,.245)*amount+.146*(1/(cos(grade)*cos(bank))-1)*follow
 }else step.lock=null
 // Filter changes in the normal but follow the height immediately.
 const k=step.pitch===undefined||dt===0?1:1-Math.exp(-dt*38)
 step.pitch=lerp(step.pitch||0,grade,k)
 step.bank=lerp(step.bank||0,bank,k)
 step.rise=rise
 step.localX=x;step.localZ=z
}
