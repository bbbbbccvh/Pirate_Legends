import {Vector3} from 'three'
import {dist,az,wrap} from './world.js'
const $=id=>document.getElementById(id)
const clean=s=>String(s??'').normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/gu,' ').trim().slice(0,160)
export const alias=s=>clean(s).replace(/[^\p{L}0-9 -]/gu,'').trim().slice(0,16)
const quick=['Ahoi!','Zu mir!','Hilfe!','Angriff!','Bereit?']
const time=()=>performance.now()
const direction=angle=>'↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)+8)%8]
export function radio({play,freeKeys,getSelf,canType}){
 const root=document.createElement('div')
 root.id='roomTalk';root.hidden=true
 root.innerHTML=`<button id="sayToggle"><kbd>Enter</kbd> Crewchat</button>
 <div id="chatTray">
 <div class="chatTop"><strong>Crewchat</strong><small>Nur im Raum</small><button id="silence">Stummschalten</button><button id="foldChat" aria-label="Chat schließen">×</button></div>
 <div id="messages" role="log" aria-live="polite"></div>
 <div id="phrases"></div>
 <form id="say"><input id="chatText" aria-label="Nachricht" maxlength="160" placeholder="Nachricht an die Crew …" autocomplete="off" spellcheck="false"><button aria-label="Senden">Senden</button></form>
 <div id="chatNote">Keine persönlichen Daten teilen · Esc schließt</div></div>`
 $('hud').appendChild(root)
 const tag=document.createElement('div')
 tag.hidden=true;tag.id='mateTag';tag.innerHTML='<span id="speech" hidden></span><b id="callSign"></b><div><i id="mateLife"></i></div>'
 $('hud').appendChild(tag)
 const input=$('chatText'),log=$('messages'),bubble=$('speech'),mute=$('silence')
 const crewCard=$('crewLink')
 crewCard.innerHTML='<div class="liveRow"><i></i><b id="partner"></b><small id="liveState"></small></div><div id="rendezvous"></div><div id="together"></div>'
 let opened=false,muted=false,serial=0,ack=0,next=0,bubbleEnd=0,lastIn=0,typing=0,pingUntil=0,here=null
 const queue=[],world=new Vector3()
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 function expand(on){
  if(on&&(root.hidden||!canType()))return
  opened=on;root.classList.toggle('writing',on)
  if(on){
   freeKeys();input.focus({preventScroll:true});log.scrollTop=log.scrollHeight
  }else{
   input.blur();typing=0
   for(const line of log.children)if(time()-Number(line.dataset.time)>7400)line.classList.add('expired')
  }
 }
 function close(){expand(false)}
 function line(name,text,own=false){
  const node=document.createElement('div'),by=document.createElement('b'),tick=document.createElement('small')
  by.textContent=name;node.className=own?'said mine':'said';node.dataset.time=time()
  node.append(by,document.createTextNode(text),tick);log.appendChild(node)
  if(log.childElementCount>48)log.firstElementChild.remove()
  log.scrollTop=log.scrollHeight
  setTimeout(()=>node.classList.add('expired'),7500)
  return tick
 }
 function send(text,beacon=false){
  if(root.hidden||muted)return
  const body=clean(text)
  if(!body){close();return}
  if(time()<next||queue.length>=6){
   $('chatNote').textContent=queue.length>=6?'Warte auf Empfang …':'Warte einen Moment …'
   return
  }
  next=time()+450
  const p=getSelf(),message={n:++serial,body}
  if(beacon)message.spot={x:Math.round(p.x),z:Math.round(p.z)}
  const tick=line('Du',body,true);tick.textContent=' …'
  queue.push({message,tick})
  input.value='';close();play('click')
 }
 for(const s of quick){
  const b=document.createElement('button');b.textContent=s;b.type='button'
  b.onclick=()=>send(s,s==='Zu mir!'||s==='Hilfe!');$('phrases').appendChild(b)
 }
 input.oninput=()=>{typing=time()+2100;$('chatNote').textContent=input.value.length+' / 160 Zeichen · Esc schließt'}
 $('say').onsubmit=e=>{e.preventDefault();send(input.value)}
 $('foldChat').onclick=close
 $('sayToggle').onclick=()=>expand(true)
 mute.onclick=()=>{
  muted=!muted;input.disabled=muted;mute.textContent=muted?'Einschalten':'Stummschalten'
  root.classList.toggle('quiet',muted);typing=0
  if(muted){bubbleEnd=pingUntil=0;log.replaceChildren();input.value=''}else input.focus()
 }
 function reset(visible){
  close();root.hidden=!visible;tag.hidden=true;crewCard.hidden=!visible
  input.value='';log.replaceChildren();queue.length=0
  next=serial=ack=bubbleEnd=lastIn=typing=pingUntil=0;here=null
 }
 // Repeat the oldest undelivered message in subsequent motion snapshots.
 // A sequence number and a cumulative receipt handle lost packets and duplicates.
 function outgoing(){
  return {say:queue[0]?.message,seen:ack,typing:opened&&!muted&&time()<typing}
 }
 function receive(r){
  const item=queue[0]
  if(item&&r.seen===item.message.n){
   item.tick.textContent=' ✓';queue.shift()
  }
  const msg=r.say
  if(!msg||!Number.isSafeInteger(msg.n)||msg.n<=ack||typeof msg.body!=='string')return
  ack=msg.n
  const now=time(),text=clean(msg.body)
  if(!text||muted||now<lastIn)return
  lastIn=now+260
  line(alias(r.nick)||'Crew',text)
  if(msg.spot&&Number.isFinite(msg.spot.x)&&Number.isFinite(msg.spot.z)&&Math.max(Math.abs(msg.spot.x),Math.abs(msg.spot.z))<=1200){
   here=msg.spot;pingUntil=now+14000;play('bell')
  }
  bubble.textContent=text;bubbleEnd=now+Math.min(9000,2850+text.length*48)
 }
 function update(ms,r,q,leg,raid,angle,anchor,cam,aidAt){
  if(!r)return
  const me=getSelf(),d=dist(me,r),now=time(),name=alias(r.nick)||'Mitspieler'
  set($('partner'),name)
  set($('liveState'),!r.active?'Pause':!muted&&r.typing?'schreibt …':'Verbunden')
  const hp=r.maxHp?'  ·  ♥ '+Math.ceil(r.hp)+'/'+r.maxHp:''
  const assist=r.hp<r.maxHp&&d<=8&&r.active?' · V '+(aidAt>ms?Math.ceil((aidAt-ms)/1000)+' s':'Heilen'):''
  const range=p=>direction(wrap(az(me,p)-angle))+' '+Math.round(dist(me,p))+' m'
  set($('rendezvous'),range(r)+hp+assist+'  ·  P')
  set($('together'),now<pingUntil?'⚑ Ruf der Crew  '+range(here):q?(raid?'⚔ ':leg+1+'/3  ')+q.name+' · '+range(q):'Drei Küsten ✓')
  tag.hidden=true
  if(!anchor||d>82||d<.48)return
  world.copy(anchor);world.y+=r.swim?2.16:2.9;world.project(cam)
  if(world.z>1||world.z<0||Math.abs(world.x)>.92||Math.abs(world.y)>.94)return
  tag.hidden=false;tag.style.left=(50+50*world.x)+'%';tag.style.top=(50-50*world.y)+'%'
  set($('callSign'),name+(r.active?'':' · Pause'))
  $('mateLife').style.width=100*Math.min(1,r.hp/(r.maxHp||100))+'%'
  bubble.hidden=now>bubbleEnd||muted
 }
 return {reset,outgoing,receive,update,close,get open(){return opened},get beacon(){return here&&time()<pingUntil?here:null},
  start:()=>expand(true),signal:()=>send('Zu mir!',true)}
}

