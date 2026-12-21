import {Vector3} from 'three'
import {pirate} from './characters.js'
import {fortIds,isles,nearest,dist} from './world.js'

// One defender at a time. Their posts keep the path through the gate open.
export function strongholds({scene,S,foes,attachShade,place,reward,save,toast,play,burst,shot,death}){
 const states=S.forts??={}
 const forts=fortIds.map(i=>{
  const a=isles[i],model=a.env.fort
  const state=states[i]??={stage:0,stock:0}
  const p={i,x:a.x,z:a.z+model.position.z,y:model.position.y,name:'Fort '+a.name,state,model,cool:4}
  model.userData.animate(0,state.stage===4)
  spawn(p)
  return p
 })
 function spawn(p){
  const n=p.state.stage
  if(n>=3)return
  const x=p.x,z=p.z+[7.5,1.3,-2.8][n]
  const model=pirate({variant:5+p.i%2}),hp=[95,128,175][n]
  model.rotation.y=-Math.PI;scene.add(model);attachShade(model);place(model,{x,z})
  p.guard={model,x,z,yaw:Math.PI,home:{x,z},fort:p,i:p.i,hp,maxhp:hp,wait:.8,wind:0,stun:0,
   name:['Torwache','Hofwache','Kommandant'][n]+' · '+(n+1)+'/3'}
  foes.push(p.guard)
 }
 function down(f){
  const p=f.fort
  if(!p||p.guard!==f)return
  p.guard=null;p.state.stage++;p.change=performance.now()
  spawn(p)
  reward(0,22,p.guard?'Nächster Gegner · '+p.guard.name:'Hof gesichert · Im Hof E drücken')
 }
 function claim(p){
  if(p.state.stage!==3)return
  p.state.stage=4;p.change=performance.now();p.model.userData.animate(0,true)
  burst(new Vector3(p.x,p.y+2,p.z),44,'gold')
  reward(180,100,p.name+' gehört dir!');play('victory')
 }
 function near(limit=25){
  const p=nearest(forts,S)
  return !S.aboard&&dist(p,S)<limit?p:null
 }
 function action(){
  const p=near(3.2)
  if(!p||p.state.stage<3)return
  if(p.state.stage===3)return {label:'Flagge hissen · '+p.name+' erobern',run:()=>claim(p)}
  const gold=Math.floor(p.state.stock)
  return {label:gold?'Festungskasse · '+gold+' Gold abholen':'Deine Festung · Kasse prüfen',run(){
   if(!gold)return toast('Die Kasse wächst alle 6 Sekunden um 1 Gold. Sie fasst 100 Gold.',4)
   p.state.stock-=gold;reward(gold,0,p.name)
  }}
 }
 function merge(stages){
  forts.forEach((p,i)=>{
   const stage=stages[i]
   while(p.state.stage<stage&&p.guard){
    const f=p.guard
    death(f);foes.splice(foes.indexOf(f),1);down(f)
   }
   if(stage===4&&p.state.stage===3)claim(p)
  })
 }
 function snapshot(){
  const p=near(24)
  return p&&performance.now()-p.change<18000?{i:p.i,stage:p.state.stage}:null
 }
 function update(t,dt,r,atHelm){
  for(const p of forts){
   const s=p.state,d=dist(p,S)
   if(s.stage===4)s.stock=Math.min(100,s.stock+dt/6)
   if(d>185)continue
   p.model.userData.animate(t,s.stage===4)
   if(s.stage===4)continue
   // Only share a siege when both players are physically at this fort.
   if(!S.aboard&&d<24&&r?.post?.i===p.i&&!r.aboard&&dist(p,r)<24&&r.post.stage>s.stage){
    if(p.guard){
     const f=p.guard
     death(f);foes.splice(foes.indexOf(f),1);down(f)
    }else if(d<9)claim(p)
   }
   if(atHelm&&s.stage<3&&d<62&&S.z>p.z+5&&(p.cool-=dt)<=0){
    p.cool=6.8;play('cannon')
    shot(new Vector3(p.x+(Math.sin(t)>0?6:-6),p.y+5,p.z+5),new Vector3(S.boat.x,1,S.boat.z),p,12,1.85)
   }
  }
 }
 return {near,forts,update,merge,snapshot,action,down}
}
