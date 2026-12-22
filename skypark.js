import * as T from 'three'
import {IslandBatch} from './islands.js'

const {sin,cos,PI,max,min,abs,hypot}=Math,tau=PI*2
const point=(x,y,z)=>({x,y,z})
const wood=0x9b5431,oak=0xd98b46,bark=0x582e2c,brass=0xffaf35,cream=0xffedb5,jade=0x078a85,red=0xe23640,deep=0x253955
const tone=(c,k)=>Array.isArray(c)?c.map(v=>v*k):new T.Color(c).multiplyScalar(k).toArray()

// A reef distance field drives both the shallow water and breaking foam.
// Bake it into the wave grid once, independent of pixel count and route size.
function lagoon(group,platforms,sky,sun,mode,clock){
 const rgb=n=>new T.Color(n)
 const water=new T.PlaneGeometry(118,166,130,182).rotateX(-PI/2)
 const stretch=(n,r)=>n+Math.sign(n)*max(0,abs(n)-r)**2*.38
 const v=water.getAttribute('position'),shore=new Float32Array(v.count)
 for(let i=0;i<v.count;i++){
  const x=stretch(v.getX(i),39),z=stretch(v.getZ(i),63)-36
  v.setXYZ(i,x,0,z)
  let d=40
  for(const p of platforms){
   if(p.bottom>0)continue
   const a=max(0,abs(x-p.x)-p.w*.5),b=max(0,abs(z-p.z)-p.d*.5)
   const gap=p.type==='dock'?2.1:0
   d=min(d,gap+a*a+b*b)
  }
  shore[i]=Math.sqrt(d)
 }
 water.setAttribute('shore',new T.BufferAttribute(shore,1))
 const uniforms={time:clock,haze:{value:sky},sun:{value:sun},
  base:{value:rgb([0x096ab1,0x535598,0x163581][mode])},
  surf:{value:rgb([0x11dbc2,0x48bec2,0x17a6a8][mode])},
  tint:{value:rgb([0xeefff2,0xffd183,0xbdfffa][mode])},
  top:{value:rgb([0x0757bb,0x543d92,0x12153f][mode])},
  mid:{value:rgb([0x40b8fc,0xfb6959,0x43589e][mode])},
  night:{value:mode===2?1:0}}
 const surface=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
 attribute float shore;
 uniform float time;
 varying vec3 pos;
 varying float rim;
 void main(){
  pos=position;rim=shore;
  pos.y+=.105*sin(dot(pos.xz,vec2(.57,.72))+time*1.6)+.06*cos(pos.x*.81-time*1.1);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,fragmentShader:`
 uniform float time;
 uniform vec3 haze,base,surf,tint,sun;
 varying vec3 pos;
 varying float rim;
 void main(){
  vec3 ray=normalize(pos-cameraPosition);
  vec2 p=pos.xz;
  float t=time,d=length(pos-cameraPosition);
  float a=sin(dot(p,vec2(.56,1.))+.84*t)+.64*cos(p.x*1.36-.9*t);
  float b=sin(p.x*.34+p.y*.055+t*.54)+sin(.78*p.y+t*.87);
  float streak=sin(p.y*8.+a*1.1+sin(p.x*2.+t)+t*2.)*.5+.5;
  float r=rim+.11*a;
  vec3 c=mix(surf,base,smoothstep(.35,6.1,r-.48*a));
  c=mix(c,surf,.23+.105*b);
  float crest=sin(5.*r-2.27*t+a*.37);
  float lines=smoothstep(.84,1.,crest)*(1.-smoothstep(.72,2.1,r));
  float foam=1.-smoothstep(.24,.56,r-.092*b)+lines;
  float glow=pow(max(0.,dot(normalize(ray.xz+.0001),normalize(sun.xz))),32.);
  c=mix(c,tint,glow*(.21+smoothstep(.75,.99,streak)*.44));
  float glitter=smoothstep(.83,1.,streak)*smoothstep(1.42,1.78,b+a*.43);
  c=mix(c,tint,clamp(foam+.79*glitter,0.,1.));
  c=mix(c,haze,smoothstep(39.,147.,d));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`})
 const dome=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:`varying vec3 dir;
 uniform float time,night;
 uniform vec3 haze,sun,tint,top,mid;
 float noise2(vec2 a){
  vec3 p=fract(a.xyx*vec3(.1231,.1177,.2373));p+=dot(p,p.yzx+13.19);return fract((p.x+p.y)*p.z);
 }
 float noise(vec2 p){
  vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(noise2(a),noise2(a+vec2(1.,0.)),f.x),mix(noise2(a+vec2(0.,1.)),noise2(a+vec2(1.)),f.x),f.y);
 }
 void main(){
  vec3 v=normalize(dir);float y=v.y,f=distance(v,sun);
  vec3 c=mix(haze,mid,smoothstep(.02,.29,y));c=mix(c,top,smoothstep(.14,.83,y));
  c+=tint*(.38*exp(-f*6.)+.29*exp(-f*13.));
  c=mix(c,vec3(1.,.98,.85),1.-smoothstep(.071,.075,f));
  if(y>.01){
   vec2 p=v.xz/(y+.052)*2.5+vec2(time*.03,0.);
   float n=noise(p)*.75+.21*noise(p*2.7)+.12*noise(p*5.4);
   vec3 cloud=mix(haze,tint,smoothstep(.48,.71,n));
   c=mix(c,cloud,(smoothstep(.54,.56,n)*.32+smoothstep(.62,.64,n)*.61)*smoothstep(.035,.18,y)*(1.-.81*night));
   vec2 st=v.xy/(abs(v.z)+1.)*135.;
   float star=noise2(floor(st));
   c+=tint*night*step(.987,star)*(1.-smoothstep(.06,.22,length(fract(st)-.5)))*(.72+.26*sin(time*2.+star*566.));
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`})
 const air=new T.Mesh(new T.SphereGeometry(90,36,22),dome)
 air.frustumCulled=false;air.renderOrder=-2
 group.add(air,new T.Mesh(water,surface))
 return ()=>{air.geometry.dispose();water.dispose();surface.dispose();dome.dispose()}
}

export function createSkyPark(scene,mode=0){
 const group=new T.Group(),clock={value:0},fixtures=[],birds=[]
 const before={fog:scene.fog,background:scene.background}
 const haze=new T.Color([0xa3e4ff,0xffc48a,0x8c86bc][mode])
 scene.fog=new T.FogExp2(haze,.011);scene.background=haze;scene.add(group)
 const sun=new T.Vector3(-.44,[.41,.2,.39][mode],-1).normalize()
 const sunLight=new T.DirectionalLight([0xffedbd,0xffaf69,0xb7d8ff][mode],[2.02,2.08,1.65][mode])
 sunLight.position.set(-32,53,-13);sunLight.target.position.set(0,0,-35)
 sunLight.castShadow=true;sunLight.shadow.mapSize.set(1536,1536)
 Object.assign(sunLight.shadow.camera,{top:49,bottom:-49,right:40,left:-40,near:1,far:147})
 sunLight.shadow.normalBias=.035;sunLight.shadow.bias=-.0002
 group.add(sunLight,sunLight.target,new T.HemisphereLight([0xfffaff,0xffdde3,0xaaaaff][mode],[0xffb98a,0xff846e,0x526fa6][mode],[1.84,1.57,1.24][mode]))
 let seed=852970
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=(a,b)=>a+rng()*(b-a)
 const stone=new IslandBatch(3),fine=new IslandBatch(1),lit=new IslandBatch(2)
 const bell=mode===2?0x5dffff:0xffe98b,cloth=[red,0x594eb9,0x0fbdab][mode]
 const platforms=[],coins=[],stars=[],climbs=[],targets=[],start=point(0,1.55,5),goal=point(1,10,-79.2)
 const ledge=(x,z,y,w,d,type,bottom)=>{
  const p={x,y,z,w,d}
  if(bottom!=null)p.bottom=bottom
  platforms.push(p);fixtures.push({...p,type});return p
 }
 // The central spine can be beaten with a single jump. The outer loop
 // offers pole-vault, wall-kick and hat-bounce shortcuts.
 ledge(0,0,1.55,18,18,'sand')
 ledge(0,-15.5,2.55,7.6,7.5,'dock')
 ledge(0,-27,3.8,13,10.5,'grass')
 ledge(1,-40,5.25,13,10.5,'ruin')
 ledge(3,-52,6.65,10,8.5,'dock')
 ledge(-1,-63,8.15,12,8.5,'grass')
 ledge(1,-76,10,19,13,'ruin')
 ledge(-12.2,-26,5.35,6.5,8,'dock')
 ledge(-12.4,-35.7,9.3,8.2,6,'grass')
 ledge(12.8,-26.3,4.7,7,9.2,'sand')
 ledge(14,-36.8,6.4,8.2,7,'ruin')
 ledge(21.3,-37,10.3,4.4,5.6,'dock',9.4)
 ledge(-11.3,-52.2,10.45,8.4,8,'ruin')
 ledge(-13.1,-62.1,9.2,6.5,6.5,'dock')
 ledge(-17.5,1.3,2.45,10,10,'grass')
 ledge(-23.3,-9.6,4.05,7.2,7.2,'dock')
 ledge(11.9,1.4,.57,5.8,6.2,'dock')
 ledge(-6,-18,.61,4,5,'dock')
 ledge(20,-26.2,.53,6.6,5.6,'dock')
 ledge(12.3,-54.4,.52,5.9,6.4,'dock')
 ledge(-15.3,-51.8,.59,4.7,6.6,'dock')
 ledge(3,-89.3,.51,7.2,6.2,'dock')
 const pole=(x,y,z,h)=>climbs.push({x,y,z,h})
 pole(-12.25,5.35,-29.4,5.1)
 pole(17.16,.53,-26.5,5)
 pole(10.27,.52,-54,7.2)
 pole(-16.94,.59,-51.8,11)
 pole(3,.51,-86.85,10.6)
 targets.push(point(4,1.55,-4),point(-3.7,3.8,-28),point(13,4.7,-27),point(5,5.25,-40),point(3,8.15,-62))
 stars.push(point(5.8,2.7,1),point(-23.2,5.12,-9.7),point(-12.4,10.47,-36),
  point(21.4,11.44,-37),point(12.5,1.67,-54.45),point(-11,11.62,-52.3),point(-5.4,11.2,-78))
 const row=(x,y,z,n,dx,dz)=>{for(let i=0;i<n;i++)coins.push(point(x+i*dx,y+.87,z+i*dz))}
 row(0,1.55,1,4,0,-2.36);row(0,2.55,-13.1,3,0,-2.38)
 row(0,3.8,-23.2,4,0,-2.4);row(2.4,3.8,-26,2,2.15,0);row(-2.4,3.8,-26,2,-2.15,0)
 row(1,5.25,-36.5,4,.33,-2.3);row(2,6.65,-49,4,-.37,-2)
 row(0,8.15,-60,4,0,-2);row(1,10,-71,4,0,-2)
 row(-11.5,5.35,-23.8,3,0,-1.8);row(-12.25,6.3,-29.4,1,0,0)
 row(12,4.7,-23,4,.31,-2.1);row(11.5,6.4,-36.8,4,1.59,0)
 row(-13.1,9.2,-60,3,0,-1.9);row(-19,2.45,2,3,0,-2);row(-5,1.55,.6,2,-1.9,0)
 row(-4.3,8.15,-63,2,-1.6,0);row(18.9,.53,-26,2,1.7,0)
 row(3,.51,-87.6,2,0,-2);row(12,.57,2.4,3,0,-1.6)
 const lagoonDispose=lagoon(group,fixtures,haze,sun,mode,clock)

 // Local sculpting toolkit. All opaque surfaces share one packed atlas
 // material with procedural brushwork, regardless of scenery density.
 function link(A,B,w,c,n=5){
  const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u).normalize()
  const e=new T.Vector3().crossVectors(d,abs(d.y)>.94?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(w)
  const f=new T.Vector3().crossVectors(e,d)
  const ring=o=>Array.from({length:n},(_,i)=>o.clone().addScaledVector(e,sin(tau*i/n)).addScaledVector(f,cos(tau*i/n)).toArray())
  fine.skin(ring(u),ring(v),c)
 }
 function blob(b,x,y,z,w,h,d,c,n=7){
  const ring=(m,dy,a)=>Array.from({length:n},(_,i)=>[x+w*cos(i*tau/n+a)*m,y+dy*h,z+d*sin(i*tau/n+a)*m])
  const p=ring(.82,-.38,.26),q=ring(1,.02,0),s=ring(.64,.74,.12)
  b.skin(p,q,tone(c,.56),c);b.skin(q,s,c,tone(c,1.08))
  for(let i=0;i<n;i++){const j=(i+1)%n;b.tri(s[j],s[i],[x,y+h,z],tone(c,1.12));b.tri(p[i],p[j],[x,y-h,z],tone(c,.4))}
 }
 function patch(x,y,z,rx,rz,c,n=10){
  const ring=Array.from({length:n},(_,i)=>[x+rx*cos(tau*i/n),y,z+rz*sin(tau*i/n)])
  for(let j=2;j<n;j++)fine.tri(ring[0],ring[j],ring[j-1],c)
 }
 function poleFlag(x,y,z,h,sign=1,color=cloth){
  fine.pole(x,y,z,.09,h,.061,wood)
  for(const a of [.07,.22,h-1.42,h-.17])fine.pole(x,y+a,z,.123,.092,.121,brass,7)
  blob(fine,x,y+h+.13,z,.131,.15,.131,brass)
  const pennant=(u,v)=>[x+sign*(.09+u*1.95),y+h-.16-v*1.17-.23*u-.16*sin(4*u),
    z+.21*sin(u*6+.5*v),u*.14]
  for(let j=0;j<12;j++)for(const [v,w] of [[0,.09],[.09,.91],[.91,1]]){
   const u=j/12,t=(j+1)/12
   fine.quad(pennant(u,v),pennant(t,v),pennant(t,w),pennant(u,w),v===.09?color:brass)
  }
  for(const side of [-1,1]){
   const gem=(u,v)=>{const a=pennant(u,v);a[2]+=.166*side;return a}
   fine.quad(gem(.24,.5),gem(.46,.19),gem(.68,.5),gem(.46,.81),cream)
  }
 }
 function vine(x,y,z,scale,n=8){
  for(let i=0;i<n;i++){
   const a=tau*i/n,s=scale*r(.45,1.21),c=[0x92be28,0x369541,0x38aba0,0x20834b][i%4]
   const p=(u,v)=>[x+cos(a)*s*u-sin(a)*v*s,y+s*(u*.61+sin(PI*u)*.43+abs(v)*.36),z+sin(a)*s*u+cos(a)*s*v]
   for(let j=0;j<3;j++){
    const u=j/3,v=(j+1)/3
    for(const side of [-1,1])fine.quad(p(u,0),p(v,0),p(v,.21*sin(v*PI)*side),p(u,.21*sin(u*PI)*side),tone(c,.52+.6*u),tone(c,.52+.6*v),c,c)
   }
  }
  if(rng()<.53){
   for(let j=0;j<3;j++)blob(fine,x+.19*cos(j*2.08),y+scale*.79,z+.19*sin(j*2.08),.13,.19,.12,[0xf74b3a,0xffaf29,0xffef99][j],5)
  }
 }
 function palm(x,y,z,h,sign){
  const trunk=u=>[x+sign*h*(.34*u-.16*u*u),y+u*h,z+.085*h*sin(u*3)]
  const ring=(u,k)=>Array.from({length:7},(_,i)=>{
   const [x,y,z]=trunk(u),w=(.066-.044*u)*k*h
   return [x+w*cos(tau*i/7),y,z+w*sin(tau*i/7)]
  })
  for(let j=0;j<13;j++){
   const a=j/13,b=(j+1)/13
   fine.skin(ring(a,1.16),ring(b,.94),j%2?0xb36231:0x9c512b,0x834326)
   fine.skin(ring(b,.94),ring(b,1.16),bark)
  }
  const [px,py,pz]=trunk(1)
  for(let j=0;j<12;j++){
   const a=j*2.4,higher=j>7,k=r(.49,.74)*(higher?.72:1)*h,green=[0x1e8543,0x529e29,0x82bd22,0x168359][j%4]
   const leaf=(u,v)=>[px+k*(cos(a)*u-sin(a)*v),py+k*(u*(higher?1.54:.85)-1.21*u*u-.4*abs(v)),pz+k*(sin(a)*u+cos(a)*v),u*u*.16]
   for(let i=0;i<8;i++){
    const u=i/8,w=(i+1)/8
    for(let s of [-1,1]){
     const v=s*(.11*sin(u*PI)+.032),p=leaf(u,v),q=leaf(w,(i===7?0:s*(.14*sin(w*PI)+.036)))
     const c=tone(green,s===-1?.78:1.04)
     fine.quad(leaf(u,0),leaf(w,0),q,p,c,c,tone(c,1.26),tone(c,1.12))
     if(i>1&&i<7)fine.tri(p,q,leaf(w+.076,v*1.17),tone(c,1.22))
    }
   }
  }
  for(let j=0;j<4;j++)blob(fine,px+cos(j*1.57)*.21,py-.34,pz+sin(j*1.57)*.21,.2,.29,.2,j%2?0xd4a533:0xa14d28)
  vine(x,y,z,.84)
 }
 function cliff(x,y,z,w,d,type){
  const turf=type==='grass',sand=type==='sand',ruin=type==='ruin'
  const top=sand?0xffdb8a:turf?0x94c937:0xe9b971
  function loop(y,expand,rand=.02){
   const a=w/2+expand,b=d/2+expand,k=.42
   const outline=[[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]]
   const pts=[]
   for(let i=0;i<8;i++){
    const [u,v]=outline[i],[p,q]=outline[(i+1)%8]
    const n=i%2?1:6
    for(let j=0;j<n;j++)pts.push([x+u+(p-u)*j/n+r(-rand,rand),y,z+v+(q-v)*j/n+r(-rand,rand)])
   }
   return pts
  }
  const lip=loop(y,-.05,0),outer=loop(y-.19,.01,.015),base=loop(y-.62,.01,.04)
  fine.skin(outer,lip,tone(top,.74),tone(top,1.09))
  fine.skin(base,outer,tone(top,.52),top)
  for(let j=0;j<lip.length;j++){
   const a=lip[j],b=lip[(j+1)%lip.length]
   fine.tri(a,[x,y,z],b,tone(top,.94),tone(top,1.055),tone(top,.94))
  }
  let prev=base
  const bands=Math.max(2,Math.round(y/1.26))
  for(let j=1;j<=bands;j++){
   const k=j/bands,next=loop((y-.62)*(1-k)-k,.035,.16)
   for(let i=0;i<next.length;i++){
    const h=(i+1)%next.length,c=tone([0x986346,0xb6754d,0x935b4f,0xba7b52][(j+type.length)%4],r(.73,1.14))
    stone.quad(next[i],prev[i],prev[h],next[h],tone(c,.76),c,c,tone(c,.8))
   }
   prev=next
  }
  for(let i=0;i<lip.length;i++){
   const [u,,v]=lip[i],[a,,b]=lip[(i+1)%lip.length]
   if(ruin){
    const c=tone(i%3?0xffcd81:0xe3a563,r(.81,1))
    fine.box((u+a)*.5,y-.32,(v+b)*.5,hypot(u-a,v-b)-.05,.52,.33,c,Math.atan2(v-b,a-u),5)
   }else if(turf){
    fine.tri([u,y-.18,v],[(u+a)*.5,y-r(.47,1.02),(v+b)*.5],[a,y-.18,b],0x64ab35)
   }
  }
  if(ruin){
   const n=Math.floor(w/1.33),m=Math.floor(d/1.33)
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=x-w/2+(i+.5)*w/n,v=z-d/2+(j+.5)*d/m
    fine.box(u,y-.033,v,w/n-.04,.08,d/m-.04,tone(0xedc480,r(.79,1.06)),0,5)
   }
  }else{
   // Shell chips, foreshortened tracks in the sand, tufts along the rim.
   for(let i=0;i<w*d*.26;i++){
    const u=x+r(.65-w/2,w/2-.65),v=z+r(.65-d/2,d/2-.65)
    const p=r(.025,.16)
    patch(u,y+.009,v,p,p*.67,tone(top,i%3?.77:1.26),5)
   }
  }
  if(turf||sand){
   for(const a of [-1,1])for(let i=0;i<Math.floor(d*2);i++){
    const u=x+a*(w*.5-r(.08,.72)),v=z+r(-d*.5+.45,d*.5-.45),k=r(.12,.52)
    if(i%4===0){
     blob(stone,u,y-.03,v,k*.53,k*.27,k*.36,i%8?0xffdda2:0xbba16d,5)
     continue
    }
    for(let j=0;j<4;j++){
     const off=(j-1.5)*.11
     fine.tri([u,y,v+off],[u,y,v+off+.11],[u+a*k*.38,y+r(.33,1.24)*k,v+2*off],0x508328,0x569b31,0xc3de35)
    }
   }
   for(let i=0;i<11;i++){
    const u=x+sin(i*.28)*.55+(i%2?.2:-.2),v=z-d*.38+i*d*.063
    patch(u,y+.02,v,.115,.18,tone(top,.79),8)
   }
  }
  for(const a of [-1,1])for(const b of [-1,1]){
   const u=x+a*(w*.5-.36),v=z+b*(d*.5-.43)
   vine(u,y,v,r(.44,.91))
   if(rng()<.58)blob(stone,u+a*.28,y-.27,v+b*.29,.49,.59,.56,0xbe8a60)
  }
 }
 function jetty(o){
  const {x,y,z,w,d,bottom}=o
  const n=Math.round(d/.59)
  for(let j=0;j<n;j++){
   const v=z-d/2+(j+.5)*d/n
   fine.box(x,y-.13,v,w+r(-.06,.08),.26,d/n-.025,tone(oak,r(.78,1.08)))
   for(const a of [-1,1])fine.pole(x+a*(w/2-.69),y+.004,v,.051,.014,.042,deep,6)
  }
  for(const side of [-1,1]){
   fine.box(x+side*(w*.5-.57),y-.41,z,.39,.39,d+.17,bark)
   for(const s of [-1,1]){
    let u=x+side*(w/2-.31),v=z+s*(d/2-.37)
    const base=bottom??-.81
    fine.pole(u,base,v,.26,y-base+.41,.22,wood)
    fine.pole(u,y+.38,v,.24,.1,.24,brass)
    for(let j=-1;j<3;j++)fine.pole(u,y+j*.079,v,.247,.057,.245,0xe7a857)
    if(!bottom&&y>2.3)link([u,y-2.1,v],[u,y-.46,v-s*2],.145,oak)
   }
  }
  if(bottom)for(let k=0;k<3;k++)fine.pole(x,y-.87+k*.19,z,.63+k*.23,.19,.8+k*.24,[brass,jade,deep][k],8)
 }
 for(const p of fixtures){
  if(p.type==='dock')jetty(p)
  else cliff(p.x,p.y,p.z,p.w,p.d,p.type)
 }
 for(const p of climbs){
  const {x,y,z,h}=p
  fine.pole(x,y,z,.162,h,.144,0xb9442b)
  for(let i=.13;i<h-.14;i+=.57)fine.pole(x,y+i,z,.174,.095,.17,cream)
  fine.pole(x,y+h-.29,z,.22,.28,.22,brass)
  blob(lit,x,y+h+.14,z,.19,.24,.19,bell)
 }

 // Inlaid wind rose labels the start deck, sun rings identify the finish.
 function compass(x,y,z,scale){
  for(const [w,c] of [[1.14,deep],[1.08,brass],[1,jade],[.93,deep]])patch(x,y+=.008,z,w*scale,w*scale,c,40)
  const p=(n,k)=>[x+sin(PI*n/4)*k*scale,y+.009,z-cos(PI*n/4)*k*scale]
  for(let j=0;j<8;j++){
   const k=j%2?.61:1.04
   fine.tri(p(j,0),p(j-.73,.32),p(j,k),j?cream:red)
   fine.tri(p(j,0),p(j,k),p(j+.73,.32),j?brass:0x9f1730)
  }
  patch(x,y+.017,z,.19*scale,.19*scale,brass)
 }
 compass(0,1.56,4.9,1.63);compass(1,10.03,-79.2,2.1)
 for(const x of [-7.93,8.05])palm(x,1.55,x<0?-3.9:-5.84,x<0?6.06:5.33,Math.sign(x))
 for(const s of [-1,1]){
  poleFlag(s*4.44,1.55,-8.32,3.8,s)
  for(const z of [-8,-4.5,-1,2.5]){
   vine(s*8.46,1.55,z,.73)
   if(z===-1)blob(stone,s*8.71,1.48,z,.59,.78,.62,0xbb8652)
  }
  poleFlag(s*3.48,2.59,-18.54,2.78,s)
  palm(s*6.16,3.8,-31.85,4.55,s)
  palm(s*5.96-1,8.15,-66.74,4.45,s)
  poleFlag(s*5.95+1,5.25,-44.5,4.45,s)
  poleFlag(s*4.46+3,6.65,-55.65,3.6,s)
 }
 palm(-21.8,2.45,.52,5.18,-1);palm(-16,9.3,-38.1,4.6,-1);palm(15.8,4.7,-30.3,4.45,1)
 // Slender cliff stacks and carved guardian colonnades flank the approach.
 function tower(x,z,h,s){
  const n=Math.round(h*.38)
  for(let j=0;j<n;j++){
   let y=j*h/n-1,r=(1-j/n*.19)*s
   stone.box(x,y+.5*h/n,z,r,h/n-.04,r,tone(j%2?0xa97253:0xc4916c,.53+j/n*.6),.07*sin(j*4),5)
   fine.box(x,y,z,r+.23,.23,r+.23,wood)
  }
  for(const [u,a,b,c] of [[-1.08,1.13,.21,deep],[-.86,1.19,.25,brass],[-.58,1.25,.42,jade],[-.24,1.29,.21,brass],[0,1.38,.35,0xf8c277]]){
   fine.box(x,h+u,z,s*a,b,s*a,c)
  }
  fine.pole(x,h+.17,z,s*.53,.46,s*.38,0xc45a39)
  fine.pole(x,h+.61,z,s*.41,.22,s*.44,brass)
  const gem=[0x51fde6,bell][mode%2]
  blob(lit,x,h+.84+s*.59,z,s*.315,s*.59,s*.315,gem,6)
  for(let j=0;j<4;j++)vine(x+s*.51*cos(1.57*j),h+.12,z+s*.51*sin(1.57*j),.65)
 }
 for(const s of [-1,1]){
  tower(1+s*10.86,-42.6,10+s*.54,2.55)
  tower(1+s*11.74,-73,17.41,3.65)
  const x=1+s*6.1,z=-82.51
  tower(x,z,20.7,2.11)
  poleFlag(x+s*2.35,10,-81.77,6.62,s)
  for(let i=0;i<4;i++){
   const u=1+s*(6.2-i*.47)
   fine.box(u,18.1+i*.7,z,2.9,.75,2.76,i%2?brass:wood,0,5)
  }
 }
 for(const [h,w,d,c] of [[20.5,15,1,jade],[21.21,17,.43,brass],[21.71,17.7,.58,0xbe4f25],[22.19,16,.47,0xd18d37]])fine.box(1,h,-82.63,w,d,2.12,c)
 for(let j=-1;j<2;j+=2){
  fine.box(1+4.4*j,17.94,-81.44,1.7,4.55,.13,cloth)
  for(let u of [-.7,.7])fine.box(1+4.4*j+u,17.94,-81.33,.115,4.55,.055,brass)
 }
 const halo=(a,b)=>[1+b*cos(a),20.88+b*sin(a),-81.15]
 for(let j=0;j<32;j++){
  const a=j*tau/32,b=(j+1)*tau/32
  if(j%2===0)fine.tri(halo(a,2.04),halo(b,3.17),halo(b+tau/32,2.04),brass)
  fine.quad(halo(a,1.76),halo(a,2.15),halo(b,2.15),halo(b,1.76),brass)
  lit.tri(halo(a,0),halo(a,1.76),halo(b,1.76),bell)
 }
 function stack(x,z,s,h,tree){
  const n=8
  const rim=(y,w,u)=>Array.from({length:n},(_,i)=>[x+cos(tau*i/n+u)*w*s*r(.89,1.13),y,z+sin(tau*i/n+u)*w*s*r(.84,1.1)])
  const bottom=rim(-1,1.22,0),mid=rim(h*.53,.9,.03),up=rim(h*.9,.91,.08),top=rim(h,.7,.1)
  stone.skin(bottom,mid,0x54465a,0x8c6771);stone.skin(mid,up,0xa36b51,0xb07950)
  fine.skin(up,top,0x336854,0x70aa27)
  for(let i=2;i<n;i++)fine.tri(top[0],top[i],top[i-1],0x87be3d)
  if(tree)palm(x,h,z,r(3.9,7),x>0?1:-1)
  if(h>12)for(let i=0;i<4;i++)blob(fine,x+s*.47*cos(i*1.6),h,z+s*.45*sin(i*1.6),s*.39,s*.32,s*.41,i%2?0x188273:0x569331)
 }
 for(let s of [-1,1]){
  for(let j=0;j<18;j++){
   const near=j%3===0
   stack(r(near?33:51,near?47:90)*s,-112+8*j,r(4,near?7:13),r(near?3:12,near?24:48),near)
  }
  for(let k=0;k<6;k++)stack(r(19,72)*s,k%2?-111:52,r(5,12),r(7,31),k%2===1)
  for(let j=0;j<19;j++){
   const x=r(24,36)*s,z=-88+5*j
   blob(stone,x,.09,z,r(.9,2.2),r(.51,2),r(.8,2.65),j%2?0x835b59:0x9d7958)
  }
 }
 // Strings of signal flags and lit lanterns flank the jetties.
 function bunting(A,B,n){
  const at=t=>A.map((v,i)=>v+(B[i]-v)*t-(i===1?sin(t*PI)*1.13:0))
  for(let i=0;i<n;i++){
   const a=at(i/n),b=at((i+1)/n),p=at((i+.5)/n)
   link(a,b,.034,bark,4)
   p[1]-=.78;p[2]+=.08;p.push(.11)
   fine.tri(a,b,p,[cloth,brass,cream,jade][i%4])
  }
 }
 for(const s of [-1,1]){
  bunting([s*4.44,4.84,-8.32],[s*3.48,5,-18.54],9)
  for(const p of [[s*4.44,1.55,-8.32],[1+s*5.95,5.25,-44.5],[3+s*4.46,6.65,-55.65]]){
   const [x,y,z]=p
   fine.pole(x,y+.07,z,.17,.54,.19,bark)
   fine.pole(x,y+.61,z,.245,.09,.22,deep)
   lit.pole(x,y+.7,z,.14,.4,.14,bell)
   fine.pole(x,y+1.1,z,.24,.14,.088,deep)
   for(let j=0;j<4;j++)fine.pole(x+.15*sin(j*PI/2),y+.69,z+.15*cos(j*PI/2),.024,.44,.024,bark,4)
  }
 }
 // Slight bob of paper banners is driven by the same cloth shader as the main world.
 const detail=fine.mesh(),rock=stone.mesh()
 const paint=detail.material.clone(),compile=detail.material.onBeforeCompile
 paint.onBeforeCompile=shader=>{compile(shader);shader.uniforms.seaTime=clock}
 paint.customProgramCacheKey=()=> 'skypark-coast'
 detail.material=rock.material=paint
 const radiance=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 const beacon=lit.mesh(radiance,false)
 group.add(rock,detail,beacon)
 const gullMat=new T.MeshBasicMaterial({side:T.DoubleSide,color:mode===2?0xc6f8ff:0xfffae7})
 const gull=new T.BufferGeometry()
 gull.setAttribute('position',new T.Float32BufferAttribute([-.86,.09,.18,-.34,.19,0,-.31,.1,.28,-.35,.17,0,-.32,.1,.28,0,0,0,.86,.09,.18,.34,.19,0,.31,.1,.28,.35,.17,0,.32,.1,.28,0,0,0],3))
 for(let i=0;i<15;i++){
  const m=new T.Mesh(gull,gullMat);birds.push(m);group.add(m)
 }
 const sparks=new Float32Array(360*3)
 for(let j=0;j<sparks.length;j+=3){sparks[j]=r(-24,24);sparks[j+1]=r(1,17);sparks[j+2]=r(-91,10)}
 const fairy=new T.BufferGeometry()
 fairy.setAttribute('position',new T.BufferAttribute(sparks,3))
 const dust=new T.PointsMaterial({color:mode===2?0xacfffc:0xfff0a3,size:.092,opacity:.83,transparent:true,depthWrite:false})
 const motes=new T.Points(fairy,dust);group.add(motes)
 function update(t){
  clock.value=t
  for(let j=0;j<birds.length;j++){
   const a=t*(.17+.007*j)+j*.16+Math.floor(j/5)*2
   const m=birds[j]
   m.position.set(cos(a)*(15+j),13+.63*j+1.1*sin(a*2),4-6.2*j+12*sin(a))
   m.rotation.set(.066*cos(a*3),PI-a,.21*sin(a))
   m.scale.y=.7+sin(t*5+j*.76)
  }
  motes.position.set(1.6*sin(.7*t),.55*cos(t),1.85*sin(.42*t))
  radiance.color.setScalar(.91+.15*sin(t*3))
 }
 function dispose(){
  lagoonDispose();group.removeFromParent()
  detail.geometry.dispose();rock.geometry.dispose();beacon.geometry.dispose()
  paint.dispose();radiance.dispose();gull.dispose();gullMat.dispose();fairy.dispose();dust.dispose()
  sunLight.dispose()
  scene.fog=before.fog;scene.background=before.background
 }
 update(0)
 return {platforms,coins,stars,start,goal,climbs,targets,update,dispose}
}
