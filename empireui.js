import {plans,nodes,routes} from './estaterules.js'
import {flagCanvas} from './empireart.js'

const {sin,cos,hypot,min,max,round}=Math, tau=Math.PI*2
const ink='#4c2b21',cream='#fff0ba',gold='#ffd46d',teal='#0b5558'
const colors=['#9e2039','#156481','#137568','#452959','#242433','#d58623']
const dyes=['Karmesin','Meerblau','Jade','Pflaume','Nacht','Ocker']
const symbols=['Schädel','Anker','Sonne','Stern']
const materials={gold:'Gold',wood:'Holz',stone:'Stein',iron:'Eisen'}
const resourceColor={wood:'#87462f',stone:'#705879',iron:'#334757'}
const span=1024,mid=span/2,unit=5.83
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const time=v=>Math.floor(max(0,Math.ceil(v))/60)+':'+String(max(0,Math.ceil(v))%60).padStart(2,'0')
const btn=(action,body,cls='',off=false,extra='')=>'<button data-estate="'+action+'" class="'+cls+'" '+(off?'disabled ':'')+extra+'>'+body+'</button>'
const cost=amounts=>amounts.map((v,i)=>v?v+' '+Object.values(materials)[i]:'').filter(Boolean).join(' · ')
const tools=c=>{
 c.lineCap=c.lineJoin='round'
 function draw(path,color,stroke=ink,w=2){
  if(typeof path==='string')path=new Path2D(path)
  if(color){c.fillStyle=color;c.fill(path)}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(path)}
 }
 function circle(x,y,r,fill,line,w){const p=new Path2D();p.arc(x,y,r,0,tau);draw(p,fill,line,w)}
 function at(x,y,f,s=1,a=0){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);f();c.restore()}
 function text(t,x,y,size,color=ink,halo=cream){
  c.font='700 '+size+'px alegreya, Georgia, serif';c.textAlign='center';c.textBaseline='middle'
  if(halo){c.lineWidth=6;c.strokeStyle=halo;c.strokeText(t,x,y)}
  c.fillStyle=color;c.fillText(t,x,y)
 }
 return {draw,at,circle,text}
}

// Paper and coastline never change while the planner is open.
let paper
function islandChart(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=span*1.5
 const c=canvas.getContext('2d'),{draw,circle,at,text}=tools(c)
 c.scale(1.5,1.5);c.translate(mid,mid)
 let seed=21757
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function wash(x,y,r,hue){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hue);g.addColorStop(1,hue.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function coast(d){
  const path=new Path2D()
  for(let i=0;i<720;i++){
   const a=tau*i/720,r=77*unit+d+7*sin(9*a)+5*cos(17*a)+5*sin(29*a)+2*cos(85*a)+2*rand()
   path.lineTo(r*cos(a),r*sin(a))
  }
  path.closePath()
  return path
 }
 function palm(){
  draw('M-8 9Q-3 -1 -4 -16Q4 -2 -1 9L-8 9','#b77636',ink,1.5)
  draw('M-3 -12Q-10 -25 -21 -8L-11 -9L-12 -4L-4 -9Q-15 -4 -11 4L-1 -9L7 1L8 -8L19 -5Q15 -15 5 -14Q11 -20 16 -18Q8 -27 1 -18Q-6 -28 -14 -22Z','#518454','#284833',1.8)
  draw('M-17 -12L-7 -15L-3 -13M2 -17L7 -21M1 -11L8 -8',null,'#d7e385',1.5)
  draw('M-12 11L4 10',null,'#64452a',1.5)
 }
 c.fillStyle='#387d85';c.fillRect(-mid,-mid,span,span)
 wash(0,0,775,'#91eac6')
 for(let j=0;j<90;j++)wash(rand()*span-mid,rand()*span-mid,70+rand()*120,j%2?'#ffde8794':'#01475d9e')
 for(let j=0;j<230;j++)at(rand()*span-mid,rand()*span-mid,()=>draw('M-20 1q5 6 10 0q5 6 10 0q5 6 10 0q5 6 10 0M-8 9Q-2 14 4 9',null,'#082c3c6b'),.5+rand())
 for(let j=0;j<16;j++)at(-390,-386,()=>draw('M0 0L1440 0',null,'#f5d47763',1.5),1,j*tau/16)
 for(let j=3;j>0;j--)draw(coast(j*11),'#a6efdb29',j===1?'#fff5c3bb':'#173e4291',2)
 draw(coast(0),'#f8d990',ink,4)
 draw(coast(-11),'#e1ba76','#9e6d3d',2)
 draw(coast(-44),'#c4bf72','#ab8c49',2)
 wash(0,0,480,'#ffecb3')
 for(let i=0;i<185;i++){
  const a=rand()*tau,r=(rand()**.5)*375
  wash(r*cos(a),r*sin(a),42+rand()*86,['#56693244','#fff7cc99','#bc872943'][i%3])
 }
 for(let i=0;i<30;i++){
  const a=rand()*tau,r=308+rand()*54,x=cos(a)*r,y=sin(a)*r
  if(y>0&&Math.abs(x)<74)continue
  wash(x,y,70,'#4e801e85')
  for(let j=0;j<5;j++)at(x+rand()*59-28,y+9*j-18,palm,.82+rand()*.63,rand()*.33-.18)
 }
 for(let j=0;j<7600;j++)c.fillStyle=j%3?'#7c3d1c17':'#fff6bb34',c.fillRect(rand()*span-mid,rand()*span-mid,rand()*4,rand()*2)
 const road='M0 180Q21 212 5 293T0 457'
 draw(road,null,'#8e5c3585',21);draw(road,null,'#f6d79c',17)
 c.setLineDash([6,7]);draw(road,null,'#764831',2);c.setLineDash([])
 for(let j=0;j<2;j++)at(j?321:-299,j?-197:-227,()=>{
  draw('M-55 20L-20 -17L-15 -12L2 -42L22 -8L28 -15L58 21Z','#edcf96',ink,2.4)
  draw('M2 -38L-5 -14L5 -15L-5 14L18 5L25 17L54 19L28 -12L23 -2Z','#805a44',null)
  draw('M-48 18L-21 -12L-34 11M-22 8L1 -35L-5 -12','#fff0ad',null)
 })
 at(-390,-386,()=>{
  circle(0,0,57,'#ffdf95de',ink,3);circle(0,0,47,null,ink,1.4)
  for(let i=0;i<8;i++)at(0,0,()=>{
   draw('M-8 0L0 -66L8 0',i===0?'#b72e1d':cream,ink,2)
   draw('M0 0L0 -66L8 0Z',ink,null)
  },i%2?.57:1,i*tau/8)
  circle(0,0,7,gold,ink,3);text('N',0,-81,24)
 })
 at(0,410,()=>text('SÜDKAI',0,0,22))
 return canvas
}

function seal(b,kind){
 const {draw,circle}=b
 if(['wood','iron','stone'].includes(kind)){
  circle(0,0,19,resourceColor[kind],cream,2.6)
  if(kind==='wood'){
   draw('M-13 3L-2 -10L6 -6L11 -3L1 11L-8 10Z','#dd9352',cream,1.3)
   circle(-8,6,5,'#ffce87',ink,1.7);circle(0,8,4,'#ffce87',ink,1.6)
  }else if(kind==='iron'){
   draw('M-11 0L-3 -12L7 -6L12 3L-5 10Z','#90b3c2',cream,1.6);draw('M-4 -10L-1 0L9 2L-5 8Z',cream,null)
  }else draw('M-12 8L-8 -3L1 -11L10 -5L13 5L3 10Z M-1 -10L3 0L11 -4M3 0L-5 8','#c7b9b2',cream,2)
  return
 }
 if(kind==='wall'){
  draw('M-18 7V-7L-12 -12L-6 -7L0 -12L6 -7L12 -12L18 -7V7Z','#b07742')
  draw('M-18 -3H18V3H-18Z','#f4bd6d')
 }else if(kind==='gun'){
  circle(0,4,12,'#b5763c',ink,3)
  draw('M-7 6L-7 -5L7 -5L7 6L5 17H-5Z','#343645');draw('M-7 14H7',null,gold,3)
 }else if(kind==='tower'){
  draw('M-10 15L-7 -6H7L10 15ZM-14 -6V-14H-9V-10H-3V-14H3V-10H9V-14H14V-6Z','#e7c796')
  draw('M-2 -1H2V7H-2Z',ink)
 }else{
  draw('M-13 -2H13V12H-13Z','#ffe7a7')
  draw('M-17 -2L0 -16L17 -2Z',kind==='market'?teal:'#b83d25')
  draw('M-3 12V4H3V12',ink);draw('M-10 2H-7M7 2H10',null,teal,3)
  if(kind==='mill')for(let j=0;j<4;j++)b.at(0,-6,()=>draw('M-2 0L-5 -15H0Z','#fff2c7',ink,1.4),1,.8+j*tau/4)
  if(kind==='market')draw('M-15 -2V2H15V-2M-8 -2V2M0 -2V2M8 -2V2',cream,teal,2.5)
 }
}
export function empireUI({panel,close,action,state,canPlace,home,player,guest,go,forts}){
 const tabs=['Bauplan','Besatzung','Flotte','Flagge']
 const tabBar=tabs.map((name,i)=>btn('tab-'+i,name)).join('')
 panel('Freiwind',
  '<small class="ewOver">'+(guest?'Crew · Gast':'Inselrat')+'</small>'+
  '<div class="ewLayout"><div class="ewLeft"><div class="ewFrame">'+
  '<canvas class="ewMap" width="1024" height="1024" tabindex="0" aria-label="Baukarte, mit Pfeiltasten platzieren und mit Eingabe bestätigen"></canvas>'+
  '<div class="ewScale">'+btn('zoom','Baufläche +')+'</div><div class="ewTip" hidden></div></div>'+
  '<div class="ewLegend">'+Object.keys(resourceColor).map(k=>'<span style="--ore:'+resourceColor[k]+'">'+materials[k]+'</span>').join('')+'<span>Du</span></div></div>'+
  '<div class="ewRight"><div class="ewRes"></div><nav class="ewTabs">'+tabBar+'</nav>'+
  '<div class="ewBody"></div><div class="ewStatus" role="status"></div><div class="ewBar">'+btn('go',svg('anchor')+' Zum Südkai','ewGo')+btn('close','Zurück ins Spiel')+'</div></div></div>',
  'empire','wide empireUI')
 const root=document.querySelector('#modal .empireUI'),$=s=>root.querySelector(s)
 const map=$('.ewMap'),tip=$('.ewTip'),body=$('.ewBody'),status=$('.ewStatus')
 const c=map.getContext('2d'),b=tools(c),{at,circle,draw,text}=b
 const nav=$('.ewTabs'),zoomButton=$('[data-estate=zoom]')
 let tab=0,zoom=1,selected=0,order=0,selling=false,post=null,sigil=null,notice='',cancelled=false
 let draft={...state().flag},sealKey='',flag,signature=''
 const controls=new AbortController(),bind=(el,type,fn)=>el.addEventListener(type,fn,{signal:controls.signal})
 const who=()=>state().buildings.find(x=>x.id===selected)
 const enough=price=>price.every((n,i)=>state()[Object.keys(materials)[i]]>=n)
 const issue=()=>post?canPlace(post.kind,post.x,post.z,post.r,post.id):''
 const arm=k=>state().buildings.filter(v=>v.kind===k&&v.hp>0).length
 const buildingDetails=(x,z)=>state().buildings.find(v=>hypot(v.x-x,v.z-z)<max(plans[v.kind].r,4/zoom))
 const nodeIndex=(x,z)=>nodes.findIndex(v=>hypot(v.x-x,v.z-z)<3.7/zoom)
 const allocation=id=>state().ships.find(s=>s.id===id)
 function drawMap(){
  const s=state(),factor=unit*zoom
  if(sealKey!==JSON.stringify(s.flag)){flag=flagCanvas(s.flag);sealKey=JSON.stringify(s.flag)}
  c.clearRect(0,0,span,span);c.save();c.translate(mid,mid)
  c.drawImage(paper,-mid*zoom,-mid*zoom,span*zoom,span*zoom)
  const r=47*factor
  c.setLineDash([9,7]);circle(0,0,r,post?'#fff5b926':null,post?'#245352':'#4c2b215e',post?3:2);c.setLineDash([])
  if(post){
   c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip()
   for(let x=-45;x<=45;x+=5){
    const t=x*factor;draw('M'+t+' -600V600 M-600 '+t+'H600',null,'#3b261825',1)
   }
   c.restore()
  }
  for(const [i,n] of nodes.entries())at(n.x*factor,n.z*factor,()=>{
   if(s.nodes[i]>0)c.globalAlpha=.46
   seal(b,n.kind)
   if(s.nodes[i]>0){c.globalAlpha=1;text(Math.ceil(s.nodes[i]),0,0,23)}
  },zoom**.55)
  at(0,30*factor,()=>{
   circle(0,0,7,ink,cream,2.1);draw('M0 0V-56',null,ink,5)
   c.drawImage(flag,0,-55,57,36)
   if(!s.claimed)text('Hier gründen',0,-82,29)
  },zoom**.55)
  function token(build,preview=false){
   const {x,z,kind,r:rot,hp,id}=build,plan=plans[kind]
   const x0=x*factor,y0=z*factor,radius=plan.r*factor
   const color=preview?issue()?'#9d362c':'#106651':id===selected?'#11475c':hp?'#6a4223':'#953026'
   circle(x0+2,y0+3,radius+2,'#24160955',null)
   circle(x0,y0,radius+2,preview?'#f7ffe6de':'#fbe5a0',color,preview||id===selected?5:2.5)
   at(x0,y0,()=>{
    seal(b,kind)
    if(preview||id===selected)at(0,radius+10,()=>draw('M-8 -3H8L0 8Z',color,cream,2))
   },1,-rot*tau/4)
   if(!preview&&hp<plan.hp){
    c.fillStyle='#8c251d';c.fillRect(x0-17,y0-radius-11,34,6)
    c.fillStyle='#367844';c.fillRect(x0-17,y0-radius-11,34*hp/plan.hp,6)
   }
  }
  for(const v of s.buildings)if(v.id!==post?.id)token(v)
  const dx=player.x-home.x,dz=player.z-home.z
  if(hypot(dx,dz)<87)at(dx*factor,dz*factor,()=>draw('M0 -19L14 12L0 6L-14 12Z','#0a9094',cream,4),1,player.angle||0)
  if(post)token(post,true)
  c.restore()
 }
 function paint(){
  drawMap()
  if(!post)return
  const error=issue()
  const submit=$('[data-estate=place]')
  if(submit)submit.disabled=!!error
  const hint=$('.ewPos')
  if(hint){
   hint.textContent=error||'Platz frei · '+post.x+' / '+post.z+' m · '+['Süd','Ost','Nord','West'][post.r]
   hint.classList.toggle('ewBad',!!error)
  }
 }
 function tune(){
  zoomButton.textContent=zoom===1?'Baufläche +':'Gesamtansicht −'
  tip.hidden=true
  paint()
 }
 function notes(s){
  if(!s.claimed)return 'Am Mast die Gründungsurkunde mit E besiegeln.'
  if(s.raid)return 'Überfall!  '+time(s.raid.left)+' · Zur Insel reisen und mit F kämpfen.'
  const damaged=s.buildings.filter(v=>v.hp<plans[v.kind].hp).length
  if(damaged)return damaged+' beschädigt · Wähle die Gebäude auf der Karte.'
  if(arm('market'))return 'Nächster Überfall in '+time(s.next)+' · '+s.wins+' Siege'
  return 'An Holz, Stein und Eisen mit E Vorräte sammeln.'
 }
 function intro(){
  return '<h3>Dein Stück der See</h3><p class="ewStory">„Sie sagen, wer am Südkai seine Flagge hisst, macht aus einem vergessenen Flecken Land einen freien Hafen.“</p>'+
   '<p>Reise zum Südkai und tritt an den Fahnenmast. Drücke <kbd>E</kbd>, um Freiwind in Besitz zu nehmen.</p>'+
   '<p>Danach öffnest du mit <kbd>Y</kbd> jederzeit diesen Bauplan. Gründe eine Siedlung, stelle eine Mannschaft ein und schicke Handelsschiffe los.</p>'
 }
 function build(s){
  if(post){
   const p=plans[post.kind]
   return '<h3>'+p.name+'</h3><p>'+p.desc+'</p><p class="ewCost">'+(post.id?'Versetzen · kostenlos':cost(p.cost))+'</p>'+
    '<p>Tippe auf die Baufläche oder nutze die Pfeiltasten. Die Spitze zeigt nach vorn.</p>'+
    '<div class="ewPos"></div><div class="ewPair">'+btn('rotate','↻ Drehen · R')+btn('cancel','Abbrechen')+'</div>'+
    btn('place',post.id?'Hierher versetzen':'Hier bauen','ewPrimary')
  }
  const v=who()
  if(v){
   const p=plans[v.kind]
   return btn('cancel','‹ Alle Baupläne','ewLink')+'<h3>'+p.name+'</h3><p>'+p.desc+'</p>'+
    '<p>Haltbarkeit · '+Math.ceil(v.hp)+' / '+p.hp+'</p><meter min="0" max="'+p.hp+'" value="'+v.hp+'"></meter>'+
    btn('move','Versetzen oder drehen','ewWide')+btn('repair','Reparieren · 2 Holz · 1 Stein','ewWide',v.hp>=p.hp||!enough([0,2,1,0]))+
    (selling?'<p>Abreißen und die Hälfte der Baukosten zurückholen?</p><div class="ewPair">'+btn('sell','Abreißen','ewWarn')+btn('stay','Behalten')+'</div>':btn('ask','Gebäude abreißen','ewLink'))
  }
  return '<h3>Deine Siedlung <small> · '+s.buildings.length+' Bauwerke</small></h3>'+
   '<p>Wähle einen Bauplan oder tippe ein Gebäude auf der Karte an, um es zu ändern.</p>'+
   '<div class="ewPlans">'+Object.entries(plans).map(([k,p])=>btn('plan-'+k,
    '<canvas width="76" height="76" data-blueprint="'+k+'"></canvas><b>'+p.name+'</b><small>'+cost(p.cost)+'</small>','ewPlan',!enough(p.cost),'title="'+esc(p.desc)+'"')).join('')+'</div>'
 }
 function crew(s){
  const n=arm('house')*4,full=s.workers+s.guards>=n
  return '<h3>Quartiere · '+(s.workers+s.guards)+' von '+n+'</h3><p>'+(full?'Ein Mannschaftshaus schafft vier Plätze.':'Arbeiter sammeln Vorräte. Wachen kämpfen bei Überfällen für Freiwind.')+'</p>'+
   btn('workers',s.workers+' Arbeiter · Anheuern für 25 Gold','ewWide',full||s.gold<25)+
   btn('guards',s.guards+' Wachen · Anheuern für 35 Gold','ewWide',full||s.gold<35)+
   '<h3>Verteidigung</h3><p>Türme '+arm('tower')+' · Kanonen '+arm('gun')+' · Palisaden '+arm('wall')+'</p>'+
   (s.raid?'<p>Angreifer · '+Math.ceil(s.raid.hp)+' / '+s.raid.max+'</p><meter min="0" max="'+s.raid.max+'" value="'+s.raid.hp+'"></meter>':
    arm('market')?btn('defend','Überfall jetzt auslösen','ewWide'):'<p>Ab dem ersten Kontor lockt dein Hafen Räuber an.</p>')+
   '<h3>Inselkasse</h3>'+btn('cash','50 Gold in deinen Beutel','ewWide',s.gold<50)
 }
 function trade(s){
  if(!arm('market'))return '<h3>Kein Handel ohne Kontor</h3><p>Baue ein Kontor oder repariere es. Damit kannst du Schiffe bestellen und Routen nach Port Azura, Krähenwacht und Nordlicht eröffnen.</p>'+btn('tab-0','Zu den Bauplänen','ewPrimary')
  const ship=allocation(order),escort=s.ships.filter(v=>v.kind==='escort').length,bonus=forts()*3
  if(ship){
   return btn('back','‹ Zur Flotte','ewLink')+'<h3>'+esc(ship.name)+'</h3><p>Das Schiff fährt, bis du es zurückrufst. Fehlt der Geleitschutz, erhältst du nur die Hälfte.</p>'+
    routes.map((r,i)=>btn('route-'+i,'<b>'+r.name+' · '+time(r.time)+'</b><small>'+(r.pay+bonus)+' Gold · '+r.risk+' Geleitschiffe '+(escort<r.risk?' · zu wenig Schutz':'')+'</small>','ewWide',ship.route===i)).join('')+
    (ship.route>=0?btn('stop','Zurückrufen','ewWide'):'')
  }
  return '<h3>Flotte · '+s.ships.length+' / 6</h3><p>Jedes eroberte Fort bringt 3 Gold je Fahrt. Aktuell +'+bonus+' Gold.</p>'+
   s.ships.map(v=>btn('ship-'+v.id,svg('sailing')+' '+esc(v.name)+'<small>'+(v.kind==='escort'?'Geleitschutz':v.route<0?'Route wählen ›':esc(routes[v.route].name)+' · '+time(v.left)+' ›')+'</small>','ewWide',v.kind==='escort')).join('')+
   '<h3>Schiff bestellen</h3>'+
   btn('trader','Handelsschiff<small>55 Gold · 6 Holz · 1 Eisen</small>','ewWide',s.ships.length>=6||!enough([55,6,0,1]))+
   btn('escort','Geleitschiff<small>65 Gold · 5 Holz · 3 Eisen</small>','ewWide',s.ships.length>=6||!enough([65,5,0,3]))
 }
 function heraldry(){
  return '<h3>Die Farben von Freiwind</h3><div class="ewSample"></div>'+
   '<div class="ewSwatches">'+colors.map((c,i)=>btn('dye-'+i,'','',false,'style="background:'+c+'" aria-label="'+dyes[i]+'" aria-pressed="'+(i===draft.color)+'"')).join('')+'</div>'+
   '<div class="ewSymbols">'+symbols.map((v,i)=>btn('symbol-'+i,v,'',false,'aria-pressed="'+(i===draft.icon)+'"')).join('')+'</div>'+
   btn('apply','Flagge hissen','ewPrimary')
 }
 function refresh(message){
  if(cancelled||!root.isConnected)return
  const s=state()
  if(typeof message==='string')notice=message
  if(post?.id&&!who()){post=null;selected=0}
  nav.hidden=!s.claimed
  for(const [i,n] of [...nav.children].entries())n.setAttribute('aria-pressed',String(i===tab))
  const supply=$('.ewRes')
  supply.hidden=!s.claimed
  const stock=Object.entries(materials).map(([k,v])=>'<span><b>'+Math.floor(s[k])+'</b> '+v+'</span>').join('')
  if(stock!==supply.innerHTML)supply.innerHTML=stock
  const html=!s.claimed?intro():[build,crew,trade,heraldry][tab](s)
  const next=html+(tab===3?JSON.stringify(draft):'')
  if(next!==signature){
   const scroll=body.scrollTop
   signature=next;body.innerHTML=html;body.scrollTop=scroll
   for(const node of body.querySelectorAll('canvas[data-blueprint]')){
    const pen=tools(node.getContext('2d'))
    pen.at(38,39,()=>seal(pen,node.dataset.blueprint),2)
   }
   if($('.ewSample'))$('.ewSample').append(flagCanvas(draft))
  }
  status.textContent=notice||notes(s)
  status.classList.toggle('ewAlert',!!s.raid)
  tune()
 }
 function reset(i){
  tab=i;post=null;selected=order=0;selling=false
  body.scrollTop=0;notice='';signature=''
  if(tab===3)draft={...state().flag}
 }
 function choose(kind,v){
  post={kind,id:v?.id||0,x:v?.x||0,z:v?.z||0,r:v?.r||0}
  zoom=1.6
 }
 function command(...parts){
  const msg=action(...parts)
  if(typeof msg==='string')notice=msg
 }
 function run(cmd){
  notice=''
  const [k,arg]=cmd.split('-')
  if(k==='zoom'){zoom=zoom===1?1.6:1;tune();return}
  if(k==='close')return close()
  if(k==='go')return go()
  if(!state().claimed)return
  if(k==='tab')reset(+arg)
  else if(k==='plan')choose(arg)
  else if(k==='move'&&who())choose(who().kind,who())
  else if(k==='rotate'&&post){post.r=(post.r+1)%4;paint();return}
  else if(k==='cancel')reset(0)
  else if(k==='place'&&post){
   if(issue())return paint()
   const {id,kind,x,z,r}=post
   reset(0);command(id?'move':'build',id||kind,x,z,r)
  }else if(k==='repair')command(k,selected)
  else if(k==='ask'||k==='stay')selling=k==='ask'
  else if(k==='sell'&&selling&&who()){const id=selected;reset(0);command('sell',id)}
  else if(k==='guards'||k==='workers')command('hire',k)
  else if(k==='trader'||k==='escort')command('ship',k)
  else if(k==='ship')order=+arg
  else if(k==='back')order=0
  else if(k==='stop'||k==='route'){
   const id=order;order=0;command('route',id,k==='stop'?-1:+arg)
  }else if(k==='cash'||k==='defend')command(k)
  else if(k==='dye')draft.color=+arg
  else if(k==='symbol')draft.icon=+arg
  else if(k==='apply')command('flag',draft.color,draft.icon)
  refresh()
  if(post&&(k==='plan'||k==='move'))map.focus({preventScroll:true})
 }
 function position(e){
  const rect=map.getBoundingClientRect()
  return [(span*(e.clientX-rect.left)/rect.width-mid)/(unit*zoom),(span*(e.clientY-rect.top)/rect.height-mid)/(unit*zoom)]
 }
 function label(x,z){
  const v=buildingDetails(x,z),i=nodeIndex(x,z)
  if(v)return plans[v.kind].name+' · '+Math.ceil(v.hp)+' / '+plans[v.kind].hp
  if(i>=0)return materials[nodes[i].kind]+(state().nodes[i]>0?' · '+time(state().nodes[i]):' · Bereit')
  if(hypot(x,z-30)<5)return 'Fahnenmast'
  return ''
 }
 bind(root,'click',e=>{
  const button=e.target.closest('button[data-estate]')
  if(button&&!button.disabled)run(button.dataset.estate)
 })
 bind(map,'pointermove',e=>{
  if(post)return
  const [x,z]=position(e),name=label(x,z)
  tip.hidden=!name
  if(name){
   tip.textContent=name;tip.style.left=min(75,max(25,50+x*unit*zoom*100/span))+'%'
   tip.style.top=max(12,50+z*unit*zoom*100/span)+'%'
  }
 })
 bind(map,'pointerleave',()=>tip.hidden=true)
 bind(map,'pointerdown',e=>{
  if(e.button!==0)return
  const [x,z]=position(e)
  if(post){
   post.x=round(x);post.z=round(z);paint()
  }else if(state().claimed){
   const v=buildingDetails(x,z)
   if(v){reset(0);selected=v.id}
   else notice=label(x,z)
   refresh()
  }
 })
 bind(root,'keydown',e=>{
  if(!post||e.ctrlKey||e.altKey||e.metaKey)return
  const steps={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}
  if(e.key in steps){
   const [dx,dz]=steps[e.key]
   post.x=max(-47,min(47,post.x+dx));post.z=max(-47,min(47,post.z+dz));paint()
  }else if(e.code==='KeyR')run('rotate')
  else if(e.key==='Enter'&&e.target===map)run('place')
  else return
  e.preventDefault();e.stopPropagation()
 })
 paper??=islandChart()
 refresh()
 return {refresh,dispose(){cancelled=true;controls.abort()}}
}
