import * as T from 'three'

// Waterline models share geometry between spawns. The eye of the grapnel
// sits exactly at the origin, with its shank pointing down local -Y.
const {sin,cos,abs,min,max,PI}=Math,tau=2*PI,sides=[-1,1]
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=(p,q,k)=>p.clone().lerp(q,k)
const colors=new Map(),paint=k=>{
 if(k.isColor)return k
 if(!colors.has(k))colors.set(k,new T.Color(k))
 return colors.get(k)
}
const tint=(k,s)=>paint(k).clone().multiplyScalar(s)
const iron=0x29304a,steel=0x6a7790,edge=0xa9d2d7,tar=0x321f2a,bark=0x67332b,cedar=0xab562b,oak=0xe4944f,straw=0xeac079,linen=0xffefbf,
 gold=0xffb636,bright=0xffe892,umber=0xb9621e,coral=0xe44835,blue=0x13485b,aqua=0x1da8ac
const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
class Shape{
 constructor(){this.p=[];this.c=[]}
 tri(a,b,c,k){
  const co=paint(k)
  for(const p of [a,b,c]){this.p.push(p.x,p.y,p.z);this.c.push(co.r,co.g,co.b)}
 }
 quad(a,b,c,d,k){this.tri(a,b,c,k);this.tri(a,c,d,k)}
 // Sweep a rope or strut with parallel-transported cross-sections.
 tube(pts,rad,k,n=6,cap=true){
  let last,axis
  for(let i=0;i<pts.length;i++){
   const p=pts[i],t=pts[min(i+1,pts.length-1)].clone().sub(pts[max(0,i-1)]).normalize()
   if(!axis)axis=abs(t.y)>.9?V(1):V(0,1)
   const a=t.clone().cross(axis).normalize(),b=axis=a.clone().cross(t).normalize(),r=Array.isArray(rad)?rad[i]:rad,row=[]
   for(let j=0;j<n;j++){
    const u=tau*(j+.5)/n;row.push(p.clone().addScaledVector(a,r*cos(u)).addScaledVector(b,r*sin(u)))
   }
   for(let j=0;j<n;j++){
    const h=(j+1)%n
    if(last)this.quad(last[j],last[h],row[h],row[j],k)
    if(cap&&!i)this.tri(p,row[h],row[j],k)
    if(cap&&i===pts.length-1)this.tri(p,row[j],row[h],k)
   }
   last=row
  }
 }
 rod(a,b,r,k,n=6,end=r){this.tube([a,b],[r,end],k,n)}
 ring(map,r,k,n=12,m=5){
  this.tube(Array.from({length:n+1},(_,i)=>map(tau*i/n)),r,k,m,false)
 }
 rope(p,q,depth,r=.022,k=straw){
  this.tube(Array.from({length:7},(_,i)=>{
   const w=lerp(p,q,i/6);w.y-=depth*sin(PI*i/6);return w
  }),r,k,4,false)
 }
 mesh(mat=material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  g.computeVertexNormals();g.computeBoundingSphere()
  const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=mat===material;return o
 }
}
const assets=new Map()
function prop(id,make){
 if(!assets.has(id)){
  const obj=new T.Group(),a=new Shape(),l=new Shape()
  make(a,l);obj.add(a.mesh());if(l.p.length)obj.add(l.mesh(glow));assets.set(id,obj)
 }
 return assets.get(id).clone()
}
function badge(a,p,c){
 for(let j=0;j<8;j++){
  const u=tau*j/8,q=j%2?.55:1
  const arm=(d,r)=>p(sin(u+d)*r,cos(u+d)*r)
  a.tri(arm(-.43,.28),arm(0,q),p(0,0),c)
  a.tri(arm(.43,.28),arm(0,q),p(0,0),tint(c,.67))
 }
}
export function barrel(kind=0){
 const idx=(kind>>>0)%4
 return prop('flotsam'+idx,(a,l)=>{
  const k=[0xee5931,0x138b96,0x8c4eb4,0xae1935][idx]
  const n=14,step=tau/n
  const h=[-.39,-.14,.167,.46,.74,.975,1.14],r=[.49,.532,.589,.596,.571,.525,.497]
  for(let i=0;i<n;i++){
   const p=(j,u,e=0)=>V((r[j]+e)*sin((i+u)*step),h[j],(r[j]+e)*cos((i+u)*step))
   const shade=.96+.135*sin(i*7.61+idx)
   for(let j=1;j<h.length;j++){
    const c=tint(j===3||j===4?k:i%3===0?0xc87535:0xaf5629,shade)
    const cut=(u,f,e=.003)=>lerp(lerp(p(j-1,0,e),p(j-1,1,e),u),lerp(p(j,0,e),p(j,1,e),u),f)
    a.quad(p(j-1,.04),p(j-1,.95),p(j,.95),p(j,.04),c)
    a.quad(p(j-1,.95),p(j-1,1.04),p(j,1.04),p(j,.95),bark)
    if(j>=2&&j<6){
     const u=.18+.115*sin(i*6.79+j*21)
     a.tri(cut(u,.19,.007),cut(u+.071,.214,.007),cut(u,.8,.007),tint(c,1.6))
     a.tri(cut(.69,.33,.007),cut(.715,.75,.007),cut(.655,.64,.007),tint(c,.57))
    }
   }
   a.quad(p(6,0),p(6,1),p(6,1,-.068),p(6,0,-.068),oak)
  }
  for(const [y,R] of [[-.17,.571],[.154,.612],[.783,.609],[1.067,.553]]){
   const point=(h,u,s=0)=>V((R+s)*sin(u),h,(R+s)*cos(u))
   for(let j=0;j<n;j++){
    const stripe=(lo,hi,k,start=0,end=0)=>a.quad(point(lo,j*step,start),point(lo,(j+1)*step,start),point(hi,(j+1)*step,end),point(hi,j*step,end),k)
    stripe(y-.059,y+.047,j%2?iron:0x36394a);stripe(y+.047,y+.065,gold);stripe(y+.065,y+.078,bright,0,-.033);stripe(y-.07,y-.059,tar,-.03,0)
    if(j%2===0&&y>0)a.rod(point(y,j*step,-.012),point(y,j*step,.023),.036,gold,5,.026)
   }
  }
  // Lid slats follow the inner bevel.
  const lid=(u,j)=>V(.448*u,1.128,(j/3-1)*.448)
  a.rod(V(0,1.061,0),V(0,1.122,0),.47,tar,n)
  for(let i=0;i<6;i++){
   const e=j=>Math.sqrt(1-(j/3-1)**2)
   let j=i+.032,h=i+.968
   a.quad(lid(-e(j),j),lid(e(j),j),lid(e(h),h),lid(-e(h),h),i%2?oak:0xc87737)
  }
  a.rod(V(0,1.129),V(0,1.142),.288,k,12)
  badge(a,(x,z)=>V(x*.27,1.151,z*.27),linen)
  for(let i=0;i<4;i++){
   const u=(i+.5)*PI/2
   const p=(x,y,d)=>V(sin(u)*d+x*cos(u),y,cos(u)*d-x*sin(u))
   a.rod(p(0,.456,.534),p(0,.456,.612),.202,tar,10)
   a.rod(p(0,.456,.612),p(0,.456,.623),.184,gold,10)
   a.rod(p(0,.456,.623),p(0,.456,.632),.14,blue,10)
   badge(l,(x,y)=>p(x*.125,.456+y*.125,.637),bright)
  }
  for(const s of sides){
   for(let j=0;j<2;j++)a.tube([V(s*.506,.792,.313+j*.038),V(s*.58,.922,.125+j*.038),V(s*.538,.985,-.144+j*.038),V(s*.438,1.068,-.318+j*.038)],.022,j?straw:umber,4)
  }
 })
}
export function hook(){
 return prop('grapnel',a=>{
  a.ring(u=>V(.124*sin(u),.124*cos(u),0),.039,gold,12,6)
  a.rod(V(0,-.095),V(0,-.988),.073,steel,8,.098)
  for(let j=0;j<3;j++)a.rod(V(0,-.126-j*.069),V(0,-.181-j*.069),.097,j===1?straw:gold,8)
  a.rod(V(0,-.953),V(0,-1.093),.137,iron,8,.085)
  for(let j=0;j<4;j++){
   const u=tau*j/4+.48,p=(r,y,b=0)=>V(sin(u)*r+cos(u)*b,y,cos(u)*r-sin(u)*b)
   a.tube([p(0,-1.029),p(.184,-1.01),p(.352,-.922),p(.45,-.761),p(.47,-.61),p(.402,-.436)],[.056,.066,.059,.046,.039,.004],j%2?steel:iron,7)
   for(const s of sides)a.tri(p(.469,-.65),p(.407,-.418),p(.366,-.656,.116*s),s===1?edge:steel)
   a.rod(p(.457,-.694),p(.464,-.63),.049,gold,6)
  }
 })
}
function vectorPennant(a,point,c,torn=false){
 const n=12
 for(let i=0;i<n;i++)for(let j=0;j<5;j++){
  if(torn&&((i===11&&(j===1||j===3))||(i>9&&j===0)))continue
  const p=(x,y)=>point(x/n,y/5,0)
  a.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),tint(j===0||j===4?linen:c,.95+.11*cos(i*1.04)))
 }
 if(torn){
  for(const d of sides){
   const q=(x,y)=>point(x,y,d*.043)
   for(let j=0;j<12;j++){
    const p=(u,r)=>q(.467+.76*r*sin(u),.5+r*cos(u))
    const u=j*tau/12,v=(j+1)*tau/12
    a.quad(p(u,.159),p(u,.276),p(v,.276),p(v,.159),j%3===0?gold:linen)
   }
  }
 }else for(let i=0;i<2;i++)for(const s of sides)for(const d of sides){
  const arrow=(f,m)=>point(.162+i*.3+.14*(f+m),.5+.275*s*(1-f),d*.029)
  for(let j=0;j<4;j++)a.quad(arrow(j*.25,0),arrow(j*.25,1),arrow((j+1)*.25,1),arrow((j+1)*.25,0),bright)
 }
}
export function buoy(color=0xf65e2d){
 return prop('mark'+color,(a,l)=>{
  const pos=y=>V(0,y)
  const rings=[[-.42,.51,tar],[-.116,.84,iron],[.108,.96,gold],[.19,.96,iron],[.27,.96,linen],[.52,.84,color],[.8,.74,color],[.863,.72,gold],[1.12,.51,linen],[1.41,.4,color],[1.49,.43,iron],[1.576,.39,gold],[1.61,.14,blue]]
  for(let i=1;i<rings.length;i++){
   const [y,r,c]=rings[i],[h,u]=rings[i-1]
   a.rod(pos(h),pos(y),u,c,12,r)
  }
  a.ring(u=>V(.93*sin(u),.342,.93*cos(u)),.06,straw,12,5)
  a.rod(pos(1.47),pos(4.62),.111,blue,8,.075)
  for(let i=0;i<4;i++){
   const q=i*PI/2,p=(r,y,d=0)=>V(r*sin(q)+d*cos(q),y,r*cos(q)-d*sin(q))
   a.rod(p(.606,.98),p(.065,2.13),.038,iron,5)
   a.rod(p(.302,2.68),p(.241,3.241),.025,iron,4)
   a.tri(p(.98,.28),p(.86,.508,-.184),p(.86,.508,.184),blue)
  }
  a.rod(pos(2.567),pos(2.7),.184,iron,8,.374)
  a.rod(pos(2.7),pos(2.753),.358,gold,8)
  l.rod(pos(2.756),pos(3.21),.241,0xfffc8e,8,.207)
  a.rod(pos(3.21),pos(3.43),.34,iron,8,.141)
  a.rod(pos(4.591),pos(4.81),.13,gold,8,.042)
  a.rod(pos(4.52),pos(4.61),.138,linen,7)
  vectorPennant(a,(x,v,d)=>V(.04+x*1.7-.41*(1-abs(v*2-1))*x**5,4.52-v*.916+.097*sin(x*5),.17*sin(x*6)+d),color)
 })
}

// Split-board construction. Grain, nail heads and peeled paint sit against
// the tilted top plane and never move independently of their plank.
function board(a,center,yaw,roll,width,length,tone,fractured=false){
 const p=(u,v,h=0)=>{
  const x=width*u,z=length*v
  return V(center.x+cos(yaw)*x+sin(yaw)*z,center.y+roll*v+h,center.z-sin(yaw)*x+cos(yaw)*z)
 }
 const tip=fractured?.365:.5
 a.quad(p(-.5,-.5),p(.5,-.5),p(.5,tip),p(-.5,tip),tone)
 for(const s of sides){
  a.quad(p(.5*s,-.5),p(.5*s,tip),p(.5*s,tip,-.124),p(.5*s,-.5,-.124),tint(tone,s===1?.71:.55))
  let end=s<0?-.5:tip
  a.quad(p(-.5,end),p(.5,end),p(.5,end,-.124),p(-.5,end,-.124),bark)
 }
 if(fractured)for(let j=0;j<4;j++){
  const u=j/4-.5,m=p(u+.123,tip+.104+.071*sin(j*4.74))
  a.tri(p(u,tip),p(u+.26,tip),m,j%2?oak:tone)
  a.tri(p(u+.25,tip),p(u+.25,tip,-.124),m,bark)
 }
 for(let i=0;i<5;i++){
  const k=.189*i-.409,f=.105*sin(i*12585.44+center.x)
  a.tri(p(k,-.4+f,.004),p(k+.074,-.4+f,.004),p(k+.018,.25+f,.004),tint(tone,i%2?1.32:.63))
 }
 if(width>.26)for(const e of [-.37,.275]){
  const u=.29*sin(e*59)
  a.rod(p(u,e,.004),p(u,e,.015),.026,iron,5)
 }
}
export function raft(){
 return prop('rescue',a=>{
  // Pine logs with bleached end grain tied into a surviving hatch cover.
  for(let i=-3;i<=3;i++){
   const x=i*.51,reach=2.15+.196*sin(i*29.31)
   a.rod(V(x,.074,-reach),V(x,.074,reach),.272,i%2?bark:cedar,9)
   for(const s of sides){
    a.rod(V(x,.074,reach*s),V(x,.074,(reach+.023)*s),.217,oak,9)
    a.rod(V(x,.074,(reach+.023)*s),V(x,.074,(reach+.034)*s),.112,cedar,8)
    for(let j=0;j<2;j++)a.ring(u=>V(x+.291*sin(u),.083+.291*cos(u),s*(1.72+j*.079)),.038,j?straw:umber,8,4)
   }
  }
  for(let i=-4;i<=4;i++)board(a,V(0,.48,i*.372),PI/2,0,.368,3.54+.22*sin(i*48),i===-3?blue:i%2?cedar:0xc98643)
  const mast=(y,r=0)=>V(-1.07+r,y,-1.23)
  a.rod(mast(.072),mast(3.77),.142,bark,8,.079)
  a.rod(mast(3.17,-.54),mast(3.03,1.67),.076,cedar,6,.053)
  for(const s of sides){
   a.rope(mast(3.515),V(s*1.52,.493,-1.53),.14,.029,straw)
   a.rope(mast(3.52),mast(s<0?3.16:3.05,s<0?-.513:1.602),.06,.023,bark)
  }
  a.rope(mast(3.31),V(-1.65,.503,1.53),.3,.032,straw)
  for(let j=0;j<4;j++)a.rod(mast(.51+j*.072),mast(.584+j*.072),.165,j%2?straw:umber,7)
  vectorPennant(a,(x,y,d)=>V(-1.054+x*1.546,3.047-y*1.08-x*.074,-1.26-.173*sin(y*PI)+.121*sin(x*6)+d),coral,true)
  a.ring(u=>V(1.11+.421*sin(u),.547,-.911+.421*cos(u)),.101,linen,16,6)
  for(let i=0;i<4;i++){
   const p=(q,r=.421)=>V(1.11+sin(q)*r,.547,-.911+cos(q)*r)
   a.tube([p(i*PI/2-.23),p(i*PI/2),p(i*PI/2+.23)],.115,coral,6)
  }
  a.rod(V(-1.34,.523,.916),V(.186,.526,1.354),.037,bark,6)
  a.rod(V(.186,.526,1.354),V(.792,.524,1.51),.066,blue,5,.149)
  a.rod(V(.792,.524,1.51),V(.884,.519,1.521),.15,gold,5,.106)
 })
}
export function wreckage(){
 return prop('wreckage',a=>{
  for(let i=0;i<9;i++){
   const q=i*2.39,r=i<4?1.24:2.7+.17*sin(i*3)
   board(a,V(sin(q)*r,.116+.068*cos(i*65),cos(q)*r),q+PI*.5+.43*sin(i*5.31),.251*sin(i*17),.25+.197*(.5+.5*cos(i*4.66)),i<5?2.36:1.42,i%4===2?blue:i%2?cedar:oak,true)
  }
  const mast=u=>V(-2.39+u*4.7,-.142+u*.802,.58-u*1.17)
  a.rod(mast(0),mast(1),.213,cedar,8,.156)
  for(let i=0;i<3;i++)a.rod(mast(.786+i*.043),mast(.822+i*.043),.185,i%2?straw:bark,7)
  for(let i=0;i<6;i++)a.rod(mast(.954),mast(1.07+.039*sin(i*5)).add(V(.014,.196*cos(i*1.047),.19*sin(i*1.047))),.071,i%2?oak:bark,4,.008)
  a.rope(mast(.852),V(-.24,.09,1.34),.191,.035,straw)
  a.rope(mast(.55),V(-.87,.072,-1.431),.152,.028,tar)
  a.rod(V(.72,.091,-1.9),V(.52,.381,.96),.079,bark,6)
  const rag=(u,v)=>V(.67+u*1.51,.396-.194*v+.047*sin(u*11)+.21*u,-v*(1.22+.293*sin(u*11))-.4*u)
  for(let i=0;i<10;i++)for(let j=0;j<5;j++){
   if((i===4||i===7)&&j>2)continue
   a.quad(rag(i/10,j/5),rag((i+1)/10,j/5),rag((i+1)/10,(j+1)/5),rag(i/10,(j+1)/5),tint(j===1?coral:linen,.87+.11*cos(i*7.61)))
  }
 })
}
