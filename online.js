import {validDock} from './carpentry.js'
import {validSea} from './fleet.js'
import {connect} from './mqtt-vendor.js'
import {dist,isles} from './world.js'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('')
const route=[1,2,3]
const valid=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
function validRealm(w){
 const idx=(v,m)=>Number.isInteger(v)&&v>=0&&v<=m
 return w&&idx(w.b,15)&&Array.isArray(w.q)&&w.q.length<=20&&w.q.every(i=>idx(i,19))
 &&Array.isArray(w.d)&&w.d.length<=241&&w.d.every(a=>Array.isArray(a)&&idx(a[0],240)&&idx(a[1],2300))
 &&Array.isArray(w.p)&&w.p.length<=15&&w.p.every(a=>Array.isArray(a)&&idx(a[0],240)&&valid(a[1],2800,3800)&&valid(a[2],-1250,-250)&&valid(a[3],-1e5,1e5)&&valid(a[4],0,1)&&idx(a[5],5)&&valid(a[6],0,1))
}
function validState(r,host){
 if(!r||!r.boat||!validRealm(r.realm)||!validDock(r.dock)||!validSea(r.world,host))return false
 const f=r.foe,hits=r.hit
 if(f&&f.id<0&&(!valid(f.px,-6,6)||!valid(f.pz,-10,10)||!valid(f.dealt,0,1000)))return false
 if(f&&(!Number.isInteger(f.id)||!valid(f.x,-1950,5260)||!valid(f.z,-1950,5260)||!valid(f.yaw,-1e6,1e6)||!valid(f.wind,0,1)||!valid(f.walk,0,1)||!Number.isInteger(f.combo)||!valid(f.combo,0,5)))return false
 if(hits&&(!Number.isInteger(hits.id)||!valid(hits.total,0,1000)))return false
 if(!Array.isArray(r.salvos)||r.salvos.length>3)return false
 for(const s of r.salvos)if(!s||!Number.isInteger(s.tier)||!valid(s.tier,0,2)||!Number.isSafeInteger(s.n)||!Number.isSafeInteger(s.id)||!Number.isInteger(s.gun)||!valid(s.gun,0,3)||![s.x,s.z,s.tx,s.tz].every(v=>valid(v,-2100,5400)))return false
 if(!valid(r.hull,0,500)||!valid(r.maxHull,1,500))return false
 if(r.ride!=null&&(!valid(r.ride.x,-5,5)||!valid(r.ride.z,-8,8)||!valid(r.ride.a,-3.15,3.15)||!Number.isInteger(r.ride.tier)||!valid(r.ride.tier,0,2)))return false
 if(r.gunSignal!=null&&(!Number.isSafeInteger(r.gunSignal)))return false
 if(r.nick!=null&&(typeof r.nick!=='string'||r.nick.length>16))return false
 if(r.say!=null&&(typeof r.say.body!=='string'||r.say.body.length>160))return false
 if(['beard','ornament','hairStyle','sword'].some((k,i)=>r[k]!=null&&(!Number.isInteger(r[k])||!valid(r[k],0,[3,3,2,2][i]))))return false
 if(r.vt!=null&&!valid(r.vt,0,1e12))return false
 if(r.post!=null&&(!Number.isInteger(r.post.i)||!Number.isInteger(r.post.stage)||!valid(r.post.stage,0,4)))return false
 const h=r.hunt
 if(h&&(typeof h.active!=='boolean'||!Number.isInteger(h.fire)||!valid(h.fire,0,1e6)||!valid(h.damage,0,480)||!valid(h.elapsed,0,1e7)))return false
 if(r.mark!=null&&(!valid(r.mark.x,-1950,5260)||!valid(r.mark.z,-1950,5260)))return false
 if(r.aid!=null&&(!Number.isSafeInteger(r.aid)||!valid(r.hp,0,500)||!valid(r.maxHp,1,500)))return false
 return ['x','z'].every(k=>valid(r[k],-1950,5260)&&valid(r.boat[k],-1950,5260))&&
 valid(r.y,-10,150)&&valid(r.face,-1e6,1e6)&&valid(r.boat.a,-1e6,1e6)&&
 ['walk','attack','roll','guard'].every(k=>valid(r[k],0,1.001))&&
 ['swim','air','helm','aboard','active'].every(k=>typeof r[k]==='boolean')&&
 ['tier','sail','coat','hat','hair','skin','combo','leg','weather'].every((k,i)=>Number.isInteger(r[k])&&valid(r[k],0,[2,3,5,2,3,3,5,3,2][i]))&&valid(r.clock,0,24)&&(r.oceanTime==null||valid(r.oceanTime,0,1e8))
}
const utf=new TextEncoder(),decoder=new TextDecoder()
const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',utf.encode(s)))
export function online(read,changed,complete,receive){
 let peer=null,remote=null,room='',host=false,connected=false,status='',timer,loop,last=0,leg=0
 function stop(text=''){
  const old=peer
  peer=remote=null;room='';status=text;connected=false;leg=0
  clearTimeout(timer);clearInterval(loop)
  old?.end(true)
  changed(false)
 }
 function advance(n){
  if(n<=leg)return
  leg=n
  if(n===route.length)complete()
 }
 async function start(input){
  if(peer)return
  host=!input
  const secret=host?code():input,me=code()
  let other='',outgoing=0,incoming=-1,next=0
  const p=peer=connect('wss://broker.hivemq.com:8884/mqtt',{reconnectPeriod:0,connectTimeout:14000,keepalive:25,clean:true,queueQoSZero:false})
  status='Verbindung wird aufgebaut …';changed(false)
  const fail=msg=>{if(p===peer)stop(msg)}
  const lost=()=>fail('Verbindung getrennt. Ihr könnt einen neuen Raum öffnen.')
  timer=setTimeout(()=>fail('Zeitüberschreitung. Prüfe Internet und Raumcode.'),27000)
  p.on('error',()=>fail('Server nicht erreichbar. Versuche es erneut.'))
  p.on('close',lost)
  p.on('connect',async()=>{
   try{
    const key=await crypto.subtle.importKey('raw',await hash('seas-data-'+secret),'AES-GCM',false,['encrypt','decrypt'])
    const topic='piratelegends/v4/'+Array.from((await hash('seas-room-'+secret)).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('')+'/'
    const out=topic+(host?'a':'b'),dest=topic+(host?'b':'a')
    if(p!==peer)return
    async function send(){
     if(peer!==p||!p.connected)return
     if(connected&&performance.now()-last>25000)return lost()
     if(host&&!other)return
     if(performance.now()<next)return
     const state=read()
     if(host&&state.world.leg>leg)leg=state.world.leg
     const target=isles[route[leg]]
     if(host&&target&&state.active&&remote?.active&&dist(state,target)<target.r+20&&dist(remote,target)<target.r+20)advance(leg+1)
     state.leg=leg
     next=performance.now()+(state.active||state.say||connected&&host?66:340)
     const iv=crypto.getRandomValues(new Uint8Array(12))
     const data=utf.encode(JSON.stringify({from:me,to:other,seq:outgoing++,state}))
     const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(out)},key,data)
     const packet=new Uint8Array(12+encrypted.byteLength)
     packet.set(iv);packet.set(new Uint8Array(encrypted),12)
     if(peer===p&&p.connected)p.publish(out,packet,{qos:0,retain:false})
    }
    p.on('message',async(name,packet)=>{
     if(peer!==p||name!==dest||packet.length>24000||packet.length<30)return
     let m
     try{
      const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.subarray(0,12),additionalData:utf.encode(dest)},key,packet.subarray(12))
      m=JSON.parse(decoder.decode(data))
     }catch{return}
     if(peer!==p||!m||typeof m.from!=='string'||m.from.length!==8||other&&other!==m.from||m.to!==me&&(!host||m.to!=='')||!Number.isSafeInteger(m.seq)||m.seq<=incoming||!validState(m.state,host))return
     last=performance.now();other=m.from;incoming=m.seq;remote=m.state
     if(!connected){clearTimeout(timer);connected=true;status='Verbunden';changed(true)}
     receive(remote)
     if(!host&&remote.leg>leg)advance(remote.leg)
    })
    p.subscribe(dest,{qos:0},(err,granted)=>{
     if(peer!==p)return
     if(err||granted?.[0]?.qos===128)return lost()
     if(host){clearTimeout(timer);room=secret;status='Teile den Code nur mit deinem Mitspieler.';changed(false)}
     loop=setInterval(()=>send().catch(lost),78)
    })
   }catch{lost()}
  })
 }
 return {start,stop,get room(){return room},get remote(){return remote},get status(){return status},
  get active(){return !!peer},get host(){return host},get connected(){return connected},get leg(){return leg},get target(){return isles[route[leg]]}}
}

