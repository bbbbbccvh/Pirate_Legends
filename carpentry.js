import {localPoint,scaleOf} from './collision.js'
import {dist} from './world.js'
const clamp=(v,max)=>Math.max(0,Math.min(v,max))
export const stations=Array.from({length:6},(_,i)=>({
 i,bit:1<<i,x:(i<3?-1:1)*[1.69,1.9,1.84][i%3],z:[-3.85,-.95,3.55][i%3],
 name:(i<3?'Backbord':'Steuerbord')+' · '+['Bug','Mitte','Heck'][i%3]
}))
const count=mask=>stations.reduce((sum,o)=>sum+!!(mask&o.bit),0)
const within=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
export function validDock(d){
 if(!d||!within(d.signal,3)||!within(d.open,63)||!within(d.patched,63)||(d.open&d.patched)||!within(d.flood,100)||
    ![d.rig,d.plate,d.kit].every(n=>within(n,3))||!Array.isArray(d.rev)||d.rev.length!==6||
    !d.rev.every(n=>within(n,1e8))||!within(d.ack,1e8)||typeof d.ok!=='boolean')return false
 if(d.progress!=null&&(!Number.isFinite(d.progress)||d.progress<0||d.progress>1))return false
 const p=d.request
 return !p||within(p.i,5)&&within(p.n,1e8)&&within(p.rev,1e8)&&typeof p.wood==='boolean'
}
// Choose a plank on the incoming broadside. Use the actual impact's
// fore/aft position and prefer an undamaged neighbour on repeated hits.
export function breach(b,from,to){
 const source=localPoint(b,from),p=localPoint(b,to),scale=scaleOf(b)
 const z=(p.z+(source.z-p.z)*Math.min(1,2*scale/Math.max(.5,Math.abs(source.x-p.x))))/scale
 const side=source.x<0?-1:1
 let best,score=Infinity
 for(const o of stations){
  const n=Math.abs(o.z-z)+(side*o.x<0?9:0)+(o.bit&b.open?22:0)
  if(n<score){score=n;best=o}
 }
 b.open|=best.bit;b.patched&=~best.bit
 return best
}
export function leakNear(d,p,scale){
 let closest=null
 for(const o of stations)if(d.open&o.bit){
  const x=o.x*scale,z=o.z*scale,distance=Math.hypot(p.x-x,p.z-z)
  if(!closest||distance<closest.distance)closest={...o,x,z,distance,ready:distance<1.6*scale}
 }
 return closest
}
export function listAngle(b){
 const n=count(b.open&7)-count(b.open&56)
 return n*(.019+b.flood*.00058)
}
export function carpentry(S,armor,{toast,play,save,hammer}){
 const b=S.boat
 S.rig??=0;S.plate??=0;S.kit??=0
 b.flood??=0;b.patched??=0
 b.open??=b.hp<armor()?2:0
 const rev=[0,0,0,0,0,0]
 let job=null,request=null,seq=0,ack=0,ok=false
 function refit(){
  b.hp=armor();b.flood=b.open=b.patched=0;job=null
  for(let i=0;i<6;i++)rev[i]++
 }
 function hit(amount,from,to){
  const o=breach(b,from,to)
  rev[o.i]++
  b.hp=Math.max(1,b.hp-Math.max(1,Math.round(amount*(1-.12*S.plate))))
  if(b.hp<=1)b.flood=Math.max(80,b.flood)
  toast(b.hp<=1?'Seenot! An Deck und sofort abdichten!':'Leck · '+o.name+' · R zum Deck',2.4)
  play('splinter')
  return o
 }
 function flood(dt){
  if(!b.open)return false
  // At a single hit point the crew gets a final window to save the ship.
  const before=b.flood
  b.flood=clamp(b.flood+dt*(b.hp<=1?1.15:count(b.open)*.46),100)
  if(before<65&&b.flood>=65){play('bell');toast('Wasser im Rumpf · Lecks abdichten!',3)}
  return b.flood>=100
 }
 function patch(i,wood,passenger){
  const o=stations[i]
  b.open&=~o.bit;b.patched|=o.bit
  b.hp=Math.min(armor(),b.hp+(wood?35+(S.crew.includes(2)?25:0):9))
  b.flood=b.open?Math.max(0,b.flood-32):0
  rev[i]++
  if(wood&&!passenger)S.wood--
  S.repairs=(S.repairs||0)+1
  play('heal');toast((passenger?'Crew · ':'')+o.name+(wood?' geflickt':' mit Segeltuch abgedichtet'),2.3)
  save()
 }
 function work(dt,r,deck,holding){
  if(!deck||!holding||request){job=null;return}
  const aboard=!!deck.ride,d=aboard?r.dock:b,scale=aboard?1+r.tier*.1:b.scale
  const o=leakNear(d,deck,scale)
  if(!o?.ready){job=null;return}
  const generation=(aboard?d.rev:rev)[o.i]
  if(!job||job.i!==o.i||job.aboard!==aboard||job.rev!==generation){
   const seconds=2.4-.45*(aboard?d.kit:S.kit)
   job={...o,aboard,rev:generation,wood:S.wood>0,progress:0,duration:S.wood?seconds:seconds*(S.signal===3?1.4:2.15)}
  }
  const last=job.progress
  job.progress=Math.min(1,last+dt/job.duration)
  for(const beat of [.2,.52,.84])if(last<beat&&job.progress>=beat){
   play('hammer');hammer(job,scale)
  }
  if(job.progress<1)return
  const {i,wood}=job;job=null
  if(aboard)request={n:++seq,i,rev:generation,wood}
  else patch(i,wood,false)
 }
 // Only the owner writes their hull. A request is repeated until acknowledged.
 // The plank revision prevents two pirates paying for the same repair.
 function receive(r){
  const d=r.dock,p=d.request
  if(request&&d.ack===request.n){
   if(d.ok){
    if(request.wood)S.wood=Math.max(0,S.wood-1)
    play('heal');toast('Crew-Schiff geflickt',2)
   }else toast('Leck hat sich verändert · Holz behalten',2)
   request=null
  }
  if(!p||p.n<=ack)return
  ack=p.n
  const o=stations[p.i]
  ok=!!(r.ride&&(b.open&o.bit)&&rev[p.i]===p.rev&&dist(r.ride,{x:o.x*b.scale,z:o.z*b.scale})<1.86*b.scale)
  if(ok)patch(p.i,p.wood,true)
 }
 function pack(){
  return {signal:S.signal||0,open:b.open,patched:b.patched,flood:Math.floor(b.flood),rev,rig:S.rig,plate:S.plate,kit:S.kit,progress:job?.progress??null,request,ack,ok}
 }
 return {get job(){return job},get pending(){return !!request},cancel(){job=null},
  get speed(){return (1+.09*S.rig)*(1-b.flood*.0045)*(b.hp<=1?.36:1)},
  pack,receive,refit,hit,flood,work}
}
