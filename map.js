import {isles,beasts,factions} from './world.js';
const W=1320,H=1060,U=.98,V=.8,TAU=Math.PI*2;
const {sin,cos,hypot}=Math,X=x=>660+U*x,Y=z=>530+V*z;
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
 for(let i=-5;i<=5;i++){
  path([X(i*100),45,X(i*100),H-45],null,'#6f341929',1.3);
  path([42,Y(i*100),W-42,Y(i*100)],null,'#6f341929',1.3)
 }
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
 for(const [i,x,y,r] of [[1,181,345,-.4],[0,837,457,-.34],[2,1092,600,-.27]]){
  at(x,y,()=>{
   c.globalAlpha=.78;
   label(factions[i].toUpperCase(),0,0,31,hues[i],'cinzel','#efd59b',6);
   for(const s of [-1,1])path([-44,s*23,-7,s*23,0,s*26,7,s*23,44,s*23],null,hues[i],1.2)
  },1,r)
 }
 // Compass rose.
 at(169,889,()=>{
  circle(0,0,79,'#edcf92',ink,2.1);circle(0,0,74,null,ink,1.5);circle(0,0,60,null,ink,2);
  for(let i=0;i<64;i++)at(0,0,()=>path([0,-74,0,i%4?-68:-60],null,ink,i%4?1.4:2.4),1,TAU*i/64);
  for(const n of [16,8,4])for(let i=0;i<n;i++)at(0,0,()=>{
   const r=n===16?47:n===8?71:89,w=n===16?7:13;
   path([0,0,w,-w,0,-r,-w,-w],cream,ink,1.8);
   path([0,0,0,-r,w,-w],n===4?wine:ink,ink,1.2)
  },1,TAU*i/n);
  circle(0,0,10,'#df9f45');circle(0,0,4,wine);
  for(const [s,x,y] of [['N',0,-102],['S',0,107],['W',-104,1],['O',103,1]])label(s,x,y,27,ink,'cinzel',null)
 },.92);
 // Inked vignette of a brig underway.
 at(554,509,()=>{
  c.globalAlpha=.78;
  path('M-49 10 Q-10 15 43 2L29 21L-31 23Z',ink);
  path('M-18 17V-39M7 9V-60M27 8V-42M-55 12L7 -49L28 1M-67 3L-32 19',null,ink,3);
  for(const [x,y,s] of [[4,-33,1.22],[-20,-22,.94],[27,-26,.72]])at(x,y,()=>{
   path('M-11 -3Q-18 9 -14 22L10 19Q7 6 11 -3Z','#f1cd88',ink,1.9);
   path('M-9 -5Q-11 -11 -7 -16H8L10 -6Z','#f4e3ac',ink,1.9)
  },s);
  path('M8 -60Q19 -62 35 -55L25 -52L31 -45L8 -50Z',wine);
  path('M-53 28Q-15 32 52 23M-31 35L27 31',null,ink,1.8)
 },.67,-.05);
 at(743,963,()=>{
  label('Die vergessenen Meere',0,0,35,'#684127','alegreya','#eed195',6,'italic');
  for(const s of [-1,1])path([s*171,1,s*204,1,s*212,-3,s*224,1,s*212,5,s*204,1],'#77462a',ink,1);
  path('M-83 26Q-41 19 -8 25L0 21L8 25Q41 19 83 26',null,ink,1.5)
 });
 c.restore();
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
export function drawMap(canvas,state,goal,enemies=[]){
 if(canvas.width!==W)canvas.width=W;
 if(canvas.height!==H)canvas.height=H;
 const c=canvas.getContext('2d'),{path,circle,at,label}=tools(c);
 if(!plate)plate=baseChart();
 c.drawImage(plate,0,0);
 const route=(p,q,stroke,thick,dash)=>{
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
  const k=hues[o.f],r=o.r,visited=state.visit.includes(o.i),port=o.kind==='port';
  at(X(o.x),Y(o.z),()=>{
   const island=new Path2D();
   for(let i=0;i<76;i++){
    const u=i/76*TAU,w=r*(.86+.109*cos(4*u+o.i)+.073*sin(5*u-o.i)+.066*cos(9*u+o.i*7)+.043*sin(23*u));
    island.lineTo(w*cos(u),w*.79*sin(u))
   }
   island.closePath();
   path(island,null,'#317c7849',22);path(island,null,'#fff2bbbd',11);
   path(island,'#deb073',ink,3.55);
   at(0,0,()=>path(island,visited?'#99a451':'#b2a46a','#786444',1.8),.79);
   for(let i=0;i<6;i++)circle(.85*r*cos(1.7*i),.57*r*sin(1.7*i),1.42,'#594022',null);
   if(port)castle(k);
   else if(o.kind==='cave'){
    hill(-8,-4,1);hill(10,1,.91);
    path('M-19 12Q-12 -14 0 -12Q11 -12 16 12Z',ink,ink);
    path('M-12 9L-8 -3L-6 7L0 2L5 10',null,'#b39056',1.6)
   }else if(o.kind==='temple'){
    path([-28,12,-28,6,-21,6,-21,-1,-15,-1,-15,-9,-11,-9,-11,-22,11,-22,11,-9,15,-9,15,-1,21,-1,21,6,28,6,28,12],'#d2ac70',ink,2.4);
    path('M-7 12L-4 -10L4 -10L7 12 M-3 -10V-18H3V-10',ink,ink);
    path('M-14 -24H14',null,ink,5)
   }else{
    hill(7,3,.77);palm(-8,3,.87);palm(9,7,.6)
   }
   const y=r*.83+18;
   label(o.name,0,y,port?32:31,port?k:ink,'alegreya','#f5dba4',8);
   if(visited)path([-26,y+16,-4,y+16,0,y+19,4,y+16,26,y+16],null,hues[o.f],2);
   if(!port&&(visited||state.chart>0||state.loot.includes(o.i)))at(r*.71,-r*.55,()=>{
    const found=state.loot.includes(o.i);
    if(found){
     circle(0,0,14,'#1c5944',cream,2.5);
     path([-7,0,-2,6,8,-6],null,cream,4)
    }else{
     const cross='M-11 -9L10 12M-10 12L11 -11';
     path(cross,null,cream,10);path(cross,null,'#aa271c',6.5)
    }
   })
  })
 }
 beasts.forEach((b,i)=>{const spot=enemies.find(e=>e.boss&&e.type===i&&!e.dead)||b;at(X(spot.x),Y(spot.z),()=>{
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
  label(b.name.split(',')[0],0,48,30,k,'alegreya','#f3d9a1',7,'italic')
 })});
 const boat=(p,k)=>{
  at(X(p.x),Y(p.z),()=>{
   path('M-19 3H20L13 13H-11ZM-3 -17L-4 0H-17ZM1 -13L2 -1H14Z',k,cream,2);
   path('M-1 -16V5M-17 4H18',null,k,2.8)
  })
 };
 for(const e of enemies)if(Number.isFinite(e.x)&&!e.dead&&!e.boss)boat(e,'#a22222');
 if(!state.aboard&&hypot(player.x-state.boat.x,player.z-state.boat.z)>27)boat(state.boat,blue);
 if(goal)at(X(goal.x),Y(goal.z),()=>{
  circle(0,0,19,'#ffb92080','#9f4b11',4);
  path([0,-44,11,-33,0,-20,-11,-33],'#ffcf33',ink,3);
  path([0,-38,4,-33,0,-28,-4,-33],cream,null)
 });
 if(state.mark)at(X(state.mark.x),Y(state.mark.z),()=>{
  path('M0 0L-14 -20Q-21 -37 0 -42Q21 -37 14 -20Z','#bc261b',cream,3.4);
  circle(0,-27,6,cream,null)
 });
 at(X(player.x),Y(player.z),()=>{
  const arrow=[0,-26,16,16,0,9,-16,16];
  path(arrow,'#07d6da',cream,9);path(arrow,'#0fcace','#082e36',4);
  path([0,-19,0,7,10,11],'#04849c',null)
 },1,state.aboard?state.boat.a:state.angle);
 return event=>{
  const bounds=canvas.getBoundingClientRect();
  const x=((event.clientX-bounds.left)/bounds.width*W-660)/U,z=((event.clientY-bounds.top)/bounds.height*H-530)/V;
  return Math.abs(x)<=600&&Math.abs(z)<=600?{x:Math.round(x),z:Math.round(z)}:null
 }
}


