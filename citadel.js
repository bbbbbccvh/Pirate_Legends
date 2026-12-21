import * as T from 'three'

// Each family of fortifications has a single immutable mesh and one draw
// call, even when it occurs on all four sides of the fortress.
const {sin,cos,PI,ceil,abs,hypot}=Math,turn=PI*2,sides=[-1,1]
const wall=0xc6a074,stone=0xe6bf8e,limestone=0xffdda1,basalt=0x5c4c51,
 dark=0x352b3b,iron=0x233141,slate=0x274862,cap=0x487287,oak=0x794435,
 pine=0x522e2a,red=0xc94739,gold=0xf5ae42,rich=0xca712d,bright=0xffe6a3
const palette=new Map()
function color(c){
 if(!palette.has(c))palette.set(c,new T.Color(c))
 return palette.get(c)
}

function paint(clock,flag){
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=s=>{
  s.uniforms.battleTime=clock;s.uniforms.standard=flag
  s.vertexShader='attribute vec2 detail; uniform float battleTime; varying vec3 vMason, vPlane; flat varying float vLayer;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vMason=position;vPlane=abs(normal);vLayer=detail.x;
   if(detail.y>.0){
    float wind=sin(battleTime*4.8-position.x*1.03+position.y*.75);
    transformed.z+=detail.y*(wind+.27*sin(position.x*1.7-battleTime*6.));
    transformed.y+=detail.y*.32*wind;
   }
  `)
  s.fragmentShader=`varying vec3 vMason,vPlane;flat varying float vLayer;
  uniform float battleTime;uniform vec3 standard;
  float hashFort(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1021,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float brush(vec2 p){
   vec2 i=floor(p),u=fract(p);
   u=u*u*(3.-2.*u);
   return mix(mix(hashFort(i),hashFort(i+vec2(1,0)),u.x),mix(hashFort(i+vec2(0,1)),hashFort(i+vec2(1)),u.x),u.y)-.5;
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=vPlane.y>.67?vMason.xz:vec2(vPlane.x>vPlane.z?vMason.z:vMason.x,vMason.y);
   if(vLayer==5.)diffuseColor.rgb*=standard;
   float show=1.-smoothstep(80.,160.,length(vViewPosition));
   if(show>.001&&vLayer!=6.){
    float w=brush(p*vec2(.73,1.73)),k=brush(p*vec2(2.2,13.)+w);
    float wash=1.+(.16*w+.14*k);
    if(vLayer==1.||vLayer==4.){
     vec2 b=p*(vLayer==4.?vec2(.66,1.28):vec2(.51,1.075))+vec2(k,w)*.022;
     b.x+=mod(floor(b.y),2.)*.5;
     vec2 f=abs(fract(b)-.5);
     float mortar=smoothstep(.444,.49,max(f.x,f.y));
     wash*=.83+.24*hashFort(floor(b))-.35*mortar+.09*smoothstep(.42,.47,f.y);
    }else if(vLayer==3.)wash+=.17*sin(p.y*18.+k*3.+w*7.);
    else if(vLayer==2.)wash*=.88+.12*sin(p.y*11.+w)+.07*sin(10.*p.x+k);
    else if(vLayer==5.)wash+=.06*sin(vMason.x*7.+w);
    diffuseColor.rgb*=mix(1.,wash,show);
   }
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   if(vLayer==6.)totalEmissiveRadiance+=vec3(.96,.43,.09)*(.83+.12*sin(battleTime*5.+vMason.x));
  `)
 }
 mat.customProgramCacheKey=()=>'citadel-gouache-1'
 return mat
}

class Pieces{
 constructor(){this.p=[];this.c=[];this.d=[];this.layer=0;this.x=this.y=this.z=this.a=0;this.u=1;this.v=0}
 point(x,y,z,flutter=0){return [this.x+this.u*x+this.v*z,this.y+y,this.z-this.v*x+this.u*z,flutter]}
 at(x,y,z,a,fn){
  const [X,Y,Z]=this.point(x,y,z),old=[this.x,this.y,this.z,this.a,this.u,this.v]
  this.x=X;this.y=Y;this.z=Z;this.a+=a;this.u=cos(this.a);this.v=sin(this.a)
  fn()
  ;[this.x,this.y,this.z,this.a,this.u,this.v]=old
 }
 tri(a,b,c,k,l=0,shade=1){
  const C=color(k)
  for(const p of [a,b,c]){
   this.p.push(p[0],p[1],p[2])
   const w=shade*(p[1]<.5&&l!==4?.78:1)
   this.c.push(C.r*w,C.g*w,C.b*w);this.d.push(l,p[3])
  }
 }
 q(a,b,c,d,k,l=0,h=1){this.tri(a,b,d,k,l,h);this.tri(b,c,d,k,l,h)}
 box(x,y,z,w,h,d,k,l=0){
  const p=(a,b,c)=>this.point(x+a*w*.5,y+b*h*.5,z+c*d*.5)
  const a=p(-1,-1,1),b=p(1,-1,1),c=p(1,-1,-1),e=p(-1,-1,-1)
  const A=p(-1,1,1),B=p(1,1,1),C=p(1,1,-1),E=p(-1,1,-1)
  this.q(a,b,B,A,k,l);this.q(c,e,E,C,k,l)
  this.q(b,c,C,B,k,l,.92);this.q(e,a,A,E,k,l,.92)
  this.q(A,B,C,E,k,l,1.06)
  if(this.y+y>h*.5)this.q(e,c,b,a,k,l,.6)
 }
 // Axially symmetric profile. Rows specify height, radius, pigment, finish.
 lathe(x,z,n,rows){
  let prev
  for(const [y,r,k,l] of rows){
   let row=[]
   for(let i=0;i<n;i++)row.push(this.point(x+r*sin((i-.5)*turn/n),y,z+r*cos((i-.5)*turn/n)))
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n
    if(r===0)this.tri(prev[i],prev[j],row[i],k,l)
    else this.q(prev[i],prev[j],row[j],row[i],k,l,i%2?.91:1)
   }
   prev=row
  }
 }
 pole(x,y,z,r,h,k,n=8,top=r,l=0){
  this.lathe(x,z,n,[[y,r],[y+h,top,k,l],[y+h,0,k,l]])
 }
 mesh(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(this.c.map(c=>Math.min(255,Math.round(c*255))),3,true))
  g.setAttribute('detail',new T.Float32BufferAttribute(this.d,2))
  g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
}

// Faceted gilt lion with a cut-out mane, crown, dark eyes and pale muzzle.
function lion(b,x,y,z,r){
 const p=(u,v,d=0)=>b.point(x+r*u,y+r*v,z+r*d)
 for(let i=0;i<18;i++){
  const a=turn*i/18,f=(q,h,d)=>p(h*sin(q),h*cos(q),d)
  b.tri(f(a-.22,.68,.08),f(a,i%2?.94:1.04,0),f(a+.22,.68,.08),i%2?rich:gold)
  b.tri(f(a-.22,.68,.08),f(a+.22,.68,.08),p(0,0,.16),i%2?gold:rich)
 }
 for(const s of sides){
  const q=(u,v,d)=>p(u*s,v,d)
  b.tri(q(.14,.41,.13),q(.64,.51,.10),q(.45,.17,.13),gold)
  b.q(q(0,.52,.24),q(.49,.29,.16),q(.41,-.24,.16),q(0,-.55,.24),s<0?bright:gold)
  b.tri(q(.1,.05,.26),q(.38,.17,.23),q(.23,-.025,.24),dark)
  b.tri(q(0,-.09,.29),q(.3,-.24,.22),q(0,-.42,.27),0xffedb5)
  b.tri(q(0,.55,.18),q(.46,.51,.12),q(.56,.85,.14),bright)
 }
 b.tri(p(-.14,-.11,.31),p(.14,-.11,.31),p(0,-.24,.34),dark)
 b.tri(p(-.29,.57,.23),p(0,1.04,.23),p(.29,.57,.23),gold)
}
function banner(b,x,y,z,w,h){
 b.box(x,y,z,w,.16,.28,gold)
 b.box(x,y-h*.5,z,w*.94,h,.11,0xffffff,5)
 for(const s of sides){
  b.box(x+s*w*.407,y-h*.5,z+.069,.052*w,h,.029,bright)
  b.tri(b.point(x,y-h,z),b.point(x+s*w*.47,y-h,z),b.point(x+s*w*.47,y-h*1.18,z),0xffffff,5)
 }
 lion(b,x,y-h*.39,z+.09,w*.393)
}
function flag(b,x,y,z,size){
 b.pole(x,y,z,.105*size,9*size,oak,7,.077*size)
 b.pole(x,y+8.87*size,z,.26*size,.84*size,gold,7,.03)
 const v=(u,j)=>b.point(x+size*u,y+size*(8.6-j),z,u*.125*size)
 for(let i=0;i<10;i++){
  const h=u=>u>7?(u-7)*.4:0
  const pt=(u,d)=>v(u,d>2?d-h(u):d+h(u))
  for(const [a,d] of [[0,.23],[.23,4.7],[4.7,4.95]]){
   const field=a===.23
   b.q(pt(i,a),pt(i,d),pt(i+1,d),pt(i+1,a),field?0xffffff:gold,field?5:0)
  }
 }
 for(const s of sides)b.tri(v(4,2.4+s*1.78),v(2.35,2.4),v(5.65,2.4),bright)
}
function lantern(b,x,y,z,l=1){
 b.pole(x,y-.8*l,z,.4*l,.25*l,dark,6,.56*l)
 b.pole(x,y-.55*l,z,.35*l,1.1*l,0xffc96d,6,.41*l,6)
 b.pole(x,y+.55*l,z,.6*l,.52*l,rich,6,.09*l)
 for(const s of sides)b.box(x+s*.32*l,y,z+.23*l,.062*l,1.14*l,.062*l,iron)
}
function cannon(b){
 for(const s of sides){
  b.box(s*.61,.62,-.13,.34,1,2.25,oak,3)
  b.box(s*.62,.34,-.13,.4,.12,2.32,gold)
  for(const j of sides)b.box(s*.84,.28,j*.76,.25,.6,.62,pine)
 }
 const p=(i,z,r)=>b.point(sin(i*turn/8)*r,1.23+cos(i*turn/8)*r+z*.13,z)
 let prev
 for(const [z,r,k] of [[-1.6,.03],[-1.28,.6,iron],[-1.12,.63,rich],[-.96,.58,iron],[.05,.49,iron],[.2,.53,gold],[2.12,.38,iron],[2.2,.49,rich],[2.4,.48,gold],[2.4,.28,iron],[1.84,.26,dark],[1.81,0,0x100d17]]){
  const row=Array.from({length:8},(_,i)=>p(i,z,r))
  if(prev)for(let i=0;i<8;i++){const j=(i+1)%8;b.q(prev[i],prev[j],row[j],row[i],k)}
  prev=row
 }
}

function tower(b,r,h,spire=false){
 const n=14
 b.lathe(0,0,n,[[-.5,r],[2,r,basalt,1],[2.55,r-.55,stone],[3.1,r-.61,rich],[h-5.8,r-1.45,wall,1],
  [h-5.63,r-1.1,limestone],[h-5.24,r-1.1,stone],[h-4.9,r-1.44,basalt],[h-2.8,r-1.44,stone,1],
  [h-2.56,r-.81,basalt],[h-1.1,r+.26,stone,1],[h-.76,r+.31,rich],[h-.39,r+.55,limestone],[h,r+.56,basalt],[h,0,oak,3]])
 for(let i=0;i<n;i++)b.at(0,0,0,i*turn/n,()=>{
  const span=r*.25
  b.box(0,h+1,r-.34,span,2.3,1.39,stone,1)
  b.box(0,h+2.18,r-.34,span+.23,.32,1.56,limestone)
  b.box(0,h-2.2,r-.4,.78,2.17,1.16,basalt)
  b.box(0,h-3.98,r-1.38,.48,1.37,.19,dark)
  b.box(0,h-4.67,r-1.29,.89,.16,.31,limestone)
  if(i%3===0)banner(b,0,h-6.2,r-.62,3.8,Math.min(10,h*.43))
 })
 if(spire){
  b.lathe(0,0,12,[[h,r*.62],[h+5,r*.62,basalt,1],[h+5.25,r*.78,gold],[h+5.62,r*.76,slate],
   [h+7,r*.55,cap,2],[h+13,.6,slate,2],[h+13.54,.18,gold],[h+14,0,bright]])
  for(let i=0;i<12;i++)b.at(0,0,0,turn*i/12,()=>b.box(0,h+3.09,r*.603,1,2,.19,i%2?gold:dark,i%2?6:0))
  flag(b,0,h+13,0,1.14)
 }else{
  for(const s of sides)b.at(s*2,h,r-2.52,0,()=>cannon(b))
  flag(b,0,h,0,.89)
 }
}
function curtain(b,L,H){
 b.box(0,H/2-.23,0,L,H+.46,8,wall,1)
 for(const [y,h,d,k] of [[1.03,2.2,9.12,basalt],[2.25,.36,9.18,stone],[H-2.1,.38,8.48,basalt],[H-.59,.52,8.83,oak],[H,.48,9.14,limestone]]){
  b.box(0,y,0,L,h,d,k,1)
 }
 const merlons=Math.round(L/4.64),gap=L/merlons
 for(let i=0;i<merlons;i++){
  const x=(i+.5)*gap-L*.5
  b.box(x,H+1.18,0,gap*.56,2,7.84,stone,1)
  b.box(x,H+2.31,0,gap*.61,.36,8.12,limestone)
  if(i%3===1){
   b.box(x,H*.45,0,1.9,H*.91,9.29,basalt,1)
   b.box(x,H-.81,0,2.39,1.36,9.65,stone,1)
  }else if(i%3===0)b.box(x,H-3.7,0,.63,1.87,8.09,dark)
 }
 for(const s of sides){
  b.at(0,0,0,s===1?0:PI,()=>{
   for(const u of sides)banner(b,u*L*.235,H-2.6,4.77,3.58,H*.46)
   for(let i=0;i<4;i++)b.at((i-1.5)*L*.208,H+.23,2,0,()=>cannon(b))
  })
 }
}

function gate(b){
 // A real vaulted passage with recessed soffits, bronze keystone and teeth.
 const point=(a,r,z)=>b.point(cos(a)*r,8+sin(a)*r*.76,z)
 for(let i=0;i<19;i++){
  const a=PI*i/19,d=PI*(i+1)/19
  b.q(point(a,12,-5),point(d,12,-5),point(d,12,5),point(a,12,5),basalt,1)
  for(const s of sides){
   const Z=s*(i===9?5.83:5.27)
   b.q(point(a,12,Z),point(a,14,Z),point(d,14,Z),point(d,12,Z),i===9?gold:i%2?stone:limestone)
   b.q(point(a,12,Z),point(d,12,Z),point(d,12,5*s),point(a,12,5*s),oak)
   b.q(point(a,12.6,5*s),point(d,12.6,5*s),b.point(12.6*cos(d),22,5*s),b.point(12.6*cos(a),22,5*s),wall,1)
  }
  if(i>2&&i<16){
   const t=(a+d)*.5
   b.pole(cos(t)*11.8,5.5+sin(t)*9,0,.04,3.8,iron,5,.34)
  }
 }
 b.box(0,22.6,0,33,1.9,10.8,basalt,1)
 b.box(0,23.7,0,34,.5,11.38,gold)
 for(let i=-4;i<=4;i++)b.box(i*3.48,24.76,0,1.94,1.97,10.5,stone,1)
 for(const s of sides){
  b.box(s*14,4,0,4.1,8.1,10.1,stone,1)
  b.box(s*14,7.88,0,4.5,.76,11.22,rich)
  b.at(0,0,0,s>0?0:PI,()=>{
   b.box(0,21.5,5.5,8,4.66,.25,0xffffff,5)
   lion(b,0,21.5,5.72,3.9)
   for(const side of sides){
    for(let i=0;i<4;i++){
     const x=side*(5.1+i*1.28)
     b.tri(b.point(x,20.45,5.5),b.point(x-1.6*side,22.32,5.5),b.point(x+1.74*side,22.56,5.5),gold)
    }
    lantern(b,side*12.98,5.21,5.58,1.64)
   }
  })
 }
}

function house(b){
 b.box(0,6,0,46,12,16,stone,1)
 b.box(0,1.19,0,46.6,2.49,16.56,basalt,1)
 for(const y of [5.9,11.8]){
  b.box(0,y,0,46.52,.62,16.73,pine,3)
  b.box(0,y+.34,0,46.77,.16,16.96,rich)
 }
 for(const s of sides){
  b.tri(b.point(23*s,12,-8.7),b.point(23*s,12,8.7),b.point(23*s,17.4,0),wall,1)
  b.q(b.point(-24,11.85,9.4*s),b.point(24,11.85,9.4*s),b.point(24,17.82,0),b.point(-24,17.82,0),red,2)
  b.box(0,11.85,s*9.39,48.25,.53,.42,oak,3)
  b.at(0,0,0,s===1?0:PI,()=>{
   for(let i=-4;i<=4;i++){
    const x=i*5
    b.box(x-2.41,6.1,8.21,.38,12,.53,pine,3)
    for(const y of [3.62,8.81]){
     if(!i&&y<6)continue
     b.box(x,y,8.12,2.45,3.31,.27,oak,3)
     b.box(x,y,8.29,2.06,2.92,.17,i%3?slate:rich,i%3?0:6)
     b.box(x,y,8.45,.19,2.9,.18,pine)
     b.box(x,y+.46,8.46,2.01,.22,.17,pine)
     b.box(x,y-1.6,8.4,2.95,.36,.83,limestone)
    }
   }
   b.box(0,2.57,8.3,4.14,5.18,.81,oak,3)
   b.box(0,2.47,8.75,.16,5.02,.08,pine)
   for(const y of [.64,3.87,4.23])b.box(0,y,8.81,4.21,.18,.13,iron)
   for(const sign of sides)lantern(b,sign*2.86,3.3,8.82)
   for(let i=-4;i<=4;i++){
    const u=i*.52
    b.q(b.point(u,5.6,8.52),b.point(u+.52,5.6,8.52),b.point(u+.52,4.68,10.5),b.point(u,4.68,10.5),i%2?bright:0xffffff,i%2?0:5)
   }
  })
 }
 b.box(0,17.84,0,48.35,.49,.59,rich)
 for(const x of [-16,13])b.box(x,17,1.3,1.8,4.6,2,basalt,1)
 for(const side of sides){
  b.at(side*19,0,side*8.95,side*.73,()=>palm(b,side>0?13.5:9.6))
  b.at(-side*20,0,side*8.93,side*1.6,()=>palm(b,side>0?8.23:12.4))
 }
}

// Planted inside the existing barracks footprint. A bowed trunk and
// compound folded leaves give each facade a broken tropical silhouette.
function palm(b,h){
 b.lathe(0,0,9,[[0,1.39],[.32,1.36,basalt],[.96,1.04,red],[1.17,1.31,gold],[1.36,1.29,stone],[1.38,0,pine]])
 const bend=t=>.92*sin(t*PI*.65)
 for(let i=0;i<9;i++){
  const u=i/9,w=(i+1)/9
  for(let j=0;j<5;j++){
   const p=(n,t,r)=>b.point(bend(t)+r*cos(n*turn/5),1+h*t,r*sin(n*turn/5))
   const r=.49-.25*u
   b.q(p(j,u,r),p(j+1,u,r),p(j+1,w,r+.045),p(j,w,r+.045),i%2?oak:0xa7693f,3)
  }
 }
 for(let j=0;j<11;j++)b.at(bend(1),h+1,0,j*2.39,()=>{
  const length=3.65+1.79*sin(j*.64)**2,arch=j%3
  const pt=(t,s)=>b.point(s*(.68+.13*sin(j+2))*sin(PI*t),t*(2.2*arch-3.85)+sin(t*PI)*2.65-.36*abs(s),t*length)
  const leaf=[0x13623f,0x409141,0x86b839][arch]
  for(let i=0;i<5;i++)for(const s of sides){
   const a=i/5,d=(i+1)/5
   b.q(pt(a,0),pt(a+.046,s),pt(d,s),pt(d,0),leaf,0,s<0?.84:1.04)
  }
 })
}

function bunting(b){
 for(const z of [-20,34]){
  const p=(x,d=0,w=0)=>b.point(x,16-6*cos(x/72*PI/2)-d,z,w)
  for(let j=-16;j<=16;j++){
   const x=j*4
   b.q(p(x-2),p(x+2),p(x+2,.083),p(x-2,.083),oak)
   b.tri(p(x-1.42),p(x+1.42),p(x,2.1+(j%3===0?.85:0),.5),j%2?0xffffff:gold,j%2?5:0)
  }
 }
}

function palace(b){
 gate(b)
 for(const s of sides){
  b.box(31*s,16,0,36,32,18,wall,1)
  b.box(31*s,2.3,0,36.73,4.73,19.5,basalt,1)
  for(const y of [8,19,30,32]){
   b.box(31*s,y,0,36.54,.87,19.1,oak)
   b.box(31*s,y+.49,0,36.93,.36,19.6,y===32?gold:limestone)
  }
  for(let i=0;i<5;i++){
   const x=s*(16.7+i*6.21)
   b.pole(x,0,9.24,.93,31,stone,8,.66,1)
   b.pole(x,28,9.24,.95,2,rich)
   for(const y of [13,24]){
    b.box(x+3*s,y,9.08,3.42,7.21,.48,basalt)
    b.box(x+3*s,y,9.35,2.54,6.42,.22,rich,6)
    b.box(x+3*s,y,9.56,.31,6.44,.23,pine)
    for(let j=-1;j<=1;j++)b.box(x+3*s,y+j*1.56,9.55,2.59,.18,.23,pine)
   }
   if(i%2===0)banner(b,x,23,10.63,4.16,14)
  }
  b.at(39*s,32,0,0,()=>tower(b,7,10,true))
  flag(b,19*s,32,0,1.46)
 }
 b.box(0,29,0,32,10,14,stone,1)
 b.box(0,33.6,0,34,1.01,15.8,rich)
 b.box(0,34.4,0,35,.71,16.42,slate)
 for(let i=-3;i<=3;i++)b.box(i*4.36,29,7.1,2.26,5,.5,basalt)
 b.lathe(0,0,20,[[34,10],[35,14,slate],[36,14,gold],[40,12.2,basalt,1],[40.6,13.4,bright],[41.4,13.8,gold],[43,14.4,rich],[45,13,slate,2],[49,11,cap,2],[53,6.5,slate,2],[55,2.6,cap,2],[56,1,gold],[59,0,rich]])
 for(let i=0;i<20;i++)b.at(0,0,0,turn*i/20,()=>b.box(0,38.3,13,1.48,3.3,.63,rich,6))
 flag(b,0,56,0,2.26)
}

function depot(b){
 for(let i=0;i<5;i++)b.at((i%3-1)*2.12,i<3?0:2,Math.floor(i/3)*.51,.02*i,()=>{
  b.box(0,.98,0,1.93,1.93,1.93,oak,3)
  for(const s of sides){
   b.box(0,1+s*.87,0,2.08,.14,2.04,pine)
   b.box(s*.81,.98,0,.19,1.88,2.08,rich)
  }
 })
 for(let i=0;i<4;i++)b.lathe((i-1.5)*1.53,2.21,10,[[0,.61],[.23,.66,oak],[.33,.68,iron],[.92,.76,oak,3],[1.04,.76,iron],[1.6,.69,oak,3],[1.72,.68,iron],[1.98,.61,oak],[1.98,0,wall]])
}
function courtyard(b){
 const floor=(x,z,w,d,y,k,l=4)=>b.q(b.point(x-w/2,y,z+d/2),b.point(x+w/2,y,z+d/2),b.point(x+w/2,y,z-d/2),b.point(x-w/2,y,z-d/2),k,l)
 floor(0,0,403,403,.093,0xd4b286)
 floor(0,0,409,24,.12,stone)
 floor(0,17,24,454,.123,stone)
 for(const s of sides){
  floor(115*s,0,15,374,.114,0xb59578)
  floor(0,100*s,378,15,.118,0xb59578)
  floor(s*11,18,1.08,452,.141,basalt)
  floor(0,s*11,408,1.08,.139,basalt)
  for(const f of sides){
   b.at(115*s,0,100*f,0,()=>{
    ring(12,10.7,.155,basalt)
    ring(10.6,10.25,.16,gold)
   })
  }
 }
 function ring(R,r,y,k){
  const p=(i,d)=>b.point(sin(i*turn/64)*d,y,cos(i*turn/64)*d)
  for(let i=0;i<64;i++)b.q(p(i,r),p(i,R),p(i+1,R),p(i+1,r),k)
 }
 b.at(0,0,-60,0,()=>{
  ring(52,0,.16,0xb98d6a)
  ring(52,50,.171,slate);ring(49.8,49,.176,gold)
  ring(43,42,.175,limestone);ring(23,21,.176,slate);ring(21,0,.175,0x86453a)
  for(let i=0;i<16;i++)b.at(0,0,0,i*turn/16,()=>{
   const p=(x,z)=>b.point(x,.189,z)
   b.tri(p(-3.48,23),p(0,i%2?34:47),p(0,24),rich)
   b.tri(p(0,24),p(0,i%2?34:47),p(3.48,23),bright)
  })
  // A low brass inlay, flattened onto the paving.
  const start=b.p.length
  lion(b,0,0,0,17)
  for(let i=start;i<b.p.length;i+=3){
   const y=b.p[i+1];b.p[i+1]=.19+(b.p[i+2]+60)*.005;b.p[i+2]=-60-y
  }
 })
 // Keep the decorative paving inside the sole, above the land's y=0 plane.
 for(let i=1;i<b.p.length;i+=3)b.p[i]*=.18
 bunting(b)
}

export function citadel(){
 const group=new T.Group(),colliders=[],lamps=[]
 group.name='Zitadelle der Roten Flotte'
 const clock={value:0},flagColor={value:new T.Color(0xb61d34)},mat=paint(clock,flagColor)
 function batch(name,build,poses,shadow=true){
  const b=new Pieces();build(b)
  const mesh=new T.InstancedMesh(b.mesh(),mat,poses.length)
  mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=true
  poses.forEach(([x,z,a=0],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(a).setPosition(x,0,z)))
  mesh.instanceMatrix.needsUpdate=true
  group.add(mesh)
 }
 const block=(x,z,r,h)=>colliders.push({x,z,r,h})
 const line=(x,z,a,length,r,h)=>{
  const n=ceil(length/(1.27*r))
  for(let i=0;i<n;i++){
   const d=(i+.5-n*.5)*length/n
   block(x+cos(a)*d,z-sin(a)*d,r,h)
  }
 }
 const gates=[],sentries=[],segments=[],turrets=[],corners=[],barracks=[],stores=[],inside=[],flanks=[],entry=[]
 for(let k=0;k<4;k++){
  const a=k*PI/2
  const rotate=(x,z)=>[x*cos(a)+z*sin(a),z*cos(a)-x*sin(a)]
  gates.push([...rotate(0,200),a])
  corners.push([...rotate(197,197),a+PI/4]);block(...rotate(197,197),12.38,34)
  for(const s of sides){
   sentries.push([...rotate(s*21.7,200),a]);block(...rotate(s*21.7,200),10.53,33)
   const [x,z]=rotate(s*13,206);lamps.push({x,y:5.21,z})
   for(const d of [64,152]){
    const p=rotate(s*d,200);segments.push([...p,a]);line(...p,a,83,4.9,16)
   }
   turrets.push([...rotate(s*108,200),a]);block(...rotate(s*108,200),8.7,22)
  }
 }
 for(const s of sides){
  for(const f of sides){
   const x=166*s,z=f*94
   barracks.push([x,z,-s*PI/2]);line(x,z,PI/2,36,10.4,16)
   barracks.push([s*69,f*166,f>0?PI:0]);line(s*69,f*166,0,36,10.4,16)
   const u=145*s,v=69*f
   stores.push([u,v,s*f*PI*.5]);block(u,v,3.84,3.6)
   stores.push([s*81,f*116,s*PI]);block(s*81,f*116,3.84,3.6)
   stores.push([s*145,f*129,0]);block(s*145,f*129,3.84,3.6)
  }
  for(const z of [-131,-21,34]){
   inside.push([s*72,z,0]);block(s*72,z,7.26,21)
  }
  flanks.push([72*s,-76,PI/2]);line(72*s,-76,PI/2,101,4.85,12)
  entry.push([46*s,34,0]);line(46*s,34,0,55,4.85,12)
  line(s*32,-141,0,25,11.27,34)
  lamps.push({x:s*12.98,y:5.21,z:-135.42})
 }
 batch('Kaiserhof',courtyard,[[0,0]],false)
 batch('Seetore',gate,gates)
 batch('Außenmauer',b=>curtain(b,84,14),segments)
 batch('Torwachen',b=>tower(b,10,28,true),sentries)
 batch('Geschützstände',b=>tower(b,8.2,20),turrets)
 batch('Eckbastionen',b=>tower(b,12,32,true),corners)
 batch('Kasernen',house,barracks)
 batch('Nachschub',depot,stores)
 batch('Zinnen',b=>tower(b,7,17),inside)
 batch('Bollwerke',b=>curtain(b,103,10),flanks)
 batch('Vorhof',b=>curtain(b,53,10),entry)
 batch('Admiralspalast',palace,[[0,-141]])
 let owned=false
 function animate(t,captured=false){
  clock.value=t
  if(owned!==!!captured){owned=!!captured;flagColor.value.setHex(owned?0x008e8f:0xb61d34)}
 }
 return {group,colliders,lamps,animate}
}
