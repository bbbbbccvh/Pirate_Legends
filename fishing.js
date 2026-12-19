// A self-contained, frame-driven fishing encounter. No game state is
// written here. The caller collects a single catch when exit is invoked.
const {sin,cos,min,max,PI,random}=Math, tau=2*PI
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const species=[
 // Name, silhouette, minimum cm, range, body, fins, markings, difficulty
 ['Korallenschnapper',0,22,32,'#fa6946','#b32648','#ffdb71',0],
 ['Azurmakrele',1,27,42,'#26c4d2','#16609e','#fbec87',0],
 ['Sonnenfalter',2,14,24,'#ffc035','#eb6028','#731b52',0],
 ['Jadebarsch',0,32,49,'#52d395','#06716f','#eaff97',1],
 ['Sturmspeer',1,65,84,'#4494e2','#392c88','#8cfcff',1],
 ['Mondflosse',2,18,31,'#c798fc','#5b39a9','#fff1b1',1],
 ['Goldener Marlin',1,89,80,'#ffd055','#b15027','#feffe1',2],
 ['Sternenrotfeuer',2,31,34,'#fb6179','#892667','#fff0ad',2]
]
function choose(state){
 const lucky=random(),night=state.clock<6||state.clock>=19
 let id=lucky<.106?(night?7:6):lucky<.39?(state.weather===2?4:night?5:3+(random()*2|0)):(random()*3|0)
 let spec=species[id],size=random(),tier=spec[7],cm=spec[2]+Math.round(size*spec[3])
 return {spec,tier,cm,reward:{name:spec[0]+' · '+cm+' cm',gold:17+14*tier+Math.round(size*17),fruit:size>.82?2:size>.5?1:0,pearls:tier===2?(size>.7?2:1):0,xp:13+tier*10+Math.round(size*5)}}
}
const paths=new Map()
function art(c){
 function shape(d,fill,stroke,width=1.6){
  if(typeof d==='string'){
   if(!paths.has(d))paths.set(d,new Path2D(d))
   d=paths.get(d)
  }
  if(fill){c.fillStyle=fill;c.fill(d)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(d)}
 }
 function circle(x,y,r,fill,stroke,width){
  let p=new Path2D();p.arc(x,y,r,0,tau);shape(p,fill,stroke,width)
 }
 function tint(x0,y0,x1,y1,list){
  const g=c.createLinearGradient(x0,y0,x1,y1)
  for(const [offset,color] of list)g.addColorStop(offset,color)
  return g
 }
 return {shape,circle,tint}
}
function water(night){
 const plate=document.createElement('canvas');plate.width=1440;plate.height=680
 const c=plate.getContext('2d');c.scale(2,2)
 const {shape,circle,tint}=art(c)
 c.fillStyle=tint(0,0,0,340,[[0,night?'#407ea8':'#3ad9ce'],[.19,night?'#145077':'#0d8397'],[.63,'#063d5a'],[1,'#021629']])
 c.fillRect(0,0,720,340)
 for(let i=0;i<34;i++){
  const x=(random()*.97+.03)*720,w=3+random()*54
  let ray=new Path2D();ray.moveTo(x,0);ray.lineTo(x+w,0);ray.lineTo(x+w-56,299);ray.lineTo(x-134,299);ray.closePath()
  shape(ray,tint(0,0,0,299,[[0,'rgba(226,255,237,'+random()*.157+')'],[1,'#87efff00']]))
 }
 for(let i=0;i<93;i++){
  const x=random()*720,y=random()*14
  c.fillStyle='#befff74b';c.fillRect(x,y,random()*82+3,1+random()*2)
 }
 for(let i=0;i<129;i++)circle(random()*720,random()*335,random()*1.3,'#ecffed39')
 const rock='M-14 324L10 233 62 208 97 215 107 247 140 255 170 277 213 312 246 319 279 349H-17Z'
 for(let i of [1,-1]){
  c.save();c.translate(i===1?0:720,0);c.scale(i,1)
  shape(rock,'#09435b')
  shape('M7 242L61 208 94 217 49 226 27 249Z M97 242L115 251 158 268 116 262 108 258Z','#115b68')
  for(let k=0;k<28;k++){
   c.save();c.translate(207*random(),332);c.rotate((random()-.5)*.81);c.scale(.54+random()*.61,.18+random()*1.06)
   shape('M-6 2C23-42-49-91 14-148C-20-86 49-36 4 4Z',k%2?'#0c6166':'#0b505a')
   c.restore()
  }
  c.save();c.translate(-8+i*14,71+i*14);shape(rock,'#031d30');c.restore()
  for(let j=0;j<4;j++){
   c.save();c.translate(19+56*j,342);c.rotate(.25*sin(i+j));c.scale(.7+random()*.56,.31+random()*.51)
   c.lineCap='round'
   const coral='M0 0L-4-48 -22-72 -20-101M-23-76L-37-82 -39-93M-4-48L11-69 11-95 28-115M11-95L3-107M10-76L31-81 35-96M-3-31L-28-43 -41-61'
   shape(coral,null,'#062236',12);shape(coral,null,j%2?'#914954':'#176e76',8)
   c.restore()
  }
  c.restore()
 }
 shape('M0 304L98 317 164 299 203 312 314 329 420 317 493 321 563 308 613 311 678 294 720 297V340H0Z','#062338')
 shape('M0 315L46 302 197 327 312 340 541 330 720 309V340H0Z','#031525')
 return plate
}
const dark='#10263d',pale='#fff3c9'
function fish(c,d,spec,t,hit){
 const [name,type,,,body,fin,spots,tier]=spec,{shape,circle,tint}=d
 const gild=tier===2?'#ffe678':dark
 c.save()
 c.lineJoin='round';c.lineCap='round'
 c.scale(type===1?1.1:1,type===2?1.22:type===0?.85:.65)
 c.save()
 c.translate(-63,0);c.rotate(.18*sin(t*7.9));c.scale(.84+.17*sin(t*9.3),1)
 shape(type===2?'M8-7Q-57-62-35 39Q-8 22 7 11Z':'M8-8Q-15-9-47-40Q-35-9-25-3Q-34 7-46 37Q-15 13 7 9Z',fin,gild,3)
 shape('M-2-2L-32-21 -22-5 -3 2 -31 17 -8 3Z',body)
 c.restore()
 shape(type===2?'M-42-14Q-93-78-59-61L21-29 34-6Z':'M-48-15L-41-34 -33-30 -26-44 -20-39 -12-52 2-38 17-44 35-18Z',fin,gild,2.7)
 shape('M-28 18Q-25 34-52 48Q26 48 41 13Z',fin,gild,2.7)
 const silhouette='M-73-7C-43-13-34-34 3-32Q40-31 60-7L65-1 59 6Q41 29 9 30C-25 34-40 12-73 7Z'
 shape(silhouette,tint(0,-32,0,32,[[0,fin],[.4,body],[.75,body],[.96,pale]]),gild,3)
 c.save();c.clip(paths.get(silhouette))
 shape('M-64 4Q-23 13 0 7Q48-3 64 6L68 35H-70Z','#fff2c177')
 if(type===2){
  shape('M-50-14L-28-37Q-12 8-39 33L-51 8Q-32-7-50-14ZM-17-40L-5-39Q16-2-8 35L-25 35Q-5-12-17-40ZM15-32L30-22Q21 8 40 22L20 30Q11-4 15-32Z',spots)
 }else if(type===0){
  for(let i=0;i<11;i++)circle(-37+(i*17)%51,-4-17*absSin(i*3.79),1.81+i%3*.69,spots)
 }else shape('M-63-4L-6-12 -14-2 17-10 3-2 19-4 -1 5 -34 9 -15 3 -48 4 -29-2Z',spots)
 shape('M-19-19Q13-34 37-14Q13-23-19-19Z','#fffecebc')
 c.restore()
 shape('M20-15Q8 5 29 20',null,fin,2.7)
 c.save();c.translate(8,3);c.rotate(.19*sin(t*6.8))
 shape('M0-3Q-11-9-41 19Q-1 22 0-3Z',fin,dark,2.2);shape('M-4 1L-26 13 -7 8Z',spots);c.restore()
 if(type===1)shape('M52-8L88-4 55 2Z',body,gild,2)
 circle(38,-6,9.1,pale,dark,2.5)
 circle(41,-6,5.75,dark);circle(42,-8,2.3,'white')
 shape(hit?'M49 5L64 1Q63 10 54 11Z':'M52 5Q57 3 62 5',hit?dark:null,dark,2)
 c.restore()
}
const absSin=a=>Math.abs(sin(a))

export function fishing({container,exit,play=()=>{},state={}}){
 const wrap=document.createElement('div')
 wrap.className='panel';wrap.style.cssText='width:min(44rem,94vw);text-align:center;touch-action:none;padding:1.3rem 1.7rem 1.4rem'
 wrap.innerHTML=`
 <button class="close" type="button" aria-label="Angeln beenden"></button>
 <h2 style="margin-bottom:.53em">Hochseeangeln</h2>
 <canvas width="1440" height="680" style="display:block;width:100%;height:auto;max-height:43vh;object-fit:contain;cursor:ns-resize" aria-label="Goldenen Schwimmer im türkisfarbenen Fangbereich halten"></canvas>
 <div style="display:flex;justify-content:space-between;font-size:1.03rem;margin:.5rem 0 .36rem"><b style="color:var(--gold)" role="status"></b><span></span></div>
 <div style="height:.65rem;background:#02131e;border:1px solid #deb568;padding:2px"><div style="height:100%;width:0;background:linear-gradient(90deg,#159785,#8afce4);"></div></div>
 <p style="font-size:1.05rem;margin:.67em auto">Halte den goldenen Schwimmer im türkisfarbenen Band.<br>Gedrückt halten hebt ihn an. Loslassen lässt ihn sinken.</p>
 <button type="button" class="goldBtn" style="margin:0 auto .44em">Leertaste oder Maustaste halten</button>
 <small><kbd>Esc</kbd> Angeln beenden</small>`
 container.replaceChildren(wrap)
 const canvas=wrap.querySelector('canvas'),status=wrap.querySelector('b'),info=wrap.querySelector('span'),meter=wrap.querySelector(':scope > div > div'),close=wrap.querySelector('.close'),key=wrap.querySelector('.goldBtn')
 const c=canvas.getContext('2d'),d=art(c),{shape,circle,tint}=d
 const plate=water(state.clock<6||state.clock>=19)
 let spec,tier,cm,reward,level=.22,zone=.49,speed=0,active=false,missed=false,closed=false,won=0
 let age=0,progress=0,phase=0,session=0,cooldown=0,keyHeld=false,mouseHeld=false,inside=false
 const format=x=>Math.ceil(max(x,0))+' s'
 function reset(){
  ;({spec,tier,cm,reward}=choose(state))
  level=.22;zone=.49;speed=age=progress=0;missed=active=inside=false;phase=random()*tau
  status.textContent='Ein Fisch beißt an!'
  info.textContent=['Küstenfisch','Hochseefisch','Seltener Fang'][tier]
  meter.style.width='0%'
  key.textContent='Leertaste oder Maustaste halten'
 }
 function press(){
  if(closed||won)return
  if(missed)reset()
  if(!active){active=true;play('splash')}
  key.textContent='Einholen ↑'
 }
 function keyDown(e){
  if(e.code==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();return finish(won?reward:null)
  }
  if(e.code==='Space'||e.code==='Enter'&&e.target!==close){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat){keyHeld=true;press()}
  }
 }
 function keyUp(e){if(e.code==='Space'||e.code==='Enter')keyHeld=false}
 function pointer(e){
  if(e.button!==0||close.contains(e.target))return
  e.preventDefault();mouseHeld=true;press()
 }
 function pointerUp(){mouseHeld=false}
 function stop(){keyHeld=mouseHeld=false}
 function cancel(){finish(won?reward:null)}
 const ac=new AbortController(),on=(target,event,handler,cap=false)=>target.addEventListener(event,handler,{signal:ac.signal,capture:cap})
 on(window,'keydown',keyDown,true);on(window,'keyup',keyUp,true);on(window,'blur',stop)
 on(wrap,'pointerdown',pointer);on(window,'pointerup',pointerUp,true);on(window,'pointercancel',pointerUp,true)
 on(close,'click',cancel)
 function finish(result){if(!closed){dispose();exit(result)}}
 function dispose(){if(closed)return;closed=true;ac.abort();wrap.remove()}
 function draw(){
  c.setTransform(2,0,0,2,0,0);c.drawImage(plate,0,0,720,340)
  const ypos=u=>295-u*250,y=ypos(zone),bob=ypos(level),h=(.159-tier*.016)*250,fx=296+11*sin(session*2.52)
  c.lineWidth=1;c.lineCap='round'
  for(let i=0;i<34;i++){
   const k=i*4.697,x=372+sin(k)*331+12*sin(k+session*1.45)
   const top=(i*167+session*(13+i%4*4))%350
   circle(x,349-top,1.56+i%6*.63,null,'#a4faff5c',1)
  }
  for(let j=0;j<21;j++){
   c.strokeStyle=j%5?'#b7fff474':'#fff7c5';c.beginPath()
   c.moveTo(500,45+j*12.5);c.lineTo(j%5?506:516,45+j*12.5);c.stroke()
  }
  const track=new Path2D();track.roundRect(394,14,68,312,30);shape(track,'#02182d99','#e9c384b3',1.8)
  const ribbon=new Path2D();ribbon.roundRect(160,y-h,324,h*2,15)
  shape(ribbon,tint(160,0,500,0,[[0,'#1ccda000'],[.76,inside?'#50ffb97f':'#26ebcf55'],[1,'#44e3de00']]))
  const box=new Path2D();box.roundRect(373,y-h,110,h*2,9)
  shape(box,inside?'#57efb69c':'#139b98bf',inside?'#efffc9':'#6dffec',2.8)
  c.save();c.translate(fx,y);c.rotate(.049*sin(session*2.12));fish(c,d,spec,session,inside);c.restore()
  c.save();c.translate(428,bob)
  shape('M0-12L0-329',null,pale,1.8)
  shape('M0 13V25Q-1 35-10 33Q-16 31-15 24L-11 27',null,pale,2.1)
  if(inside)circle(0,0,24+2*sin(session*8),null,'#feffea',1.5)
  shape('M-3-15V-24H3V-15Q23-1 3 15H-3Q-23-1-3-15Z','#ffc34b','#4a281e',2.4)
  shape('M-11 0Q-10-10 0-15Q10-10 11 0Z','#fffbe1')
  shape('M-11 2L11 2Q9 9 2 14H-2Q-8 9-11 2Z','#fa7634')
  shape('M-10 1H10',null,'#472d23',2.6);circle(-4,-6,2.2,'#fff')
  c.restore()
  c.font='700 18px alegreya-sans, sans-serif';c.fillStyle='#ffebb3';c.textAlign='left'
  c.fillText(won?'Gefangen!':inside?'Dranbleiben!':level<zone?'↑  Einholen':'↓  Loslassen',533,159)
  c.fillStyle='#e7fff7';c.font='500 16px alegreya-sans, sans-serif';c.fillText('Fang  '+Math.round(progress*100)+' %',533,184)
  c.strokeStyle='#e4bf79';c.lineWidth=2;c.strokeRect(1,1,718,338)
 }
 function update(dt){
  if(closed)return
  dt=clip(dt,0,.1);session+=dt
  if(won){
   won-=dt
   if(won<=0)return finish(reward)
  }else if(active){
   age+=dt;cooldown-=dt
   const target=(keyHeld||mouseHeld) ? .91 : -.75
   speed+=(target-speed)*(1-Math.exp(-dt*12))
   level=clip(level+speed*dt)
   if(level<=0||level>=1)speed=0
   let u=age*(1+tier*.18)
   zone=.5+(.267*sin(u*1.47)+.073*sin(u*3.13+phase)+.051*cos(u*1.22))*min(1,age*1.75)
   const hit=Math.abs(level-zone)<.159-tier*.016
   if(!inside&&hit&&cooldown<=0){play('click');cooldown=.48}
   inside=hit
   progress=clip(progress+dt*(hit?1/(3.15+tier*.65):-.058))
   meter.style.width=(progress*100).toFixed(2)+'%'
   status.textContent=inside?'Der Fisch hängt am Haken!':'Folge dem Fisch'
   info.textContent=format(22-age)+' verbleibend'
   key.textContent=keyHeld||mouseHeld?'Einholen ↑':'Losgelassen ↓'
   if(progress>=1){
    active=false;won=1.2;play('discovery');status.textContent=reward.name
    info.textContent=tier===2?'Seltener Fang!':'Gefangen!'
    key.textContent='An Deck geholt'
   }else if(age>=22){
    active=false;missed=true;play('splash');status.textContent='Der Fisch ist entwischt.'
    info.textContent='Neuer Versuch?';key.textContent='Erneut auswerfen'
   }
  }
  draw()
 }
 reset();draw()
 return {update,dispose}
}
