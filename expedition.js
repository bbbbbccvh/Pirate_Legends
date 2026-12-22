import {maxLife} from './garrison.js'

// The save belongs to the host's browser. The room code is a temporary
// invitation and is never the key to a save. Joining a different captain's
// room also leaves this browser's own hosted campaign untouched.
const hostKey='pirate-legends-voyage-v1',guestKey='pirate-legends-berths-v1'
const sessions=new WeakMap()
export const validVoyage=id=>typeof id==='string'&&/^[0-9a-f]{24}$/.test(id)
const personal=['x','z','angle','aboard','hp','gold','xp','wood','fruit','pearls','crew','skill',
 'tier','sail','sword','gun','hull','rig','plate','kit','boarded','sunk','fish','lastFish',
 'visit','towers','hauled','plundered','repairs','job','delivery','chart']
function read(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
export function loadVoyage(){
 const s=read(hostKey)
 return s?.version===3&&validVoyage(s.voyage)&&s.boat&&Array.isArray(s.patrol)&&
  Array.isArray(s.loot)&&Array.isArray(s.crew)&&Number.isFinite(s.x)&&Number.isFinite(s.z)?s:null
}
export function prepareVoyage(S,host){
 const resume=host&&validVoyage(S.voyage)
 if(host&&!resume)S.voyage=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
 if(resume&&S.realm){
  // Both clients start a new damage counter when they reconnect. Fold the
  // previous partner's strikes into the host baseline before spawning guards.
  const R=S.realm
  for(const [id,n] of Object.entries(R.peer)){
   R.damage[id]=Math.min(maxLife(+id),(R.damage[id]||0)+n)
  }
  R.peer={}
 }
 sessions.set(S,{resume,connected:false,host})
}
export function resumedVoyage(S){return !!sessions.get(S)?.resume}
function berths(){
 const list=read(guestKey)
 return Array.isArray(list)?list.filter(row=>row&&validVoyage(row.voyage)&&row.boat):[]
}
export function joinVoyage(S,host,remote){
 const session=sessions.get(S)
 if(!session||session.connected)return false
 session.connected=true;session.host=host
 if(host)return false
 const w=remote.world
 if(!validVoyage(w.voyage))return false
 S.voyage=w.voyage
 if(!w.resumed)return false
 // Restore shared milestones before the first normal merge, without
 // awarding the same quest, rescue or victory on every future connection.
 const R=S.realm
 R.done=[...remote.realm.q]
 R.active=Array.from({length:20},(_,i)=>i).find(i=>!R.done.includes(i))??-1
 for(const [id,n] of remote.realm.d){
  R.peer[id]=n
  if(n<maxLife(id))continue
  R.fallen[id]=[3300,-810]
  if(id===240)R.captured=true
  else R.losses++
 }
 R.depots=remote.realm.b
 S.coopBits=w.story
 S.signal=remote.dock.signal
 S.crownWon=!!(w.story&8)
 S.onlineRoute=remote.leg===3
 const slot=berths().find(row=>row.voyage===S.voyage)
 if(!slot)return false
 for(const k of personal)if(k in slot)S[k]=slot[k]
 // The carpenter, mission board and forts hold references to these objects.
 Object.assign(S.boat,slot.boat)
 if(slot.pass)R.pass=slot.pass
 if(slot.visited)R.visited=slot.visited
 if(slot.active>=0&&!R.done.includes(slot.active))R.active=slot.active
 for(const [id,state] of Object.entries(S.forts))state.stock=slot.stock?.[id]||0
 return true
}
export function saveVoyage(S,onDeck=false){
 const session=sessions.get(S)
 if(!session?.connected||!validVoyage(S.voyage))return true
 const dock=onDeck?{x:S.boat.x,z:S.boat.z,angle:S.boat.a,aboard:true}:{}
 try{
  if(session.host){
   localStorage.setItem(hostKey,JSON.stringify({...S,...dock}))
  }else{
   const R=S.realm
   const row={voyage:S.voyage,boat:S.boat,pass:R.pass,visited:R.visited,active:R.active,
    stock:Object.fromEntries(Object.entries(S.forts).map(([id,f])=>[id,f.stock]))}
   for(const k of personal)row[k]=S[k]
   // Bound local storage even after dozens of short sessions.
   const previous=berths().filter(s=>s.voyage!==S.voyage).slice(0,7)
   localStorage.setItem(guestKey,JSON.stringify([{...row,...dock},...previous]))
  }
  return true
 }catch{return false}
}
