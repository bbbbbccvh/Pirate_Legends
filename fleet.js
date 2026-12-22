import {dist,wrap} from './world.js'
import {validVoyage,resumedVoyage} from './expedition.js'

// One fleet per room. Only the host moves patrols, rolls ambushes and
// resolves cannon impacts. Each snapshot contains the entire active roster.
// Events repeat across packets so a missing frame cannot undo a capture.
const round=n=>Math.round(n*100)/100
const int=(n,limit=1e7)=>Number.isInteger(n)&&n>=0&&n<=limit
const pos=n=>Number.isFinite(n)&&Math.abs(n)<5500
const rows=(a,max,check)=>Array.isArray(a)&&a.length<=max&&a.every(r=>Array.isArray(r)&&check(r))
const ids=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(n=>int(n))
export function validSea(w,host){
 if(!w||!int(w.story,31)||!int(w.board)||!ids(w.kills,32)||!ids(w.loot,32)||!ids(w.taken,256)||
    !ids(w.posts,7)||!w.posts.every(n=>n<=4)||!ids(w.picked,32))return false
 if(w.voyage!=null&&!validVoyage(w.voyage))return false
 if(host)return rows(w.prizes,48,([id,left,mask,sunk])=>int(id)&&int(left,2)&&int(mask,3)&&int(sunk,1))
 if(w.stock!=null&&!rows(w.stock,96,([id,x,z,kind])=>int(id)&&pos(x)&&pos(z)&&int(kind,3)))return false
 return rows(w.ships,48,([id,i,x,z,a,hp,flags,left,mask,open])=>
   int(id)&&Number.isInteger(i)&&i>=-2&&i<=20&&pos(x)&&pos(z)&&pos(a)&&int(hp,600)&&int(open,63)&&int(flags,3)&&int(left,3)&&int(mask,3))&&
   rows(w.wrecks,16,([id,x,z,a,scuttled])=>int(id)&&pos(x)&&pos(z)&&pos(a)&&int(scuttled,1))&&
   rows(w.fire,12,([n,id,x,z,tx,tz,guest])=>int(n)&&int(id)&&[x,z,tx,tz].every(pos)&&int(guest,1))&&
   rows(w.boxes,6,([id,x,z])=>int(id)&&pos(x)&&pos(z))
}
export function sharedSea({S,enemies,spawnRaider,foes,forts,defeatGuard,crates,seabed,spawnCrate,sink,leaveDeck,play,toast,incoming,hold}){
 let serial=S.seaSerial||0,shot=0,heard=0,first=true,joined=false
 const wrecks=[],fire=[],prizes=new Map(),picked=new Set()
 const identify=e=>{
  e.uid??=++serial
  S.seaSerial=serial=Math.max(serial,e.uid)
  return e.uid
 }
 enemies.forEach(identify)
 const resumed=resumedVoyage(S)
 // Old debris and pending wrecks need IDs even when the game was closed
 // between the sinking animation and the first barrel surfacing.
 const stock=resumed?S.cargo.slice(-96).map(p=>[p.uid??=++serial*8,round(p.x),round(p.z),p.kind]):[]
 S.seaSerial=serial
 const byId=id=>enemies.find(e=>e.uid===id)
 function pack(host,board,story){
  const world={story,voyage:S.voyage,board:board?.uid||0,kills:S.kills,loot:S.loot,posts:forts.forts.map(f=>f.state.stage),
   taken:seabed.taken(),picked:[...picked].slice(-32)}
  if(!host){
   if(board)prize(board)
   world.prizes=[...prizes.values()].slice(-48)
   return world
  }
  world.ships=enemies.map(e=>[identify(e),e.boss?-1-e.type:e.i,round(e.x),round(e.z),+wrap(e.a).toFixed(4),
   Math.ceil(e.hp),(e.disabled?1:0)|(e.cleared?2:0),e.left??3,e.lootMask||0,e.open||0])
  world.boxes=crates.map(c=>[identify(c),round(c.x),round(c.z)])
  return {...world,wrecks,fire,resumed,stock:resumed&&!joined?stock:undefined,leg:S.routeLeg||0}
 }
 function prize(e,scuttled=false){
  if(e.left!=null)prizes.set(e.uid,[e.uid,e.left,e.lootMask||0,+scuttled])
 }
 function wreck(e,scuttled){
  wrecks.push([e.uid,round(e.x),round(e.z),+wrap(e.a).toFixed(4),+scuttled])
  if(wrecks.length>16)wrecks.shift()
 }
 function salvo(e,b,guest){
  fire.push([++shot,e.uid,round(e.x),round(e.z),round(b.x),round(b.z),+guest])
  if(fire.length>12)fire.shift()
 }
 function progress(e,left,mask,challenge){
  if(left===3||e.boss)return
  if(left<(e.left??3)){
   e.left=left
   if(challenge?.ship===e){
    if(challenge.rival&&challenge.enemy)seabed.deckDeath(e,challenge.enemy,challenge.rival,challenge.variant)
    challenge.rival=challenge.enemy=null;challenge.next=left ? .65 : 0
   }
  }
  if(!left&&!e.cleared){
   e.cleared=e.disabled=true;S.boarded++
   e.model.children[1].visible=false;seabed.showHold(e)
  }
  e.lootMask=(e.lootMask||0)|mask
 }
 function restoreFleet(w){
  // The guest starts with the default patrol while waiting for the host.
  // Rebind existing models by class, never by the old local array index.
  // A missing ship was sunk in an earlier session and earns no new bounty.
  const spare=enemies.splice(0)
  for(const [id,i,x,z,a,hp,flags,left,mask,open] of w.ships){
   const index=spare.findIndex(e=>i<0?e.boss&&e.type===-1-i:!e.boss&&e.i===i)
   let e
   if(index>=0){e=spare.splice(index,1)[0];enemies.push(e)}
   else if(i>=0)e=spawnRaider(x,z,i)
   else continue
   Object.assign(e,{uid:id,x,z,a,hp,open,disabled:!!(flags&1),cleared:!!(flags&2),lootMask:mask})
   if(left!==3)e.left=left
   if(!e.boss)seabed.restore(e)
  }
  for(const e of spare){
   if(e.boss&&!S.won.includes(e.type))S.won.push(e.type)
   e.model.removeFromParent()
  }
  for(const [id,x,z,kind] of w.stock||[])seabed.scatter(x,z,kind).uid=id
  // Restore fort flags and guardians without replaying capture rewards.
  const {gold,xp}=S
  forts.merge(w.posts)
  S.gold=gold;S.xp=xp
  for(const f of [...foes])if(!f.fort&&!f.realm&&w.kills.includes(f.i)){
   f.model.removeFromParent();foes.splice(foes.indexOf(f),1)
  }
  S.kills=[...w.kills]
 }
 function receive(r,host,challenge){
  const w=r.world
  if(host&&w.voyage===S.voyage)joined=true
  if(!host&&first&&w.resumed)restoreFleet(w)
  first=false
  for(const id of w.loot)if(!S.loot.includes(id))S.loot.push(id)
  for(const f of [...foes])if(!f.fort&&w.kills.includes(f.i))defeatGuard(f)
  forts.merge(w.posts)
  seabed.collect(w.taken)
  for(const id of w.picked)picked.add(id)
  for(const c of [...crates])if(picked.has(c.uid)||!host&&!w.boxes.some(row=>row[0]===c.uid)){
   c.model.removeFromParent();crates.splice(crates.indexOf(c),1)
  }
  if(host){
   for(const [id,left,mask,gone] of w.prizes){
    const e=byId(id)
    if(!e||e.boss)continue
    progress(e,left,mask,challenge)
    if(gone&&e.cleared&&e.lootMask===3)sink(e,true)
   }
   return
  }
  for(const [id,x,z] of w.boxes)if(!picked.has(id)&&!crates.some(c=>c.uid===id))spawnCrate(x,z).uid=id
  const alive=new Set()
  for(const [id,i,x,z,a,hp,flags,left,mask,open] of w.ships){
   alive.add(id)
   let e=byId(id)
   if(!e){
    if(i<0)continue // bosses already exist on both clients at session start
    e=spawnRaider(x,z,i);e.uid=id;e.a=a
    if(dist(e,S)<95)toast('Hinterhalt! Segel voraus.')
   }
   e.goal={x,z,a};e.hp=hp;e.open=open
   if(flags&1&&!e.disabled){
    e.disabled=true;e.model.children[1].visible=false
    if(dist(S,e)<105){hold();play('bell');toast('Manövrierunfähig · Entern oder erneut F drücken',4)}
   }
   if(e.disabled||dist(e,e.goal)>5)Object.assign(e,e.goal)
   progress(e,left,mask,challenge)
  }
  for(const e of [...enemies])if(!alive.has(e.uid)){
   if(challenge?.ship===e)leaveDeck()
   const end=w.wrecks.find(a=>a[0]===e.uid)
   if(end)Object.assign(e,{x:end[1],z:end[2],a:end[3]})
   sink(e,!!end?.[4],true)
   prizes.delete(e.uid)
  }
  for(const [n,id,x,z,tx,tz,guest] of w.fire)if(n>heard){
   heard=n
   const e=byId(id)
   if(e&&(guest||dist(e,S)<175))incoming(e,{x:tx,z:tz},!!guest,{x,z})
  }
 }
 function follow(dt){
  const k=1-Math.exp(-dt*23)
  for(const e of enemies)if(e.goal){
   e.x+=(e.goal.x-e.x)*k;e.z+=(e.goal.z-e.z)*k;e.a+=wrap(e.goal.a-e.a)*k
  }
 }
 return {pack,receive,follow,salvo,wreck,prize,identify,pick:c=>picked.add(identify(c))}
}
