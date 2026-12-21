import {mainRoads} from './mainland.js'
// Kronhafen, a survey in local metres. The hand-inked plate is cached.
// Screen-space pins stay legible at every zoom and resolve crowded plazas.
const W=1340,H=1120,CX=W/2,CY=H/2,R=511,K=R/1600,TAU=Math.PI*2
const {sin,cos,abs,min,max,hypot}=Math
const black='#432c20',cream='#ffe8a6',red='#9a3626',green='#115a59'
const clamp=(v,l,h)=>max(l,min(v,h))
const pixel=p=>({x:CX+(p.x-3300)*K,y:CY+p.z*K})
function brushes(c){
 c.lineCap=c.lineJoin='round'
 function draw(p,fill,ink=black,w=2){
  if(typeof p==='string')p=new Path2D(p)
  else if(Array.isArray(p)){
   const a=p
   p=new Path2D();p.moveTo(a[0],a[1])
   for(let j=2;j<a.length;j+=2)p.lineTo(a[j],a[j+1])
   if(fill)p.closePath()
  }
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(ink){c.strokeStyle=ink;c.lineWidth=w;c.stroke(p)}
 }
 function circle(x,y,r,f,s,w){const p=new Path2D();p.arc(x,y,r,0,TAU);draw(p,f,s,w)}
 function at(x,y,fn,size=1,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);fn();c.restore()}
 function text(t,x,y,size,color=black,halo=cream,font='alegreya'){
  c.font='700 '+size+'px '+font+', Georgia, serif';c.textAlign='center';c.textBaseline='middle'
  if(halo){c.lineWidth=7;c.strokeStyle=halo;c.strokeText(t,x,y)}
  c.fillStyle=color;c.fillText(t,x,y)
 }
 return {draw,circle,at,text}
}
let plate
function survey(districts){
 const paper=document.createElement('canvas')
 paper.width=W*1.5;paper.height=H*1.5
 const c=paper.getContext('2d'),{draw,circle,at,text}=brushes(c)
 c.scale(1.5,1.5)
 let seed=812
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function wash(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function coast(inset){
  const p=[]
  for(let n=0;n<540;n++){
   const a=n*TAU/540,r=R+inset+5*sin(13*a)+6*cos(29*a)+3*sin(47*a)+2*cos(93*a)+(random()-.5)*5
   p.push(CX+cos(a)*r,CY+sin(a)*r)
  }
  return p
 }
 c.fillStyle='#78a79c';c.fillRect(0,0,W,H)
 wash(CX,CY,880,'#a5e3c9')
 for(let j=0;j<90;j++)wash(W*random(),H*random(),random()*151+50,j%2?'#1954635b':'#f9d89677')
 for(let j=0;j<158;j++)at(random()*W,random()*H,()=>{
  draw('M-25 0q5 6 11 0q5 6 11 0q5 6 11 0q5 6 11 0M-13 6q6 5 11 0q5 5 11 0',null,'#15484f77',2)
 },.5+random())
 for(const [x,y] of [[152,164],[W-100,H-100]]){
  for(let j=0;j<16;j++)draw([x,y,x+1700*cos(j*TAU/16),y+1700*sin(j*TAU/16)],null,'#6739254c',1.5)
 }
 for(let i=3;i>0;i--)draw(coast(i*10),'#c4f9d429',i===1?'#fff5ceaa':'#1a64696e',2)
 const rim=coast(0)
 draw(rim,'#fae09c',black,4)
 draw(coast(-11),'#e1ba75','#996632',2)
 wash(CX,CY,R,'#f9edb7')
 for(let n=0;n<175;n++){
  const a=TAU*random(),r=(R-115)*Math.sqrt(random())
  wash(CX+r*cos(a),CY+r*sin(a),75+random()*54,['#85774345','#fbde8eaf','#7c8e4751','#fffac783'][n%4])
 }
 function crag(){
  draw('M-52 15L-28 -8L-20 -6L-7 -29L6 -46L28 -11L31 -14L56 16Q12 10 -52 15','#deb679','#805836',2.4)
  draw('M-43 9L-26 -5L-19 -3L5 -42L-2 -18L-21 6L-12 5L-11 0L4 -11L-3 10','#fff1b7',null)
  draw('M4 -37L11 -31L25 -6L31 -10L50 12L27 8L21 3L13 5L14 -4L6 -18','#966645',null)
  for(let i=0;i<5;i++)draw([6+4*i,-31+6*i,17+4*i,-6+4*i],null,'#5e3a23',1.8)
  draw('M-53 20Q-29 12 -23 18M26 17L52 21M-8 21L19 19',null,'#84552f')
 }
 function fern(){
  draw('M-5 8L1 3L-2 -5L4 2L1 8Z','#825632','#664022',1.5)
  draw('M-10 1Q-17 -2 -12 -9L-6 -13Q-5 -23 3 -20L9 -13Q18 -11 11 -3Q9 2 -10 1','#6b8250','#3e5637',1.6)
  draw('M-12 -6L-6 -11L-6 -14L-1 -17L4 -15L-2 -11L-4 -5','#babe67',null)
  draw('M-6 10L11 7',null,'#735331',1.4)
 }
 for(const [u,v,n] of [[-860,-940,6],[-50,-1280,6],[340,-1250,4],[1260,-570,3],[-1280,-290,4],[670,410,4],[-899,716,4],[-550,220,3]]){
  const x=CX+u*K,y=CY+v*K
  for(let j=0;j<n;j++)at(x+36*(j-(n-1)/2),y+35*random(),crag,.56+.52*random())
 }
 for(const [u,v] of [[-840,-180],[630,-500],[280,90],[950,-830],[-367,-992],[-708,522],[830,1090],[-840,960],[1100,558],[-1200,240],[-398,186],[427,673]]){
  const x=CX+u*K,y=CY+v*K,n=34
  wash(x,y,120,'#59803eab')
  for(let j=0;j<n;j++)at(x+62*(random()+random()-1),y+89*j/n-50,fern,.48+random()*.5)
 }

 // Survey roads share the world coordinates used by the terrain baker.
 for(const path of mainRoads){
  const marks=path.flatMap(([x,z])=>[CX+x*K,CY+z*K])
  draw(marks,null,'#8e5a36b8',10);draw(marks,null,'#ffecb6',6)
  c.setLineDash([6,7]);draw(marks,null,'#8e5126',2.2);c.setLineDash([])
 }
 for(const [i,d] of districts.entries()){
  const {x,y}=pixel(d)
  if(i===8){
   c.setLineDash([10,7]);circle(x,y,85,'#ad2a1e35',red,2.4);c.setLineDash([])
   continue
  }
  if(i===0){
   draw([x-25,y+9,x-35,y+88,x+2,y+97,x+7,y+16],null,black,7)
   draw([x+42,y+10,x+60,y+88],null,black,7)
  }
  // Survey marks for the houses at each road junction.
  for(let n=0;n<(i===4?30:14);n++){
   const a=TAU*random(),r=23+random()*(i===4?46:27)
   at(x+cos(a)*r,y+sin(a)*r,()=>{
    draw([-6,-5,7,-5,7,5,-6,5],n%3===0?'#ab5837':'#dfa864','#85512e',1.8)
    draw([-5,0,6,0],null,'#fbd794',1.4)
   },.58+.46*random(),Math.round(a*2)/2)
  }
 }
 // Frigate, wind rose, engraved scale.
 at(155,888,()=>{
  draw('M-65 9L55 7L42 25L-35 25Z','#7c3e2d')
  draw('M-83 -2L-46 15L41 15L59 8M7 -88V8M-30 -57V10M42 -49V7',null,black,4)
  draw('M-24 -48L-54 1H-28ZM-8 -67L27 -67Q13 -39 31 -35H-6Q-17 -53 -8 -67M-19 -29H33Q22 -7 33 -1H-14Q-27 -12 -19 -29M39 -36L63 0H43Z',cream)
  draw('M8 -88L-23 -82L-5 -74L8 -78',red)
  draw('M-77 30q12 6 24 0q11 6 20 0q12 6 23 0q13 6 24 0q12 6 21 0q15 6 27 0M-37 40q11 5 26 0q13 5 25 0',null,green,3)
 },1.18,-.045)
 at(162,160,()=>{
  circle(0,0,78,'#efd192',black,2.5);circle(0,0,64,null,black,1.3)
  for(let i=0;i<32;i++)at(0,0,()=>draw([0,-75,0,-66],null,black,i%4?1.8:4),1,i*TAU/32)
  for(const n of [16,8,4])for(let i=0;i<n;i++)at(0,0,()=>{
   const r=n===16?38:n===8?60:88
   draw([0,0,-13,-10,0,-r,13,-10],cream,black,2)
   draw([0,0,0,-r,13,-10],n===4?red:black,black,1)
  },1,i*TAU/n)
  circle(0,0,12,cream);circle(0,0,7,red)
  for(const [t,x,y] of [['N',0,-108],['S',0,108],['W',-108,0],['O',108,0]])text(t,x,y,27,black,null,'cinzel')
 })
 // Worn canvas and a break in the ink at the two original folds.
 for(let i=0;i<92;i++)wash(random()*W,random()*H,random()*39+7,'#51220428')
 for(const x of [W/3,2*W/3]){
  const g=c.createLinearGradient(x-17,0,x+18,0);g.addColorStop(0,'#49312200');g.addColorStop(.43,'#71452030');g.addColorStop(.59,'#ffefcc52');g.addColorStop(1,'#eee8c800')
  c.fillStyle=g;c.fillRect(x-18,0,37,H)
 }
 const pixels=c.getImageData(0,0,paper.width,paper.height),data=pixels.data
 for(let y=0;y<paper.height;y++)for(let x=0;x<paper.width;x++){
  const i=4*(y*paper.width+x),ed=min(x,y,paper.width-x,paper.height-y)
  const n=(random()-.5)*23-101*Math.exp(-ed/34)
  data[i]+=n*.91;data[i+1]+=n;data[i+2]+=n
 }
 c.putImageData(pixels,0,0)
 return paper
}
function landmark(ctx,i,x,y,captured){
 const {at,draw,circle}=brushes(ctx)
 at(x,y,()=>{
  const roof=i===8&&captured?green:red
  function tower(dx,dy,s=1){
   at(dx,dy,()=>{
    draw([-11,-23,10,-23,10,5,-11,5],'#f4d197')
    draw([4,-18,9,-18,9,4,4,4],'#bf8e53',null)
    draw([-14,-20,0,-38,14,-20],roof)
    draw([-1,-14,-1,-8],null,black,4)
   },s)
  }
  if(i===8){
   draw([-36,-15,-36,-23,-27,-23,-27,-17,-18,-17,-18,-23,15,-23,15,-17,24,-17,24,-23,34,-23,34,8,-36,8],'#dda661',black,3)
   tower(0,-18,1.09);tower(-33,4,.9);tower(32,4,.9)
   draw('M-8 9V-3A8 8 0 0 1 8 -3V9',black)
   draw('M0 -55V-73L31 -67L0 -61',roof)
  }else if(i===4){
   tower(-16,1,1.19);tower(18,1,1.19)
   draw('M-17 6V-14L1 -28L18 -13V6','#ffe2a1')
   circle(1,-12,4,roof);draw([0,6,0,0],null,black,6)
  }else if(i===0){
   circle(0,-8,27,green,cream,3)
   circle(0,-22,4,null,cream,3)
   draw('M0 -17V9M-10 -12H10M-16 -5Q0 22 16 -5M-17 2L-17 -5L-9 -4M17 2L17 -5L9 -4',null,cream,4)
  }else if(i===5||i===7){
   draw('M-21 -23L0 -39L21 -23Z',cream)
   for(const a of [-15,-5,5,15])draw([a-3,-22,a+3,-22,a+3,1,a-3,1],cream)
   draw([-22,2,22,2],null,black,5)
  }else if(i===6){
   draw('M-26 4L-8 -32L0 -15L8 -26L25 4Z','#986748')
   draw('M-8 3V-6Q-1 -17 7 -6V3Z',black)
   draw('M-12 3V-8L-10 -14H9L12 -8V3',null,cream,2.6)
  }else{
   tower(5,-3);tower(-15,3,.78)
   draw([4,3,4,-8,19,-18,26,-9,26,3],cream)
   draw([0,-7,19,-22,29,-7,21,-10],roof)
  }
 })
}

const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const icon=s=>'<svg aria-hidden="true"><use href="#'+s+'"/></svg>'
const number=i=>String(i+1).padStart(2,'0')
export function paintKronhafen(ctx,X,Y,districts,captured,zoom){
 plate??=survey(districts)
 const x=X(3300),y=Y(0),scale=(X(4900)-x)/R
 const {draw,circle,text}=brushes(ctx)
 const edge=R*scale
 ctx.save()
 circle(x,y,edge+7,'#67ac9473','#895730',2)
 ctx.beginPath();ctx.arc(x,y,edge+4,0,TAU);ctx.clip()
 ctx.drawImage(plate,x-CX*scale,y-CY*scale,W*scale,H*scale)
 ctx.restore()
 for(const d of districts){
  let dx=X(d.x),dy=Y(d.z)
  if(dx<12||dx>1320||dy<18||dy>1060)continue
  ctx.save();ctx.translate(dx,dy)
  const k=zoom===1?.6:.84
  ctx.scale(k,k);landmark(ctx,d.i,0,0,captured)
  ctx.restore()
  if(zoom>1||[8,0,3].includes(d.i))text(d.name,dx,dy+32,zoom===1?20:26,d.i===8&&!captured?red:black,'#ffe9b7')
 }
 text('KRONHAFEN',x,y-6,zoom===1?32:44,'#532623','#ffe8a6','cinzel')
}
export function mainChart({S,crew,districts,jobs,active,select,travel,mark,panel,back}){
 const canGo=i=>S.realm.visited.includes(i)&&(i!==8||S.realm.captured)
 const distance=p=>Math.round(hypot(p.x-S.x,p.z-S.z))+' m'
 const done=jobs.filter(j=>j.done).length
 const available=i=>!jobs[i].done&&!jobs[i].locked
 const open=jobs.map((j,i)=>i).filter(available)
 let tab=0,filter=0,current=active>=0&&jobs[active]?active:open[0]??0
 let district=districts.reduce((best,p,i)=>hypot(p.x-S.x,p.z-S.z)<hypot(districts[best].x-S.x,districts[best].z-S.z)?i:best,0)
 let zoom=1,cx=CX,cy=CY,drag=null,items=[]
 panel('Kronhafen',`
  <button class="khBack">${icon('sailing')}Zur Seekarte</button>
  <div class="khLayout">
   <div class="khLeft">
    <div class="khFrame">
     <canvas width="${W}" height="${H}" role="img" aria-label="Karte von Kronhafen. Klicke auf eine freie Stelle, um einen Wegpunkt zu setzen."></canvas>
     <div class="khTooltip" hidden></div>
     <div class="khScale"><button title="Verkleinern" aria-label="Verkleinern">−</button><button title="Ganze Insel" aria-label="Ganze Insel">1×</button><button title="Vergrößern" aria-label="Vergrößern">+</button></div>
     <button class="khCenter" title="Mein Standort" aria-label="Mein Standort">${icon('comp')}</button>
    </div>
    <div class="khLegend"><span><i></i>Du</span>${crew?.remote?'<span class="khMate"><i></i>Crew</span>':''}<span class="khJob"><i></i>Auftrag</span><span class="khGold"><i></i>Auswahl</span><span>Klick setzt Wegpunkt</span></div>
   </div>
   <div class="khRail">
    <div class="khTabs"><button>${icon('book')}Aufträge <small>${done}/${jobs.length}</small></button><button>${icon('wheel')}Schnellreise</button></div>
    <div class="khFilter"><button>Alle</button><button>Verfügbar</button><button>Erledigt</button></div>
    <div class="khRows"></div>
    <div class="khDetails" aria-live="polite"></div>
    <button class="khGo goldBtn"></button>
   </div>
  </div>`,'mainchart','wide mainchart')
 const root=document.querySelector('.panel.mainchart')
 const $=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)]
 const canvas=$('canvas'),ctx=canvas.getContext('2d'),{text,circle,draw,at}=brushes(ctx)
 const rows=$('.khRows'),go=$('.khGo'),details=$('.khDetails'),tip=$('.khTooltip')
 const view=p=>{const {x,y}=pixel(p);return {x:CX+(x-cx)*zoom,y:CY+(y-cy)*zoom}}
 const shown=i=>!filter||filter===1&&available(i)||filter===2&&jobs[i].done
 const focus=()=>tab?districts[district]:jobs[current]
 const onscreen=(x,y,n=0)=>x>=n&&x<=W-n&&y>=n&&y<=H-n
 const bound=()=>{
  cx=clamp(cx,CX/zoom,W-CX/zoom)
  cy=clamp(cy,CY/zoom,H-CY/zoom)
 }
 function render(){
  const target=focus(),taken=[]
  items=[]
  ctx.drawImage(plate,(cx-CX/zoom)*1.5,(cy-CY/zoom)*1.5,plate.width/zoom,plate.height/zoom,0,0,W,H)
  if(target){
   const a=view(S),b=view(target),route=[a.x,a.y,b.x,b.y]
   ctx.setLineDash([12,10]);draw(route,null,'#fff0c1',7);draw(route,null,red,4);ctx.setLineDash([])
  }
  function user(p,paint,arrow){
   const {x,y}=view(p)
   if(!onscreen(x,y,0))return
   circle(x,y,23,'#fff5d5',black,3);circle(x,y,19,paint,black)
   at(x,y,()=>draw([0,-13,-10,11,0,6,10,11],'white',null),1,arrow||0)
  }
  const friend=crew?.remote
  for(const p of [S,friend,S.mark]){
   if(!p)continue
   const {x,y}=view(p);taken.push({x,y,w:25,h:25})
  }
  // Draw towns first, then route the pins around all occupied labels.
  districts.forEach((p,i)=>{
   const {x,y}=view(p)
   if(!onscreen(x,y,-65))return
   if(tab&&district===i)circle(x,y-14,57,'#ffec8b8c','#9e4b22',5)
   landmark(ctx,i,x,y,S.realm.captured)
   const size=i===8?39:35
   const name=String(p.name)
   ctx.font='700 '+size+'px alegreya, Georgia, serif'
   const w=Math.min(153,ctx.measureText(name).width*.5+5)
   const lx=clamp(x,w+4,W-w-4),ly=y>H-65?y-68:y+32
   ctx.save();ctx.translate(lx,ly);ctx.scale(min(1,296/ctx.measureText(name).width),1)
   text(name,0,0,size,i===8&&!S.realm.captured?red:black,'#ffe9b7');ctx.restore()
   const box={x:lx,y:ly,w,h:20},art={x,y:y-14,w:46,h:i===8?54:25}
   taken.push(box,art);items.push({...box,tab:1,i,name},{...art,tab:1,i,name})
  })
  const pins=[]
  const order=jobs.map((_,i)=>i).filter(i=>tab===0?shown(i):false)
  order.sort((i,j)=>(i===current?-1:j===current?1:0))
  for(const i of order){
   const j=jobs[i],p=view(j)
   if(!onscreen(p.x,p.y,-5))continue
   let x=p.x,y=p.y
   for(let n=0;n<122;n++){
    const r=16*Math.sqrt(n),a=n*2.399
    x=p.x+r*cos(a);y=p.y+r*sin(a)
    if(onscreen(x,y,27)&&!taken.some(b=>abs(b.x-x)<b.w+24&&abs(b.y-y)<b.h+24))break
   }
   const pin={x,y,w:23,h:23,tab:0,i,name:j.name}
   pins.push(pin);taken.push(pin);items.push(pin)
   if(hypot(x-p.x,y-p.y)>7){
    draw([p.x,p.y,x,y],null,'#622a20a1',2)
    circle(p.x,p.y,5,red,cream,1.3)
   }
  }
  for(const {x,y,i} of pins.reverse()){
   const j=jobs[i],selected=i===current,ink=selected?'#ffd66c':j.done?green:j.locked?'#584d49':red
   if(selected||i===active)circle(x,y,27,'#fecd50',black,3)
   circle(x,y,22,ink,black,3);circle(x,y,19,null,cream,1.6)
   text(j.done?'✓':i+1,x,y+1,31,selected?black:'#fff3ce',null,'alegreya-sans')
  }
  if(S.mark){
   const {x,y}=view(S.mark)
   draw([x,y-25,x+16,y,x,y+25,x-16,y],'#fffae5',red,5)
  }
  if(friend)user(friend,'#7944bb',friend.face)
  user(S,'#017e87',S.angle)
  const meters=zoom<=1.5?500:zoom<=3?250:100
  const len=meters*K*zoom
  at(92,H-88,()=>{
   draw([0,-10,0,0,len,0,len,-10],null,cream,9)
   draw([0,-10,0,0,len,0,len,-10],null,black,4)
   text(meters+' m',len/2,-28,31)
  })
  $('button.khCenter').disabled=!Number.isFinite(S.x)
  $('.khScale button:nth-child(2)').textContent=String(+zoom.toFixed(1)).replace('.',',')+'×'
  $('.khScale button:first-child').disabled=zoom<=1
  $('.khScale button:last-child').disabled=zoom>=5
 }

 function refresh(scroll=false,center=false){
  const info=focus(),y=rows.scrollTop
  all('.khTabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===tab)))
  all('.khFilter button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===filter)))
  $('.khFilter').hidden=!!tab
  const lines=tab?districts:jobs
  rows.innerHTML=lines.map((p,i)=>{
   if(!tab&&!shown(i))return ''
   const status=tab?(canGo(i)?'Offen':i===8?'Feindlich':'Unentdeckt'):
    p.done?'Erledigt':p.locked?'Gesperrt':active===i?'Aktiv':distance(p)
   const sig=tab?icon(i===8?'skull':i===0?'anchor':'comp'):p.done?'✓':number(i)
   const state=tab?!canGo(i):p.locked
   return '<button data-entry="'+i+'" aria-pressed="'+(i===(tab?district:current))+'" class="'+(state?'khLocked':'')+'"><i>'+sig+'</i><span>'+escape(p.name)+'</span><small>'+status+'</small></button>'
  }).join('')||'<p class="khEmpty">'+(filter===2?'Noch kein Auftrag abgeschlossen.':'Keine offenen Aufträge.')+'</p>'
  rows.scrollTop=y
  if(!info){
   details.innerHTML='';go.hidden=true
  }else if(tab){
   const unlocked=canGo(district)
   details.innerHTML='<h3>'+escape(info.name)+'</h3><p>'+distance(info)+' · '+(unlocked?'Schnellreise freigeschaltet.':district===8?'Erobere die Zitadelle, um die Schnellreise freizuschalten.':'Besuche dieses Viertel, um die Schnellreise freizuschalten.')+'</p>'
   go.disabled=false;go.hidden=false;go.textContent=unlocked?'Hierhin reisen':'Wegpunkt setzen'
  }else{
   const prize=typeof info.prize==='number'?info.prize+' Gold':info.prize
   details.innerHTML='<div class="khStory"><h3>'+escape(info.name)+'</h3>'+
    (info.description?'<p>'+escape(info.description)+'</p>':'')+
    (info.task&&!info.done?'<b>'+escape(info.task)+'</b>':'')+'</div>'+
    '<small>'+(info.done?'Abgeschlossen':info.locked?'Gesperrt':prize?'Belohnung':'Entfernung')+' <strong>'+escape(prize||distance(info))+'</strong></small>'
   details.scrollTop=0;go.hidden=false;go.disabled=!!(info.done||info.locked)
   go.textContent=info.done?'Erledigt':info.locked?'Noch gesperrt':current===active?'Auftrag verfolgen':'Auftrag wählen'
  }
  const selected=rows.querySelector('[aria-pressed=true]')
  if(selected){
   const pane=rows.getBoundingClientRect(),entry=selected.getBoundingClientRect()
   if(entry.bottom>pane.bottom)rows.scrollTop+=Math.ceil(entry.bottom-pane.bottom)
   else if(entry.top<pane.top)rows.scrollTop+=Math.floor(entry.top-pane.top)
  }else if(scroll)rows.scrollTop=0
  if(center&&info&&zoom>1){const p=pixel(info);cx=p.x;cy=p.y;bound()}
  render()
 }
 function choose(t,i,scroll,center){
  tab=t
  if(tab)district=i
  else current=i
  refresh(scroll,center)
 }
 all('.khTabs button').forEach((el,i)=>el.onclick=()=>choose(i,i?district:current,true,true))
 all('.khFilter button').forEach((el,i)=>el.onclick=()=>{
  filter=i
  if(current<0||!shown(current))current=jobs.findIndex((_,j)=>shown(j))
  choose(0,current,true,true)
 })
 rows.onclick=e=>{
  const button=e.target.closest('button[data-entry]')
  if(button)choose(tab,Number(button.dataset.entry),false,true)
 }
 go.onclick=()=>{
  const p=focus()
  if(!p)return
  if(tab)return canGo(district)?travel(district):mark({x:p.x,z:p.z})
  if(available(current))select(current)
 }
 $('.khBack').onclick=back
 $('.khCenter').onclick=()=>{
  const p=pixel(S);cx=p.x;cy=p.y;zoom=max(zoom,2.1);bound();render()
 }
 function scale(n,x=CX,y=CY){
  n=clamp(n,1,5)
  cx+=(x-CX)*(1/zoom-1/n);cy+=(y-CY)*(1/zoom-1/n)
  zoom=n;bound();tip.hidden=true;render()
 }
 const [less,reset,more]=all('.khScale button')
 less.onclick=()=>scale(zoom/1.5)
 reset.onclick=()=>scale(1)
 more.onclick=()=>scale(zoom*1.5)
 function pointer(e){
  const rect=canvas.getBoundingClientRect()
  return {x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height}
 }
 function hit({x,y}){
  for(let i=items.length-1;i>=0;i--){
   const b=items[i]
   if(abs(x-b.x)<b.w&&abs(y-b.y)<b.h)return b
  }
 }
 canvas.onwheel=e=>{e.preventDefault();const p=pointer(e);scale(zoom*(e.deltaY>0?.8:1.25),p.x,p.y)}
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  tip.hidden=true
  drag={...pointer(e),cx,cy,moved:false}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  const p=pointer(e)
  if(drag){
   if(hypot(p.x-drag.x,p.y-drag.y)<9&&!drag.moved)return
   drag.moved=true;canvas.style.cursor='grabbing'
   cx=drag.cx+(drag.x-p.x)/zoom;cy=drag.cy+(drag.y-p.y)/zoom;bound();render();return
  }
  const b=hit(p)
  canvas.style.cursor=b?'pointer':'crosshair'
  tip.hidden=!b
  if(b){
   tip.textContent=b.name
   tip.style.left=clamp(p.x/W*100,24,76)+'%'
   tip.style.top=(p.y<130?p.y+158:p.y-60)/H*100+'%'
  }
 }
 canvas.onpointerleave=()=>tip.hidden=true
 canvas.onpointercancel=()=>{drag=null}
 canvas.onpointerup=e=>{
  const click=drag&&!drag.moved
  drag=null;tip.hidden=true;canvas.style.cursor='crosshair'
  if(!click)return
  const p=pointer(e),b=hit(p)
  if(b)return choose(b.tab,b.i,true,false)
  const x=(cx-CX+(p.x-CX)/zoom)/K,z=(cy-CY+(p.y-CY)/zoom)/K
  if(hypot(x,z)<1600)mark({x:3300+Math.round(x),z:Math.round(z)})
 }
 plate??=survey(districts)
 refresh(true)
}

