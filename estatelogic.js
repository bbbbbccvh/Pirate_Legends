import {plans,nodes,routes} from './estaterules.js'

const resources=['gold','wood','stone','iron']
const labels=['Gold','Holz','Stein','Eisen']
const vesselNames=['Salzperle','Nordfalke','Goldfink','Sturmschwalbe','Smaragdstern','Kupferherz']
const maxBuild=36,stockLimit=9999999,raidDelay=210
const integer=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max
const timer=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max
const validKind=k=>typeof k==='string'&&Object.hasOwn(plans,k)
const inBounds=(kind,x,z,r)=>validKind(kind)&&integer(r,3)&&Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x,z)+plans[kind].r<=47
const count=(E,k)=>E.buildings.reduce((n,b)=>n+Number(b.kind===k&&b.hp>0),0)
const grant=(E,k,n)=>{E[k]=Math.min(stockLimit,E[k]+n)}
const ok=text=>({ok:true,text})
const fail=text=>({ok:false,text})

export function newEstate(){
 return {claimed:false,gold:0,wood:0,stone:0,iron:0,flag:{color:0,icon:0},
  buildings:[],workers:0,guards:0,ships:[],raid:null,wins:0,next:raidDelay,
  serial:0,harvest:0,nodes:nodes.map(()=>0)}
}

export function validEstate(E){
 if(!E||typeof E.claimed!=='boolean'||!integer(E.serial,1e9)||
    !resources.every(k=>integer(E[k],stockLimit))||!integer(E.wins,E.serial)||
    !integer(E.flag?.color,5)||!integer(E.flag?.icon,3)||!timer(E.next,raidDelay)||
    !timer(E.harvest,60)||!integer(E.guards,4*maxBuild)||!integer(E.workers,4*maxBuild)||
    !Array.isArray(E.nodes)||E.nodes.length!==nodes.length||!E.nodes.every(t=>timer(t,24))||
    !Array.isArray(E.buildings)||E.buildings.length>maxBuild||
    !Array.isArray(E.ships)||E.ships.length>vesselNames.length)return false
 const ids=new Set()
 const fresh=id=>{
  if(!integer(id,E.serial,1)||ids.has(id))return false
  ids.add(id);return true
 }
 let beds=0
 for(const b of E.buildings){
  if(!b||!fresh(b.id)||!inBounds(b.kind,b.x,b.z,b.r)||!integer(b.hp,plans[b.kind].hp))return false
  if(b.kind==='house')beds+=4
 }
 if(E.guards+E.workers>beds)return false
 for(const [i,s] of E.ships.entries()){
  if(!s||!fresh(s.id)||s.name!==vesselNames[i]||!['trader','escort'].includes(s.kind)||
     !integer(s.route,routes.length-1,-1)||s.kind==='escort'&&s.route!==-1||
     !timer(s.left,s.route<0?0:routes[s.route].time))return false
 }
 const a=E.raid
 return a===null||!!(a&&fresh(a.id)&&timer(a.left,60)&&integer(a.max,460,1)&&timer(a.hp,a.max))
}

export function placeError(E,kind,x,z,r,id=0){
 if(!inBounds(kind,x,z,r))return 'Wähle einen Platz im gestrichelten Baukreis.'
 if(id&&!E.buildings.some(b=>b.id===id&&b.kind===kind))return 'Das Bauwerk wurde bereits entfernt.'
 if(!id&&E.buildings.length>=maxBuild)return 'Freiwind hat bereits 36 Bauwerke.'
 const radius=plans[kind].r
 if(Math.hypot(x,z-30)<radius+2)return 'Halte den Fahnenmast frei.'
 if(nodes.some(p=>Math.hypot(x-p.x,z-p.z)<radius+2))return 'Hier werden Rohstoffe gesammelt.'
 if(E.buildings.some(b=>b.id!==id&&Math.hypot(x-b.x,z-b.z)<radius+plans[b.kind].r))return 'Hier steht schon ein Bauwerk.'
 return ''
}

// All commands, including queued co-op requests, check the current treasury
// and site again before changing state. Failed commands cost nothing.
function pay(E,amounts){
 if(amounts.some((amount,i)=>E[resources[i]]<amount))return false
 amounts.forEach((amount,i)=>E[resources[i]]-=amount)
 return true
}

function attack(E){
 const max=Math.min(460,180+E.wins*35)
 E.raid={id:++E.serial,left:60,hp:max,max}
 E.next=raidDelay
 return 'Überfall auf Freiwind! Mit Y zum Südkai reisen und mit F kämpfen.'
}

const arity={claim:0,gather:1,build:4,move:4,sell:1,repair:1,flag:2,hire:1,ship:1,route:2,defend:0,cash:0}
export function execute(E,type,args=[]){
 if(typeof type!=='string'||!Object.hasOwn(arity,type)||!Array.isArray(args)||args.length!==arity[type])return fail('Unbekannter Auftrag.')
 const [key,x,z,r]=args
 if(type==='claim'){
  if(E.claimed)return fail('Freiwind gehört bereits deiner Crew.')
  Object.assign(E,{claimed:true,gold:195,wood:30,stone:17,iron:7})
  return ok('Freiwind gehört euch! Öffne mit Y den Bauplan.')
 }
 if(!E.claimed)return fail('Hisse zuerst die Flagge am Mast.')
 switch(type){
  case 'gather':{
   if(!integer(key,nodes.length-1))return fail('Unbekannte Fundstelle.')
   if(E.nodes[key]>0)return fail('Hier gibt es in '+Math.ceil(E.nodes[key])+' Sekunden wieder Nachschub.')
   const k=nodes[key].kind,n=k==='wood'?4:k==='stone'?3:2
   grant(E,k,n);grant(E,'gold',2);E.nodes[key]=24
   return ok('Inselkasse · +'+n+' '+labels[resources.indexOf(k)]+' · +2 Gold')
  }
  case 'flag':
   if(!integer(key,5)||!integer(x,3))return fail('Unbekanntes Wappen.')
   E.flag={color:key,icon:x}
   return ok('Die neuen Farben wehen über Freiwind.')
  case 'build':{
   const error=placeError(E,key,x,z,r)
   if(error)return fail(error)
   const plan=plans[key]
   if(!pay(E,plan.cost))return fail('Dafür fehlen noch Vorräte.')
   E.buildings.push({id:++E.serial,kind:key,x,z,r,hp:plan.hp})
   return ok(plan.name+' errichtet.')
  }
  case 'move':
  case 'repair':
  case 'sell':{
   const b=E.buildings.find(o=>o.id===key)
   if(!b)return fail('Dieses Gebäude gibt es nicht mehr.')
   const plan=plans[b.kind]
   if(type==='move'){
    const error=placeError(E,b.kind,x,z,r,key)
    if(error)return fail(error)
    Object.assign(b,{x,z,r})
    return ok(plan.name+' versetzt.')
   }
   if(type==='repair'){
    if(b.hp>=plan.hp)return fail('Dieses Gebäude ist unbeschädigt.')
    if(!pay(E,[0,2,1,0]))return fail('Du brauchst 2 Holz und 1 Stein.')
    b.hp=plan.hp
    return ok(plan.name+' repariert.')
   }
   if(b.kind==='house'&&E.guards+E.workers>4*E.buildings.filter(v=>v!==b&&v.kind==='house'&&v.hp>0).length)
    return fail('Deine Crew braucht erst ein anderes Quartier.')
   if(b.kind==='market'&&E.ships.length&&!E.buildings.some(v=>v!==b&&v.kind==='market'&&v.hp>0))
    return fail('Die Flotte braucht ein Kontor.')
   E.buildings.splice(E.buildings.indexOf(b),1)
   plan.cost.forEach((n,i)=>grant(E,resources[i],Math.floor(n/2)))
   return ok(plan.name+' abgerissen. Baukosten zur Hälfte zurückerhalten.')
  }
  case 'hire':{
   if(key!=='workers'&&key!=='guards')return fail('Unbekannter Beruf.')
   if(E.guards+E.workers>=4*count(E,'house'))return fail('Baue oder repariere ein Mannschaftshaus.')
   if(!pay(E,[key==='workers'?25:35]))return fail('Zu wenig Gold in der Inselkasse.')
   E[key]++
   return ok(key==='workers'?'Ein Arbeiter sammelt jetzt Vorräte.':'Eine neue Wache patrouilliert am Kai.')
  }
  case 'ship':{
   if(key!=='trader'&&key!=='escort')return fail('Dieser Schiffstyp ist unbekannt.')
   if(!count(E,'market'))return fail('Du brauchst ein intaktes Kontor.')
   if(E.ships.length>=vesselNames.length)return fail('Deine sechs Liegeplätze sind belegt.')
   if(!pay(E,key==='trader'?[55,6,0,1]:[65,5,0,3]))return fail('Dafür fehlen noch Vorräte.')
   const name=vesselNames[E.ships.length]
   E.ships.push({id:++E.serial,name,kind:key,route:-1,left:0})
   return ok(name+(key==='escort'?' schützt ab sofort die Flotte.':' ist bereit. Wähle eine Route.'))
  }
  case 'route':{
   const s=E.ships.find(o=>o.id===key)
   if(!s||s.kind!=='trader'||!integer(x,routes.length-1,-1))return fail('Ungültige Handelsroute.')
   if(!count(E,'market'))return fail('Repariere das Kontor.')
   if(s.route===x)return fail('Dieser Befehl gilt schon.')
   s.route=x;s.left=x===-1?0:routes[x].time
   return ok(s.name+(x===-1?' kehrt zum Kai zurück.':' setzt Kurs auf '+routes[x].name+'.'))
  }
  case 'cash':
   if(!pay(E,[50]))return fail('Zu wenig Gold in der Inselkasse.')
   return {...ok('50 Gold aus der Inselkasse erhalten.'),payout:50}
  case 'defend':
   if(E.raid)return fail('Die Räuber sind bereits an Land.')
   if(!count(E,'market'))return fail('Baue oder repariere das Kontor.')
   return ok(attack(E))
 }
}

function resolve(E,won){
 E.raid=null
 if(won){
  E.wins++
  const reward=45+5*Math.min(6,E.wins)
  grant(E,'gold',reward);grant(E,'iron',2)
  return 'Freiwind verteidigt · +'+reward+' Gold · +2 Eisen'
 }
 const wall=E.buildings.find(b=>b.kind==='wall'&&b.hp>0)
 const target=wall||E.buildings.find(b=>b.hp>0)
 if(target)target.hp=Math.max(0,target.hp-70)
 const loss=wall?0:Math.min(24,Math.floor(E.gold*.2))
 E.gold-=loss
 return 'Überfall beendet · '+(target?plans[target.kind].name+' beschädigt':'Kai geplündert')+(loss?' · −'+loss+' Gold':'')
}

// Split only at raid boundaries so a long step and many short ones have
// the same effect on income and timers. No offline or wall-clock income.
export function advance(E,dt,forts=0,damage=0){
 const messages=[]
 if(!E.claimed||!Number.isFinite(dt)||dt<0)return messages
 dt=Math.min(3600,dt)
 if(E.raid&&Number.isFinite(damage)&&damage>0){
  E.raid.hp-=damage
  if(E.raid.hp<=0)messages.push(resolve(E,true))
 }
 for(let i=0;i<E.nodes.length;i++)if(E.nodes[i]>0)E.nodes[i]=Math.max(0,E.nodes[i]-dt)
 while(dt>0){
  const market=count(E,'market'),raid=E.raid
  const homes=count(E,'house')*4,guards=Math.min(homes,E.guards)
  const workers=Math.min(homes-guards,E.workers)
  const fire=raid?guards*1.1+count(E,'tower')*2.15+count(E,'gun')*3.4:0
  const span=raid?Math.min(raid.left,fire?raid.hp/fire:Infinity):market?E.next:Infinity
  const step=Math.min(span,dt)
  if(workers){
   const t=E.harvest
   E.harvest+=step
   const earned=n=>workers*(Math.floor(E.harvest/n)-Math.floor(t/n))
   grant(E,'wood',earned(15)*(count(E,'mill')?2:1))
   grant(E,'stone',earned(30))
   grant(E,'iron',earned(60))
   E.harvest%=60
  }
  if(market){
   const escort=E.ships.filter(s=>s.kind==='escort').length
   for(const s of E.ships)if(s.route>=0){
    const r=routes[s.route]
    s.left-=step
    if(s.left<=0){
     const n=1+Math.floor(-s.left/r.time)
     const pay=n*Math.floor((r.pay+3*(integer(forts,7)?forts:0))/(escort<r.risk?2:1))
     s.left+=n*r.time;grant(E,'gold',pay)
     messages.push(s.name+' · '+r.name+' · +'+pay+' Gold')
    }
   }
  }
  if(raid){
   raid.left-=step;raid.hp-=fire*step
   if(step===span)messages.push(resolve(E,raid.hp<1e-7))
  }else if(market){
   E.next-=step
   if(step===span)messages.push(attack(E))
  }
  dt-=step
 }
 return messages
}
