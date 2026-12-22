import {paintKronhafen} from './mainchart.js'
import {fronts,fogBanks} from './weather.js'
import {isles,beasts,factions,fortIds} from './world.js';
const W=1320,H=1060,U=.19,V=.19,TAU=Math.PI*2;
const {sin,cos,hypot,min,max,abs}=Math
const ink='#442b20',wine='#932d21',cream='#ffefbc',blue='#074f59';
const hues=['#075d64','#57542a','#942d23'];
let plate;
function tools(c){
 c.lineCap=c.lineJoin='round';
 const path=(p,fill,stroke=ink,w=2)=>{
  c.beginPath();if(typeof p==='string')p=new Path2D(p);
  else if(Array.isArray(p)){const a=p; p=new Path2D();p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);if(fill)p.closePath()}
  if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
 };
 const circle=(x,y,r,f,s=ink,w=2)=>{const a=new Path2D();a.arc(x,y,r,0,TAU);path(a,f,s,w)};
 const at=(x,y,fn,scale=1,angle=0)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn();c.restore()};
 const label=(str,x,y,size,fill=ink,font='alegreya',halo='#f7deb0',width=7,slant='')=>{
  c.font=slant+' '+(font==='cinzel'?700:500)+' '+size+'px '+font+', Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  if(halo){c.lineWidth=width;c.strokeStyle=halo;c.strokeText(str,x,y)}
  c.fillStyle=fill;c.fillText(str,x,y)
 };
 return {path,circle,at,label}
}
function baseChart(){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const c=canvas.getContext('2d',{willReadFrequently:true}),{path,circle,at,label}=tools(c);
 let seed=328;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const wash=(x,y,r,f,outer='transparent')=>{let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f);g.addColorStop(1,outer==='transparent'?f.slice(0,7)+'00':outer);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
 c.fillStyle='#edcf91';c.fillRect(0,0,W,H);
 wash(640,478,730,'#f8e6ab','#f5d49344');
 for(let i=0;i<180;i++)wash(rnd()*W,rnd()*H,rnd()*154+20,i%2?'#72422314':'#f9eabc79');
 for(let i=0;i<2400;i++){
  const x=rnd()*W,y=rnd()*H;
  if(i<220)wash(x,y,8+rnd()*21,'#86492118');
  circle(x,y,.4+rnd()**6*3,i%2?'#63251326':'#704e3022',null)
 }
 for(let i=0;i<6;i++)at(i%2?W:0,rnd()*H,()=>wash(0,0,119,'#67240a44'));
 const paper=c.getImageData(0,0,W,H),d=paper.data;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,edge=Math.min(x,W-x,y,H-y)+2*sin(x*.083)+1.85*cos(y*.13)+3*rnd();
  const noise=21*(rnd()-.5)+1.8*cos(.184*x+.09*y),wear=105*Math.exp(-Math.max(0,edge)/14)+31*Math.exp(-Math.max(0,edge)/62);
  d[i]+=noise-wear*.94;d[i+1]+=noise-wear*1.21;d[i+2]+=noise-wear
 }
 c.putImageData(paper,0,0);
 c.save();c.beginPath();c.rect(36,36,W-72,H-72);c.clip();
 for(const [x,y] of [[169,889],[1148,273],[673,478]]){
  for(let i=0;i<16;i++){
   const dx=cos(i*TAU/32)*1910,dy=sin(i*TAU/32)*1910;
   path([x-dx,y-dy,x+dx,y+dy],null,i%4?'#6c4a292e':'#84251432',i%4?1:1.55)
  }
  for(const r of [78,179,339])circle(x,y,r,null,'#69391224',1.4)
 }
 for(let i=0;i<184;i++)at(62+rnd()*1198,60+rnd()*930,()=>{
  path('M-25 2q6 5 13 0q5 5 13 0q6 5 13 0q6 5 13 0M-12 8q5 4 11 0q6 4 10 0',null,'#804b273f',1.6)
 },.5+rnd()*.66);
 // Long folds and water stains across the sheet.
 for(let x=334;x<W;x+=327){
  const fold=c.createLinearGradient(x-12,0,x+12,0);fold.addColorStop(0,'#79442100');fold.addColorStop(.45,'#69371116');fold.addColorStop(.52,'#fff2b53c');fold.addColorStop(1,'#faf4c400');
  c.fillStyle=fold;c.fillRect(x-12,0,24,H)
 }
 c.restore()
 // Brass-edged graduated border.
 for(const inset of [18,25,36,41]){
  c.lineWidth=inset===25?3.5:1.65;c.strokeStyle='#6b3f21';c.strokeRect(inset,inset,W-2*inset,H-2*inset)
 }
 for(const [x,y,angle,dn] of [[37,25,0,W-74],[W-25,37,TAU/4,H-74],[W-37,H-25,TAU/2,W-74],[25,H-37,-TAU/4,H-74]]){
  at(x,y,()=>{
   const n=Math.round(dn/23);
   for(let i=0;i<n;i++){c.fillStyle=i%2?'#6e3f22':'#f8db97';c.fillRect(i*dn/n,2,dn/n,8)}
  },1,angle)
 }
 for(const x of [31,W-31])for(const y of [31,H-31])at(x,y,()=>{
  path([-20,0,0,-20,20,0,0,20],ink,ink);
  path([-14,0,0,-14,14,0,0,14],'#e8c684',ink);
  circle(0,0,5,wine)
 });
 return canvas
}
function compass(c){
 const {path,circle,at,label}=tools(c)
 // Compass rose.
 at(142,932,()=>{
  circle(0,0,79,'#edcf92',ink,2.1);circle(0,0,74,null,ink,1.5);circle(0,0,60,null,ink,2);
  for(let i=0;i<64;i++)at(0,0,()=>path([0,-74,0,i%4?-68:-60],null,ink,i%4?1.4:2.4),1,TAU*i/64);
  for(const n of [16,8,4])for(let i=0;i<n;i++)at(0,0,()=>{
   const r=n===16?47:n===8?71:89,w=n===16?7:13;
   path([0,0,w,-w,0,-r,-w,-w],cream,ink,1.8);
   path([0,0,0,-r,w,-w],n===4?wine:ink,ink,1.2)
  },1,TAU*i/n);
  circle(0,0,10,'#df9f45');circle(0,0,4,wine);
  for(const [s,x,y] of [['N',0,-102],['S',0,107],['W',-104,1],['O',103,1]])label(s,x,y,27,ink,'cinzel',null)
 },.684);
 at(687,984,()=>{
  label('Die vergessenen Meere',0,0,31,'#684127','alegreya','#eed195',6,'italic')
  for(const s of [-1,1])path([s*151,1,s*184,1,s*192,-3,s*204,1,s*192,5,s*184,1],'#77462a',ink,1)
  path('M-83 22Q-41 15 -8 21L0 17L8 21Q41 15 83 22',null,ink,1.5)
 })
}
// Draw weather washes below the routes. Ink the symbols only once all ports
// and ships have reserved their places, so a moving squall never hides a pin.
function weatherLayer(c,t,X,Y,zoom,inside){
 const {path,circle,at,label}=tools(c),symbols=[]
 const slate='#253d5b',silver='#416c76'
 function icon(storm){
  if(storm){
   const cloud='M-14 3C-24 3 -23 -11 -14 -11C-9 -24 7 -22 11 -13C23 -14 25 3 14 3Z'
   path(cloud,slate,cream,6);path(cloud,slate,'#132f48',2)
   path('M-12 -9Q-6 -19 2 -15',null,'#9fb5bb',2)
   path('M-3 -7L-11 9H-2L-7 22L11 2H3L8 -7Z','#ffcb50','#213452',2.4)
  }else{
   const banks='M-18 -9H6Q16 -9 13 -15M-13 0H19M-20 9H3Q12 9 10 14'
   path(banks,null,cream,9);path(banks,null,silver,4.5)
  }
 }
 c.save()
 if(zoom===1){
  // Keep the decorative title bands and legend clear of approaching fronts.
  c.beginPath();c.rect(42,138,W-84,H-276);c.clip()
 }
 for(const field of [fogBanks,fronts]){
  const future=field(t+3),storm=field===fronts,tint=storm?slate:silver
  field(t).forEach(({x,z,r},i)=>{
   const px=X(x),py=Y(z),radius=r*U*zoom
   if(!inside(px,py,radius))return
   const {x:nx,z:nz}=future[i],a=Math.atan2(nz-z,nx-x)
   const wash=c.createRadialGradient(px,py,0,px,py,radius)
   wash.addColorStop(0,storm?'#2336539c':'#d9ecebcf')
   wash.addColorStop(.42,storm?'#34486983':'#99b6ba9f')
   wash.addColorStop(.78,storm?'#51648245':'#8faeb147')
   wash.addColorStop(1,tint+'00')
   c.fillStyle=wash;c.fillRect(px-radius,py-radius,radius*2,radius*2)
   at(px,py,()=>{
    c.save();c.setLineDash(storm?[8,7]:[3,7])
    circle(0,0,radius*.92,null,tint+'ae',2)
    c.restore()
    // Engraved hatching separates driving rain from low horizontal fog.
    for(let i=0;i<17;i++){
     const y=(i-8)*radius*.094
     const w=radius*(.36+.44*cos(i*2.7)**2)*Math.sqrt(1-(y/radius)**2)
     path([-w,y,w,y],null,storm?'#23345148':'#fffad9a8',storm?1.6:3.1)
    }
   },1,storm?-1.07:0)
   if(hypot(nx-x,nz-z)>.1&&hypot(nx-x,nz-z)<r)at(px,py,()=>{
    const tip=.85*radius
    const arrow=[tip-33,0,tip,0,tip-12,-8,tip,0,tip-12,8]
    path(arrow,null,cream,7);path(arrow,null,tint,3.8)
   },1,a)
   symbols.push({px,py,radius,storm})
  })
 }
 c.restore()
 return (occupied,route)=>{
  const yInset=zoom===1?138:43
  for(const {px,py,radius,storm} of symbols){
   const scale=min(1.2,.9+zoom*.06),size=22*scale
   // Find open paper inside the cell. Keep a clear channel over the course.
   for(let j=0;j<=48;j++){
    const d=j?min(115,radius*.8)*Math.ceil(j/12)/4:0
    const x=px+d*cos(j*2.4),y=py+d*sin(j*2.4)
    if(x<43+size||x>W-43-size||y<yInset+size||y>H-yInset-size)continue
    if(occupied.some(o=>abs(o.x-x)<o.w+size&&abs(o.y-y)<o.h+size))continue
    if(route&&c.isPointInStroke(route,x,y))continue
    at(x,y,()=>icon(storm),scale)
    occupied.push({x,y,w:size,h:size,weight:1.75})
    break
   }
  }
  if(zoom===1)for(const [x,storm] of [[945,true],[1129,false]]){
   at(x,964,()=>icon(storm),.94)
   label(storm?'Gewitter':'Nebel',x+(storm?79:64),965,27,storm?slate:silver)
  }
 }
}
export function drawMap(canvas,state,goal,enemies=[],view={x:0,z:0,zoom:1}){
 if(canvas.width!==W)canvas.width=W;
 if(canvas.height!==H)canvas.height=H;
 const c=canvas.getContext('2d'),{path,circle,at,label}=tools(c);
 if(!plate)plate=baseChart();
 c.drawImage(plate,0,0)
 const zoom=min(9,max(1,view.zoom||1)),cx=view.x||0,cz=view.z||0
 const X=x=>660+(x-cx)*U*zoom,Y=z=>530+(z-cz)*V*zoom
 const inside=(x,y,r=28)=>x+r>42&&x-r<W-42&&y+r>42&&y-r<H-42
 const scale=.36+.091*(zoom-1),k=scale*.48+.38
 c.save();c.beginPath();c.rect(42,42,W-84,H-84);c.clip()
 const wanted=[],occupied=[]
 const reserve=(x,y,w,h,weight=1)=>occupied.push({x,y,w,h,weight})
 const mark=(p,r)=>reserve(X(p.x),Y(p.z),r,r)
 if(zoom===1){
  compass(c);reserve(142,932,75,77);reserve(687,984,222,22)
  for(const [i,x,y,r] of [[1,205,101,-.05],[0,652,101,-.05],[2,1085,101,-.05]]){
   at(x,y,()=>{
    c.globalAlpha=.66;label(factions[i].toUpperCase(),0,0,23,hues[i],'cinzel','#efd59b',5)
    for(const s of [-1,1])path([-44,s*18,-7,s*18,0,s*21,7,s*18,44,s*18],null,hues[i],1.2)
   },1,r)
   reserve(x,y,114,22,.58)
  }
 }
 for(let i=-1900;i<=5200;i+=100){
  if(zoom<1.6&&i%200!==0)continue
  path([X(i),42,X(i),H-42],null,'#6f341929',1.25)
  path([42,Y(i),W-42,Y(i)],null,'#6f341929',1.25)
 }
 if(zoom>1){
  const left=X(-1195),right=X(5190),top=Y(-1880),bottom=Y(1880)
  c.fillStyle='#5e332033'
  if(left>41)c.fillRect(42,42,left-42,H-84)
  if(top>41)c.fillRect(42,42,W-84,top-42)
  if(right<W-41)c.fillRect(right,42,W-right-42,H-84)
  if(bottom<H-41)c.fillRect(42,bottom,W-84,H-bottom-42)
 }
 // Regional washes leave a halo of colour instead of obscuring names and pins.
 const paint=['#46773b','#477ba4','#cc4724','#017f65','#c67a13']
 const biome=i=>i<16||i===32?0:1+Math.floor((i-16)/4)
 for(let i=16;i<32;i++){
  const o=isles[i],x=X(o.x),y=Y(o.z),r=142*scale+61
  if(!inside(x,y,r))continue
  const shade=c.createRadialGradient(x,y,0,x,y,r),tint=paint[biome(i)]
  shade.addColorStop(0,tint+'46');shade.addColorStop(1,tint+'00')
  c.fillStyle=shade;c.fillRect(x-r,y-r,r*2,r*2)
 }
 if(state.districts&&X(4900)>35&&X(1700)<W-35)paintKronhafen(c,X,Y,state.districts,state.realm?.captured,zoom)
 const drawWeatherIcons=weatherLayer(c,state.oceanTime||0,X,Y,zoom,inside)
 let channel
 const route=(p,q,stroke,thick,dash)=>{
  channel=new Path2D();channel.moveTo(X(p.x),Y(p.z));channel.lineTo(X(q.x),Y(q.z))
  c.save();c.setLineDash(dash);path([X(p.x),Y(p.z),X(q.x),Y(q.z)],null,stroke,thick);c.restore()
 };
 const player=state.aboard?state.boat:state;
 if(state.mark)route(player,state.mark,'#87252c',4,[6,11]);
 else if(goal)route(player,goal,'#8e4a12',4,[6,11]);
 const palm=(x,y,n)=>at(x,y,()=>{
  path('M-3 10Q-8 -7 1 -21Q-4 -5 1 11Z','#815834',ink,2);
  path('M1 -20Q9 -37 18 -24L7 -22Q21 -22 17 -8L1 -19Q2 -9 -6 -5L-4 -17Q-14 -10 -19 -15Q-14 -28 -3 -22L-12 -30Q-3 -33 1 -20Z','#607342',ink,1.8)
 },n);
 const hill=(x,y,n)=>at(x,y,()=>{
  path([-28,12,-7,-13,0,-24,24,11],'#9c7450',ink,2);
  path([-28,12,-7,-13,0,-24,-4,-1,0,1,-9,10],'#ead59c',ink,1.6);
  path('M11 7L4 -2 M17 8L8 -6M3 9L1 5',null,ink,1.65)
 },n);
 const castle=(k)=>{
  for(const [x,y,r] of [[-16,9,.83],[14,6,1],[0,2,1.23]])at(x,y,()=>{
   path([-10,12,-10,-14,10,-14,10,12],'#f4df9d',ink,2);
   path([-13,-14,-13,-23,-7,-23,-7,-19,-3,-19,-3,-23,3,-23,3,-19,8,-19,8,-23,13,-23,13,-14],k,ink,2);
   path('M-4 12V5Q0 -4 4 5V12M-4 -9V-5M4 -9V-5',ink,ink,2);
  },r);
  path('M0 -27V-53',null,ink,3);
  path('M1 -53Q9 -57 27 -47L18 -45L23 -37L1 -41Z',k,ink,2)
 };
 for(const o of isles){
  const k=hues[o.f],r=o.r,visited=state.visit.includes(o.visitId),port=o.kind==='port'||o.kind==='haven';
  const x=X(o.x),y=Y(o.z),b=biome(o.i),ratio=zoom*U/scale
  if(!inside(x,y,max(105,r*ratio*scale)))continue
  reserve(x,y,r*U*zoom+3,max(r*V*zoom+5,port?46*scale:24*scale))
  if(zoom>1||port||o.i===0)wanted.push({x,y,r:r*U*zoom+6,title:o.name,color:port?k:ink,priority:port?2:o.i<4?1.3:1,visited,port})

  at(X(o.x),Y(o.z),()=>{
   const island=new Path2D();
   for(let i=0;i<76;i++){
    const u=i/76*TAU,w=r*(.86+.109*cos(4*u+o.i)+.073*sin(5*u-o.i)+.066*cos(9*u+o.i*7)+.043*sin(23*u));
    island.lineTo(w*ratio*cos(u),w*ratio*.808*sin(u))
   }
   island.closePath();
   path(island,null,'#317c7849',22);path(island,null,'#fff2bbbd',11);
   path(island,'#deb073',ink,3.55);
   at(0,0,()=>path(island,[visited?'#99a451':'#b2a46a','#acd5de','#bf6840','#6c9c63','#e2a654'][b],'#786444',1.8),.79);
   for(let i=0;i<6;i++)circle(ratio*.85*r*cos(1.7*i),ratio*.57*r*sin(1.7*i),1.42,'#594022',null);
   if(port)castle(k);
   else if(o.kind==='cave'){
    hill(-8,-4,1);hill(10,1,.91);
    path('M-19 12Q-12 -14 0 -12Q11 -12 16 12Z',ink,ink);
    path('M-12 9L-8 -3L-6 7L0 2L5 10',null,'#b39056',1.6)
   }else if(o.kind==='temple'){
    path([-28,12,-28,6,-21,6,-21,-1,-15,-1,-15,-9,-11,-9,-11,-22,11,-22,11,-9,15,-9,15,-1,21,-1,21,6,28,6,28,12],'#d2ac70',ink,2.4);
    path('M-7 12L-4 -10L4 -10L7 12 M-3 -10V-18H3V-10',ink,ink);
    path('M-14 -24H14',null,ink,5)
   }else if(b===1){
    path([-27,8,-11,-20,1,-9,10,-22,27,6],'#90bacc',ink,2.4)
    path([-18,-7,-11,-20,-2,-9,-8,-7,-12,-12],cream,ink,1.4)
   }else if(b===2){
    path([-26,8,-10,-14,10,-14,26,8],'#88391c',ink,2.4)
    path([-11,-13,0,8,2,-5,6,-3,9,-14],'#ffb737',ink,1.7)
    for(let i=0;i<4;i++)circle(-6+i*5,-22-5*cos(i*4),3,wine)
   }else if(b===4){
    path([-29,8,-10,-19,8,8],'#e7b554',ink,2.4)
    path([-11,8,9,-14,28,8],'#f4df9d',ink,2.4)
   }else{
    hill(7,3,.77);palm(-8,3,.87);palm(9,7,.6)
   }
   if(!port&&(visited||state.chart>0||state.loot.includes(o.i)))at(r*ratio*.71,-r*ratio*.55,()=>{
    const found=state.loot.includes(o.i);
    if(found){
     circle(0,0,14,'#1c5944',cream,2.5);
     path([-7,0,-2,6,8,-6],null,cream,4)
    }else{
     const cross='M-11 -9L10 12M-10 12L11 -11';
     path(cross,null,cream,10);path(cross,null,'#aa271c',6.5)
    }
   })
  },scale)
 }
 beasts.forEach((b,i)=>{const spot=enemies.find(e=>e.boss&&e.type===i&&!e.dead)||b;
 const x=X(spot.x),y=Y(spot.z)
 if(!inside(x,y,74))return
 reserve(x,y,40*scale,35*scale)
 wanted.push({x,y,r:40*scale,title:b.name.split(',')[0],color:i?blue:wine,priority:1.55,beast:true})
 at(x,y,()=>{
  const dead=state.won.includes(i),k=i?blue:wine;
  c.globalAlpha=dead?.47:1;
  if(i){
   path('M-37 14Q-38 0 -24 5Q-16 7 -14 16C-6 0 -27 -20 -6 -28L-9 -43L4 -30L15 -36L10 -22L29 -10L37 5L22 7L10 1L18 17L10 20L-1 8Q0 21 -10 23Q-32 19 -37 14Z',k,ink,2);
   path('M-6 -19L4 -11L6 -18Z',cream,ink,1.3);
   path('M-23 -2L-30 -12L-18 -9M-21 -12L-31 -28L-16 -23',k,ink,2);
   path('M5 -4Q14 -9 24 2L23 10',null,cream,2)
  }else{
   path('M-19 0C-35 -50 31 -48 19 0L13 13L-14 13Z',k,ink,2);
   for(const s of [-1,1]){
    c.save();c.scale(s,1);
    path('M1 -1L15 -6L11 3L4 4Z',cream,ink,1.6);
    path('M10 9C33 18 18 -14 32 -17C45 -20 48 -4 38 -2Q43 -14 34 -11C29 -6 38 25 14 19C27 26 37 25 41 16C42 37 11 34 3 19C3 23 -4 32 -14 27Q-3 26 -6 11',k,ink,2);
    c.restore()
   }
  }
  path('M-49 23Q-22 30 -9 26Q8 23 23 27L43 25',null,ink,2);
  if(dead)path([-35,-34,33,26],null,ink,5);
 },scale)})
 const boat=(p,tint)=>{
  if(!inside(X(p.x),Y(p.z)))return
  const marked=p.flag==='brief'||p.flag==='crown',stopped=p.disabled
  mark(p,(marked?30:19)*k)
  at(X(p.x),Y(p.z),()=>{
   if(marked)circle(0,0,27,'#f8d199c5',wine,4)
   if(stopped){
    circle(0,0,21,p.cleared?'#203f43':'#116769',cream,2.5)
    path('M-14 3H14L9 12H-8ZM-12 -4L-4 -14L-2 -2ZM1 -13L13 -12L7 -7L12 -3L1 -3Z',p.cleared?'#c2af9c':'#ffce40',ink,1)
   }else{
    path('M-19 3H20L13 13H-11ZM-3 -17L-4 0H-17ZM1 -13L2 -1H14Z',tint,cream,2)
    path('M-1 -16V5M-17 4H18',null,tint,2.8)
   }
  },k)
 }
 for(const e of enemies)if(Number.isFinite(e.x)&&!e.dead&&!e.boss)boat(e,'#a22222')
 if(!state.aboard&&hypot(player.x-state.boat.x,player.z-state.boat.z)*zoom>43)boat(state.boat,blue)
 const groups=[]
 for(let p of state.cargo||[]){
  if(!inside(X(p.x),Y(p.z)))continue
  let g=groups.find(g=>hypot(g.x-p.x,g.z-p.z)*U*zoom<37*k)
  if(!g)groups.push(g={x:p.x,z:p.z,count:0,story:false})
  g.count++;g.story||=p.story
 }
 for(let g of groups){
  mark(g,21*k)
  at(X(g.x),Y(g.z),()=>{
   if(g.story)circle(0,0,23,'#ffb324',wine,3)
   path('M-12 -15Q-19 0 -12 15Q0 21 12 15Q19 0 12 -15Z','#ad6330',ink,3)
   path('M-12 -15Q0 -20 12 -15Q0 -6 -12 -15Z','#f0b945',ink,2)
   path('M-14 -7Q0 -2 14 -7M-14 9Q0 14 14 9',null,cream,3.8)
   if(g.count>1)label(g.count,15,-9,22,ink,'alegreya',cream,4)
  },k)
 }
 for(let p of state.mapExtras||[])if(inside(X(p.x),Y(p.z))){
  mark(p,12*k)
  at(X(p.x),Y(p.z),()=>{
   if(p.icon==='raft'){
    circle(0,0,17,'#205875',cream,3)
    path('M-11 5H11M-8 9H8M0 5V-12L10 -6L1 -4Z',cream,cream,3)
   }else circle(0,0,7,'#ffd56d','#59351a',3)
  },k)
 }
 for(const p of [player,state.mark,goal,state.mate,state.mate?.mark])if(p)mark(p,23)
 // Labels are assigned individually with collision costs against all visible
 // symbols and previously placed text. Centrally grouped isles need offsets.
 function place({x,y,r,title,color,priority,visited,port,beast}){
  let font=(port?27:25)+min(6,(zoom-1)*4)
  if(x<44||x>W-44||y<44||y>H-44)return
  c.font='500 '+font+'px alegreya, Georgia,serif'
  let w=c.measureText(title).width*.5+4,h=font*.5+1,best=Infinity,tx,ty
  for(let n=0;n<6;n++)for(const sy of [1,-1])for(const sx of [0,-1,1,-.6,.6]){
   const u=max(49+w,min(W-w-49,x+sx*(w+1.12*r))),v=y+sy*(abs(sx)===1?n*13:r*.86+h+2+n*13)
   if(v-h<44||v+h>H-44)continue
   let cost=n*17+(sy<0?8:0)+abs(u-x)*.28
   for(const o of occupied){
    const dx=o.w+w-abs(o.x-u),dy=o.h+h-abs(o.y-v)
    if(dx>0&&dy>0)cost+=min(dx,dy)*o.weight*100
   }
   if(cost<best){best=cost;tx=u;ty=v}
  }
  if(best===Infinity||best>1800&&zoom>1)return
  reserve(tx,ty,w,h,1.7)
  if(hypot(tx-x,ty-y)>r+45){const a=Math.atan2(ty-y,tx-x);path([x+cos(a)*(r*.8),y+sin(a)*(r*.8),tx,ty],null,'#573923bc',1.45)}
  label(title,tx,ty,font,color,'alegreya','#f5dba4',6,beast?'italic':'')
  if(visited)path([-21+tx,ty+h,-4+tx,ty+h,tx,ty+h+3,4+tx,ty+h,21+tx,ty+h],null,color,1.8)
 }
 for(const p of state.districts||[])reserve(X(p.x),Y(p.z)+10,zoom>1||[8,0,3].includes(p.i)?98:18,34)
 reserve(X(3300),Y(0),151,25)
 c.save();c.lineWidth=44;drawWeatherIcons(occupied,channel);c.restore()
 wanted.sort((a,b)=>b.priority-a.priority).forEach(place)
 if(goal)at(X(goal.x),Y(goal.z),()=>{
  circle(0,0,19,'#ffb92080','#9f4b11',4);
  path([0,-44,11,-33,0,-20,-11,-33],'#ffcf33',ink,3);
  path([0,-38,4,-33,0,-28,-4,-33],cream,null)
 });
 if(state.mark)at(X(state.mark.x),Y(state.mark.z),()=>{
  path('M0 0L-14 -20Q-21 -37 0 -42Q21 -37 14 -20Z','#bc261b',cream,3.4);
  circle(0,-27,6,cream,null)
 });
 if(state.forts)for(const id of fortIds){
  const a=isles[id],owned=state.forts[id]?.stage===4
  const x=X(a.x),y=Y(a.z+a.r*.37)
  if(inside(x,y))at(x,y,()=>{
   const color=owned?'#08756f':'#a32a22'
   circle(0,0,20,color,cream,3)
   path('M-13 11V-10H-9V-5H-5V-10H0V-5H5V-10H9V-5H13V11H4V5A4 4 0 0 0-4 5V11Z',cream,null)
  },min(1.05,.44+zoom*.16))
 }
 if(state.mate){
  const r=state.mate,p=r.mark,violet='#7034be'
  if(p)at(X(p.x),Y(p.z),()=>{
   path('M0 0V-55M0 -54L36 -43L0 -29Z',violet,cream,6)
   path('M0 0V-55M0 -54L36 -43L0 -29Z',violet,ink,2)
  })
  at(X(r.x),Y(r.z),()=>{
   circle(0,0,28,null,violet,5)
   path([0,-31,17,17,0,9,-17,17],violet,cream,4)
  },1,r.face)
 }
 at(X(player.x),Y(player.z),()=>{
  const arrow=[0,-26,16,16,0,9,-16,16];
  path(arrow,'#07d6da',cream,9);path(arrow,'#0fcace','#082e36',4);
  path([0,-19,0,7,10,11],'#04849c',null)
 },1,state.aboard?state.boat.a:state.angle);
 c.restore()
 return event=>{
  const bounds=canvas.getBoundingClientRect();
  const x=cx+((event.clientX-bounds.left)/bounds.width*W-660)/(U*zoom),z=cz+((event.clientY-bounds.top)/bounds.height*H-530)/(V*zoom);
  return x>=-1195&&x<=5190&&Math.abs(z)<=1880?{x:Math.round(x),z:Math.round(z)}:null
 }
}




