import * as T from 'three'
import {buildMainland} from './mainland.js'
import {citadel} from './citadel.js'
import {mainChart} from './mainchart.js'
import {garrison,depots,arena} from './garrison.js'
import {dist,nearest} from './world.js'
import {chest} from './islands.js'
import {pirate} from './characters.js'
import {missions} from './missions.js'
import {people,principals} from './townfolk.js'
import {residents} from './residents.js'
import {streetTalk} from './street.js'

export const districts=[
 ['Freihafen',0,1350],['Gewürzmarkt',-480,850],['Eisenviertel',520,830],['Schmugglerbucht',-1030,270],
 ['Domplatz',0,360],['Sonnenruinen',1010,180],['Salzminen',-770,-480],['Smaragdhain',790,-500],['Zitadelle',0,-750]
].map(([name,x,z],i)=>({name,x:x+3300,z,i}))
export const mainland={x:3300,z:0,i:32,r:1600,name:'Kronhafen',kind:'capital'}
export const east=p=>p?.x>1460
let fort,blockers=[]
export function loadLand(scene){
 if(mainland.env)return
 const env=mainland.env=buildMainland()
 env.group.position.x=3300
 for(const c of env.colliders){
  c.base=env.height(c.x,c.z);c.x+=3300
 }
 fort=citadel()
 fort.group.position.set(0,34,-750)
 env.group.add(fort.group)
 blockers=fort.colliders.map(c=>({...c,x:c.x+3300,z:c.z-750,base:34}))
 scene.add(env.group)
}
export function localColliders(a,p){
 if(a!==mainland)return a.env.colliders
 if(Math.hypot(p.x-3300,p.z+750)<294)return blockers
 return a.env.nearby?.(p.x-3300,p.z)||a.env.colliders
}
function free(x,z,r=.9){
 for(let j=0;j<90;j++){
  const p={x:x+Math.cos(j*2.4)*j*.32,z:z+Math.sin(j*2.4)*j*.32}
  if(!localColliders(mainland,p).some(c=>dist(c,p)<c.r+r))return p
 }
 return {x,z}
}
export function territory(api){
 const {scene,S,crew,toast,reward,save,play,ground,panel,choice,close,warp,back}=api
 const R=S.realm??={visited:[0],active:0,done:[],damage:{},peer:{},fallen:{},depots:0,losses:0,captured:false}
 const guard=garrison({...api,free})
 const jobs=missions({...api,guard,R,districts,depots,arena,free})
 const group=new T.Group();scene.add(group)
 const items=[],actors=[]
 let loaded=false,crowd
 function ask(w){api.keepTalk(streetTalk({...api,R,jobs,districts},w))}
 function chat(i){ask({p:principals[i],model:actors[i]})}
 function init(){
  if(loaded)return
  loadLand(scene);loaded=true
  guard.spawn()
  for(const [i,p] of districts.entries()){
   if(i===8)continue
   const m=pirate({variant:[2,1,3,4][i%4]})
   m.position.set(p.x,ground(p),p.z);m.rotation.y=Math.PI
   group.add(m);actors.push(m)
  }
  for(const p of depots){
   const m=chest();m.position.set(p.x,ground(p),p.z);m.scale.setScalar(1.65)
   group.add(m);items.push(m)
  }
  jobs.init(group)
  crowd=residents({...api,R,group,people,free,districts,localColliders,mainland})
 }
 function update(t,dt){
  if(east(S)||S.x>1160)init()
  const here=loaded&&S.x>1160
  if(mainland.env)mainland.env.group.visible=here
  group.visible=here
  if(!loaded)return
  guard.update(t,dt)
  if(!here)return
  mainland.env.animate(t,S.x-3300,S.z)
  fort.group.visible=dist(S,districts[8])<800
  if(fort.group.visible)fort.animate(t,R.captured)
  items.forEach((m,i)=>{m.visible=!(R.depots&1<<i)})
  actors.forEach((m,i)=>{
   const d=dist(S,districts[i]);m.visible=d<115
   if(m.visible){m.userData.animate(t+i,dt,{})
    if(d<9)m.rotation.y=Math.atan2(S.x-m.position.x,S.z-m.position.z)
   }
  })
  const a=nearest(districts,S)
  if(dist(a,S)<(a.i===8?230:62)&&!R.visited.includes(a.i)){
   R.visited.push(a.i);reward(10,25,a.name+' entdeckt');play('discovery')
  }
  jobs.update(t,dt)
  crowd.update(t,dt)
 }
 function chart(){
  init()
  mainChart({S,crew,districts,jobs:jobs.list(),active:R.active,select(i){jobs.track(i);close()},
   travel(i){
    if(!R.visited.includes(i)||i===8&&!R.captured)return
    close()
    if(guard.units.some(f=>!f.dead&&dist(S,f)<14)&&!R.captured)return toast('Entkomme zuerst den Wachen.')
    warp(districts[i]);toast(districts[i].name)
   },
   mark(p){S.mark=p;close()},panel,choice,close,back:api.worldMap})
 }
 function use(){
  const target=jobs.use()
  if(target)return target
  const w=crowd?.nearest()
  const p=nearest(districts,S)
  if(w&&dist(S,w)<dist(S,p))return {label:'Mit '+w.p.name+' sprechen',run:()=>ask(w)}
  if(p.i!==8&&dist(S,p)<5)return {label:'Mit '+principals[p.i].name+' sprechen · J Aufträge',run:()=>chat(p.i)}
  if(w)return {label:'Mit '+w.p.name+' sprechen',run:()=>ask(w)}
 }
 function pack(){
  const poses=[]
  if(crew.host&&loaded)for(const f of guard.active.values())if(!f.dead&&dist(f,S)<32){
   poses.push([f.id,+f.x.toFixed(2),+f.z.toFixed(2),+f.yaw.toFixed(3),f.wind,f.combo||0,+((f.walk||0).toFixed(2))])
  }
  return {d:Object.entries(R.damage).map(([id,n])=>[+id,n]),q:R.done,b:R.depots,p:poses,step:jobs.pack()}
 }
 function receive(w){
  guard.merge(w.d)
  R.depots|=w.b
  jobs.merge(w)
 }
 function dispose(){
  crowd?.dispose();guard.dispose();group.removeFromParent()
  for(const m of actors)m.userData.dispose()
  jobs.dispose()
  if(mainland.env)mainland.env.group.visible=false
 }
 return {init,update,use,chart,pack,receive,dispose,guard,jobs,chat,get crowd(){return crowd}}
}
