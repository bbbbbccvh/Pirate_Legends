import * as T from 'three'
import {clamp,smooth,dist,tide,nearest} from './world.js'
import {pirate} from './characters.js'
import {chest} from './islands.js'
import {deckHeight,scaleOf,boatPoint} from './collision.js'
import {barrel,hook,wreckage} from './salvage.js'
const V=T.Vector3,{sin,cos,PI}=Math
export const holdSlots=[{x:1.04,z:2.33},{x:-1.19,z:-2.47}]
export function holdPosition(e,i){
 let p=holdSlots[i],s=scaleOf(e)
 return {x:p.x*s,z:p.z*s}
}
export function aftermath(scene,state,play,burst,reward,got){
 const group=new T.Group();scene.add(group)
 const falls=[],flotsam=[],dying=[],debris=[],holds=new Map()
 const cargo=state.cargo??=[],spars=state.spars??=[],corpses=state.fallen??=[]
 const cord=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:25},()=>new V())),new T.LineBasicMaterial({color:0xffdb94}))
 const grapple=hook();cord.frustumCulled=false;group.add(cord,grapple)
 grapple.visible=cord.visible=false
 let haul=null
 function fall(p,model,e,initial=false){
  let body=model||pirate({variant:p.variant})
  if(e){
   let s=scaleOf(e)
   e.model.add(body);body.scale.setScalar(1/s)
   body.position.set(p.x/s,deckHeight(p,s)/s+.046,p.z/s)
  }else{
   group.add(body);body.position.set(p.x,p.y+.018,p.z)
  }
  body.rotation.y=-(p.a||0)
  let f={p,body,e,age:initial?2:0}
  if(initial)body.userData.animate(0,.01,{defeat:1})
  falls.push(f);return f
 }
 for(let p of corpses)fall(p,null,null,true)
 function landDeath(f){
  let data={x:f.x,z:f.z,y:f.model.position.y,a:f.yaw,i:f.i,variant:5+f.i%2}
  corpses.push(data);fall(data,f.model);return data
 }
 function deckDeath(e,p,model,variant){
  let data={x:p.x,z:p.z,a:p.yaw,variant}
  ;(e.defeated??=[]).push(data)
  fall(data,model,e)
 }
 function showHold(e){
  if(holds.has(e))return
  let boxes=[],s=scaleOf(e)
  for(let i=0;i<2;i++){
   let point=holdPosition(e,i),m=chest()
   m.scale.setScalar(.68/s)
   m.position.set(point.x/s,deckHeight(point,s)/s+.015,point.z/s)
   m.rotation.y=i?0:PI
   m.userData.lid.rotation.x=e.lootMask&(1<<i)?-1.85:0
   e.model.add(m);boxes.push(m)
  }
  holds.set(e,boxes)
 }
 function restore(e){
  for(let p of e.defeated||[])fall(p,null,e,true)
  if(e.cleared)showHold(e)
  if(e.disabled||e.cleared)e.model.children[1].visible=false
 }
 function put(p){
  let model=barrel(p.kind)
  group.add(model);flotsam.push({p,model,phase:p.x*2.7+p.z})
 }
 function scatter(x,z,kind,story=null){
  let p={x,z,kind,story}
  cargo.push(p);put(p);return p
 }
 function drift(p){
  let model=wreckage();group.add(model);debris.push({p,model})
 }
 for(let p of cargo)put(p)
 for(let p of spars)drift(p)
 function sink(e,scuttled=false){
  let base={x:e.x,z:e.z,a:e.a}
  dying.push({e,age:0,base,scuttled})
  group.add(e.model)
  let p=new V(e.x,1.3,e.z)
  burst(p,41,'foam');burst(p,33,'fire');burst(p,41,'smoke');play('boom')
 }
 const taken=new Set()
 function collect(ids){
  for(const id of ids)taken.add(id)
  for(const f of [...flotsam]){
   if(!taken.has(f.p.uid))continue
   if(haul?.f===f){haul=null;grapple.visible=cord.visible=false}
   f.model.removeFromParent();cargo.splice(cargo.indexOf(f.p),1);flotsam.splice(flotsam.indexOf(f),1)
  }
 }
 function release(d){
  let {e,base}=d
  let jId=0
  function drop(...args){
   const id=e.uid?e.uid*8+jId++:0
   if(!taken.has(id)){
    const p=scatter(...args)
    if(id)p.uid=id
   }
  }
  if(e.boss){
   for(let j=0;j<3;j++)drop(e.x+cos(j*2.094)*5,e.z+sin(j*2.094)*5,2)
  }else{
   let n=d.scuttled?1:3+(e.i%3)
   for(let j=0;j<n;j++){
    let th=e.a+j*2.4,r=5.9+j*.63
    drop(e.x+cos(th)*r,e.z+sin(th)*r,j===0&&e.flag&&!e.sealTaken?3:j%3,j===0&&!e.sealTaken?e.flag:null)
   }
   spars.push(base);drift(base)
  }
 }
 for(let d of state.unsalvaged||[])release(d)
 state.unsalvaged=[]
 function pending(){
  return dying.filter(d=>!d.released).map(({e,base,scuttled})=>({e:{x:e.x,z:e.z,a:e.a,i:e.i,flag:e.flag,sealTaken:e.sealTaken,boss:e.boss},base,scuttled}))
 }
 function updateDying(t,dt){
  for(let j=dying.length-1;j>=0;j--){
   let d=dying[j],e=d.e,m=e.model
   let length=e.boss?5.3:10.4
   d.age+=dt
   let k=clamp(d.age/length)
   if(!d.released&&k>.35){d.released=true;release(d);play('splash')}
   let yaw=d.base.a+.13*sin(k*PI)
   m.position.y=tide(e.x,e.z,t)*(1-k)+.12*sin(t*2)-k*k*(e.boss?23:20)+.48*sin(k*PI)
   m.position.x=e.x+sin(e.a)*k*2
   m.position.z=e.z-cos(e.a)*k*2
   m.userData.animate?.(t,e.boss?1-k:.09)
   m.rotation.set(-.56*smooth(.06,.89,k),-yaw,(e.i%2?1:-1)*.86*smooth(.02,.84,k),'YXZ')
   if(Math.random()<dt*12&&k<.86){
    let p=boatPoint(e,(Math.random()-.5)*4,(Math.random()-.5)*11)
    burst(new V(p.x,.27,p.z),8,'foam')
    if(k<.34&&!e.boss)burst(new V(p.x,1.7,p.z),4,k<.15?'fire':'smoke')
   }
   if(k>=1){
    m.removeFromParent();holds.delete(e);dying.splice(j,1)
    for(let i=falls.length-1;i>=0;i--)if(falls[i].e===e)falls.splice(i,1)
   }
  }
 }
 function best(){
  if(haul)return null
  let p=state.aboard?state.boat:state
  return nearest(cargo,p,c=>dist(c,p)<(state.aboard?33:5.2))
 }
 function cast(p){
  let f=flotsam.find(v=>v.p===p)
  if(!f||haul)return
  haul={f,age:0,from:f.model.position.clone(),mounted:state.aboard}
  play('sword');grapple.visible=cord.visible=true
 }
 function drawHaul(t,dt){
  if(!haul)return
  let a=haul,model=a.f.model,p=a.f.p
  if(state.aboard!==a.mounted){
   haul=null;grapple.visible=cord.visible=false;return
  }
  let b=state.boat,pos=state.aboard?boatPoint(b,0,-4):state
  let origin=new V(pos.x,state.aboard?2.54:.83,pos.z)
  a.age+=dt
  let fly=clamp(a.age/.51),pull=smooth(.56,1.69,a.age)
  if(fly===1&&!a.splashed){a.splashed=true;play('splash');burst(model.position,17)}
  if(pull>0){
   model.position.copy(a.from).lerp(origin,pull)
   model.position.y+=.57*sin(PI*pull)
   model.rotation.z=.51*sin(pull*7)
   if(Math.random()<dt*18&&pull<.6)burst(model.position,4)
  }
  let tip=new V().copy(origin).lerp(model.position,fly)
  tip.y+=sin(PI*fly)*4.5+fly*.87
  grapple.position.copy(tip);grapple.quaternion.setFromUnitVectors(new V(0,1,0),origin.clone().sub(tip).normalize())
  let pts=cord.geometry.attributes.position
  for(let i=0;i<pts.count;i++){
   let u=i/(pts.count-1),k=origin.clone().lerp(tip,u)
   pts.setXYZ(i,k.x,k.y-sin(PI*u)*.64*(1-pull),k.z)
  }
  pts.needsUpdate=true
  if(pull===1){
   if(p.uid)taken.add(p.uid)
   model.removeFromParent();cargo.splice(cargo.indexOf(p),1);flotsam.splice(flotsam.indexOf(a.f),1)
   haul=null;grapple.visible=cord.visible=false;burst(origin,23,'gold')
   state.hauled=(state.hauled||0)+1
   let loot=[[24,2,0,0],[16,0,3,0],[33,0,0,1],[58,1,1,1]][p.kind]
   state.wood+=loot[1];state.fruit+=loot[2];state.pearls+=loot[3]
   reward(loot[0],14,['2 Holz','3 Mangos','1 Mondperle','Kapitänsfass'][p.kind])
   if(p.story)got(p.story)
  }
 }
 function update(t,dt){
  updateDying(t,dt)
  for(let f of falls){
   f.body.visible=f.e?f.e.model.visible:dist(state,f.p)<88
   if(f.age<1.78){f.age+=dt;f.body.userData.animate(t,dt,{defeat:clamp(f.age/1.65)})}
  }
  for(let [e,boxes] of holds)boxes.forEach((v,i)=>{if(e.lootMask&(1<<i))v.userData.lid.rotation.x+=(-1.85-v.userData.lid.rotation.x)*(1-Math.exp(-dt*9))})
  for(let {p,model,phase} of flotsam){
   model.visible=dist(p,state)<168
   if(!model.visible)continue
   model.position.set(p.x,tide(p.x,p.z,t)-.04,p.z)
   model.rotation.set(sin(t*1.72+phase)*.17,phase+t*.22,cos(t*1.43+phase)*.225)
   if(dist(state,p)<47&&Math.random()<dt*2.4)burst(model.position.clone().add(new V(0,1.08,0)),1,'gold')
  }
  for(let {p,model} of debris){
   model.visible=dist(p,state)<188
   if(!model.visible)continue
   model.position.set(p.x,tide(p.x,p.z,t),p.z)
   model.rotation.set(.08*cos(t*1.45+p.x),-p.a,.095*sin(t+p.z),'YXZ')
  }
  drawHaul(t,dt)
 }
 function commit(){
  for(let d of dying)if(!d.released){d.released=true;release(d)}
 }
 return {pending,taken:()=>[...taken].slice(-256),collect,landDeath,deckDeath,restore,showHold,scatter,sink,best,cast,update,commit,get haul(){return haul},get sinking(){return dying},dispose(){group.removeFromParent();cord.geometry.dispose();cord.material.dispose()}}
}
