import * as T from 'three'
import {dist,isles,nearest,clamp} from './world.js'
import {pirate} from './characters.js'
import {ship} from './ships.js'
import {estateModel} from './empireart.js'
import {empireUI} from './empireui.js'
import {newEstate,execute,advance,placeError,validEstate} from './estatelogic.js'
import {nodes,plans,routes} from './estaterules.js'

const home=isles.find(a=>a.kind==='haven')
const here=(x,z)=>({x:home.x+x,z:home.z+z})
const mast={...here(0,30),name:'Flaggenmast'}
const spots=nodes.map(p=>here(p.x,p.z))
const material={wood:'Holz schlagen',stone:'Stein brechen',iron:'Eisenerz abbauen'}
export function empire({scene,S,crew,foes,ground,save,play,toast,panel,close,warp,canGo,forts,attachShade,floatBoat,burst}){
 let E=S.estate=validEstate(S.estate)?S.estate:newEstate()
 const guest=()=>crew.connected&&!crew.host
 let menu=null,reply=null,seq=0,accepted=0,refreshIn=0,art='',invader=null,hitAt=0
 const queue=[],models=[],ships=[],team=[],fallen=[]
 const root=new T.Group()
 scene.add(root)
 const hasRoom=(kind,x,z,r,id=0)=>{
  const error=placeError(E,kind,x,z,r,id)
  if(error)return error
  const p=here(x,z)
  if([S,crew.remote].some(o=>o&&dist(o,p)<plans[kind].r+.7))return 'Hier steht jemand. Bitte etwas Platz lassen.'
  return ''
 }
 function hide(){menu?.dispose();menu=null}
 function go(){
  if(!canGo())return menu?.refresh('Kehre erst ans Ruder zurück.')
  close()
  S.boat.x=home.x;S.boat.z=home.z+home.r+10;S.boat.a=Math.PI
  warp(mast)
  toast(E.claimed?'Freiwind · Y Bauplan · E Vorräte sammeln':'E · Hisse eure Flagge am Mast',4)
 }
 function open(){
  menu=empireUI({panel,close,action,state:()=>E,canPlace:hasRoom,home,player:S,guest:guest(),go,forts})
 }
 function message(text){
  if(menu)menu.refresh(text)
  else toast(text,3.8)
 }
 function inform(messages){
  if(!messages.length)return
  message(messages.join('  ·  '))
  play(E.raid?'bell':'coin');save()
 }
 function command(who,type,args){
  if(type==='strike'){
   if(!invader||!E.raid||args[0]!==E.raid.id||!Number.isFinite(args[1])||
      args[1]<=0||args[1]>150||dist(who,invader)>4.8)return {ok:false,text:''}
   if(who!==S){
    const t=performance.now()
    if(t<hitAt)return {ok:false,text:''}
    hitAt=t+240
   }
   inform(advance(E,0,forts(),args[1]))
   invader.stun=.16
   return {ok:true,text:''}
  }
  if(type==='claim'&&dist(who,mast)>5||type==='gather'&&(!Number.isInteger(args[0])||!spots[args[0]]||dist(who,spots[args[0]])>5))
   return {ok:false,text:'Geh näher heran.'}
  if(type==='build'||type==='move'){
   const [key,x,z,r]=args,moving=type==='move'
   const kind=moving?E.buildings.find(o=>o.id===key)?.kind:key
   const problem=hasRoom(kind,x,z,r,moving?key:0)
   if(problem)return {ok:false,text:problem}
  }
  const response=execute(E,type,args)
  if(response.ok){refreshWorld();save()}
  return response
 }
 function finish(type,res){
  if(res.payout===50){S.gold+=50;save()}
  if(type==='strike')return
  if(res.ok)play(type==='claim'?'victory':type==='defend'?'bell':type==='gather'||type==='build'?'hammer':'coin')
  if(type==='claim'&&res.ok)open()
  if(res.text)message(res.text)
 }
 function action(type,...args){
  if(!guest()){
   const res=command(S,type,args);finish(type,res);return res.text
  }
  if(queue.length>8)return 'Warte kurz auf die Crew.'
  queue.push({n:++seq,type,args})
  return 'Warte auf Bestätigung …'
 }
 // An ordered guest command stays in the outgoing frame until acknowledged.
 // The host validates every request against the live stock and only applies it once.
 function pack(){
  if(!crew.host)return queue[0]
  return E.claimed||reply?{state:E,reply}:undefined
 }
 function receive(packet,other){
  if(!packet)return
  if(guest()){
   if(!validEstate(packet.state))return
   E=S.estate=packet.state
   refreshWorld()
   const r=packet.reply
   if(r&&queue.length&&queue[0].n===r.n&&typeof r.text==='string'&&r.text.length<320){
    const task=queue.shift()
    finish(task.type,{ok:r.ok===true,text:r.text,payout:task.type==='cash'?r.payout:0})
   }
  }else if(packet.n===accepted+1&&typeof packet.type==='string'&&Array.isArray(packet.args)&&packet.args.length<=4){
   const res=command(other,packet.type,packet.args)
   reply={n:++accepted,...res}
   if(res.ok&&res.text)message('Crew · '+res.text)
  }
 }
 function removeArt(){
  for(const item of models){item.model.removeFromParent();item.model.userData.dispose?.()}
  models.length=0
  const cols=home.env.colliders
  for(let i=cols.length-1;i>=0;i--)if(cols[i].estate)cols.splice(i,1)
 }
 function put(kind,x,z,rotation,broken,index=-1){
  const pos=here(x,z),y=ground(pos)
  const model=estateModel(kind,E.flag)
  model.position.set(pos.x,y,pos.z);model.rotation.y=rotation*Math.PI/2
  if(broken){model.scale.y=.39;model.rotation.z=.19}
  root.add(model);models.push({model,index,pos,kind})
  const radius=plans[kind]?.r??(kind==='mast'?1.35:1.04)
  if(kind==='wall'){
   for(let j=-2;j<=2;j++)home.env.colliders.push({x:pos.x+(rotation%2?0:j),z:pos.z+(rotation%2?j:0),r:.67,base:y,h:3,estate:true})
  }else home.env.colliders.push({...pos,r:radius*.89,base:y,h:plans[kind]?8:kind==='mast'?7:1.65,estate:true})
 }
 function refreshWorld(){
  const stamp=E.claimed+'|'+E.flag.icon+'|'+E.flag.color+'|'+E.buildings.map(b=>[b.id,b.x,b.z,b.r,b.hp===0].join(':')).join('|')
  if(stamp===art)return
  art=stamp;removeArt()
  put('mast',0,30,0,false)
  for(const [j,n] of nodes.entries())put(n.kind,n.x,n.z,j%4,false,j)
  for(const b of E.buildings)put(b.kind,b.x,b.z,b.r,!b.hp)
 }
 function interaction(){
  if(S.aboard||dist(S,home)>80)return
  if(dist(S,mast)<4)return {label:E.claimed?'Freiwind verwalten':'Freiwind beanspruchen · Flagge hissen',run:()=>E.claimed?open():action('claim')}
  if(!E.claimed)return
  const n=spots.findIndex(p=>dist(p,S)<3.35)
  if(n>=0)return {label:E.nodes[n]>0?'Nachschub in '+Math.ceil(E.nodes[n])+' s':material[nodes[n].kind],run:()=>action('gather',n)}
  const b=E.buildings.find(b=>dist(S,here(b.x,b.z))<plans[b.kind].r+2)
  if(b)return {label:plans[b.kind].name+' · Verwalten',run:open}
 }
 function removeInvader(killed){
  if(!invader)return
  const f=invader
  if(foes.includes(f))foes.splice(foes.indexOf(f),1)
  if(killed)fallen.push({model:f.model,age:0})
  else{f.model.removeFromParent();f.model.userData.dispose()}
  invader=null
 }
 function combat(t,dt){
  const r=E.raid
  if(invader&&(!r||r.id!==invader.raidId))removeInvader(E.wins>invader.wins)
  if(r&&!invader){
   const model=pirate({variant:6})
   scene.add(model);attachShade(model);model.scale.setScalar(1.13)
   const pos=here(5,34)
   model.position.set(pos.x,ground(pos),pos.z)
   invader={...pos,home:pos,i:home.i,raidId:r.id,wins:E.wins,model,wait:1.2,stun:0,wind:0,hp:r.hp,maxhp:r.max,name:'Räuberhauptmann · Freiwind'}
   foes.push(invader)
  }
  if(r){
   invader.hp=r.hp
   if(dist(S,home)<118&&Math.floor(t/2)!==Math.floor((t-dt)/2)){
    const gun=models.find(m=>m.kind==='gun'||m.kind==='tower')
    if(gun&&E.buildings.some(b=>b.kind===gun.kind&&b.hp)){
     burst(gun.model.position.clone().add(new T.Vector3(0,2,0)),8,'smoke')
     burst(invader.model.position.clone().add(new T.Vector3(0,1.3,0)),6,'gold')
    }
   }
  }
  for(let j=fallen.length-1;j>=0;j--){
   const f=fallen[j];f.age+=dt
   f.model.userData.animate(t,dt,{defeat:clamp(f.age/1.53)})
   if(f.age>12){f.model.removeFromParent();f.model.userData.dispose();fallen.splice(j,1)}
  }
 }
 function dock(t){
  for(const [i,s] of E.ships.entries()){
   if(!ships[i]){
    const m=ship({tier:s.kind==='escort'?1:0,sail:i%4})
    root.add(m);ships.push(m)
   }
   const m=ships[i],sailing=s.route>=0
   const u=sailing?1-s.left/routes[s.route].time:0
   const pos=here((i%2?1:-1)*(17+Math.floor(i/2)*15)+Math.sin(u*2*Math.PI)*9,85+Math.sin(u*Math.PI)*104)
   floatBoat(m,{...pos,a:Math.PI*(1-u),scale:1})
   m.userData.animate(t,sailing?.84:.18)
  }
 }
 function staff(t){
  const n=Math.min(12,E.workers+E.guards)
  for(let j=0;j<n;j++){
   const guard=j<E.guards
   if(!team[j]||team[j].guard!==guard){
    if(team[j]){team[j].m.removeFromParent();team[j].m.userData.dispose()}
    const m=pirate({variant:guard?4:1+j%3})
    attachShade(m);root.add(m);team[j]={m,guard}
   }
   const {m}=team[j],a=t*.22+j*2.4,r=guard?8:6
   const p=here(Math.sin(a)*r,30+Math.cos(a)*r)
   for(const c of home.env.colliders){
    if(!c.estate)continue
    const d=dist(p,c)
    if(d<c.r+.4&&d>0){const k=(c.r+.4)/d;p.x=c.x+(p.x-c.x)*k;p.z=c.z+(p.z-c.z)*k}
   }
   m.position.set(p.x,ground(p),p.z);m.rotation.y=a-Math.PI*.5
   m.userData.animate(t+j,.016,{metres:r*.22,speed:r*.025,moveZ:1})
  }
 }
 function update(t,dt,paused=false){
  if(!guest()){
   const msg=advance(E,dt,forts())
   if(msg.length){refreshWorld();inform(msg)}
  }
  if(menu&&(refreshIn-=dt)<=0){menu.refresh();refreshIn=.38}
  combat(t,dt)
  root.visible=dist(home,S)<395
  if(!root.visible||paused)return
  for(const {model,index} of models){
   if(index>=0)model.scale.y=E.nodes[index]>0?.28:1
   model.userData.animate?.(t)
  }
  dock(t);staff(t)
 }
 function objective(){
  if(E.raid)return ['Freiwind wird angegriffen',Math.ceil(E.raid.left)+' s · Y zum Südkai · F zum Kämpfen']
  if(dist(S,home)>93)return
  if(!E.claimed)return ['Insel ohne Flagge','E am Mast · Beanspruche Freiwind']
  return ['Freiwind · '+E.gold+' Gold','Y Bauplan · E Rohstoffe · '+E.ships.length+' Schiffe']
 }
 function target(){
  if(dist(S,home)<93)return invader||(!E.claimed?mast:null)
 }
 function dispose(){
  hide();removeArt();removeInvader(false)
  for(const f of fallen){f.model.removeFromParent();f.model.userData.dispose()}
  for(const {m} of team)m.userData.dispose()
  for(const m of ships)m.traverse(o=>o.geometry?.dispose())
  root.removeFromParent()
 }
 refreshWorld()
 return {get state(){return E},interaction,open,hide,go,receive,pack,update,dispose,objective,target,
  hit:(id,amount)=>action('strike',id,amount)}
}
