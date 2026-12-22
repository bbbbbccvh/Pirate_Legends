import * as T from 'three'
import {conversation} from './townfolk.js'
import {samples} from './speech.js'

// Borrow the exact resident during the pause. The separate scene never changes
// their clothes or allocates another character. Restore pose and parent on exit.
let stage
function bust(node,m){
 if(!stage){
  const r=new T.WebGLRenderer({antialias:true,alpha:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,12)
  r.setSize(400,400,false)
  const key=new T.DirectionalLight(0xffebcc,2.1),rim=new T.DirectionalLight(0x61e7ff,2.4)
  key.position.set(-2,3,3);rim.position.set(1,2,-2)
  scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xffba82,2.08))
  camera.position.set(0,1.81,2.45);camera.lookAt(0,1.64,0)
  stage={r,camera,scene}
 }
 const {r,camera,scene}=stage
 const parent=m.parent,pos=m.position.clone(),q=m.quaternion.clone(),scale=m.scale.clone()
 const tags=m.children.filter(c=>c.isSprite&&c.visible)
 tags.forEach(c=>c.visible=false)
 scene.add(m);m.position.set(0,0,0);m.scale.setScalar(1)
 node.append(r.domElement)
 let id,stamp=0,until=0
 function frame(t){
  id=requestAnimationFrame(frame)
  if(t-stamp<32)return
  const talk=t<until
  m.rotation.set(0,Math.PI-.17+.085*Math.sin(.002*t),0)
  m.position.y=talk?.013*Math.sin(t*.018):0
  m.userData.animate(t/1000,Math.min(.044,(t-stamp)/1000),{})
  stamp=t;r.render(scene,camera)
 }
 frame(performance.now())
 return {say(){until=performance.now()+2400},end(){
  cancelAnimationFrame(id);tags.forEach(c=>c.visible=true);parent.add(m);m.position.copy(pos);m.scale.copy(scale);m.quaternion.copy(q)
 }}
}
export function streetTalk(api,person){
 const {S,panel,close,save,play,sound,districts}=api
 const {p,model}=person
 const chat=conversation({...api,p})
 const voice=p.name==='Lina'?'Lina':samples[(p.id+2*p.district)%4]
 const shortcuts=['Wer bist du?','Was gibt es Neues?','Hast du Arbeit?','Wo ist Veyr?','Gildensiegel']
 panel(p.name,'<div class="st-layout"><aside><div class="st-face"></div><h3>'+p.role+'</h3><div>'+districts[p.district].name+'</div><button class="st-sound" type="button"><svg><use href="#sound"/></svg> Stimme wiederholen</button><div class="st-seals">Gildensiegel · '+chat.seals+'/8<div>'+Array.from({length:8},(_,i)=>'<i class="'+(api.R.pass.stamps&(1<<i)?'st-on':'')+'" title="'+districts[i].name+'"></i>').join('')+'</div><small>'+chat.credit+'</small></div></aside><div class="st-body"><div class="st-log" role="log" aria-live="polite"></div><div class="st-suggest">'+shortcuts.map(q=>'<button type="button">'+q+'</button>').join('')+'</div><form><input id="askResident" maxlength="160" placeholder="Stell eine Frage …" aria-label="Frage an '+p.name+'" autocomplete="off"><button type="submit">Fragen</button></form><footer><small>Lokaler Dialog · Deine Fragen bleiben hier.</small><button data-a="close">Auf Wiedersehen</button></footer></div></div>','street','wide street')
 const get=s=>document.querySelector('.street '+s)
 const log=get('.st-log'),input=get('input')
 let face,last
 try{face=bust(get('.st-face'),model)}catch{get('.st-face').hidden=true}
 function repeat(){sound.speak(voice,last);face?.say()}
 function line(text,mine=false,goal){
  const div=document.createElement('div')
  div.className=mine?'st-out':'st-in'
  const tag=document.createElement('small');tag.textContent=mine?'Du':p.name
  const msg=document.createElement('p');msg.textContent=text
  div.append(tag,msg)
  if(goal){
   const b=document.createElement('button')
   b.textContent='⚑  '+(goal.name||'Ziel')+' markieren'
   b.onclick=()=>{S.mark={x:goal.x,z:goal.z};play('coin');save();close()}
   div.append(b)
  }
  if(!mine){last=text;repeat()}
  log.append(div)
  while(log.children.length>24)log.firstElementChild.remove()
  log.scrollTop=log.scrollHeight
 }
 line(chat.greeting)
 get('.st-sound').onclick=repeat
 function ask(q){
  if(!q)return
  line(q,true);input.value=''
  const a=chat.answer(q);line(a.text,false,a.target)
  if(matchMedia('(pointer:fine)').matches)input.focus()
 }
 get('form').onsubmit=e=>{e.preventDefault();ask(input.value.trim())}
 for(const btn of get('.st-suggest').children)btn.onclick=()=>ask(btn.textContent)
 if(matchMedia('(pointer:fine)').matches)input.focus()
 return ()=>face?.end()
}
