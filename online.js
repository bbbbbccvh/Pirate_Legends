import {connect} from './mqtt-vendor.js'
import {dist,isles} from './world.js'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('')
const route=[1,2,3]
const valid=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
function validState(r){
 if(!r||!r.boat)return false
 if(r.post!=null&&(!Number.isInteger(r.post.i)||!Number.isInteger(r.post.stage)||!valid(r.post.stage,0,4)))return false
 const h=r.hunt
 if(h&&(typeof h.active!=='boolean'||!Number.isInteger(h.fire)||!valid(h.fire,0,1e6)||!valid(h.damage,0,480)||!valid(h.elapsed,0,1e7)))return false
 if(r.mark!=null&&(!valid(r.mark.x,-1195,1195)||!valid(r.mark.z,-1195,1195)))return false
 if(r.aid!=null&&(!Number.isSafeInteger(r.aid)||!valid(r.hp,0,500)||!valid(r.maxHp,1,500)))return false
 return ['x','z'].every(k=>valid(r[k],-1220,1220)&&valid(r.boat[k],-1220,1220))&&
 valid(r.y,-10,150)&&valid(r.face,-1e6,1e6)&&valid(r.boat.a,-1e6,1e6)&&
 ['walk','attack','roll','guard'].every(k=>valid(r[k],0,1.001))&&
 ['swim','air','helm','aboard','active'].every(k=>typeof r[k]==='boolean')&&
 ['tier','sail','coat','hat','hair','skin','combo','leg','weather'].every((k,i)=>Number.isInteger(r[k])&&valid(r[k],0,[2,3,5,2,3,3,5,3,2][i]))&&valid(r.clock,0,24)
}
const utf=new TextEncoder(),decoder=new TextDecoder()
const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',utf.encode(s)))
export function online(read,changed,complete){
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
  let other='',outgoing=0,incoming=-1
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
    const topic='piratelegends/v1/'+Array.from((await hash('seas-room-'+secret)).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('')+'/'
    const out=topic+(host?'a':'b'),dest=topic+(host?'b':'a')
    if(p!==peer)return
    async function send(){
     if(peer!==p||!p.connected)return
     if(connected&&performance.now()-last>25000)return lost()
     if(host&&!other)return
     const state=read(),target=isles[route[leg]]
     if(host&&target&&state.active&&remote?.active&&dist(state,target)<target.r+20&&dist(remote,target)<target.r+20)advance(leg+1)
     state.leg=leg
     const iv=crypto.getRandomValues(new Uint8Array(12))
     const data=utf.encode(JSON.stringify({from:me,to:other,seq:outgoing++,state}))
     const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(out)},key,data)
     const packet=new Uint8Array(12+encrypted.byteLength)
     packet.set(iv);packet.set(new Uint8Array(encrypted),12)
     if(peer===p&&p.connected)p.publish(out,packet,{qos:0,retain:false})
    }
    p.on('message',async(name,packet)=>{
     if(peer!==p||name!==dest||packet.length>1600||packet.length<30)return
     let m
     try{
      const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.subarray(0,12),additionalData:utf.encode(dest)},key,packet.subarray(12))
      m=JSON.parse(decoder.decode(data))
     }catch{return}
     if(peer!==p||!m||typeof m.from!=='string'||m.from.length!==8||other&&other!==m.from||m.to!==me&&(!host||m.to!=='')||!Number.isSafeInteger(m.seq)||m.seq<=incoming||!validState(m.state))return
     last=performance.now();other=m.from;incoming=m.seq;remote=m.state
     if(!connected){clearTimeout(timer);connected=true;status='Verbunden';changed(true)}
     if(!host&&remote.leg===leg+1)advance(remote.leg)
    })
    p.subscribe(dest,{qos:0},(err,granted)=>{
     if(peer!==p)return
     if(err||granted?.[0]?.qos===128)return lost()
     if(host){clearTimeout(timer);room=secret;status='Teile den Code nur mit deinem Mitspieler.';changed(false)}
     loop=setInterval(()=>send().catch(lost),145)
    })
   }catch{lost()}
  })
 }
 return {start,stop,get room(){return room},get remote(){return remote},get status(){return status},
  get active(){return !!peer},get host(){return host},get connected(){return connected},get leg(){return leg},get target(){return isles[route[leg]]}}
}
