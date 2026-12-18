import * as T from 'three';

// Hull panels, bent spars, canvas and sea creatures are lofted directly into
// colored triangle batches. Repeated ships share geometry and shadow resources.
const {sin,cos,PI,max,min,abs,sqrt}=Math, tau=2*PI;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), mix=(a,b,t)=>a.clone().lerp(b,t);
const up=v(0,1,0), right=v(1), col=new Map();
const color=c=>{ if(c.isColor)return c; if(!col.has(c))col.set(c,new T.Color(c));return col.get(c) };
const shade=(c,k)=>color(c).clone().multiplyScalar(k);
const timber=0x8e4524, plank=0xab5b32, rail=0x522733, oak=0x673329, tar=0x292138, trim=0xf6b144, brass=0xbf652e, highlight=0xffe9a1, rope=0x794435, linen=0xffebba, steel=0x49405a;
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const lampMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const all=[-1,1];
class Batch{
 constructor(){ this.p=[];this.c=[];this.uv=[]; this.w=[0,0] }
 tri(a,b,c,k){
  const co=color(k);
  for(const d of [a,b,c]) {
   this.p.push(d.x,d.y,d.z); this.c.push(co.r,co.g,co.b);
   const uv=d.wind||this.w;
   this.uv.push(uv[0],uv[1]);
  }
 }
 q(a,b,c,d,k){this.tri(a,b,c,k);this.tri(c,d,a,k)}
 // Tapered cross-sections, including curved ribs, cables and claws.
 tube(path,r,k,n=6,cap=true){
  let last,axis;
  for(let i=0;i<path.length;i++){
   const p=path[i], rad=Array.isArray(r)?r[i]:r;
   const tangent=path[min(path.length-1,i+1)].clone().sub(path[max(0,i-1)]).normalize();
   if(!axis)axis=abs(tangent.y)>.96?right:up;
   const x=tangent.clone().cross(axis).normalize(),y=axis=x.clone().cross(tangent).normalize();
   const row=[];
   for(let j=0;j<n;j++){
    const a=tau*(j+.5)/n;
    const d=p.clone().addScaledVector(x,rad*cos(a)).addScaledVector(y,rad*sin(a));
    d.wind=p.wind;row.push(d);
   }
   for(let j=0;j<n;j++){
    const u=(j+1)%n;
    if(last)this.q(last[j],last[u],row[u],row[j],k);
    if(cap&&i===0)this.tri(p,row[u],row[j],k);
    if(cap&&i===path.length-1)this.tri(p,row[j],row[u],k)
   }
   last=row;
  }
 }
 rod(a,b,r,k,n=6,r2=r){this.tube([a,b],[r,r2],k,n)}
 cord(a,b,slack=.09,r=.025,k=rope,wave=0){
  const path=[];
  for(let j=0;j<7;j++){
   const u=j/6,p=mix(a,b,u);
   p.y-=slack*sin(u*PI);p.wind=[wave*sin(u*PI),0];path.push(p)
  }
  this.tube(path,r,k,3,false)
 }
 box(x,y,z,w,h,d,k){
  const p=(a,b,c)=>v(x+a*w*.5,y+b*h*.5,z+c*d*.5);
  for(const s of all){
   this.q(p(s,1,1),p(s,-1,1),p(s,-1,-1),p(s,1,-1),k);
   this.q(p(1,s,1),p(-1,s,1),p(-1,s,-1),p(1,s,-1),k);
   this.q(p(1,1,s),p(-1,1,s),p(-1,-1,s),p(1,-1,s),k);
  }
 }
 oval(x,y,z,a,b,c,k,n=10,m=6,lean=0){
  let last;
  for(let j=0;j<=m;j++){
   const lat=PI*(j/m-.5), row=[];
   for(let i=0;i<n;i++){
    const lon=tau*i/n;
    row.push(v(x+a*cos(lon)*cos(lat)+lean*sin(lat),y+b*sin(lat),z+c*sin(lon)*cos(lat)))
   }
   if(last)for(let i=0;i<n;i++){
    const f=(i+1)%n;
    this.q(last[i],last[f],row[f],row[i],k);
   }
   last=row
  }
 }
 mesh(material=mat,wind=false){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  if(wind)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
  g.computeVertexNormals();
  const o=new T.Mesh(g,material);o.castShadow=material!==lampMat;o.receiveShadow=o.castShadow;
  return o;
 }
}
function animateWind(mesh,group){
 const m=mat.clone(), clock={value:0},speed={value:0};
 m.onBeforeCompile=shader=>{
  shader.uniforms.seaTime=clock;shader.uniforms.seaSpeed=speed;
  shader.vertexShader='uniform float seaTime, seaSpeed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float gust = sin(seaTime*3.1+position.y*1.35+position.x*1.2);
   if(uv.y>0.5){
    transformed.x += uv.x*(.52*sin(seaTime*5.-position.z*3.4)+.26*sin(position.z*5.-seaTime*8.+position.y*2.));
    transformed.y += uv.x*.12*gust;
   } else {
    transformed.z += uv.x*(.12*gust-.41*seaSpeed);
    transformed.x += .048*uv.x*sin(seaTime*2.+position.y);
   }
  `);
 };
 mesh.material=m;
 group.userData.animate=(t,k=0)=>{clock.value=t;speed.value=k}
}
const sailColors=[0xffe4a6,0x08747d,0xcd343d,0x28375c];
function emblem(b,point,enemy,ink,u=.52,y=.51,sc=.45){
 let depth=.066; const p=(i,j)=>point(u+i*sc*(enemy?.68:1),y+j*sc,depth);
 const patch=(c,...a)=>{
  const mid=(d,e)=>[(d[0]+e[0])/2,(d[1]+e[1])/2];
  const seg=(d,e,f,n)=>{
   if(n===0){b.tri(p(...d),p(...e),p(...f),c);return}
   const x=mid(d,e),z=mid(e,f),y=mid(f,d);
   seg(d,x,y,n-1);seg(x,e,z,n-1);seg(y,z,f,n-1);seg(x,z,y,n-1)
  };
  for(let i=2;i<a.length;i++)seg(a[0],a[i-1],a[i],enemy&&c!==tar?2:1)
 };
 const dot=(x,y,r,k,n=10)=>{
  for(let i=0;i<n;i++){
   const coord=j=>p(x+r*cos(tau*j/n),y+r*sin(tau*j/n));
   b.tri(p(x,y),coord(i),coord(i+1),k)
  }
 }
 if(enemy){
  for(const s of all) {
   patch(ink,[-.39*s,-.28],[-.34*s,-.33],[.4*s,.3],[.35*s,.35]);
   dot(.37*s,.33,.06,ink);dot(.37*s,-.31,.06,ink)
  }
  depth=.085;dot(0,-.07,.3,ink);
  patch(ink,[-.18,.06],[.18,.06],[.15,.28],[-.15,.28]);
  depth=.176;for(const s of all)patch(tar,[.025*s,-.083],[.242*s,-.172],[.19*s,.031],[.079*s,.046])
  patch(tar,[0,.037],[-.059,.14],[.059,.14]);for(const x of [-.055,.055])patch(tar,[x,.168],[x-.017,.288],[x+.017,.288])
 }else{
  // Flying frigatebird framing a compass rose.
  for(const s of all){
   patch(ink,[0,.08],[s*.21,-.26],[s*.49,-.34],[s*.27,-.16]);
   patch(ink,[0,.08],[s*.44,-.16],[s*.24,.05]);
   patch(ink,[0,.08],[s*.3,.08],[s*.14,.16]);
   patch(ink,[0,.03],[s*.11,.14],[0,.49]);
  }
  patch(trim,[0,-.5],[.05,-.3],[0,-.11],[-.05,-.3]);
  patch(trim,[-.15,-.3],[0,-.36],[.15,-.3],[0,-.24]);
 }
}
function canvas(b,top,z,w,h,base,enemy,mark,torn=false){
 const point=(u,y,front=0)=>{
  const i=u*2-1,curve=sin(PI*y),billow=(1-.36*i*i)*curve;
  const p=v(w*i*(1-.09*y-.055*curve),top-h*y+.31*(1-i*i)*y,
    z-.12-.69*billow+.085*y+.028*sin(u*PI*12)*curve+front);
  p.wind=[billow+.14*y,0];return p
 };
 const nx=16,ny=7;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const u=i/nx,d=(i+1)/nx;
  if(torn&&((j>=4&&i===4)||(j>4&&i===10)||(j>2&&i===13)||(i<2&&j>3)))continue;
  const tornY=(s,J)=>torn&&J===ny?1-.11*(1+sin(s*42))-.055*cos(s*75):J/ny;
  const c=shade(base,(.77+.22*sin(.45+j*.54))*(1-.065*(i%2)+.028*sin(i*458)));
  b.q(point(u,j/ny),point(d,j/ny),point(d,tornY(i+1,j+1)),point(u,tornY(i,j+1)),c)
  if(j===0||j===ny-1&&!torn){
   const y=j===0?.025:.91;
   b.q(point(u,y,.018),point(d,y,.018),point(d,y+.028,.018),point(u,y+.028,.018),enemy?trim:base===sailColors[0]?0xce6943:trim);
  }
  if(j%2===0&&i%3===0)b.tri(point(u,j/ny,.022),point(u+.006,j/ny,.022),point(u,(j+.75)/ny,.022),shade(c,.76))
 }
 if(mark&&!torn)emblem(b,point,enemy,base===sailColors[0]?0x143d51:linen,.5,.5,.73);
 if(enemy&&!torn&&(mark||w===3.25))emblem(b,(u,y,d)=>point(u,y,-d),true,linen,.5,.5,.73)
 if(!torn)for(const x of [0,1]){
  const path=[];for(let i=0;i<=ny;i++)path.push(point(x,i/ny));
  b.tube(path,.026,brass,3,false)
 }
}
function flag(b,y,z,k,enemy){
 const p=(i,j)=>{
  const a=v(.18*sin(6*i),y-j*1.03+.09*sin(i*8),z+.04+2.55*i-.45*(1-abs(j*2-1))*i**6);
  a.wind=[i,1];return a
 };
 for(let i=0;i<14;i++)for(let j=0;j<4;j++)b.q(p(i/14,j/4),p((i+1)/14,j/4),p((i+1)/14,(j+1)/4),p(i/14,(j+1)/4),j===3?trim:k);
 const side=(i,j,d)=>{const a=p(i,j);a.x+=d*.18;return a};
 emblem(b,side,enemy,linen,.39,.39,.55)
}
function mast(a,b,z,top,width,base,enemy,main,extra){
 a.rod(v(0,1.56,z),v(0,top,z),main?.18:.14,timber,9,.077);
 for(const y of [1.86,2.1,top-1.6,top-.12])a.rod(v(0,y-.09,z),v(0,y+.09,z),y<3?.225:.124,brass,9)
 a.oval(0,top,z,.135,.18,.135,trim,6,4)
 let lower=main&&extra?4:3.38, yard=top-1.68;
 if(main&&extra)yard=top-4.39;
 const sail=(y,w,h,mark)=>{
  a.rod(v(-w-.35,y,z-.13),v(w+.35,y,z-.13),.082,oak,7);
  for(const s of all){
   a.rod(v(s*(w+.13),y,z-.13),v(s*(w+.25),y,z-.13),.102,trim,7);
   b.cord(v(0,y+1.15,z),v(w*s,y,z-.13),.08,.025,rope,.23)
   b.cord(v(w*s,y,z-.13),v(w*s*.95,y-h,z),.14,.026,rope,.23)
   b.cord(v(w*.91*s,y-h,z),v(s*1.9,2.1,z+.8),.13,.027,rope,.42)
  }
  canvas(b,y,z,w,h,base,enemy,mark)
 };
 sail(yard,width,yard-lower,main)
 if(main&&extra)sail(top-1.45,width*.73,2.6,false);
 if(main){
  flag(b,top-.05,z,enemy?0xa82b43:base===sailColors[2]?0x122644:0xc9283d,enemy)
  const cy=yard+.52;
  a.rod(v(0,cy-.39,z),v(0,cy,z),.27,oak,11,.59);
  a.rod(v(0,cy-.09,z),v(0,cy+.04,z),.6,trim,11)
 }
 for(const s of all){
  const head=v(0,yard+.08,z),tails=[];
  for(let i=0;i<4;i++){
   const foot=v(s*2.12,1.95,z+.4+i*.49);
   a.rod(head,foot,.032,tar,4);tails.push(foot)
  }
  for(let j=0;j<11;j++)a.rod(mix(tails[0],head,j/13),mix(tails[3],head,j/13),.021,rope,3);
  b.cord(head,v(s*2,2,z-1.9),.16,.031,rope,.47)
  b.cord(v(0,top-.35,z),v(s*1.55,2.48,5.83),.2,.03,tar,.38)
 }
}
// Stations from the cutwater to the transom [fore/aft, beam, sheer].
const stations=[[-7.16,.03,.76],[-6.58,.65,.49],[-5.81,1.27,.24],[-4.7,1.72,.09],[-3.4,1.99,0],[-1.85,2.14,0],[0,2.2,0],[1.8,2.17,0],[3.3,2.12,.08],[4.3,2.07,.42],[5.3,1.97,.46],[6.1,1.79,.52]];
const sections=[
 [-1.25,.04,tar],[-.65,.53,oak],[-.24,.81,timber],[.08,.91,0x972f30],
 [.35,.96,plank],[.62,.99,timber],[.94,1,oak],[1.28,1,plank],[1.6,.98,timber],[1.74,.966,rail]
];
function station([z,x,h],s,j){
 const [y,m]=sections[j];
 return v(x*m*s,y+h*(1-(1-j/9)**2),z)
}
function hull(a,b,l,paint,tier,ruin){
 const rows=ruin?stations.slice(6):stations;
 const coaming=shade(paint,.66), band=ruin?brass:trim;
 for(const s of all){
  let prev;
  for(let i=0;i<rows.length;i++){
   const line=sections.map((_,j)=>station(rows[i],s,j));
   if(prev){
    for(let j=1;j<line.length;j++){
     const top=j===8, base=top?paint:sections[j][2], k=shade(base,.92+.16*sin(j*31+i*25));
     const p=prev[j-1],q=prev[j],r=line[j],d=line[j-1];
     a.q(p,q,r,d,k);
     // Brushed highlights, dark seams and pegged joints.
     const edge=mix(p,q,.91),tail=mix(d,r,.91); edge.x+=s*.017;tail.x+=s*.017;
     const upperA=q.clone(),upperB=r.clone();upperA.x+=s*.017;upperB.x+=s*.017;
     if(j>=4){
      a.q(edge,upperA,upperB,tail,j===6||j===8?band:shade(k,.42));
      const mark=(x,y)=>{const t=mix(mix(p,q,y),mix(d,r,y),x);t.x+=s*.025;return t};
      const h=.52+.28*sin(i*7+j);
      a.tri(mark(.14,h),mark(.85,h+.12),mark(.49,h+.2),shade(k,1.35));
      if(i%2===0)a.q(mark(.01,.3),mark(.01,.52),mark(.05,.52),mark(.05,.3),tar);
     }
    }
   }else if(ruin){
    for(let j=1;j<line.length;j++){
     const p=line[j-1],q=line[j],edge=mix(p,q,.34);
     edge.z=-.42-1.42*(.5+.5*cos(j*32+s*4));edge.x+=s*.31;
     const tip=mix(q,edge,.57); tip.z+=.24;tip.y+=.05;
     a.q(p,q,tip,edge,j===8?paint:sections[j][2]);
     const mid=mix(edge,tip,.51);mid.z-=.44;
     a.tri(edge,tip,mid,plank);
     a.rod(p,edge,.055,oak,4,.025)
    }
   }
   if((!ruin&&[2,4,7,9,11].includes(i))||ruin&&i%2===0)
    a.tube(line.slice(3),.066,oak,4);
   const p=line[9], top=p.clone().add(v(0,.49,0));
   if(!(ruin&&i<2)){
    a.rod(p,top,.079,rail,5);
    a.rod(top.clone().add(v(0,-.055,0)),top,.102,band,6)
    if(prev){
     const q=prev[9],high=q.clone().add(v(0,.49,0));
     a.rod(p,q,.108,band,6);
     a.rod(top,high,.085,rail,6);
     a.rod(top.clone().add(v(0,.033,0)),high.clone().add(v(0,.033,0)),.066,band,5);
     b.cord(mix(p,top,.62),mix(q,high,.62),.062,.026,rope,.09);
     if(!ruin&&rows[i][0]>-4.1&&rows[i][0]<3){
      const other=p.clone().add(v(-s*.41,0,0));a.rod(other,top,.061,oak,5);
     }
    }
   }
   prev=line;
  }
  // Cannon muzzles and brass-rimmed gunports.
  const ports=ruin?[1.6]:tier===2?[-3.5,-1.9,-.35,1.2,2.8]:tier===1?[-2.8,-1,1,2.8]:[-2.25,0,2.25];
  for(const z of ports){
   const x=(2.18-.014*z*z),y=1.1;
   a.box(s*x,y,z,.11,.73,.77,brass);
   a.box(s*(x+.046),y,z,.12,.58,.63,tar);
   a.rod(v(s*x,y,z),v(s*(x+.53),y+.052,z),.225,steel,9,.163);
   a.rod(v(s*(x+.44),y+.041,z),v(s*(x+.56),y+.055,z),.197,brass,9);
   a.rod(v(s*(x+.55),y+.053,z),v(s*(x+.57),y+.058,z),.151,tar,9)
   a.box(s*(x+.12),y+.365,z,.29,.08,.8,paint);
  }
  // Raised aft rail and gold scrollwork.
  a.tube([v(s*2.08,1.14,3.8),v(s*2.22,1.63,4.27),v(s*2.05,1.86,5.25),v(s*1.85,2.21,6.12)],.085,band,6);
  a.tube([v(s*1.84,.22,5.9),v(s*1.9,.8,5.88),v(s*2.15,1.84,5.33),v(s*2.1,2.27,5.27)],[.15,.18,.13,.06],oak,5)
  a.oval(s*2.09,1.91,5.32,.11,.13,.13,trim,6,3)
 }
 // Deck boards lofted to hull. Truncated and splintered at the fracture.
 for(let i=0;i<16;i++){
  const p=(j,u)=>{
   const [z,w,h]=rows[j];
   return v((u/8-1)*w*.963,1.65+h,z)
  };
  for(let j=1;j<rows.length;j++){
   const k=shade(0xd68648,.91+.11*sin(i*81+j*.23));
   a.q(p(j-1,i),p(j,i),p(j,i+1),p(j-1,i+1),k);
   const seam=(j,h)=>{const t=p(j,h);t.y+=.011;return t};
   a.q(seam(j-1,i),seam(j,i),seam(j,i+.048),seam(j-1,i+.048),shade(timber,.75));
   if((j+i)%3===1){
    const t=mix(seam(j-1,i+.12),seam(j,i+.12),.12);
    a.tri(t,seam(j,i+.16),t.clone().add(v(.025,.003,.19)),shade(k,1.24))
   }
  }
  if(ruin){
   const p1=p(0,i),p2=p(0,i+1),end=mix(p1,p2,.43);
   end.z-=.31+(1+cos(i*65))*.72;end.y-=.7*cos(i*19);
   a.tri(p1,p2,end,i%2?plank:timber);a.rod(p1,end,.051,oak,4,.014)
  }
 }
 const rear=rows[rows.length-1];
 for(let j=1;j<sections.length;j++){
  const p=(s,J)=>station(rear,s,J);
  a.q(p(1,j-1),p(-1,j-1),p(-1,j),p(1,j),j>5?coaming:sections[j][2])
 }
 a.box(0,1.21,6.12,3.53,.125,.23,band);
 a.box(0,2.19,6.11,3.72,.17,.27,rail);
 a.box(0,2.29,6.16,3.8,.075,.22,band);
 a.box(0,2.66,6.13,3.65,.13,.14,band);
 for(let i=-3;i<=3;i++)a.box(i*.51,2.46,6.1,.066,.4,.083,rail)
 for(let i=-2;i<=2;i++){
  const x=i*.596,y=1.7+.054*cos(i*1.4);
  a.box(x,y,6.16,.536,.768,.13,brass);
  (ruin?a:l).box(x,y,6.24,.45,.646,.06,ruin?tar:0xffbc47);
  a.box(x,y,6.29,.49,.063,.05,rail);
  a.box(x,y,6.29,.061,.67,.05,rail);
  a.box(x,y+.391,6.22,.55,.055,.12,band)
 }
 a.box(0,.32,6.21,.23,1.95,.32,oak);
 a.rod(v(0,.8,6.26),v(0,-.65,6.71),.19,timber,5,.36)
 for(const s of all){
  const x=s*1.72;
  a.rod(v(x*.96,1.12,6.2),v(x,2.79,6.2),.118,rail,6)
  a.tube([v(s*.09,.86,6.22),v(s*.74,.97,6.22),v(s*1.62,1.31,6.22)],[.088,.055,.07],band,5);
  if(!ruin)lantern(a,l,x,3.05,6.17,1)
 }
}
function lantern(a,l,x,y,z,r){
 const p=h=>v(x,y+h*r,z);
 a.rod(p(-.34),p(-.22),.15*r,rail,6,.22*r)
 a.rod(p(.23),p(.41),.29*r,brass,6,.09*r);
 a.rod(p(.41),p(.48),.075*r,trim,5);
 l.rod(p(-.24),p(.23),.158*r,0xffdb72,6,.203*r);
 for(let j=0;j<4;j++){
  const u=tau*(j+.5)/4,axis=v(cos(u),0,sin(u));
  a.rod(p(-.24).addScaledVector(axis,.17*r),p(.23).addScaledVector(axis,.218*r),.022*r,tar,4)
 }
}
function wheel(a){
 const p=(u,r,z=3.97)=>v(cos(u)*r,3.05+sin(u)*r,z)
 a.rod(v(0,1.92,3.81),v(0,3.16,3.81),.14,oak,6);
 for(let j=0;j<12;j++){
  const u=tau*j/12;
  a.rod(p(u,.09),p(u,.575),.038,timber,5);
  a.rod(p(u,.49),p(u,.554),.052,trim,5);
  a.rod(p(u,.43),p(tau*(j+1)/12,.43),.061,oak,6)
 }
 a.rod(p(0,0,3.8),p(0,0,4.1),.115,trim,9)
 a.rod(p(0,0,4.1),p(0,0,4.13),.069,tar,8)
}
function bow(a,b,top,mastZ,base,enemy){
 a.tube([v(0,-.74,-6.32),v(0,.8,-7.07),v(0,2.29,-7.33),v(0,3.04,-7.5)],[.09,.22,.21,.084],rail,6);
 a.rod(v(0,2.08,-5.17),v(0,3.32,-9.6),.131,timber,8,.073);
 for(let i=0;i<6;i++)a.rod(v(0,2.69+i*.09,-7.37-i*.316),v(0,2.73+i*.09,-7.51-i*.316),.139,i%2?rope:trim,7)
 for(const s of all)b.cord(v(0,3.32,-9.6),v(s*1.74,2.21,-4.76),.27,.031,rope,.3);
 b.cord(v(0,3.32,-9.6),v(0,top-.24,mastZ),.11,.04,tar,.32)
 // Staysail with piping, dipping under the foreyard.
 const A=v(0,3.38,-9.17),B=v(0,top-1.29,mastZ-.73),C=v(0,3.26,mastZ-1.11);
 const p=(u,t)=>{
  const d=mix(mix(A,C,u),B,t);const f=sin(u*PI)*sin(t*PI);
  d.x+=.52*f+.08*t;d.wind=[f+.09,1];return d
 }
 for(let i=0;i<9;i++)for(let j=0;j<5;j++)b.q(p(i/9,j/5),p((i+1)/9,j/5),p((i+1)/9,(j+1)/5),p(i/9,(j+1)/5),shade(base,.87+.09*(i%2)));
 for(let j=0;j<5;j++)b.rod(p(0,j/5),p(0,(j+1)/5),.045,trim,4)
 // Brass frigatebird figurehead, with overlapping flight feathers.
 a.tube([v(0,.83,-7.17),v(0,1.54,-7.55),v(0,2.04,-7.71),v(0,2.13,-8.19),v(0,1.96,-8.29)],[.09,.27,.15,.117,.01],trim,8);
 a.oval(0,2.065,-7.8,.196,.183,.22,trim,7,4);
 for(const s of all){
  a.oval(s*.17,2.128,-7.817,.041,.046,.048,tar,5,3);
  for(let i=0;i<6;i++){
   const t=i/6;
   a.tube([v(0,1.66,-7.53),v(.65*s,2.06-.51*t,-7.21+.53*t),v(s*(1.21+.36*t),2.69-1.26*t,-6.38+.69*t)],[.15,.17,.003],i%2?trim:0xf49125,5)
  }
 }
}
const fleet=new Map();
export function ship({tier=0,sail=0,enemy=false}={}){
 const id=[tier,sail,enemy].join(':');
 const scale=1+tier*.1;
 if(!fleet.has(id)){
  const a=new Batch(),b=new Batch(),l=new Batch(),root=new T.Group();
  const base=enemy?0x272438:sailColors[sail],paint=enemy?0x992238:[0x10556b,0x114456,0x27304f,0x17475d][sail];
  hull(a,b,l,paint,tier,false);wheel(a);
  const mz=tier===0?-.75:.63,mt=tier===0?10.3:12.18;
  mast(a,b,mz,mt,tier===0?3.77:4.2,base,enemy,true,tier>0);
  if(tier>0)mast(a,b,-3.42,9.21,3.25,enemy?0x9b2739:base,enemy,false,false);
  bow(a,b,tier>0?9.21:mt,tier>0?-3.42:mz,base,enemy);
  b.cord(v(0,mt,mz),v(0,tier>0?9.21:3,tier>0?-3.42:-6.73),.39,.033,rope,.41);
  if(tier===2){
   a.rod(v(0,2.13,5.79),v(0,7.23,5.79),.119,oak,7,.065);
   flag(b,7.2,5.79,enemy?0x9b2739:paint,enemy);
   for(const s of all)b.cord(v(0,6.15,5.79),v(s*1.89,2.44,4.39),.16,.028,rope,.35);
   b.cord(v(0,7.13,5.79),v(0,mt-.23,mz),.38,.028,tar,.4);
  }
  for(const s of all){
   a.box(s*1.37,1.83,-1.38,.53,.35,1.12,oak)
   a.rod(v(s*1.25,2.12,-1.38),v(s*2.39,2.22,-1.38),.184,steel,8,.12);
   a.rod(v(s*2.29,2.21,-1.38),v(s*2.41,2.22,-1.38),.152,brass,8)
   a.rod(v(s*1.57,2.1,-4.81),v(s*1.57,2.39,-4.81),.056,rail,6)
   lantern(a,l,s*1.57,2.6,-4.81,.73);
   // Boarding stairs to the quarterdeck.
   for(let j=0;j<4;j++)a.box(s*1.02,1.79+j*.093,3.32+j*.248,.74,.114,.28,timber)
  }
  root.add(a.mesh(),b.mesh(mat,true),l.mesh(lampMat));root.scale.setScalar(scale);fleet.set(id,root)
 }
 const o=fleet.get(id).clone();
 animateWind(o.children[1],o);
 o.userData.helm=v(0,2.085,4.58).multiplyScalar(scale);
 o.userData.deckY=1.65*scale;
 return o
}
export function wreck(){
 const root=new T.Group(),body=new T.Group(),a=new Batch(),b=new Batch(),l=new Batch();
 hull(a,b,l,0x337078,1,true);
 a.tube([v(0,-.96,-2.61),v(0,-.48,-1.69),v(0,-.61,1),v(0,-.82,4.7)],[.08,.24,.21,.23],oak,5);
 for(const s of all){
  for(let i=0;i<3;i++){
   const z=-.57-i*1.08+(s===1?.32:0),h=1.86-i*.23+sin(i*4+s)*.48;
   a.tube([v(0,-.65,z),v(s*1.24,-.41,z),v(s*1.98,.33,z),v(s*2.15,h,z-.17)],[.12,.15,.13,.025],oak,5)
   a.rod(v(s*2.01,.36,z),v(s*2.26,h-.15,z),.086,timber,5,.012);
  }
  a.tube([v(s*2.13,.37,-2.73),v(s*2.16,.52,-1.21),v(s*2.11,.47,.42)],[.043,.18,.13],timber,4);
  a.rod(v(s*1.25,1.71,.69),v(s*2.97,-.66,-1.44),.155,plank,4,.087);
  b.cord(v(s*2.03,1.83,.38),v(s*2.26,.41,-2.85),.68,.041,rope,.19)
 }
 const post=new Batch(),scraps=new Batch();
 post.rod(v(),v(0,6.12,0),.18,oak,8,.112);
 for(let i=0;i<5;i++)post.rod(v(.09*cos(i*1.25),5.87,.07*sin(i*1.25)),v(.145*cos(i*1.25),6.37+.29*cos(i*16),.15*sin(i*1.25)),.055,plank,4,.006)
 for(let i=0;i<3;i++)post.rod(v(0,.39+i*.18,0),v(0,.54+i*.18,0),.205,brass,7);
 post.rod(v(-3.29,4.78,-.13),v(3.13,4.78,-.13),.125,oak,6);
 post.rod(v(-3.21,4.78,-.13),v(-3.53,4.69,-.21),.062,plank,5,.01)
 canvas(scraps,4.78,0,2.95,3.98,0xe3bd81,false,true,true);
 for(const s of all){
  scraps.cord(v(0,5.87,0),v(s*3,4.78,-.13),.42,.032,rope,.31)
  scraps.cord(v(s*3,4.78,-.13),v(s*2.56,.36,.15),.75,.026,rope,.43)
 }
 const offset=v(.21,1.57,1.19),rotation=new T.Euler(-.38,.22,-.51);
 const transform=new T.Matrix4().makeRotationFromEuler(rotation).setPosition(offset);
 for(const [from,to] of [[post,a],[scraps,b]]){
  const vertices=new T.Float32BufferAttribute(from.p,3);
  vertices.applyMatrix4(transform);
  to.p.push(...vertices.array);to.c.push(...from.c);to.uv.push(...from.uv);
 }
 const top=v(0,5.94,0).applyMatrix4(transform);
 for(const s of all){
  b.cord(top,v(s*1.76,2.39,5.88),1.21,.04,rope,.53);
  b.cord(top,v(s*2.03,1.88,s>0?.46:1.55),.86,.035,tar,.43)
 }
 a.rod(v(-1.27,1.81,5.35),v(-2.51,.97,2.14),.13,timber,6)
 a.rod(v(-.61,1.76,3.29),v(-1.77,3.92,5.68),.086,oak,6,.019)
 for(let j=0;j<4;j++)a.box(.72+j*.04,1.98+j*.15,3.82-j*.28,.68,.093,.37,j%2?plank:oak)
 body.add(a.mesh(),b.mesh(mat,true));
 body.rotation.set(-.164,.02,-.209);
 body.position.set(0,-.41,0);
 root.add(body);animateWind(body.children[1],root);
 return root
}

// The boss heads, jaws and tentacles have their own pivots. Wakes, targeting,
// damage reactions and locomotion are driven by the sea encounter controller.
const violet=0x663376, ink=0x281d47, orchid=0xc35298, lilac=0xd789c1;
const scales=0x108995, fins=0x085369, tide=0x54d6b7, coral=0xf15242;
function eye(a,light,s,x,y,z,w,h,dragon){
 const pupil=dragon?0x95ffe5:0xffae33;
 a.oval(s*x,y,z,w*1.27,h*1.33,.43,ink,10,6,.12*s)
 light.oval(s*x,y,z-.18,w,h,.4,pupil,12,7,.14*s)
 a.oval(s*(x-.06),y,z-.531,w*.26,h*.94,.08,0x110e2a,9,5,.03*s)
 light.oval(s*(x-.11),y+.115,z-.628,.085,.081,.037,0xfffcde,6,4)
 a.tube([v(s*(x-.75*w),y+.27*h,z-.4),v(s*x,y+h*.94,z-.37),v(s*(x+1.39*w),y+h*1.52,z+.09),v(s*(x+2.01*w),y+h*2.2,z+.74)],
  [.14,.27,.25,.006],dragon?fins:violet,7);
 a.tube([v(s*(x-.8*w),y-.56*h,z-.24),v(s*x,y-h*1.05,z-.19),v(s*(x+w),y-.56*h,z-.1)],
  [.085,.145,.02],dragon?tide:orchid,7)
}
function kraken(){
 const root=new T.Group(),head=new T.Group(),a=new Batch(),l=new Batch();
 a.oval(0,2.27,.05,3,3.05,2.71,ink,17,11);
 a.oval(0,3.91,.54,2.93,2.73,2.79,violet,17,12);
 a.oval(0,1.44,-1.39,2.48,1.35,1.49,violet,14,9);
 // A ridged crown casts deep shadows over the luminous eyes.
 for(let i=-3;i<=3;i++){
  const u=i*.52,w=sin(u),d=cos(u);
  a.tube([v(w*2.82,3.66,.47-d*2.72),v(w*2.88,4.78,.41-d*2.72),v(w*2.16,5.98,.45-d*2.19),v(w*1.32,6.64,.52-d*1.23),v(w*1.74,7.39+.72*d*d,.99-d*.65)],[.113,.26,.38,.27,.008],i%2===0?0x803675:ink,8);
  a.oval(w*2.42,5.48,.46-d*2.53,.229,.321,.228,orchid,7,5,.113*w)
 }
 for(const s of all){
  eye(a,l,s,1.19,3.09,-2.37,.735,.479,false);
  for(let j=0;j<3;j++){
   a.tube([v(s*2.63,3.48-j*.51,.6),v(s*3.23,4.09-j*.76,.78),v(s*(4.32-j*.33),4.61-j*.91,1.46)],[.59,.48,.014],j===1?orchid:0x9c3d80,7)
  }
  for(let i=0;i<4;i++)a.oval(s*(2.14+.15*i),3.71+.25*i,-1.67+.26*i,.16,.124,.113,lilac,6,4);
  for(let i=0;i<2;i++){
   const k=i===0?0x733575:0x873675;
   a.tube([v(s*(1.16+i*.72),2.52,-2.09),v(s*(1.17+i*.92),1.64,-2.83),v(s*(1.69+i*.66),.77,-3.22+i*.68),v(s*(2.58+i*.68),.46,-3.08+i*.72),v(s*(2.94+i*.81),1.17,-2.81+i*.73),v(s*(2.78+i*.59),1.42,-2.61+i*.69)],[.48,.45,.36,.27,.16,.018],k,9)
  }
 }
 a.oval(0,1.52,-2.46,1.61,1.07,.59,0x261432,14,9);
 a.tube([v(0,2.44,-2.52),v(0,2.22,-3.08),v(0,1.87,-3.62),v(0,1.31,-3.81)],[.5,.51,.28,.009],0xf09545,7)
 for(const s of all)for(let i=0;i<4;i++){
  const x=s*(.47+i*.224),y=2.24-.134*i;
  a.rod(v(x,y,-3),v(x*.92,y-.49+.064*i,-3.13),.14,linen,7,.005);
  a.rod(v(x,1.03,-2.97),v(x*.92,1.36,-3.19),.132,linen,7,.005)
 }
 head.add(a.mesh(),l.mesh(lampMat));root.add(head);
 const arms=[];
 for(let i=0;i<8;i++){
  const b=new Batch(),s=i%3===0?-1:1;
  const path=[
   v(0,-2,-3),v(.05,-.29,-1.2),v(.19,.81,.21),v(.47,2,.61),v(.81,3.42,.49),v(s*.63,4.98,0),v(s*.51,5.98,-.84),v(s*.28,6.42,-1.73),v(.09,6.03,-2.61),v(.08,5.45,-2.71),v(.23,5.27,-2.36)
  ];
  const rr=[1.29,1.16,.92,.79,.64,.53,.42,.33,.23,.124,.007];
  b.tube(path,rr,i%2?0x763675:violet,10)
  const belly=path.map((p,j)=>{
   const u=(max(0,j-4)/6)*PI*1.66;
   return p.clone().add(v(0,-sin(u)*rr[j]*.55,-cos(u)*rr[j]*.55))
  });
  b.tube(belly,rr.map(r=>r*.59),orchid,8);
  for(let j=2;j<8;j++){
   const t=(max(0,j-4)/6)*PI*1.66,r=rr[j],p=path[j];
   for(const side of all){
    const d=v(.32*side,-sin(t),-cos(t)),base=p.clone().addScaledVector(d,r*.92);
    b.rod(base,base.clone().addScaledVector(d,r*.29),r*.188,lilac,7,r*.278);
    b.rod(base.clone().addScaledVector(d,r*.266),base.clone().addScaledVector(d,r*.307),r*.159,0x793059,7)
   }
   if(j<7)b.tube([p,p.clone().add(v(0,.273,r)),p.clone().add(v(0,r*.98,r*1.57))],[r*.24,r*.23,.004],ink,5)
  }
  const u=tau*(i+.5)/8+(i===3?-.29:i===4?.31:0),r=6.11+1.02*sin(i*4.82);
  const pivot=new T.Group(),o=b.mesh();
  pivot.position.set(sin(u)*r,-.76,cos(u)*r);
  pivot.rotation.y=u; pivot.add(o);root.add(pivot);
  arms.push(o)
 }
 root.userData.animate=(t,k=0)=>{
  head.position.y=.36*sin(t*1.62)+k*.63;
  head.rotation.x=(.084+.088*k)*sin(t*1.81)-k*.122;
  head.rotation.z=.044*cos(t*1.42);
  for(let i=0;i<arms.length;i++){
   const p=arms[i],a=t*(1.31+.52*k)+i*5.42;
   p.rotation.z=.18*sin(a)+.083*sin(t*2.41+i);
   p.rotation.x=.24*cos(a*.81)-k*.27;
   p.scale.y=(.78+.22*sin(t*1.59+i*2.39)+.26*k)*(i===3||i===4?.69:1);
   p.position.y=.42*sin(t*1.81+i*4.37)
  }
 }
 return root
}
export function monster(type=0){return type===1?dragon():kraken()}
function dragon(){
 const root=new T.Group(),head=new T.Group(),neck=new T.Group(),jaw=new T.Group();
 const a=new Batch(),n=new Batch(),l=new Batch(),j=new Batch();
 const spine=[v(0,-2.16,4.87),v(0,-.52,3.54),v(0,1.08,2.71),v(0,2.44,2.04),v(0,4.1,2.16),v(0,5.36,1.49),v(0,6.51,.01)];
 const radii=[2.6,2.33,2.07,1.93,1.68,1.54,1.29];
 n.tube(spine,radii,scales,15);
 n.tube(spine.map((o,i)=>o.clone().add(v(0,-.35,-radii[i]*.52))),radii.map(r=>r*.625),tide,11);
 // Paired scutes along the throat and a mane of swept-back spines.
 for(let i=0;i<10;i++){
  const t=(i+1)*.52,k=Math.floor(t),r=radii[k]+(radii[k+1]-radii[k])*(t-k),o=mix(spine[k],spine[k+1],t-k);
  const p=(x,y,z)=>o.clone().addScaledVector(v(x,y,z),r);
  n.tube([p(0,.1,.76),p(0,.352,1.25),p(0,.344,1.63)],[.345,.277,.01],i%2?coral:0xff8247,7);
  for(const s of all){
   n.tube([p(0,-.29,-1.13),p(s*.45,-.18,-.98),p(s*.81,.05,-.56)],[.088,.107,.04],0x178895,6);
   n.tube([p(s*.81,.12,-.29),p(s*1.01,.22,.069),p(s*1.17,.23,.43)],[.32,.248,.01],i%2?fins:scales,6);
  }
 }
 neck.add(n.mesh());root.add(neck);
 a.oval(0,0,.03,2.1,1.67,2.07,scales,16,10);
 a.oval(0,-.54,-1.51,1.33,.81,1.78,scales,13,9);
 a.oval(0,-.72,-2.92,1.21,.67,1.05,fins,14,9);
 a.oval(0,-1.08,-1.97,1.38,.35,1.87,0x214257,13,6);
 a.oval(0,-1.11,-2.26,1.29,.19,1.82,tide,13,6);
 a.tube([v(0,.03,-2.1),v(0,.7,-1.75),v(0,1.32,-1.12),v(0,2.52,.79)],[.23,.38,.43,.014],0xffae41,8);
 for(const s of all){
  eye(a,l,s,1.18,.03,-1.59,.671,.375,true);
  a.oval(.57*s,-.312,-3.45,.214,.145,.287,tar,8,4,.09*s);
  // Branching antlers and lateral gill membranes.
  a.tube([v(s*1.12,.73,-.03),v(s*1.72,1.71,.32),v(s*2.39,2.78,1.78),v(s*2.91,3.18,3.35)],[.581,.462,.27,.005],linen,9)
  a.tube([v(s*1.79,1.71,.41),v(s*2.79,2.27,.55),v(s*3.23,2.94,1.07)],[.31,.205,.01],trim,7)
  const g=v(s*1.45,-.61,.12);
  for(let i=0;i<6;i++){
   const spike=i=>v(s*(3.46+.76*sin(i*.575)),1.54-.68*i,.75+.31*i);
   a.tube([g,spike(i)],[.35,.025],fins,6);
   if(i<5){
    const e=mix(spike(i),spike(i+1),.5).lerp(g,.22);
    a.tri(g,spike(i),e,i%2?coral:0xff8247);
    a.tri(g,e,spike(i+1),i%2?0xb7374f:coral)
   }
  }
  for(let i=0;i<4;i++)a.tube([v(s*1.56,-.63,.65-i*.4),v(s*2.21,-.57,.79-i*.46),v(s*2.88,-1.13,1.87-i*.53)],[.26,.24,.007],i%2?tide:scales,6);
  // Golden whiskers curl away from the nostrils.
  a.tube([v(.81*s,-.67,-3.49),v(1.34*s,-.25,-3.81),v(2.42*s,-.26,-3.55),v(3.43*s,-.72,-3.04),v(4.26*s,-.11,-2.23),v(4.67*s,.57,-2.14),v(4.51*s,1.09,-2.34)],[.122,.13,.11,.082,.062,.047,.01],trim,7)
  for(let i=0;i<8;i++){
   const u=PI*.5*i/7,x=s*1.21*cos(u),z=-2.03-1.74*sin(u),size=i===3?.978:.47;
   a.rod(v(x,-1.18,z),v(x*.92,-1.18-size,z-.145),i===3?.215:.141,linen,7,.009)
   j.rod(v(x*.86,-.11,z+.055),v(x*.866,.39,z-.061),.14,linen,7,.01)
  }
  a.rod(v(s*1.238,-1.09,-1.15),v(s*1.04,-1.69,-1.39),.226,linen,7,.009)
 }
 j.oval(0,-.25,-2.08,1.2,.39,1.86,tide,14,7);
 j.oval(0,-.051,-1.99,1.08,.241,1.74,0x8e254a,14,5);
 j.oval(0,.041,-2.57,.53,.2,.91,0xf95865,11,5);
 for(let i=-1;i<=1;i++)j.tube([v(.37*i,-.41,-3.1),v(.56*i,-.89,-3.27),v(.63*i,-1.22,-2.78)],[.239,.168,.005],0xffaf4f,6);
 jaw.add(j.mesh());jaw.position.set(0,-1.29,0);head.add(a.mesh(),l.mesh(lampMat),jaw);root.add(head);
 // The tail resurfaces in a wave behind the neck.
 const coils=[];
 for(let i=0;i<6;i++){
  const c=new Batch(),r=1.48-i*.112;
  c.oval(0,-.014,0,r,r,r*1.11,scales,11,7);
  c.tube([v(0,r*.78,0),v(0,r*1.32,.17),v(.14,r*1.49,.73)],[r*.39,r*.27,.01],coral,6)
  for(const side of all)c.tube([v(side*r*.65,.06,0),v(side*r*.98,r*.41,.16),v(side*r*1.39,r*.36,.82)],[.4,.29,.01],fins,6)
  if(i===5)for(const s of all)c.tube([v(),v(s*.63,.59,.22),v(s*1.46,1.4,.59),v(s*2.11,2.41,.84)],[.541,.69,.661,.01],coral,6);
  const o=c.mesh();coils.push(o);root.add(o)
 }
 root.userData.animate=(t,k=0)=>{
  const wave=sin(t*1.57),turn=cos(t*1.26),growl=(.5+.5*sin(t*3.17))**2;
  neck.rotation.z=.074*turn;neck.scale.y=1+.054*wave+.07*k;
  head.position.set(-.471*turn,6.38+.342*wave+.446*k,.092*sin(t*1.42));
  head.rotation.set(-.24-.149*wave+.235*growl*k,.173*turn,.096*turn);
  jaw.rotation.x=-.11-.13*growl-.58*k*growl;
  for(let i=0;i<coils.length;i++){
   const u=i*.427+.12,o=coils[i];
   o.position.set(sin(u)*5.62+.26*sin(t*1.81-i*.46),-.65+.89*sin(t*2.16-i*.53),cos(u)*5.62+.52);
   o.rotation.set(.16*sin(t*1.69-i*.46),u+PI*.5,.34*cos(t*1.59+i*.71))
  }
 };
 root.userData.animate(0,0);
 return root
}

