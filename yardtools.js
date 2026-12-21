// All input is measured in drawing coordinates, including when a touch
// moves off the canvas or the workshop is resized in the middle of a job.
export function workTool(canvas,id,{finish,hint,sound,paint:enamel='#10746b',sail:linen='#fae2ad'}){
 const W=735,H=300,ink='#2e1820',gold='#ffd46c',cream='#fff0c1',deep='#092632',sea='#55e8d0'
 const {max,min,sin,cos,hypot,PI,abs}=Math
 const clamp=(n,m=0,M=1)=>max(m,min(M,n))
 const action=id==='keel'||id==='mast'?'saw':id==='frames'||id==='plank2'?'hit':
  id==='sail'||id==='rig'?'thread':id==='bow'||id==='rudder'?'fit':id==='paint'?'paint':'seal'
 const messages={
  saw:'Zieh die Säge am Griff im Wechsel nach rechts und links.',
  hit:'Tippe im goldenen Bereich, um die Nägel einzuschlagen.',
  fit:'Zieh die Messingteile in ihre passenden Aussparungen.',
  thread:id==='sail'?'Verbinde die leuchtenden Ösen der Reihe nach.':'Führe das Tau der Reihe nach um die leuchtenden Zapfen.',
  seal:'Zieh das Werg über alle drei Fugen, bis sie dicht sind.',
  paint:'Streiche die Planken mit dem Pinsel bis in die Ecken.'
 }
 hint(messages[action])
 const scale=2,context=c=>{
  c.width=W*scale;c.height=H*scale
  const ctx=c.getContext('2d')
  ctx.scale(scale,scale);ctx.lineJoin=ctx.lineCap='round'
  return ctx
 }
 const ctx=context(canvas),plate=context(document.createElement('canvas'))
 let c=plate
 const original=canvas.getAttribute('style')
 canvas.style.touchAction='none';canvas.style.cursor='grab'
 const at=(x,y,r,fn)=>{c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
 const shape=(d,f,s,w=2)=>{
  if(f){c.fillStyle=f;c.fill(d)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(d)}
 }
 const path=(p,...args)=>shape(new Path2D(p),...args)
 const box=(x,y,w,h,r,...args)=>{const d=new Path2D();d.roundRect(x,y,w,h,r);shape(d,...args)}
 const dot=(x,y,r,...args)=>{const d=new Path2D();d.arc(x,y,r,0,PI*2);shape(d,...args)}
 const line=(x,y,u,v,s,w=2)=>{const p=new Path2D();p.moveTo(x,y);p.lineTo(u,v);shape(p,null,s,w)}
 const grad=(y,h,...colors)=>{
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 const brass=(y,h)=>grad(y,h,'#fff2ad','#e6a14e','#995026','#ffcb63')
 const iron=(y,h)=>grad(y,h,'#ffe9b7','#b2d8d6','#668498','#52617b','#b0d1d2')
 const text=(s,x,y,n,color=cream)=>{
  c.font='700 '+n+'px alegreya-sans, Georgia, serif';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=color;c.fillText(s,x,y)
 }
 const screw=(x,y,r=5)=>{
  dot(x,y+1,r+1,'#351d23');dot(x,y,r,brass(y-r,r*2))
  line(x-r*.5,y+r*.25,x+r*.5,y-r*.25,'#613a2a',1.8)
 }
 let seed=5
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function wood(x,y,w,h,kind=0){
  const colors=[['#d1934c','#b36a31','#8b4326'],['#704433','#4d2e25','#35212a'],['#258d8b','#15626c','#144355']][kind]
  box(x,y,w,h,4,grad(y,h,...colors),ink,2)
  line(x+5,y+2,x+w-5,y+2,'#ffecaf68',2)
  for(let i=0;i<h*.8;i++){
   const a=x+rand()*(w-20),b=y+4+rand()*(h-9),l=min(25+rand()*173,x+w-a-4)
   const d=new Path2D();d.moveTo(a,b);d.bezierCurveTo(a+l*.4,b-4,a+l*.7,b+5,a+l,b+rand()*3-1.5)
   shape(d,null,i%3?'#1f0b1c2d':'#fff4cd29',.4+rand()*1.5)
  }
  for(let i=0;i<w/300;i++)at(x+36+rand()*(w-72),y+h*(.33+.36*rand()),.025,()=>{
   path('M-29 1Q-9 -2 -5 -5Q2 -9 14 -1L28 1Q16 0 6 4Q-4 8 -11 2Z','#21122527','#2c15233a',1.3)
   path('M-7 0Q1 -6 7 0Q0 6 -7 0','#35172464')
  })
 }
 c.fillStyle=ink;c.fillRect(0,0,W,H)
 for(let i=0;i<6;i++) wood(-2,51*i-2,740,51,1)
 const wash=c.createRadialGradient(315,120,80,368,150,425)
 wash.addColorStop(0,'#eabb7030');wash.addColorStop(1,'#100d1cbb')
 box(0,0,W,H,0,wash)
 for(let i=0;i<85;i++){
  const x=rand()*W,y=rand()*H
  line(x,y,x+rand()*9,y+rand()*6-3,'#fec77a53',1+rand()*1.8)
 }
 for(const x of [0,W])for(const y of [0,H])at(x,y,0,()=>{
  c.scale(x?-1:1,y?-1:1)
  path('M0 0H43Q41 10 29 9Q22 26 9 29Q10 41 0 43Z',brass(0,42),ink)
  screw(11,11)
 })
 let now=0,active=false,timer,frame,closed=false,done=false,quality=100,progress=0,stage=0
 let px=125,py=150,particles=[],lastNoise=-2,draw=()=>{},press=()=>{},move=()=>{},release=()=>{}
 const pulse=()=>.5+.5*sin(now*5)
 function halo(x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff1a4c7');g.addColorStop(1,'#ffbc2300')
  dot(x,y,r,g)
  dot(x,y,r*.54+pulse()*3,null,gold,2)
 }
 function spark(x,y,color=gold,n=15){
  for(let i=0;i<n;i++)particles.push({x,y,vx:rand()*220-110,vy:-40-rand()*175,color,born:now,length:2+rand()*7})
 }
 function rub(x,y,color){
  if(now-lastNoise>.17){sound('scrape');lastNoise=now;spark(x,y,color,4)}
 }
 function end(){
  if(done||closed)return
  progress=1;done=true;sound('good')
  canvas.style.cursor='default'
  timer=setTimeout(()=>{if(!closed)finish(Math.round(clamp(quality,55,100)))},420)
 }
 function arrow(x,y,r=0){
  at(x,y,r,()=>path('M-22 -5H2V-13L20 0L2 13V5H-22Z',gold,ink,2.4))
 }
 function haft(){
  box(-10,-13,20,110,7,grad(0,90,'#ebbc6a','#92492d','#573124'),ink,3)
  line(-4,8,-4,82,'#ffe3a077',3)
  for(let i=0;i<6;i++)line(-8,53+6*i,8,48+6*i,'#361923',4)
  box(-12,89,24,10,3,brass(89,10),ink)
 }
 if(action==='saw'){
  at(655,-30,PI*.5,()=>wood(0,0,360,122))
  for(let i=0;i<17;i++)line(539,15+i*16,i%4?548:555,15+i*16,cream,1.3)
  for(const y of [39,247]){
   box(520,y-12,148,24,4,iron(y-12,24),ink,3)
   for(const x of [537,650])screw(x,y,7)
  }
  let grip=175
  draw=()=>{
   const right=stage%2===0
   box(172,77,391,8,4,deep,ink)
   for(const x of [175,560])dot(x,81,8,x===(right?560:175)?gold:deep,cream)
   dot(grip,81,8,sea,ink)
   if(!done)arrow(370+sin(now*4)*6,54,right?0:PI)
   line(531,190,535+122*progress,190,ink,8)
   at(grip,150,-.007,()=>{
    let d='M20 -25L540 7V39'
    for(let i=540;i>=28;i-=10)d+='l-3 7l-7 -7'
    path(d+'Z',iron(-25,68),ink,2.3)
    line(61,-16,500,11,cream,2)
    path('M-35 -49Q-57 -50 -62 -38L-52 36Q-47 61 -18 50L56 35V-22L19 -29L6 -46Z',grad(-50,100,'#e29a50','#913d25','#4c2424'),ink,4)
    path('M-39 -28L-4 -21L-10 26L-30 29Z','#301b20','#ffce7e',3)
    for(const x of [13,37])screw(x,4,8)
    if(!active&&!done)halo(-31,0,47)
   })
   if(!done)text(stage+' / 5',349,235,24)
  }
  move=(x,y,ox,oy)=>{
   const was=grip
   grip=clamp(grip+x-ox,175,560)
   if(abs(was-grip)<.2)return
   rub(551+progress*76,190,'#e9b46b')
   if(abs(y-150)>70)quality-=abs(was-grip)*.02
   const f=(stage%2?560-grip:grip-175)/385
   progress=max(progress,(stage+f)/5)
   if(f>.87){stage++;sound('hit');spark(566,187);if(stage>=5)end()}
  }
 }
 if(action==='hit'){
  wood(49,92,637,107)
  const xs=[137,291,444,598]
  const pos=()=>367+271*sin(now*2.35-PI*.5)
  const zone=()=>[392,219,535,326][min(stage,3)]
  let last=-2,score='',lastX=0
  draw=()=>{
   for(const [i,x] of xs.entries()){
    dot(x,159,18,'#381e23a9')
    if(i===stage)halo(x,142,58)
    if(i>=stage) box(x-6,106,12,53,3,iron(106,53),ink)
    const y=i<stage?157:106
    box(x-16,y-7,32,14,4,iron(y-7,14),ink)
    line(x-11,y-4,x+11,y-4,cream,2)
   }
   box(81,221,572,26,13,deep,'#dfad64',2)
   for(let x=112;x<634;x+=17)line(x,227,x,241,'#465661')
   box(zone()-52,223,104,22,6,'#dd8e30')
   box(zone()-25,223,50,22,5,gold)
   const mark=now-last<.23?lastX:pos()
   line(mark,214,mark,254,ink,10);line(mark,214,mark,254,cream,5)
   const swing=clamp((now-last)/.33),k=sin(swing*PI)
   const tx=xs[clamp(stage-(swing<1?1:0),0,3)]
   at(tx,56+73*k+sin(now*4)*3,-1.23-k*.34,()=>{
    haft()
    path('M-33 -21H12L45 -8L45 4L13 12H-33Z',iron(-21,32),ink,3)
    box(-44,-24,14,40,4,iron(-24,40),ink)
    screw(-4,-4,8)
   })
   if(now-last<.68)text(score,367,28,21,gold)
  }
  press=()=>{
   if(now-last<.3)return
   last=now;lastX=pos()
   const d=abs(lastX-zone())
   score=d<26?'Volltreffer!':d<53?'Sauber':'Etwas schief'
   quality-=d<26?0:d<53?3:10
   spark(xs[stage],157,d<53?gold:'#d39254');sound('hit')
   progress=++stage/4;if(stage===4)end()
  }
 }
 if(action==='fit'){
  const xs=[175,368,561],locked=[false,false,false]
  wood(62,34,611,122)
  const paths=['M-49 -12L-33 -27L-8 -18L-8 -31H8V-18L33 -27L49 -12V12L33 27L8 18V31H-8V18L-33 27L-49 12Z',
   'M0 -39L35 -7L23 22L0 39L-23 22L-35 -7Z','M-42 -27L-9 -18L0 -33L9 -18L42 -27L28 0L42 27L9 18L0 33L-9 18L-42 27L-28 0Z']
  let held=-1
  function part(i,x,y){
   at(x,y,0,()=>{
    path(paths[i],brass(-31,62),ink,3)
    path(paths[i],null,'#ffeeb84f',1)
    for(const s of [-1,1])screw(s*(i===1?21:30),0)
    if(i===0)box(-8,-34,16,68,4,brass(-34,68),ink)
    else {dot(0,0,13,deep,ink);dot(0,0,8,i===1?sea:gold);dot(-3,-3,3,cream)}
   })
  }
  draw=()=>{
   xs.forEach((x,i)=>{
    box(x-69,179,138,88,14,'#140f19aa','#ce9853',1)
    at(x,95,0,()=>path(paths[i],'#361e1c',held===i?sea:gold,held===i?4:2))
    if(held!==i)part(i,x,locked[i]?95:225)
    if(!locked[i]&&held===-1)arrow(x,165+sin(now*4)*3,-PI*.5)
   })
   if(held>=0){halo(xs[held],95,66);part(held,px,py)}
  }
  press=(x,y)=>{
   held=xs.findIndex((a,i)=>!locked[i]&&hypot(a-x,225-y)<80)
   if(held!==-1)sound('tap')
  }
  release=()=>{
   if(held<0)return
   const d=hypot(xs[held]-px,95-py)
   if(d<62){
    quality-=max(0,d-23)*.2
    locked[held]=true;progress=++stage/3
    spark(xs[held],95);sound('hit')
    if(stage===3)end()
   }else{sound('miss');quality-=3}
   held=-1
  }
 }
 if(action==='thread'){
  const sail=id==='sail'
  if(sail){
   for(const y of [42,166]){
    box(52,y,631,92,4,linen,ink,3)
    box(52,y,631,92,4,grad(y,94,'#ffffe052','#783b100d','#64230965'))
    for(let i=0;i<630;i+=3)line(i+52,y+2,i+52,y+90,i%2?'#603b2820':'#fffbd432',1)
    for(let i=0;i<92;i+=3)line(54,y+i,679,y+i,'#69401b25',.8)
    c.setLineDash([6,5]);box(58,y+6,619,80,3,null,'#773c28',1.8);c.setLineDash([])
   }
  }else{
   for(let i=0;i<2;i++){
    const y=72+i*86
    wood(44,y,649,70)
    screw(59,y+35);screw(677,y+35)
   }
  }
  const holes=Array.from({length:8},(_,i)=>[100+i*76,i%2?193:107])
  holes.forEach(([x,y],i)=>{
   if(i){c.setLineDash([6,8]);line(...holes[i-1],x,y,'#43292baf',3);c.setLineDash([])}
   dot(x,y,17,brass(y-17,34),ink)
   dot(x,y,11,deep,ink)
   if(!sail)screw(x,y,9)
  })
  const cord=(x,y,u,v)=>{
   line(x,y,u,v,ink,sail?8:15);line(x,y,u,v,sail?'#b33129':'#c47b39',sail?5:12)
   c.setLineDash([2,5]);line(x,y,u,v,sail?'#ff8b57':cream,sail?3:8);c.setLineDash([])
  }
  draw=()=>{
   for(let i=1;i<stage;i++)cord(...holes[i-1],...holes[i])
   if(done)return
   if(stage&&active)cord(...holes[stage-1],px,py)
   const [x,y]=holes[stage]
   halo(x,y,52);dot(x,y,17,deep,gold,3);text(stage+1,x,y+1,22,gold)
   if(active){
    if(sail)at(px,py,-.57,()=>{
     path('M0 0L83 -4Q95 0 83 4Z',iron(-4,8),ink,1)
     line(77,0,85,0,ink)
    })
    else dot(px,py,8,brass(py-8,16),ink)
   }else arrow(x,y+(stage%2?44:-44)+sin(now*4)*4,stage%2?-PI*.5:PI*.5)
  }
  move=(x,y)=>{
   const [u,v]=holes[stage],d=hypot(u-x,v-y)
   if(d<34){
    sound('tap');spark(u,v,gold,7)
    progress=++stage/8
    if(stage===8)end()
   }
  }
  press=(x,y)=>{
   const before=stage
   move(x,y)
   if(before===stage){quality-=3;sound('miss')}
   else quality-=max(0,hypot(x-holes[before][0],y-holes[before][1])-15)*.15
  }
 }
 if(action==='seal'||action==='paint'){
  const paint=action==='paint'
  const rows=paint?10:3,cols=paint?28:56
  const field=new Uint8Array(rows*cols)
  const paintLayer=context(document.createElement('canvas'))
  const left=95,right=640,top=55,bottom=245
  for(let i=0;i<4;i++){
   const y=paint?top+i*47.5:18+i*66
   wood(paint?left:63,y,paint?545:609,paint?47.5:66)
   for(const x of [paint?109:77,paint?626:658])screw(x,y+(paint?24:33),6)
  }
  if(!paint)for(const y of [84,150,216]){
   line(left,y,right,y,ink,14)
   c.setLineDash([7,10]);line(left,y,right,y,cream,2);c.setLineDash([])
  }
  function brush(x,y){
   at(x,y,-.55,()=>{
    box(-9,21,18,85,9,grad(21,85,'#693220','#b96b33','#793519'),ink)
    dot(0,95,4,deep,gold,1)
    box(-32,-13,64,52,5,grad(-13,50,enamel,enamel,'#75442e','#d1aa79'),ink)
    for(let j=0;j<20;j++){
     const a=-29+j*3
     line(a,-13+sin(j*3)*3,a,24,j%2?'#ffedab66':'#34202c77',1.6)
    }
    box(-33,23,66,21,3,iron(23,21),ink);screw(-20,34,4);screw(20,34,4)
   })
  }
  function chisel(x,y){
   at(x,y,-.59,()=>{
    haft()
    path('M-16 -5L-28 -49L28 -49L16 -5Z',iron(-49,44),ink,2)
    line(-25,-45,25,-45,cream)
   })
  }
  const X=j=>left+(j+.5)*(right-left)/cols
  const Y=i=>paint?top+(i+.5)*(bottom-top)/rows:84+i*66
  draw=()=>{
   if(paint){
    c.save();c.beginPath();c.rect(left,top,545,190);c.clip()
    c.drawImage(paintLayer.canvas,0,0,W,H)
    for(let i=1;i<4;i++)line(left,top+i*47.5,right,top+i*47.5,'#341d26aa',2.4)
    for(const x of [109,626])for(let i=0;i<4;i++)screw(x,79+i*47.5)
    c.restore()
    box(left,top,545,190,2,null,gold,1.3)
    if(!stage&&!active)arrow(176+sin(now*3)*8,150)
   }
   let first=-1
   for(let i=0;i<rows;i++){
    let remaining=0
    for(let j=0;j<cols;j++){
     const ix=i*cols+j,x=X(j),y=Y(i)
     if(field[ix]){
      if(!paint){
       line(x-5,y,x+5,y,'#ca904c',10)
       line(x-3,y-3,x+1,y+3,'#f8dc91',3)
      }
     }else{
      if(!remaining++)first=ix
      if(progress>.65)dot(x,y,2.4+pulse(),gold,ink,1.2)
     }
    }
    if(!paint){
     if(remaining&&(!active||progress>.75))halo(X(first%cols),Y(i),31)
     if(!remaining)dot(657,Y(i),6,sea,ink)
    }
   }
   if(!done){
    if(paint)brush(px,py)
    else chisel(px-26,py+40)
   }
  }
  move=(x,y,ox,oy)=>{
   x=clamp(x,30,705);y=clamp(y,0,300)
   if(paint){
    const q=c;c=paintLayer
    line(ox,oy,x,y,enamel+'ec',64)
    const a=Math.atan2(y-oy,x-ox)
    for(let i=-28;i<=28;i+=4){
     const u=sin(a)*i,v=cos(a)*i
     line(ox-u,oy+v,x-u,y+v,i%3?'#20152033':'#ffefd941',2)
    }
    c=q
   }
   const n=stage
   for(let i=0;i<rows;i++){
    const dy=Y(i)-y
    if(abs(dy)>(paint?31:24))continue
    for(let j=0;j<cols;j++){
     const k=i*cols+j
     if(field[k])continue
     const dx=X(j)-x
     if(paint?dx*dx+dy*dy<31*31:abs(dx)<22){
      field[k]=1;stage++
      if(!paint&&abs(dy)>11)quality-=.14
     }
    }
   }
   if(stage!==n)rub(x,y,paint?enamel:gold)
   else if(paint&&(x<65||x>670||y<20||y>280))quality-=.15
   progress=stage/field.length
   if(progress>=(paint?.955:.985))end()
  }
  press=(x,y)=>move(x,y,x,y)
  px=paint?111:107;py=paint?112:84
 }
 c=ctx
 function render(ms){
  if(closed)return
  now=ms*.001
  c.drawImage(plate.canvas,0,0,W,H)
  draw()
  for(let i=particles.length-1;i>=0;i--){
   const p=particles[i],age=now-p.born
   if(age>.42){particles.splice(i,1);continue}
   c.globalAlpha=clamp(1-age*2.35)
   at(p.x+p.vx*age,p.y+p.vy*age+367*age*age,p.vx*age*.13,()=>box(-2,-2,p.length,3,1,p.color))
  }
  c.globalAlpha=1
  box(122,277,491,10,5,deep,'#efc581',1.5)
  if(progress)box(124,279,max(progress*487,6),6,3,done?gold:sea)
  text(Math.round(progress*100)+' %',655,282,18)
  frame=requestAnimationFrame(render)
 }
 function coords(e){
  const r=canvas.getBoundingClientRect()
  return [clamp((e.clientX-r.left)*W/r.width,0,W),clamp((e.clientY-r.top)*H/r.height,0,H)]
 }
 function down(e){
  if(active!==false||e.button!==0||closed||done)return
  e.preventDefault();e.stopPropagation()
  canvas.setPointerCapture(e.pointerId);active=e.pointerId
  canvas.style.cursor='grabbing'
  ;[px,py]=coords(e)
  press(px,py)
 }
 function drag(e){
  if(active!==e.pointerId||done||closed)return
  const [x,y]=coords(e),ox=px,oy=py
  const n=Math.max(1,Math.ceil(hypot(x-ox,y-oy)/7))
  // Subdivide long pointer jumps so a fast swipe cannot skip a seam or eye.
  for(let i=1;i<=n&&!done;i++){
   const u=px,v=py
   px=ox+(x-ox)*i/n;py=oy+(y-oy)*i/n
   move(px,py,u,v)
  }
 }
 function up(e){
  if(active!==e.pointerId)return
  if(e.type==='pointerup')drag(e)
  active=false
  if(!closed&&!done){canvas.style.cursor='grab';release()}
 }
 const callbacks={pointerdown:down,pointermove:drag,pointerup:up,pointercancel:up,lostpointercapture:up}
 for(const [name,fn] of Object.entries(callbacks))canvas.addEventListener(name,fn)
 render(performance.now())
 return ()=>{
  closed=true;clearTimeout(timer);cancelAnimationFrame(frame)
  for(const [name,fn] of Object.entries(callbacks))canvas.removeEventListener(name,fn)
  if(active!==false&&canvas.hasPointerCapture(active))canvas.releasePointerCapture(active)
  if(original===null)canvas.removeAttribute('style');else canvas.setAttribute('style',original)
 }
}
