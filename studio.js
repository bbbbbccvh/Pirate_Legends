import * as T from 'three'
import {pirate} from './characters.js'

const options={
  coat:['Mantel',['Tiefsee','Karmin','Jade','Amethyst','Obsidian','Ocker'],['195069','ae3039','237664','5c397d','392e3c','e1b870']],
  hat:['Kopfbedeckung',['Dreispitz','Kopftuch','Korsarenhut']],
  ornament:['Detail',['Keins','Augenklappe','Goldschmuck','Narbe']],
  sail:['Segel',['Elfenbein','Petrol','Karmin','Mitternacht'],['ffe4a6','08747d','cd343d','28375c']],
  skin:['Hautton',['Bronze','Sand','Kastanie','Ebenholz'],['d28a5a','f3b982','8b4935','603627']],
  hair:['Haarfarbe',['Dunkelbraun','Kupfer','Gold','Silber'],['3c2125','8f3c23','e4ad55','ded8ce']],
  hairStyle:['Frisur',['Klassisch','Lange Locken','Pferdeschwanz']],
  beard:['Bart',['Keiner','Schnurrbart','Kurzbart','Flechtbart']]
}
const fields=Object.keys(options)
const styles=[
  ['Blutmond','moon',[1,2,1,2,2,0,2,1]],
  ['Jadewind','leaf',[2,1,2,1,0,1,1,0]],
  ['Eismeer','star',[0,0,3,3,1,3,0,3]]
]
const names=['Nika Sturm','Riffklaue','Fenna Flut','Käptn Koralle','Kiran Silber','Yara Wind','Salzrabe','Jona Nordsee','Elio Funke','Nyra Nacht','Rika Sturm','Jaro Klinge','Ava Treibholz','Taro Flut']
const pick=n=>Math.floor(Math.random()*n)
const normalize=s=>String(s||'').normalize('NFC').replace(/[^a-zA-ZäöüÄÖÜßẞ0-9 -]/g,'').replace(/ +/g,' ').slice(0,16).trim()
const art={
  shuffle:'M3 6H5C11 6 13 18 18 18H22M18 14L22 18L18 22M3 18H5Q7 18 10 14M14 9Q16 6 19 6H22M18 2L22 6L18 10',
  dice:'M5 2H19Q22 2 22 5V19Q22 22 19 22H5Q2 22 2 19V5Q2 2 5 2M7 7h.5M17 7h.5M7 17h.5M17 17h.5M12 12h.5',
  left:'M15 5L8 12L15 19', right:'M9 5L16 12L9 19',
  cancel:'M5 5L19 19M5 19L19 5',done:'M3 12L9 18L21 5',
  zoom:'M20 20L15 15M10 3A7 7 0 1 1 9.99 3M7 10H13M10 7V13',
  out:'M20 20L15 15M10 3A7 7 0 1 1 9.99 3M7 10H13',
  moon:'M15 2A10 10 0 1 0 22 16A9 9 0 0 1 15 2ZM20 5V10M17.5 7.5H22.5',
  leaf:'M4 13Q1 3 22 2Q21 20 9 17M2 22L17 7M10 14L11 7M8 16L15 15',
  star:'M12 1L14 10L23 12L14 14L12 23L10 14L1 12L10 10ZM4 4L6 6M18 6L20 4M4 20L6 18M20 20L18 18',
}
function icon(name){
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+art[name]+'"/></svg>'
}
function compass(){
 let marks=''
 for(let i=0;i<120;i++){
  const h=i%15===0?21:i%5===0?13:6
  marks+='<path transform="rotate('+i*3+')" d="M0 -187v'+h+'"/>'
 }
 for(let i=0;i<8;i++){
  marks+='<g transform="rotate('+45*i+')"><path d="M0 -182L-26 -34L0 0L26 -34Z" fill="#ebd4931a"/><path d="M0 -182V0M-26 -34H26"/></g>'
 }
 return '<svg class="ps-compass" viewBox="-200 -200 400 400" fill="none" stroke="currentColor" aria-hidden="true"><circle r="195"/><circle r="189" stroke-width="2"/><circle r="161"/><circle r="140" stroke-dasharray="2 5"/>'+marks+'</svg>'
}
function stage(box,profile){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.05,30)
 let renderer
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}
 catch{
  const fallback=document.createElement('p')
  fallback.textContent='Aktiviere die Hardwarebeschleunigung für die 3D-Vorschau.'
  box.append(fallback)
  return {change(){},turn(){},zoom(){},dispose(){}}
 }
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','3D-Vorschau. Ziehen zum Drehen, Mausrad zum Zoomen.')
 box.append(canvas)
 const sun=new T.DirectionalLight(0xffebcc,2.38),edge=new T.DirectionalLight(0x8bfffb,1.66)
 sun.position.set(-4,6,6);edge.position.set(1,2,-3)
 scene.add(sun,edge,new T.HemisphereLight(0xfffaff,0xffc49c,1.94))
 // A shallow, brass-edged display plinth with a hand-etched compass dial.
 const dial=document.createElement('canvas')
 dial.width=dial.height=512
 const c=dial.getContext('2d')
 c.translate(256,256);c.fillStyle='#153843';c.fillRect(-256,-256,512,512)
 c.strokeStyle='#c48d48'
 for(const r of [250,239,210,119]){c.lineWidth=r===239?5:1.75;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
 for(let i=0;i<120;i++){
  c.rotate(Math.PI/60);c.beginPath();c.moveTo(0,235);c.lineTo(0,i%5?225:211);c.stroke()
  if(!(i%15)){c.fillStyle='#5e6354';c.beginPath();c.moveTo(0,0);c.lineTo(-45,64);c.lineTo(0,202);c.fill()}
 }
 const shade=c.createRadialGradient(0,0,35,0,0,182)
 shade.addColorStop(0,'#000e15ed');shade.addColorStop(1,'#00080d00')
 c.fillStyle=shade;c.fillRect(-215,-215,430,430)
 const texture=new T.CanvasTexture(dial)
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const foot=new T.Mesh(new T.CircleGeometry(.82,72),new T.MeshBasicMaterial({map:texture}))
 foot.rotation.x=-Math.PI*.5;foot.position.y=-.008
 const rim=new T.Mesh(new T.CylinderGeometry(.82,.77,.072,72),new T.MeshStandardMaterial({color:0x9b5931}))
 rim.position.y=-.048
 scene.add(foot,rim)
 let model,yaw=Math.PI-.29,level=0,current=0,last=0,frame,drag=null,stopped=false
 function change(){
  if(model){model.removeFromParent();model.userData.dispose()}
  model=pirate(profile)
  model.rotation.y=yaw
  scene.add(model)
 }
 function turn(dir){yaw+=dir*Math.PI/4}
 function zoom(v){
  level=Math.min(1,Math.max(0,v))
  box.classList.toggle('ps-closeup',level>.12)
  const btn=box.parentElement.querySelector('[data-zoom]')
  btn.innerHTML=icon(level>.5?'out':'zoom')
  btn.title=level>.5?'Ganze Figur':'Gesicht ansehen'
 }
 function resize(){
  const w=Math.max(1,box.clientWidth),h=Math.max(1,box.clientHeight)
  renderer.setPixelRatio(Math.min(Math.max(1.45,window.devicePixelRatio||1),2))
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 function paint(ms){
  if(stopped)return
  const dt=last?Math.min(.075,(ms-last)/1000):.017
  last=ms
  model.rotation.y+=(yaw-model.rotation.y)*(1-Math.exp(-dt*(drag?38:14)))
  model.userData.animate(ms*.001,dt,{})
  current+=(level-current)*(1-Math.exp(-dt*12))
  const focus=1.02+.62*current,distance=Math.max(4.65-2.51*current,(2.95-.98*current)/camera.aspect)
  camera.position.set(0,focus+.47-.39*current,distance)
  camera.lookAt(0,focus,0)
  renderer.render(scene,camera)
  frame=requestAnimationFrame(paint)
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,angle:yaw}
 }
 canvas.onpointermove=e=>{if(drag)yaw=drag.angle+(e.clientX-drag.x)*6/Math.max(125,canvas.clientWidth)}
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onwheel=e=>{e.preventDefault();zoom(level-Math.sign(e.deltaY)*.27)}
 const observer=new ResizeObserver(resize)
 observer.observe(box)
 change();resize();paint(performance.now())
 return {change,turn,zoom,get zoomed(){return level>.5},dispose(){
  stopped=true;cancelAnimationFrame(frame);observer.disconnect()
  model.userData.dispose();texture.dispose()
  for(const node of [foot,rim]){node.geometry.dispose();node.material.dispose()}
  renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }}
}

export function studio(container,initial,onSave,onCancel){
 const value={}
 for(const key of fields){
  const n=initial?.[key]
  value[key]=Number.isInteger(n)&&n>=0&&n<options[key][1].length?n:0
 }
 const root=document.createElement('div')
 root.className='ps-studio'
 root.setAttribute('role','dialog');root.setAttribute('aria-labelledby','ps-title')
 root.innerHTML='<div class="ps-gallery">'+compass()+
   '<div class="ps-stage"></div>'+
   '<div class="ps-orbit"><button data-turn="-1" aria-label="Nach links drehen">'+icon('left')+'</button>'+
   '<button data-zoom aria-label="Ansicht wechseln">'+icon('zoom')+'</button>'+
   '<button data-turn="1" aria-label="Nach rechts drehen">'+icon('right')+'</button></div></div>'+
   '<div class="ps-box"><div class="ps-heading"><h2 id="ps-title">Dein Pirat</h2><i></i>'+
   '<button id="cancelPirate" aria-label="Abbrechen">'+icon('cancel')+'</button></div>'+
   '<div class="ps-name"><label for="pirateName">Piratenname</label><span id="ps-count"></span>'+
   '<div><input id="pirateName" maxlength="16" spellcheck="false" autocomplete="off" placeholder="Wähle einen Piratennamen">'+
   '<button id="ps-dice" title="Namen auswürfeln" aria-label="Namen auswürfeln">'+icon('dice')+'</button></div></div>'+
   '<div class="ps-presets">'+styles.map(([name,art],i)=>'<button data-style="'+i+'" title="Stil übernehmen">'+icon(art)+name+'</button>').join('')+'</div>'+
   '<div class="ps-tabs"><button data-sheet="0">Kleidung & Segel</button><button data-sheet="1">Gesicht & Haare</button></div>'+
   '<div class="ps-settings"></div>'+
   '<div class="ps-actions"><button id="ps-random" aria-label="Zufälliges Aussehen" title="Zufälliges Aussehen">'+icon('shuffle')+' Zufall</button>'+
   '<button id="savePirate" class="goldBtn">Übernehmen</button></div></div>'
 container.appendChild(root)
 const find=q=>root.querySelector(q),name=find('#pirateName'),save=find('#savePirate')
 name.value=normalize(initial?.nick)||names[pick(names.length)]
 const preview=stage(find('.ps-stage'),value)
 let sheet=0
 function count(){
  const text=normalize(name.value)
  save.disabled=!/[a-zA-ZäöüÄÖÜßẞ]/.test(text)
  name.setAttribute('aria-invalid',String(save.disabled))
  find('#ps-count').textContent=save.disabled?'Wähle einen Namen':text.length+' / 16'
 }
 const zoom=preview.zoom
 function update(){
  for(const button of root.querySelectorAll('[data-style]')){
   button.setAttribute('aria-pressed',String(fields.every((k,n)=>styles[button.dataset.style][2][n]===value[k])))
  }
  for(const k of fields){
   const label=find('[data-value="'+k+'"]')
   if(!label)continue
   label.textContent=options[k][1][value[k]]
   for(const swatch of root.querySelectorAll('[data-look="'+k+'"][data-index]')){
    swatch.setAttribute('aria-pressed',String(+swatch.dataset.index===value[k]))
   }
  }
 }
 function render(){
  const panel=find('.ps-settings')
  for(const button of root.querySelectorAll('[data-sheet]'))button.setAttribute('aria-pressed',String(+button.dataset.sheet===sheet))
  panel.innerHTML=fields.slice(sheet*4,sheet*4+4).map(k=>{
   const [label,choices,colors]=options[k]
   const control=colors?
    '<div class="ps-swatches">'+colors.map((color,i)=>'<button class="ps-color" style="--dye:#'+color+'" aria-label="'+label+' '+choices[i]+'" title="'+choices[i]+'" data-look="'+k+'" data-index="'+i+'"></button>').join('')+'</div>':
    '<div class="ps-step"><button data-look="'+k+'" data-direction="-1" aria-label="'+label+' zurück">'+icon('left')+'</button><span data-value="'+k+'" aria-live="polite"></span><button data-look="'+k+'" data-direction="1" aria-label="'+label+' weiter">'+icon('right')+'</button></div>'
   return '<div class="ps-field"><div>'+label+(colors?'<small data-value="'+k+'"></small>':'')+'</div>'+control+'</div>'
  }).join('')
  update()
 }
 function commit(){
  if(!save.disabled)onSave({...value,nick:normalize(name.value)})
  else name.focus()
 }
 name.oninput=()=>{
  const text=name.value.replace(/[^a-zA-ZäöüÄÖÜßẞ0-9 -]/g,'')
  if(text!==name.value)name.value=text
  count()
 }
 name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();commit()}}
 root.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=btn.dataset
  if(btn===save)return commit()
  if(btn.id==='cancelPirate')return onCancel()
  if(btn.id==='ps-dice'){
   name.value=names[(names.indexOf(name.value)+1+pick(names.length-1))%names.length]
   return count()
  }
  if(d.turn!=null)return preview.turn(+d.turn)
  if(d.zoom!=null)return zoom(preview.zoomed?0:1)
  if(d.sheet!=null){sheet=+d.sheet;zoom(sheet);return render()}
  if(d.style!=null){
   fields.forEach((k,i)=>value[k]=styles[d.style][2][i])
   zoom(0)
  }else if(d.look){
   const k=d.look,n=options[k][1].length
   value[k]=d.index!=null?+d.index:(value[k]+n+Number(d.direction))%n
   if(k==='ornament'||k==='hat')zoom(1)
   else if(k==='coat'||k==='sail')zoom(0)
   if(k==='sail')return update()
  }else if(btn.id==='ps-random'){
   for(const k of fields)value[k]=pick(options[k][1].length)
  }else return
  update();preview.change()
 }
 count();render();zoom(0)
 return ()=>{preview.dispose();root.remove()}
}
