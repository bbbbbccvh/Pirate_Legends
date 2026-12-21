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
 constructor(){ this.p=[];this.c=[];this.uv=[];this.paint=[]; this.w=[0,0] }
 tri(a,b,c,k){
  const co=color(k);
  for(const d of [a,b,c]) {
   this.p.push(d.x,d.y,d.z); this.c.push(co.r,co.g,co.b);
   const uv=d.wind||this.w;
   this.uv.push(uv[0],uv[1]);if(d.paint)this.paint.push(...d.paint);else this.paint.push(-1,-1);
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
 cord(a,b,slack=.09,r=.025,k=rope,wave=0,haulA=0,haulB=0){
  const path=[];
  for(let j=0;j<7;j++){
   const u=j/6,p=mix(a,b,u);
   p.y-=slack*sin(u*PI);p.wind=[wave*sin(u*PI),-(haulA*(1-u)+haulB*u)];path.push(p)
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
  if(wind){g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('seaPaint',new T.Float32BufferAttribute(this.paint,2))}
  g.computeVertexNormals();
  const o=new T.Mesh(g,material);o.castShadow=material!==lampMat;o.receiveShadow=o.castShadow;
  return o;
 }
}
function painted(p,tile,u,v){
 if(tile>=0)p.paint=[(tile%3+(10+492*u)/512)/3,((tile/3|0)+(10+492*v)/512)/3];
 return p
}
function animateWind(mesh,group,wheel){
 const m=mat.clone(), clock={value:0},speed={value:0},reef={value:0};
 const vertex=`
   #include <begin_vertex>
   float gust = sin(seaTime*2.7+position.y*1.35+position.x*1.2);
   if(uv.y>0.5){
    transformed.x += uv.x*(.43*sin(seaTime*4.6-position.z*3.4)+.18*sin(position.z*5.-seaTime*6.9+position.y*1.8));
    transformed.y += uv.x*.12*gust;
   } else {
    transformed.z += uv.x*(.118*gust-.41*seaSpeed);
    transformed.x += .048*uv.x*sin(seaTime*2.+position.y);
    // Negative v stores the distance to the yard for cloth and its running lines.
    float fold=max(0.,-uv.y)*reefCanvas;
    transformed.y+=.53*fold;
    transformed.z+=min(1.,fold)*uv.x*(.27+.11*sin(position.y*5.4));
   }
 `;
 function bend(shader){
  shader.uniforms.seaTime=clock;shader.uniforms.seaSpeed=speed;shader.uniforms.reefCanvas=reef;
  shader.vertexShader='uniform float seaTime, seaSpeed, reefCanvas;\n'+shader.vertexShader.replace('#include <begin_vertex>',vertex)
 }
 m.onBeforeCompile=shader=>{
  bend(shader);
  shader.uniforms.stitch={value:paintedCanvas()};
  shader.vertexShader='attribute vec2 seaPaint; varying vec2 vPaint; varying vec3 vFiber;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vPaint=seaPaint;
   vFiber=position;
  `);
  shader.fragmentShader='varying vec2 vPaint; varying vec3 vFiber; uniform sampler2D stitch;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vPaint.x>=0.){
    vec4 ink=texture2D(stitch,vPaint);
    diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a);
    float warp=vFiber.x*11.37+sin(vFiber.y*1.52+vFiber.z*.42)+vFiber.z*9.;
    diffuseColor.rgb*=1.+.037*sin(warp)+.021*cos(warp*2.74);
   }
  `);
 };
 m.customProgramCacheKey=()=>'frigate-canvas-3';
 mesh.material=m;
 // Use the same wave displacement in the sun shadow.
 mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 mesh.customDepthMaterial.onBeforeCompile=bend;
 let last=0;
 group.userData.animate=(t,k=0,rudder=0,reefed=false)=>{
  clock.value=t;speed.value=k;
  if(wheel){
   group.children[4].visible=!mesh.visible;
   const f=1-Math.exp(-max(0,min(.1,t-last))*12);
   reef.value+=(Number(!!reefed)-reef.value)*f*.54;
   wheel.rotation.z+=(-.57*rudder+.017*k*sin(t*1.37)-wheel.rotation.z)*f;last=t
  }
 }
}
const sailColors=[0xffe4a6,0x08747d,0xcd343d,0x28375c];
function canvas(b,top,z,w,h,base,enemy,mark,torn=false){
 const tile=torn?6:(mark?0:3)+(enemy?2:base===sailColors[0]?0:1);
 const point=(u,y,front=0)=>{
  const i=u*2-1,curve=sin(PI*y),billow=(1-.36*i*i)*curve;
  const p=v(w*i*(1-.09*y-.055*curve),top-h*y+.31*(1-i*i)*y,
    z-.12-.69*billow+.085*y+.028*sin(u*PI*12)*curve+front);
  p.wind=[billow+.14*y,-h*y];return painted(p,tile,u,y)
 };
 const nx=torn?16:21,ny=torn?7:10;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const u=i/nx,d=(i+1)/nx;
  if(torn&&((j>=4&&i===4)||(j>4&&i===10)||(j>2&&i===13)||(i<2&&j>3)))continue;
  const tornY=(s,J)=>torn&&J===ny?1-.11*(1+sin(s*42))-.055*cos(s*75):J/ny;
  const c=shade(base,(.77+.23*sin(.37+j*PI/ny))*(1-.047*(i%2)+.024*sin(i*458)));
  b.q(point(u,j/ny),point(d,j/ny),point(d,tornY(i+1,j+1)),point(u,tornY(i,j+1)),c)
 }
 if(!torn)for(const x of [0,1]){
  const path=[];for(let i=0;i<=ny;i++)path.push(point(x,i/ny));
  b.tube(path,.026,brass,3,false)
 }
}
function flag(b,y,z,k,enemy){
 const p=(i,j)=>{
  const a=v(.18*sin(6*i),y-j*1.03+.09*sin(i*8),z+.04+2.55*i-.45*(1-abs(j*2-1))*i**6);
  a.wind=[i,1];return painted(a,enemy?8:7,i,j)
 };
 for(let i=0;i<18;i++)for(let j=0;j<5;j++)b.q(p(i/18,j/5),p((i+1)/18,j/5),p((i+1)/18,(j+1)/5),p(i/18,(j+1)/5),shade(k,1+.07*sin(i*.46)-.035*j));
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
   b.cord(v(w*s,y,z-.13),v(w*s*.95,y-h,z),.14,.026,rope,.23,0,h)
   b.cord(v(w*.91*s,y-h,z),v(s*1.9,2.1,z+.8),.13,.027,rope,.42,h,0)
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
   b.rod(head,foot,.032,tar,4);tails.push(foot)
   const deadeye=mix(foot,head,.021)
   b.oval(deadeye.x,deadeye.y,deadeye.z,.068,.107,.079,brass,6,3);
  }
  for(let j=0;j<11;j++)b.rod(mix(tails[0],head,j/13),mix(tails[3],head,j/13),.021,rope,3);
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
   a.rod(v(s*(x+.14),y+.356,z-.39),v(s*(x+.14),y+.356,z+.39),.035,band,4);
   for(let h of all)a.box(s*(x+.278),y+.365,z+h*.22,.027,.09,.078,band)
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
function deckDetails(a,l,band,tier,enemy){
 // Graven cardinal rose reads as a landmark while fighting on the deck.
 const ink=0x603235,gilt=0xffd671,shadow=0x6a2e26,center=1.38;
 const p=(u,r,y=1.666)=>{
  const z=center-r*cos(u);
  return v(r*sin(u),y+max(0,z-1.8)*.08/1.5,z)
 };
 for(let i=0;i<32;i++){
  const u=tau*i/32,t=tau*(i+1)/32;
  a.q(p(u,.856),p(t,.856),p(t,.89),p(u,.89),ink)
  a.q(p(u,.75),p(t,.75),p(t,.85),p(u,.85),i%2?band:ink);
  if(i%4===0){
   const far=i%8?.553:.75;
   a.tri(p(0,0),p(u-.39,.236),p(u,far),ink);
   a.tri(p(0,0),p(u+.39,.236),p(u,far),i%8?shadow:gilt)
  }
 }
 a.rod(p(0,0),p(0,0,1.688),.125,band,8)
 // Stacked coils of tarred rope. Positioned beneath the handrail.
 for(const s of all){
  const coiled=[];
  for(let i=0;i<=54;i++){
   const k=i/54,ang=4.5*tau*k;
   coiled.push(v(s*(1.68+(.083+.177*k)*cos(ang)),1.746-.031*k+.017*sin(ang)+.013*cos(ang*3),2.48+(.132+.243*k)*sin(ang)));
  }
  coiled.push(v(s*1.52,1.69,2.1),v(s*1.88,1.69,1.8),v(s*2.013,1.86,1.8));
  a.tube(coiled,.031,0xcca067,4,false)
  for(const z of [-1.76,-1.006]){
   a.rod(v(s*1.12,1.775,z),v(s*.965,1.775,z),.14,ink,6);
   a.rod(v(s*.963,1.775,z),v(s*.924,1.775,z),.061,trim,6)
  }
  for(const x of [1.315,1.646,1.965]){
   let h=2.12+.088*(x-1.25);
   a.rod(v(s*x,h,-1.38),v(s*(x+.054),h+.005,-1.38),.2-(x-1.25)*.052,brass,9)
  }
  // Brass eyelets and a twisted handhold to the quarterdeck.
  for(let j=0;j<4;j++){
   a.box(s*1.02,1.85+j*.093,3.3+j*.248,.74,.015,.029,gilt);
   a.box(s*1.02,1.79+j*.093,3.174+j*.248,.74,.086,.029,ink)
  }
  // Curled relief along the carved transom.
  const contour=[v(s*.21,.92,6.239),v(s*.61,.758,6.266),v(s*1.34,.86,6.255),v(s*1.551,1.015,6.244),v(s*1.444,1.146,6.244),v(s*1.31,1.092,6.244),v(s*1.38,1.012,6.248)];
  a.tube(contour,[.029,.064,.043,.052,.041,.045,.009],trim,6);
  for(const x of [.48,.93,1.22])a.oval(x*s,.925,6.253,.045,.057,.032,gilt,6,3)
  a.rod(v(1.47*s,2.2,6.23),v(1.81*s,2.614,6.249),.083,band,6,.041);
  a.rod(v(s*1.79,1.01,6.171),v(s*1.55,1.24,6.235),.06,band,5);
  for(const t of [0,1,2])a.rod(v(1.687*s,1.284+t*.277,6.211),v(1.719*s,1.332+t*.277,6.211),.147,brass,8)
  for(let j=0;j<3;j++){
   let x=s*(.298+.596*j);
   a.rod(v(x,1.245,6.216),v(x,2.15,6.215),.046,ink,5);
   a.box(x,1.34,6.233,.134,.063,.166,trim);
   a.box(x,2.08,6.233,.134,.081,.166,trim)
  }
 }
 // Counter stern medallion. Faction colours flank the luminous inlay.
 a.rod(v(0,.977,6.168),v(0,.977,6.34),.355,band,10);
 a.rod(v(0,.977,6.34),v(0,.977,6.374),.283,enemy?0x962939:0x15586c,10);
 for(let i=0;i<8;i++){
  const u=tau*i/8,r=i%2?.13:.247;
  a.tri(v(.081*cos(u-.83),.977+.081*sin(u-.83),6.385),v(.081*cos(u+.83),.977+.081*sin(u+.83),6.385),v(r*cos(u),.977+r*sin(u),6.385),gilt)
 }
 l.rod(v(0,.977,6.378),v(0,.977,6.393),.066,enemy?0xff7350:0x75eeef,7);
 for(let i=0;i<=tier;i++)a.box((i-tier*.5)*.242,2.248,6.321,.152,.055,.029,gilt)
}
function wheel(a){
 const p=(u,r,z=3.97)=>v(cos(u)*r,3.05+sin(u)*r,z)

 for(let j=0;j<12;j++){
  const u=tau*j/12;
  a.rod(p(u,.09),p(u,.575),.038,timber,5);
  a.rod(p(u,.49),p(u,.554),.052,trim,5);
  a.rod(p(u,.43),p(tau*(j+1)/12,.43),.061,oak,6)
 }
 a.rod(p(0,0,3.8),p(0,0,4.1),.115,trim,9)
 a.rod(p(0,0,4.1),p(0,0,4.13),.069,tar,8)
 for(let j=0;j<12;j++){
  const u=tau*j/12;
  a.rod(p(u,.43,4.019),p(u+tau/12,.43,4.019),.017,trim,5);
  a.rod(p(u,.235),p(u,.291),.057,brass,6)
 }
 a.rod(p(PI*.5,.515),p(PI*.5,.625),.061,highlight,6,.015)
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
function gatheredRig(base,enemy,tier){
 const a=new Batch();
 const pack=(y,z,w,c)=>{
  const path=[],r=[];
  for(let i=0;i<31;i++){
   const k=i%6===0;
   path.push(v((-1+i/15)*w,y-.104+.052*cos(tau*i/6),z-.171));
   r.push(k?.113:.166+.035*sin(i*1.72));
  }
  a.tube(path,r,c,7)
  for(let j=0;j<=30;j+=6){
   const b=path[j];
   a.rod(b.clone().add(v(-.041,0,0)),b.clone().add(v(.041,0,0)),.141,rope,7)
   a.rod(b,b.clone().add(v(.042,.23,.055)),.044,brass,5)
  }
 };
 if(tier){
  pack(7.79,.63,4.2,base);pack(10.73,.63,4.2*.73,base);
  pack(7.53,-3.42,3.25,enemy?0x9b2739:base)
 }else pack(8.62,-.75,3.77,base);
 const rolled=a.mesh();rolled.visible=false;return rolled
}
const fleet=new Map();

// Hull details live in the same frame as the original loft. Place the
// punctures below the gunports, and damaged deck edges above the same ribs.
const breachZ=[-3.85,-.95,3.55], cutHeight=[.52,.46,.88], cutRadius=[.37,.32,.49];
const damageMaterials=new Map(), detailLibrary=new Map();
function profile(z){
 const i=stations.findIndex(row=>row[0]>=z);
 const [z0,w,h]=stations[i-1],[z1,w1,h1]=stations[i],f=(z-z0)/(z1-z0);
 return [w+(w1-w)*f,h+(h1-h)*f]
}
// Match the cuts in both the colour and directional-shadow passes. Each
// bit pattern has its own uniform values, sharing the same compiled program.
function damageSurface(mask){
 if(damageMaterials.has(mask))return damageMaterials.get(mask);
 const wood=brush('hull'),m=wood.clone();
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 const flags=[0,3].map(offset=>({value:v(...breachZ.map((_,j)=>mask>>(offset+j)&1))}));
 function shader(s,shadow){
  if(shadow){
   s.vertexShader='varying vec3 vTimber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTimber=position;');
   s.fragmentShader='varying vec3 vTimber;\n'+s.fragmentShader
  }else wood.onBeforeCompile(s);
  s.uniforms.holesL=flags[0];s.uniforms.holesR=flags[1];
  s.fragmentShader='uniform vec3 holesL,holesR;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   if(abs(vTimber.x)>1.18 && vTimber.y<1.6){
    vec3 cuts=vTimber.x<0.?holesL:holesR;
    int rib=vTimber.z<-2.4?0:(vTimber.z<1.3?1:2);
    if(cuts[rib]>.5){
     vec3 zc=vec3(${breachZ}),yc=vec3(${cutHeight}),ry=vec3(${cutRadius});
     vec2 offset=vec2((vTimber.z-zc[rib])/.54,(vTimber.y-yc[rib])/ry[rib]);
     if(dot(offset,offset)<1.70){
      float a=atan(offset.y,offset.x+.00001);
      float edge=1.+.11*sin(5.*a)+.08*cos(11.*a)+.035*sin(17.*a);
      float d=length(offset)-edge;
      if(d<0.)discard;
      diffuseColor.rgb*=mix(vec3(.24,.17,.22),vec3(1.),smoothstep(.0,.24,d));
     }
    }
   }
  `)
 }
 m.onBeforeCompile=s=>shader(s,false);
 depth.onBeforeCompile=s=>shader(s,true);
 m.customProgramCacheKey=()=>'shot-timber-1';depth.customProgramCacheKey=()=>'shot-depth-1';
 const pair={m,depth};damageMaterials.set(mask,pair);return pair
}
const jetClock={value:0};
const jetMaterial=lampMat.clone();
jetMaterial.onBeforeCompile=s=>{
 s.uniforms.jetClock=jetClock;
 s.vertexShader='uniform float jetClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  float beat=sin(jetClock*6.4+position.z*1.71);
  if(uv.y>0.){
   float u=fract(jetClock*(1.28+uv.x*.44)+uv.x);
   transformed.x-=u*uv.y;
   transformed.z+=sin(uv.x*31.)*.4*u;
   transformed.y+=u*(1.-u)*(2.1+uv.x*2.7+.66*beat)-.21*u;
  }else{
   transformed.y+=uv.x*(.084*beat+.041*sin(jetClock*14.+position.x*8.));
   transformed.x+=uv.x*.064*sin(jetClock*9.+position.z*3.);
  }
 `)
};
jetMaterial.customProgramCacheKey=()=>'bilge-spray';
function waterJet(x,y,z){
 const b=new Batch();
 for(let i=0;i<5;i++){
  const u=i*.25,h=i===2?.75:.22+.26*abs(sin(i*12));
  const path=[];
  for(let j=0;j<=5;j++){
   const f=j/5,p=v(x-.46*f,y+.1+h*f,z+(u-.5)*(.21+.41*f));
   p.wind=[f,0];path.push(p)
  }
  b.tube(path,[.089,.091,.087,.048,.036,.004],i%2?0xc1fffa:0x39cbe0,5)
 }
 for(let j=0;j<16;j++){
  const f=(j*.618)%1;
  b.w=[f,.39+f*.42];
  b.oval(x-.11,y+.08,z+.17*cos(j*32),.036,.051+.033*f,.037,j%3?0xeaffff:0x58e6fc,4,2,.017)
 }
 const mist=b.mesh(jetMaterial,true);
 mist.castShadow=mist.receiveShadow=false;
 mist.geometry.computeBoundingSphere();mist.geometry.boundingSphere.radius+=1.55;
 return mist
}
function damageDetail(index,patched){
 const z=breachZ[index],y=cutHeight[index],ry=cutRadius[index];
 const [w,sheer]=profile(z),x=w*.98;
 const deck=(u,d,h=0)=>v(profile(z+d)[0]*.96-u,1.67+profile(z+d)[1]+h,z+d);
 const side=(u,h,off=0)=>{
  const [beam,rise]=profile(z+u),yy=y+h-rise;
  return v(beam*(yy>.65?1:.99+.093*(yy-.62))+off,y+h,z+u)
 };
 const a=new Batch(),group=new T.Group();
 if(patched){
  // Overlapping oak strakes with bevelled edges and hammered square nails.
  for(let i=-1;i<=1;i++){
   const point=(u,j,t=0)=>side(u,(i+j)*ry*.83+u*.068,.10+t+.022*i);
   const left=-.76+.04*i,right=.83-.057*i;
   a.q(point(left,-.54),point(right,-.54),point(right,.54),point(left,.54),i?0xb8723c:0xedab5d);
   a.q(point(left,.54),point(right,.54),point(right,.54,-.111),point(left,.54,-.111),0xffcf78);
   a.q(point(left,-.54),point(right,-.54),point(right,-.62),point(left,-.62),rail);
   for(const s of all){
    const u=s===-1?left:right;
    a.q(point(u,-.54),point(u,.54),point(u,.54,-.129),point(u,-.54,-.129),timber);
    a.rod(point(s*.56,0),point(s*.56,0,.026),.057,steel,5);
    a.rod(point(s*.56,0,.026),point(s*.56,0,.038),.031,highlight,4);
   }
  }
  for(let j=-1;j<=1;j++){
   const d=j*.224;
   a.q(deck(-.051,d-.11,.082),deck(.63,d-.11,.041),deck(.63,d+.11,.041),deck(-.051,d+.11,.082),j?0xe69d55:0xf9bd6d);
   a.q(deck(.63,d-.11,.041),deck(.63,d+.11,.041),deck(.63,d+.11),deck(.63,d-.11),oak);
   for(const i of [.13,.51])a.rod(deck(i,d),deck(i,d,.089-i*.06),.039,tar,5)
  }
 }else{
  // Jagged end-grain folds into a recessed dark cavity. The actual hull
  // underneath is clipped, including painted seams and interior faces.
  function rim(i,r,depth){
   const t=i*tau/44,k=r*(1+.11*sin(5*t)+.08*cos(11*t)+.035*sin(17*t));
   return side(.54*k*cos(t),ry*k*sin(t),depth)
  }
  for(let i=0;i<44;i++){
   const p=rim(i,1,.031),q=rim(i+1,1,.031),j=i+1;
   a.q(p,q,rim(j,.78,-.125),rim(i,.78,-.125),i%4?timber:0xfab05f);
   a.q(rim(i,.78,-.125),rim(j,.78,-.125),rim(j,.64,-.29),rim(i,.64,-.29),0x381c28);
   a.tri(rim(i,.64,-.29),rim(j,.64,-.29),side(0,0,-.54),0x141328);
   a.tri(p,q,rim(i+.31,1.22+.24*sin(i*1.4),.072),i%4?0x51202b:0xf6a24c);
   if(i%3===0){
    const root=rim(i,1.13,.027),tip=rim(i+.22,.77,.23+.15*cos(i));
    a.tri(root,rim(i+2,1.09,.033),tip,0xe68c47);
    a.tri(root,tip,rim(i-.42,1.07,.04),timber)
   }
  }
  for(let i=0;i<21;i++){
   const t=i*tau/21;
   const p=(u,r,h)=>deck(.31+.354*cos(u)*r,.47*sin(u)*r,h);
   a.tri(deck(.32,0,.032),p(t,1,.032),p(t+tau/21,1,.032),0x281b2d);
   a.tri(p(t,.75,.039),p(t+tau/21,.91,.039),p(t+.13,1.72+.54*sin(i*42),.023),0x65312a)
  }
  for(let i=0;i<10;i++){
   const d=cos(i*13.32)*.45,u=.24+.23*sin(i*11.7);
   const root=deck(u,d,.031),tip=deck(u+.08,d*1.21,.19+.21*abs(cos(i)));
   a.tri(root,deck(u+.11,d-.054,.05),tip,0xffb255);
   a.tri(root,tip,deck(u-.055,d+.049,.055),rail)
  }
  group.add(waterJet(x-.18,1.65+sheer,z))
 }
 group.add(a.mesh(brush('hull')));
 return group
}

const pennantMat=mat.clone();
pennantMat.onBeforeCompile=s=>{
 s.uniforms.jetClock=jetClock;
 s.vertexShader='uniform float jetClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  transformed.z+=uv.x*(.10*sin(position.x*3.+jetClock*5.)+.06*cos(jetClock*3.+position.y));
  transformed.y+=uv.x*.071*cos(jetClock*4.+position.x*2.);
 `)
};
pennantMat.customProgramCacheKey=()=>'trade-wind';
function riggingDetail(tier,level){
 const a=new Batch(),b=new Batch(),g=new T.Group();
 const y=tier?7.79:8.62,z=tier?.63:-.75,w=tier?4.2:3.77;
 for(const side of all){
  const outer=v(side*(w+.15),y,z-.11);
  const beads=(end,n)=>{
   const at=u=>{
    const p=mix(outer,end,u);p.y-=.14*sin(PI*u);return p
   };
   a.cord(outer,end,.14,.018,rope);
   for(let j=0;j<n;j++){
    const start=(j+.06)/n,stop=(j+.91)/n;
    const left=at(start),right=at(stop),tip=at((start+stop)*.5);
    tip.y-=.33+.14*(j%2);tip.z+=.14;tip.wind=[1,0];
    b.tri(left,right,tip,j%2?0x0d8994:0xf35037);
    const low=mix(left,tip,.31),high=mix(right,tip,.31);
    low.wind=high.wind=[.31,0];
    b.q(left,right,high,low,j%2?0xffda73:linen)
   }
  };
  beads(v(0,tier?11.8:10.01,z+.61),7);
  if(level>=2){
   beads(v(side*1.65,2.64,6.17),11);
   a.rod(outer,outer.clone().add(v(0,.61,0)),.041,trim,6);
   const tip=outer.clone().add(v(0,.64,0));
   a.oval(tip.x,tip.y,tip.z,.107,.153,.107,highlight,6,3)
  }
  if(level>=3){
   // Twin swallowtail streamers extend beyond the mainsail silhouette.
   const at=(u,d)=>{
    const p=outer.clone().add(v(side*(u*1.2-.34*(d===.5)*u**4),.52-.43*d-.28*u+.17*sin(5*u),.8*u));
    p.wind=[1.6*u,0];return p
   };
   for(let j=0;j<10;j++){
    const u=j/10,k=u+.1;
    b.q(at(u,0),at(u,.5),at(k,.5),at(k,0),j%3?0xffc054:0xf28136);
    b.q(at(u,.5),at(u,1),at(k,1),at(k,.5),0xd4323d)
   }
  }
 }
 g.add(a.mesh(),b.mesh(pennantMat,true));
 return g
}
function armourDetail(level){
 const a=new Batch();
 for(const s of all){
  // Bronze overlapping knee plates above the waterline. Leave the six
  // vulnerable ribs clear so a reinforced hull can still show its breaches.
  for(let i=2;i<stations.length;i++){
   const p=(u,j)=>{
    const point=mix(station(stations[i-1],s,j),station(stations[i],s,j),u);
    point.x+=s*.062;return point
   };
   if(level>=2){
    a.q(p(0,3),p(1,3),p(1,4),p(0,4),i%2?0xc87535:0xb05533);
    a.rod(p(0,4),p(1,4),.042,trim,5);
    for(let j=0;j<4;j++){
     const tip=mix(p(.08+.27*j,3),p(.08+.27*j,4),.55);
     a.rod(tip,tip.clone().add(v(.026*s,0,0)),.034,highlight,5)
    }
   }
   if(i===2||i===3||i===10||i===11){
    a.q(p(0,4),p(1,4),p(1,8),p(0,8),0x304359);
    for(const j of [4,6,8])a.rod(p(0,j),p(1,j),.041,brass,5);
    a.rod(p(0,4),p(0,8),.066,trim,6);
    a.rod(p(1,4),p(1,8),.066,trim,6);
    if(level===3){
     const peak=p(.52,6).add(v(.18*s,0,0));
     a.tri(p(.14,6),p(.5,8),peak,highlight);
     a.tri(p(.86,6),p(.5,8),peak,trim);
     a.tri(p(.14,6),p(.5,4),peak,brass);
     a.tri(p(.86,6),p(.5,4),peak,0x197e93)
    }
   }
  }
  // Stern braces frame the illuminated windows from the chase camera.
  const low=v(s*.52,.31,6.23),mid=v(s*1.68,1.12,6.27),high=v(s*1.83,2.33,6.28);
  a.tube([low,mid,high],[.092,.159,.097],steel,6);
  for(let j=0;j<6;j++){
   const stud=j<3?mix(low,mid,j/3):mix(mid,high,(j-3)/3);
   a.oval(stud.x,stud.y,stud.z+.12,.07,.07,.045,trim,6,3)
  }
  if(level===3){
   const p=(x,y)=>v(s*x,y,6.384);
   for(let j=0;j<4;j++){
    const tip=p(1.43-j*.125,1.16-j*.133);
    a.tri(p(.23,.94-j*.08),p(.52,1.14-j*.115),tip,j%2?0xf69932:trim);
    a.rod(p(.52,1.14-j*.115),tip,.031,highlight,4,.008)
   }
  }
 }
 return a.mesh(brush('hull'))
}
function toolDetail(level){
 const a=new Batch();
 for(const s of all){
  const x=s*1.05;
  for(let i=0;i<level;i++){
   const y=2.24+i*.085;
   a.box(x,y,5.73,1.17-.068*i,.075,.41,i%2?0xe1944c:0x9b4925);
   a.box(x,y+.012,5.521,1.14-.068*i,.022,.018,trim)
  }
  const top=2.285+.085*(level-1);
  for(const d of [-.38,.38]){
   a.box(x+d,(2.21+top)/2,5.73,.086,top-2.17,.47,steel);
   a.box(x+d,top-.049,5.477,.059,.069,.032,trim)
  }
  const p=(u,d,h=0)=>v(x+s*u,top+.035+h,5.71+d);
  a.rod(p(-.34,.138),p(.28,-.022),.041,oak,6);
  a.rod(p(.21,-.16,.024),p(.29,.144,.024),.089,brass,7);
  a.rod(p(.28,.11,.024),p(.29,.157,.024),.101,steel,7);
  if(level>=2)a.rod(p(-.32,.132),p(-.135,.084),.051,0x167789,6);
  if(level>=3){
   for(const u of [-.26,-.12,.02]){
    a.rod(p(u,-.13),p(u,-.13,.061),.056,steel,5);
    a.rod(p(u,-.13,.061),p(u,-.13,.075),.056,highlight,5)
   }
  }
 }
 return a.mesh(brush('hull'))
}
function fitOut(o,tier){
 const body=o.children[0],normal=body.material,items=[];
 const mount=(i,key,make,mirror=false)=>{
  const old=items[i];
  if(old?.key===key)return;
  old?.model.removeFromParent();items[i]=null;
  if(!key)return;
  if(!detailLibrary.has(key))detailLibrary.set(key,make());
  const model=detailLibrary.get(key).clone();
  if(mirror)model.scale.x=-1;
  o.add(model);items[i]={key,model}
 };
 let live=0,repairs=0,lastRig=0,lastPlate=0,lastKit=0;
 o.userData.condition=(openMask,patchedMask,upgrades,t)=>{
  jetClock.value=t||0;
  if(openMask!==live||patchedMask!==repairs){
   live=openMask;repairs=patchedMask;
   const pair=live?damageSurface(live):null;
   body.material=pair?.m||normal;body.customDepthMaterial=pair?.depth;
   for(let i=0;i<6;i++){
    const j=i%3,bit=1<<i,split=live&bit;
    const key=split?'split'+j:repairs&bit?'patch'+j:null;
    mount(i,key,()=>damageDetail(j,!split),i<3)
   }
  }
  const rig=upgrades?.rig||0,plate=upgrades?.plate||0,kit=upgrades?.kit||0;
  if(rig!==lastRig||plate!==lastPlate||kit!==lastKit){
   lastRig=rig;lastPlate=plate;lastKit=kit;
   mount(6,rig&&'rig-'+tier+'-'+rig,()=>riggingDetail(tier,rig));
   mount(7,plate&&'plate'+plate,()=>armourDetail(plate));
   mount(8,kit&&'kit'+kit,()=>toolDetail(kit))
  }
  // The reinforced external strake sits across the same shot line.
  const cladding=items[7]?.model;
  if(cladding&&cladding.material!==body.material){
   cladding.material=body.material;cladding.customDepthMaterial=body.customDepthMaterial
  }
 }
}
export function ship({tier=0,sail=0,enemy=false}={}){
 const id=[tier,sail,enemy].join(':');
 const scale=1+tier*.1;
 if(!fleet.has(id)){
  const a=new Batch(),b=new Batch(),l=new Batch(),root=new T.Group();
  const base=enemy?0x272438:sailColors[sail],paint=enemy?0x992238:[0x10556b,0x114456,0x27304f,0x17475d][sail];
  const spokes=new Batch();
  hull(a,b,l,paint,tier,false);deckDetails(a,l,paint,tier,enemy);wheel(spokes);
  a.rod(v(0,1.92,3.81),v(0,3.16,3.81),.14,oak,6);
  const wheelHub=spokes.mesh(brush('hull'));
  wheelHub.geometry.translate(0,-3.05,-3.97);
  wheelHub.position.set(0,3.05,3.97);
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
  root.add(a.mesh(brush('hull')),b.mesh(mat,true),l.mesh(lampMat),wheelHub,gatheredRig(base,enemy,tier));root.scale.setScalar(scale);fleet.set(id,root)
 }
 const o=fleet.get(id).clone();
 animateWind(o.children[1],o,o.children[3]);
 fitOut(o,tier);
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
  to.p.push(...vertices.array);to.c.push(...from.c);to.uv.push(...from.uv);to.paint.push(...from.paint);
 }
 const top=v(0,5.94,0).applyMatrix4(transform);
 for(const s of all){
  b.cord(top,v(s*1.76,2.39,5.88),1.21,.04,rope,.53);
  b.cord(top,v(s*2.03,1.88,s>0?.46:1.55),.86,.035,tar,.43)
 }
 a.rod(v(-1.27,1.81,5.35),v(-2.51,.97,2.14),.13,timber,6)
 a.rod(v(-.61,1.76,3.29),v(-1.77,3.92,5.68),.086,oak,6,.019)
 for(let j=0;j<4;j++)a.box(.72+j*.04,1.98+j*.15,3.82-j*.28,.68,.093,.37,j%2?plank:oak)
 body.add(a.mesh(brush('ruin')),b.mesh(mat,true));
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
 head.add(a.mesh(brush('hide')),l.mesh(lampMat));root.add(head);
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
  const pivot=new T.Group(),o=b.mesh(brush('hide'));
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
 neck.add(n.mesh(brush('hide')));root.add(neck);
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
 jaw.add(j.mesh(brush('hide')));jaw.position.set(0,-1.29,0);head.add(a.mesh(brush('hide')),l.mesh(lampMat),jaw);root.add(head);
 // The tail resurfaces in a wave behind the neck.
 const coils=[];
 for(let i=0;i<6;i++){
  const c=new Batch(),r=1.48-i*.112;
  c.oval(0,-.014,0,r,r,r*1.11,scales,11,7);
  c.tube([v(0,r*.78,0),v(0,r*1.32,.17),v(.14,r*1.49,.73)],[r*.39,r*.27,.01],coral,6)
  for(const side of all)c.tube([v(side*r*.65,.06,0),v(side*r*.98,r*.41,.16),v(side*r*1.39,r*.36,.82)],[.4,.29,.01],fins,6)
  if(i===5)for(const s of all)c.tube([v(),v(s*.63,.59,.22),v(s*1.46,1.4,.59),v(s*2.11,2.41,.84)],[.541,.69,.661,.01],coral,6);
  const o=c.mesh(brush('hide'));coils.push(o);root.add(o)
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


// Artists' sheets shared across the fleet. The canvas pass runs once. Paint is
// cut directly into the UVs of the animated textiles and is visible on both sides.
let illustrations,woodSheet;
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function paintedCanvas(){
 if(illustrations)return illustrations;
 if(typeof document==='undefined')return null;
 const n=1536,tile=512,canvas=document.createElement('canvas');
 canvas.width=canvas.height=n;const c=canvas.getContext('2d'),rand=rng(692);
 const path=(p,fill,outline,width=1)=>{
  if(typeof p==='string')p=new Path2D(p);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(p)}
 };
 const circle=(r,fill,outline,w,x=0,y=0)=>{const a=new Path2D();a.arc(x,y,r,0,tau);path(a,fill,outline,w)};
 const at=(x,y,r,k,f)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(k,k);f();c.restore()};
 const mirror=f=>{for(const s of all){c.save();c.scale(s,1);f();c.restore()}};
 const pale='#ffedb9',deep='#142b3a',gold='#ffd276',red='#95212a',sun='#b7531c',dark='#361b24';
 c.lineJoin='round';c.lineCap='round';
 for(let j=0;j<9;j++){
  const ivory=j===0||j===3,enemy=j===2||j===5||j===8,flag=j===7||j===8,torn=j===6;
  const ink=ivory?deep:pale,edge=ivory?sun:gold;
  c.save();
  c.translate(tile*(j%3)+10,tile*Math.floor(j/3)+10);
  c.scale(492/800,492/480);c.beginPath();c.rect(-4,-4,808,488);c.clip();
  // Hand-dyed edge bands, brass rivets, mended seams and diagonal tension.
  if(!torn){
   const rim=ivory?red:gold;
   for(const y of [16,464]){
    at(0,y,0,1,()=>{
     path('M0 0H800',null,ivory?deep:dark,18);
     path('M0 0H800',null,rim,11);
     path('M0 0H800',null,ivory?'#ffbd5b':red,3);
     c.setLineDash([6,8]);path('M0 12H800M0 -12H800',null,rim,2);c.setLineDash([])
    });
   }
   for(const x of [9,791])path('M'+x+' 0V480',null,rim,flag?9:5);
   for(const x of [0,800])for(const y of [0,480]){
    c.save();c.translate(x,y);c.scale(x?-1:1,y?-1:1);
    path('M0 0H179Q76 9 50 39Q19 81 0 157Z',ivory?red:deep,rim,3);
    path('M12 9L62 13L36 24L19 49Z',gold);
    path('M19 11L31 16L20 27Z',deep);
    path('M0 171L17 87Q42 47 93 37L74 57L57 50L46 58L68 62L90 46L128 44L148 36L159 44L218 42',null,rim,3);
    circle(5,deep,gold,2,14,14);c.restore();
   }
   for(let i=0;i<15;i++)for(const y of [8,472])circle(3.2,dark,edge,2.4,25+i*53.56,y)
  }
  if(j===0||j===1||j===7){
   // A winged compass: twin frigatebirds around a rising sun over a gold anchor.
   at(flag?333:400,242,-.025,flag?1.06:1,()=>{
    circle(115,null,edge,7);circle(124,null,ink,2.5);
    for(let i=0;i<48;i++)at(0,0,tau*i/48,1,()=>{
     path('M0 -114V-102',null,ink,i%3?2:4);
     if(i%6===0)path('M-12 -124L0 -156L12 -124L0 -130Z',edge,ink,2)
    });
    circle(89,null,ink,4);
    mirror(()=>{
     path('M0 -9L70 -66Q137 -99 213 -90L353 -134L305 -83L199 -44L118 -42L46 -12L15 26Z',ink);
     path('M73 -45Q112 -74 160 -74L240 -88L188 -63L128 -62Z',edge);
     path('M16 19L127 -24L208 -30L308 -67L273 -31L187 2L97 5L48 34Z',ink);
     path('M42 42L103 18L180 14L252 -9L209 27L97 45L63 57Z',ink);
     path('M87 61L168 50L124 74Z',edge);
     path('M0 6L20 19L10 143Q58 135 84 99L69 96L104 77L101 119L92 111Q62 155 18 161L0 183Z',ink);
     path('M0 -147L19 -93L62 -80L19 -66L0 -27Z',edge,ink,3);
     path('M0 -42L20 -6L49 4L20 13L0 57Z',edge,ink,4)
    });
    circle(11,ink,edge,3);circle(4,pale);
    path('M-42 75L0 63L42 75L0 85Z',ink)
   })
  }else if(j===2||j===8){
   // Red-scarf skull and crossed sabres.
   at(flag?334:400,247,-.04,flag?1.04:.94,()=>{
    mirror(()=>{
     path('M-149 100Q-14 40 122 -85Q204 -166 314 -163Q260 -71 132 -19L-134 117Z',pale,dark,6);
     path('M-70 66Q84 -6 241 -130Q124 -16 -70 66',gold);
     path('M-95 62Q-115 79 -107 118Q-121 143 -153 150Q-184 144 -189 127Q-167 96 -152 113Q-161 129 -155 134Q-123 132 -123 106L-136 71Z',gold,dark,5);
     path('M-128 100L-211 151L-197 169L-114 117Z',red,dark,5);circle(14,gold,dark,4,-205,164);
    });
    path('M-78 -114Q-158 -141 -194 -87L-164 -86Q-136 -66 -107 -87L-184 -36Q-131 -32 -90 -64Z',red,dark,6);
    path('M-113 -76Q-112 -161 6 -159Q128 -154 110 -53L94 -4L111 14Q105 52 63 58L57 115L40 120L30 92L25 124L7 127L0 98L-7 127L-26 124L-29 92L-37 120L-55 114L-60 61Q-107 53 -109 18L-95 -5Z',pale,dark,7);
    path('M-117 -49Q-28 -85 112 -54L116 -108Q39 -194 -86 -145L-118 -99Z',red,dark,6);
    path('M-106 -79Q8 -123 112 -88',null,'#ed5f3a',10);
    mirror(()=>{
     path('M12 -15Q42 -42 84 -41Q88 4 58 16Q12 28 12 -15Z',deep);
     path('M72 -24Q55 -15 32 -11Q40 13 61 -4Z','#b8241c');
     path('M54 46L87 29L80 43L63 52Z','#b77a46');
     path('M19 41L0 16L0 37Z',dark)
    });
    path('M17 -153L22 -129L50 -120L22 -114L17 -94L12 -114L-14 -120L12 -129Z',gold)
   });
  }else if(j===3||j===4||j===5){
   at(400,220,0,1,()=>{
    mirror(()=>{
     path('M0 0L111 -52L282 -96L214 -53L64 6L15 76Z',ink);
     path('M47 29L113 2L223 -37L165 7L62 49Z',edge);
     path('M0 -147L29 -43L123 -5L22 18L0 149Z',edge,ink,6)
    });
    circle(33,ink,edge,4);circle(15,edge)
   })
  }else{
   // A defaced sun sigil and mismatched patches on the shipwreck.
   at(392,160,-.18,1,()=>{
    c.globalAlpha=.46;
    circle(93,null,red,16);
    for(let i=0;i<12;i++)at(0,0,tau*i/12,1,()=>path('M-10 -102L0 -128L10 -102Z',red));
    path('M0 -111L29 -30L98 -2L29 20L0 120L-29 20L-98 -2L-29 -30Z',red)
   });
   for(let i=0;i<77;i++){
    const x=rand()*800,y=rand()*480;c.globalAlpha=rand()*.36;
    circle(rand()*28+1,'#79441d',null,0,x,y)
   }
   c.globalAlpha=1;
  }
  for(let i=1;i<14;i++){
   const x=i*800/14;
   at(x,0,0,1,()=>{
    path('M0 0V480',null,'#51242434',4);path('M4 0V480',null,'#fffdda4f',2);
    c.setLineDash([4,7]);path('M-4 0V480',null,'#54342a71',1.8);c.setLineDash([])
   });
  }
  for(let i=0;i<100;i++){
   const x=rand()*800,y=i%2?480:0;
   at(x,y,0,1,()=>{
    c.scale(1,y===480?-1:1);c.globalAlpha=.19*rand();
    const d=(400-x)*rand()*.47,h=rand()*202;
    path('M0 0L'+d+' '+h+'L18 0Z',i%3?dark:'#fffbdf')
   })
  }
  // Cotton weave and flecks of worn pigment.
  for(let i=0;i<1900;i++){
   const x=rand()*812,y=rand()*498;
   c.fillStyle=i%3?'#46292629':'#ffffe838';
   c.fillRect(x,y,rand()*13+.4,.6+rand()*1.7)
  }
  c.restore()
 }
 illustrations=new T.CanvasTexture(canvas);illustrations.flipY=false;
 illustrations.colorSpace=T.SRGBColorSpace;illustrations.anisotropy=4;
 return illustrations
}
function woodTexture(){
 if(woodSheet)return woodSheet;
 const n=384,data=new Uint8Array(n*n*4),rand=rng(158099);
 const knots=Array.from({length:5},()=>[rand(),rand(),.5+rand()]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x),u=x/n,t=y/n;
  let warp=t+.007*sin(tau*(u*2+t*3))+.004*sin(tau*(u-t*7)),knot=0;
  for(const [a,b,r] of knots){
   const dx=abs(u-a),dy=abs(t-b),d=min(dx,1-dx)**2*51+min(dy,1-dy)**2*240;
   if(d<3){const q=max(0,1-d/3);warp+=q*q*.05*r;knot+=q**4*(sin(d*36)*.42-.27)}
  }
  const rings=sin(tau*warp*31+1.6*sin(tau*(warp*9+u))),dark=1-abs(sin(tau*(warp*43+sin(tau*u)*.27)));
  const line=.12*rings+.15*sin(tau*(warp*17+u))-.41*dark**5+.05*sin(tau*warp*131)+.063*(rand()-.5);
  data[i]=max(0,min(255,131+175*(line+knot)));
  data[i+1]=max(0,min(255,110+72*sin(tau*(u*3+t))+38*cos(tau*(u*13+t*7))+37*rand()));
  data[i+2]=rand()*190+65; data[i+3]=255;
 }
 for(let i=0;i<2900;i++){
  const x=rand()*n|0,y=rand()*n|0,len=rand()**3*68+3,v=rand()<.52?-37:37;
  for(let j=0;j<len;j++){
   const k=4*(((x+j)%n)+(y*n));data[k]=min(255,max(0,data[k]+v*sin(j/len*PI)))
  }
 }
 const tex=woodSheet=new T.DataTexture(data,n,n);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.needsUpdate=true;tex.anisotropy=4;return tex
}
const surfaces=new Map();
function brush(kind){
 if(surfaces.has(kind))return surfaces.get(kind);
 const m=mat.clone();
 m.customProgramCacheKey=()=>'forgotten-seas-'+kind;
 m.onBeforeCompile=s=>{
  s.uniforms.planks={value:woodTexture()};
  s.vertexShader='varying vec3 vTimber, vFace;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vTimber = position; vFace = normal;
  `);
  s.fragmentShader='varying vec3 vTimber, vFace; uniform sampler2D planks;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p=vTimber, f=abs(vFace);
   vec2 cut = f.y>.62? p.zx : (f.x>f.z?p.zy:p.xy);
   vec3 stroke=texture2D(planks,cut*vec2(.31,.56)).rgb;
   float stain=texture2D(planks,p.xz*.17+p.y*vec2(.18,.37)).g;
   ${kind==='hide'?`
    vec2 h=(cut+vec2(p.y*.35,p.z*.28))*2.2;
    h.x+=.5*mod(floor(h.y),2.);
    float d=length((fract(h)-.5)*vec2(.89,1.2));
    float rim=(1.-smoothstep(.35,.47,d))*smoothstep(.25,.36,d);
    diffuseColor.rgb*=.79+stroke.r*.31+stain*.25+.105*rim;
    diffuseColor.rgb+=vec3(.007,.017,.024)*rim;
   `:`
    float alloy=smoothstep(.36,.64,diffuseColor.r)*smoothstep(.18,.37,diffuseColor.g);
    float contrast=clamp(1.05+1.39*(stroke.r-.51)+.38*(stain-.52),.26,1.66);
    float shine=.078*sin(p.y*18.+p.z*1.1+p.x*4.);
    diffuseColor.rgb*=mix(contrast,1.+shine+.1*stain,alloy);
    float gloss=smoothstep(.72,.93,diffuseColor.r)*smoothstep(.17,.48,diffuseColor.g);
    diffuseColor.rgb+=vec3(.2,.15,.057)*gloss;
    float salt=smoothstep(.09,.85,stroke.g)*(1.-smoothstep(-.2,.25,p.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.107,.076),.31*salt);
    ${kind==='ruin'?`
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.096,.039),smoothstep(.31,.85,stain)*(.76-.06*p.y));
     diffuseColor.rgb*=.75+.27*stroke.g;
    `:`
     float recess=smoothstep(1.47,1.69,p.y)*(1.-smoothstep(1.71,2.29,p.y));
     diffuseColor.rgb*=1.-recess*(.31*smoothstep(1.36,2.05,abs(p.x))+.23*(1.-smoothstep(.12,.7,abs(p.x))));
    `}
   `}
  `);
 };
 surfaces.set(kind,m);return m
}
