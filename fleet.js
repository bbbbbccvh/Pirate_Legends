import {dist,wrap} from './world.js'

// One fleet per room. Only the host moves patrols, rolls ambushes and
// resolves cannon impacts. Each snapshot contains the entire active roster.
// Events repeat across packets so a missing frame cannot undo a capture.
const round=n=>Math.round(n*100)/100
const int=(n,limit=1e7)=>Number.isInteger(n)&&n>=0&&n<=limit
const pos=n=>Number.isFinite(n)&&Math.abs(n)<1500
const rows=(a,max,check)=>Array.isArray(a)&&a.length<=max&&a.every(r=>Array.isArray(r)&&check(r))
const ids=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(n=>int(n))
export function validSea(w,host){
 if(!w||!int(w.story,31)||!int(w.board)||!ids(w.kills,32)||!ids(w.loot,32)||!ids(w.taken,256)||
    !ids(w.posts,7)||!w.posts.every(n=>n<=4)||!ids(w.picked,32))return false
 if(host)return rows(w.prizes,48,([id,left,mask,sunk])=>int(id)&&int(left,2)&&int(mask,3)&&int(sunk,1))
 return rows(w.ships,48,([id,i,x,z,a,hp,flags,left,mask,open])=>
   int(id)&&Number.isInteger(i)&&i>=-2&&i<=20&&pos(x)&&pos(z)&&pos(a)&&int(hp,600)&&int(open,63)&&int(flags,3)&&int(left,3)&&int(mask,3))&&
   rows(w.wrecks,16,([id,x,z,a,scuttled])=>int(id)&&pos(x)&&pos(z)&&pos(a)&&int(scuttled,1))&&
   rows(w.fire,12,([n,id,x,z,tx,tz,guest])=>int(n)&&int(id)&&[x,z,tx,tz].every(pos)&&int(guest,1))&&
   rows(w.boxes,6,([id,x,z])=>int(id)&&pos(x)&&pos(z))
}
export function sharedSea({S,enemies,spawnRaider,foes,forts,defeatGuard,crates,seabed,spawnCrate,sink,leaveDeck,play,toast,incoming,hold}){
 let serial=0,shot=0,heard=0
 const wrecks=[],fire=[],prizes=new Map(),picked=new Set()
 const identify=e=>e.uid??=++serial
 enemies.forEach(identify)
 const byId=id=>enemies.find(e=>e.uid===id)
 function pack(host,board,story){
  const world={story,board:board?.uid||0,kills:S.kills,loot:S.loot,posts:forts.forts.map(f=>f.state.stage),
   taken:seabed.taken(),picked:[...picked].slice(-32)}
  if(!host){
   if(board)prize(board)
   world.prizes=[...prizes.values()].slice(-48)
   return world
  }
  world.ships=enemies.map(e=>[identify(e),e.boss?-1-e.type:e.i,round(e.x),round(e.z),+wrap(e.a).toFixed(4),
   Math.ceil(e.hp),(e.disabled?1:0)|(e.cleared?2:0),e.left??3,e.lootMask||0,e.open||0])
  world.boxes=crates.map(c=>[identify(c),round(c.x),round(c.z)])
  return {...world,wrecks,fire}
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
 function receive(r,host,challenge){
  const w=r.world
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
