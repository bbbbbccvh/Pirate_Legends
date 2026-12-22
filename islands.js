import * as T from "three";
import {fortIds} from './world.js'
import {fortress} from './fortmodel.js'

// Compact hand-built scenery meshes. Colours on the vertices carry local light
// and edge highlights, overlaid with a tile of dry brush marks.
const sin=Math.sin, cos=Math.cos, pi=Math.PI, tau=2*pi;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(a,b,t){const q=clamp((t-a)/(b-a));return q*q*(3-2*q)}
function rng(seed){let n=2166136261;for (let c of String(seed))n=Math.imul(n^c.charCodeAt(0),16777619);return ()=>((n=(Math.imul(n,1664525)+1013904223)|0)>>>0)/4294967296}
const colmap=new Map;
function rgb(col){if(typeof col==='object')return col;if(!colmap.has(col)){let c=new T.Color(col);colmap.set(col,[c.r,c.g,c.b])}return colmap.get(col)}
function tint(c,s){c=rgb(c);return [c[0]*s,c[1]*s,c[2]*s]}
function mix(a,b,x){a=rgb(a);b=rgb(b);return [a[0]+(b[0]-a[0])*x,a[1]+(b[1]-a[1])*x,a[2]+(b[2]-a[2])*x]}
const wind={value:0};
function canvasTexture(data,n,tile=true){
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;
 if(tile)tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.needsUpdate=true;return tex;
}
function paint(){
 const random=rng(54),n=512,data=new Uint8Array(n*n*4),noise=new Float32Array(n*n);
 for(let m of [4,8,16,32,64,128]){
  const cells=Float32Array.from({length:m*m},()=>random()-.5);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let x=i*m/n,y=j*m/n,u=x|0,v=y|0,a=smooth(0,1,x-u),b=smooth(0,1,y-v);
   const get=(x1,y1)=>cells[x1%m+m*(y1%m)];
   noise[i+n*j]+=((1-b)*((1-a)*get(u,v)+a*get(u+1,v))+b*((1-a)*get(u,v+1)+a*get(u+1,v+1)))*.87*(4/m)**.59
  }
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let idx=i+n*j,x=i/n*tau,y=j/n*tau,t=noise[idx];
   data[idx*4]=Math.floor(255*clamp(.5+t));
   data[idx*4+1]=128;
   const band=sin(y*11+sin(x*2+y*3)*1.3+2*t)+sin(22*y+3*t)+sin(61*y+4.3*t)*.54;
   data[idx*4+2]=Math.floor(255*clamp(.48+.15*band+t*.36));
   data[idx*4+3]=Math.floor(random()*255);
 }
 // Broad gouache streaks, with broken ends and a second pass of fine dry scumbling.
 for(let i=0;i<16500;i++){
   let x=Math.floor(random()*n), y=Math.floor(random()*n), w=3+random()**3*77,h=1+Math.floor(random()**4*12),v=(random()-.5)*157,angle=(random()-.42)*.5;
   for(let j=0;j<w;j++)for(let k=0;k<h;k++){
     const off=4*(((x+j)&511)+(((y+k+Math.floor(j*angle+sin(j*.22)))&511)<<9))+1;
     data[off]=Math.min(255,Math.max(0,data[off]+v*sin(j/w*pi)*(.3+.59*random())));
   }
 }
 return canvasTexture(data,n);
}
const brush=paint(),glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
// Lanterns and mineral veins stay legible in the dark. Their flicker depends
// on local coordinates, so groups of windows don't blink in unison.
glow.onBeforeCompile=s=>{
 s.uniforms.seaTime=wind;
 s.vertexShader='varying vec3 vEmissive;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 vEmissive=position/256.;`);
 s.fragmentShader='varying vec3 vEmissive; uniform float seaTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float flicker=sin(dot(vEmissive,vec3(6.,1.,-3.23))+seaTime*4.3);
 float seams=sin(vEmissive.y*2.7+seaTime*1.77+flicker*.48);
 float warm=smoothstep(.43,.87,diffuseColor.r-diffuseColor.b);
 float melt=warm*(1.-smoothstep(.15,.55,diffuseColor.g));
 diffuseColor.rgb*=1.+flicker*.07+seams*mix(.09,.24,melt);
 diffuseColor.g+=melt*(.08+.08*seams);
 diffuseColor.r+=melt*(.07+.07*seams);`)
};
function surfaceMaterial(map=brush,extent=100){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
  s.uniforms.seaTime=wind;s.uniforms.marks={value:brush};s.uniforms.shadeMap={value:map};s.uniforms.shadeSize={value:extent};
  s.vertexShader='attribute float flutter; attribute float surface; uniform float seaTime; varying vec3 vPaint; flat varying float vLayer; varying vec3 vFace;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vPaint=position/256.;vLayer=surface;vFace=abs(normal);
  transformed.x+=256.*flutter*(sin(seaTime*2.7+vPaint.z+vPaint.x*.55)+sin(seaTime*1.6+vPaint.z*.5)*.8);
  transformed.y+=256.*flutter*sin(seaTime*2.+vPaint.x*.75)*.58;`);
  s.fragmentShader=`uniform sampler2D marks;uniform sampler2D shadeMap;uniform float shadeSize;
  varying vec3 vPaint; varying vec3 vFace;flat varying float vLayer;
  float plhash(vec2 q){
    vec3 p=fract(q.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(dot(vViewPosition,vViewPosition)<16384.){
  vec2 wall=vec2(vFace.x>vFace.z?vPaint.z:vPaint.x,vPaint.y);
  vec2 paper=vFace.y>.68?vPaint.xz:wall;
  vec4 dry=texture2D(marks,paper*.32);
  vec4 wash=texture2D(marks,paper*.105+dry.rg*.009);
  vec4 grain=texture2D(marks,paper*.89);
  float tooth=dry.g-.5, n=wash.r-.5,w=dry.r-.5;
  float dust=grain.g-.5;
  vec3 pigment=diffuseColor.rgb;
  pigment*=1.+.27*tooth+.18*dust+.09*n;
  if(vLayer==6.||(vLayer>=11.&&vLayer<=14.)){
    vec4 stain=texture2D(shadeMap,vPaint.xz/shadeSize+.5);
    float field=smoothstep(.86,1.45,vPaint.y)*clamp(stain.g*.89+smoothstep(-.04,.16,pigment.g-pigment.r),0.,1.);
    float salt=smoothstep(.84,.90,dry.a)+smoothstep(.77,.94,grain.a);
    float furrows=abs(sin(vPaint.z*9.5+vPaint.x*1.43+wash.r*10.+dry.r*2.6));
    float bands=(smoothstep(.77,.99,furrows)-.26)*(1.-smoothstep(.20,.90,vPaint.y));
    float edge=clamp(field*(.91+n*.3)+tooth*.22+w*.22,0.,1.);
    pigment=mix(pigment,pigment*vec3(.39,.92,.44),smoothstep(.19,.62,edge)*stain.g*.92);
    pigment*=1.+.29*w+.19*n+.16*tooth+.12*dust+.12*salt+.105*bands;
    pigment=mix(pigment,pigment*vec3(.56,.46,.39),smoothstep(.80,.89,grain.g)*.42);
    pigment*=mix(vec3(1.),vec3(.27,.29,.45),stain.r);
    pigment*=mix(vec3(.79,.70,.69),vec3(1.),smoothstep(.02,.53,vPaint.y+dry.r*.14));
    pigment+=vec3(.22,.15,.06)*smoothstep(.78,.94,dry.g)*smoothstep(.12,.24,pigment.r);
    if(vLayer==11.){
      // Frost: facets of sea ice and patches of windblown snow.
      float ice=smoothstep(.22,.44,n+w*.35);
      pigment=mix(pigment,vec3(.18,.65,.94),ice*(1.-stain.r)*.76);
      float vein=abs(w+.1*n);
      pigment+=vec3(.13,.21,.23)*ice*(1.-smoothstep(.002,.021,vein));
      pigment+=vec3(.28)*smoothstep(.81,.985,grain.a);
    }else if(vLayer==12.){
      // Hairline seams and sparks on the caldera. Clear ash paths at centre.
      float seam=abs(w+n*.12+tooth*.051);
      float crust=smoothstep(.02,.23,n)*smoothstep(5.,12.,abs(vPaint.x));
      pigment+=vec3(.41,.069,.016)*smoothstep(.32,.43,w+.4*tooth)*crust;
      pigment+=vec3(.73,.09,.005)*(1.-smoothstep(.0,.018,seam))*crust;
    }else if(vLayer==13.){
      pigment*=mix(vec3(1.),vec3(.19,.62,.49),clamp(stain.g*.6+w*.3,0.,1.));
    }else if(vLayer==14.){
      float gentle=fract(.067*vPaint.x+.35*vPaint.z+n*.41);
      float sand=pow(max(0.,sin(3.14159*gentle)),6.);
      pigment*=.947+.1*sand;
    }
  }else if(vLayer==1.||vLayer==10.){
    float wood=texture2D(marks,paper*vec2(.31,.85)+vec2(0.,w*.029)).b;
    pigment*=1.+(wood-.5)*.56+w*.24+n*.28;
    pigment=mix(pigment,pigment*vec3(.41,.34,.39),smoothstep(.76,.91,wood)*.64);
    pigment+=vec3(.084,.047,.021)*smoothstep(.78,.96,dry.g);
    if(vLayer==10.){
      float fibers=texture2D(marks,paper.yx*vec2(.36,1.4)).b;
      pigment*=.81+fibers*.37;
      pigment*=mix(vec3(.55,.41,.42),vec3(1.),smoothstep(.15,.55,grain.g));
    }
  }else if(vLayer==2.){
    pigment*=1.+.26*w+.16*n;
    pigment+=vec3(.061,.076,.02)*smoothstep(.73,.89,dry.g);
  }else if(vLayer==3.||vLayer==5.||vLayer==4.){
    float line=abs(w+.06*n+.04*tooth);
    float crack=(1.-smoothstep(.001,.017,line))*smoothstep(.04,.18,n);
    float chips=smoothstep(.64,.75,grain.g)*smoothstep(.27,.65,dry.r);
    float grit=.38*w+.34*n+.12*dust-.27*chips-.34*crack;
    pigment*=1.+grit;
    pigment+=vec3(.1,.085,.065)*smoothstep(.62,.85,tooth+.5)*smoothstep(.44,.77,dry.r);
    if(vLayer==3.){
      float seam=fract(vPaint.y*.81+n*.56+w*.13);
      pigment*=mix(.72,1.08,smoothstep(.0,.32,seam));
      pigment=mix(pigment,vec3(.084,.174,.064),smoothstep(.19,.44,n)*smoothstep(.15,.76,vFace.y)*.71);
    }
    if(vLayer==4.||vLayer==5.){
      vec2 b=paper*vec2(.97,2.1)+vec2(w,n)*.14;
      b.x+=mod(floor(b.y),2.)*.48;
      vec2 edges=abs(fract(b)-.5);
      float mortar=smoothstep(.445,.496,max(edges.x,edges.y));
      float exposed=vLayer==4.?smoothstep(.23,.41,n+w*.47):.72;
      float fleck=plhash(floor(b));
      vec3 blocks=pigment*(.78+.31*fleck)*(1.-mortar*.47);
      if(vLayer==4.)blocks*=vec3(.81,.496,.47);
      pigment=mix(pigment,blocks,exposed*(1.-smoothstep(.08,.31,length(fwidth(b)))));
    }
  }else if(vLayer==7.){
    pigment*=.95+.34*w+.22*n;
    pigment*=mix(1.,.57,smoothstep(.79,.91,dry.g));
  }else if(vLayer==15.){
    float stripe=fract(.52*vPaint.y+.12*w+.14*n);
    pigment*=.95+.34*w+.22*n-.23*smoothstep(.79,.91,dry.g);
    pigment*=mix(.78,1.08,smoothstep(.06,.19,stripe));
    pigment+=vec3(.11,.047,.01)*(1.-smoothstep(.005,.051,stripe));
  }else if(vLayer==16.){
    // Fluted basalt with ember-coloured fractures.
    float split=abs(n*.72+w*.32+.027*tooth);
    float crack=(1.-smoothstep(.001,.012,split))*smoothstep(.17,.43,grain.r);
    pigment*=.96+.49*w+.34*n;
    pigment+=vec3(.53,.043,.004)*crack;
  }else if(vLayer==17.){
    float line=smoothstep(.321,.39,n+w*.37);
    pigment+=vec3(.08,.14,.12)*line;
    pigment*=.97+.16*n+.24*tooth;
  }else if(vLayer==9.){
    vec2 grid=paper*2.86;
    float seam=fract(grid.x+.38*floor(grid.y)+w*.07);
    float ridges=sin(seam*3.14159)*.38-.24;
    pigment*=1.+(ridges+n*.32)*(1.-smoothstep(.08,.64,length(fwidth(grid))));
  }
  diffuseColor.rgb=mix(max(vec3(.001),pigment),diffuseColor.rgb,smoothstep(86.,119.,length(vViewPosition)));
  }`);
 };
 return m
}
const mat=surfaceMaterial();

class Batch{
 constructor(style=0){this.p=[];this.c=[];this.f=[];this.s=[];this.style=style}
 vert(a,c){this.p.push(a[0],a[1],a[2]);this.f.push(a[3]||0);this.s.push(this.style);c=rgb(c);this.c.push(c[0],c[1],c[2])}
 tri(a,b,c,C,D=C,E=C){this.vert(a,C);this.vert(b,D);this.vert(c,E)}
 quad(a,b,c,d,C,D=C,E=C,F=C){this.tri(a,b,d,C,D,F);this.tri(b,c,d,D,E,F)}
 mesh(m=mat,shadow=true){
  let g=new T.BufferGeometry;
  // Geometry is immutable. Encode the mesh in 1/256 m increments and use
  // a uniform model scale so culling and Three's raycasts see the same surface.
  const positions=new Int16Array(this.p.length);
  for(let i=0;i<positions.length;i++)positions[i]=Math.round(this.p[i]*256);
  g.setAttribute('position',new T.BufferAttribute(positions,3));
  for(let i=0;i<this.c.length;i++)this.c[i]=Math.min(255,Math.round(this.c[i]*255));
  g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));
  const flutter=new Uint8Array(this.f.length);
  for(let i=0;i<flutter.length;i++)flutter[i]=Math.round(clamp(this.f[i])*255);
  g.setAttribute('flutter',new T.BufferAttribute(flutter,1,true));g.setAttribute('surface',new T.Uint8BufferAttribute(this.s,1));g.computeVertexNormals();g.computeBoundingSphere();
  const normals=g.attributes.normal.array,out=new Int8Array(normals.length);
  for(let i=0;i<out.length;i++)out[i]=Math.round(normals[i]*127);
  g.setAttribute('normal',new T.BufferAttribute(out,3,true));
  this.p=[];this.c=[];this.f=[];this.s=[];
  let o=new T.Mesh(g,m);o.scale.setScalar(1/256);o.castShadow=m===mat&&shadow;o.receiveShadow=m!==glow;return o;
 }
 box(x,y,z,w,h,d,c,rot=0,style=this.style||1){
  let prev=this.style;this.style=style;
  let p=local(x,y,z,rot),x0=w/2,y0=h/2,z0=d/2;
  let a=p(-x0,-y0,-z0),b=p(x0,-y0,-z0),e=p(x0,-y0,z0),f=p(-x0,-y0,z0);
  let A=p(-x0,y0,-z0),B=p(x0,y0,-z0),E=p(x0,y0,z0),F=p(-x0,y0,z0);
  let shade=tint(c,style===4?.64:.79);
  this.quad(a,A,B,b,shade,c,c,shade);this.quad(b,B,E,e,shade,c,c,shade);this.quad(e,E,F,f,shade,c,c,shade);
  this.quad(f,F,A,a,shade,c,c,shade);this.quad(F,E,B,A,tint(c,1.08));this.quad(a,b,e,f,shade);this.style=prev;
 }
 pole(x,y,z,r,h,rt,c,n=8){
   let a=ring(x,y,z,r,r,n), b=ring(x,y+h,z,rt,rt,n);
   this.skin(a,b,tint(c,.75),c);
   if(rt>0)for(let i=2;i<n;i++)this.tri(b[0],b[i],b[i-1],c);
 }
 skin(a,b,c,d=c){
  for(let i=0;i<a.length;i++){let j=(i+1)%a.length;this.quad(a[i],b[i],b[j],a[j],c,d,d,c)}
 }
}
// Use the same packed geometry and brush shader for the buildable settlement.
export {Batch as IslandBatch}
function local(x,y,z,r){let u=cos(r),v=sin(r);return (a,b,c,fl=0)=>fl?[x+a*u+c*v,y+b,z-a*v+c*u,fl]:[x+a*u+c*v,y+b,z-a*v+c*u]}
function ring(x,y,z,rx,rz,n,rot=0){
 let pts=[];for(let i=0;i<n;i++){let a=rot+i*tau/n;pts.push([x+cos(a)*rx,y,z+sin(a)*rz])}return pts;
}
const timber=0x754133, tar=0x39263a, gold=0xf9b543, sun=0xffdf83, rope=0xd49558;
export function chest(){
 const group=new T.Group,a=new Batch(1),b=new Batch(1);
 a.box(0,.27,0,1.3,.52,.78,tar);
 for(let i=0;i<3;i++)a.box(0,.13+i*.15,0,1.34,.138,.8,i===1?0x9b4422:0xb75824);
 for(let x of [-.57,.57,-.31,.31]){
   a.box(x,.29,0,.088,.49,.845,x*x>.2?gold:0x49343b);
   for(let y of [.15,.41])a.box(x,y,.43,.048,.045,.02,sun)
 }
 for(let y of [.055,.51])a.box(0,y,0,1.39,.075,.87,gold);
 for(let i=0;i<10;i++){
  const arc=(x,j)=>[x,.345*sin(j*pi/10),.41-.405*cos(j*pi/10)];
  b.quad(arc(-.67,i),arc(-.67,i+1),arc(.67,i+1),arc(.67,i),i%2?0xa73c1c:0xbe5620);
  for(let x of [-.67,.67])b.tri([x,0,.41],arc(x,i),arc(x,i+1),timber);
  const band=(x,j)=>[x,.36*sin(j*pi/10),.41-.422*cos(j*pi/10)];
  for(let x of [-.59,.59,-.31,.31])b.quad(band(x-.052,i),band(x-.052,i+1),band(x+.052,i+1),band(x+.052,i),x*x>.2?gold:tar)
 }
 b.box(0,.01,.41,1.39,.075,.87,gold);
 b.box(0,-.055,.861,.255,.26,.055,sun);b.box(0,-.067,.898,.16,.17,.029,gold);
 b.box(0,-.067,.915,.052,.095,.01,tar);
 const rand=rng(4);
 for(let i=0;i<55;i++)a.pole(rand()*1.08-.54,.552,rand()*.54-.27,.073,.028+rand()*.05,.073,i%2?gold:sun,7);
 const lid=b.mesh();lid.position.set(0,.57,-.41);group.add(a.mesh(),lid);group.userData.lid=lid;return group;
}
export function island({seed=1,r=32,kind='wild',f=0,i=0}={}){
 const group=new T.Group,colliders=[],lamps=[],random=rng(seed),detailSeed=rng(seed+3434),rand=(min,max)=>min+(max-min)*detailSeed();
 const range=(a,b)=>a+(b-a)*random(),pick=arr=>arr[Math.floor(arr.length*random())];
 const start=kind==='start',port=kind==='port',cave=kind==='cave',temple=kind==='temple',haven=kind==='haven';
 const frost=i>=16&&i<=19,ember=i>=20&&i<=23,delta=i>=24&&i<=27,mesa=i>=28&&i<=31;
 const region=frost?1:ember?2:delta?3:mesa?4:0;
 const ground=new Batch(region?10+region:6),land=new Batch,fine=new Batch,lit=new Batch;
 const phase=range(0,tau),volcanic=[5,14,15].includes(i),jade=[6,9,13].includes(i),theme=i;
 const lightStone=frost?0xd9f4ff:ember?0x5e555c:delta?0xb7af62:mesa?0xffbe6e:volcanic?0xb37261:jade?0xffe6bc:0xffdb91;
 const lane=frost?0x9bd5ed:ember?0x8e695b:delta?0xcf9d5a:mesa?0xe5914f:volcanic?0xd47157:jade?0xf9da91:0xe9b077;
 const frond=frost?0xbdd9ec:ember?0x433745:delta?0x1d603f:mesa?0xcb562d:volcanic?0x8c8a47:jade?0x30994f:0x59a650;
 const meadow=frost?0xf2ffff:ember?0x744139:delta?0x80a930:mesa?0xffac52:volcanic?0xd19638:jade?0x8dc849:0xb7d464;
 const strata=frost?[0x6593be,0x6799c0,0x68b5cb,0x568cb2]:ember?[0x342e3c,0x463743,0x543b44,0x30293b]:delta?[0x40614d,0x45736a,0x4f896c]:mesa?[0xbc4b36,0xc96a3b,0x9c3e31,0xc05239]:null;
 const caps=frost?[0xeaffff,0xd4edff,0xd3f9ff]:ember?[0x583842,0x4c3a3b,0x44333b]:mesa?[0xf5b262,0xe68c47,0xf1954b]:delta?[0x438343,0x53a04f,0x6ba32a]:[0x96bf41,0x9cc73f,0x89b842];
 const crystal=ember?0xff4821:frost?0x5ce8ff:delta?0x49ff83:mesa?0xffbd36:0x45ffec;
 function radius(x,z){let a=Math.atan2(x,z);return r*(1+(.062*sin(a*5+phase)+.055*cos(a*3+phase)+.025*sin(a*9+phase)) * smooth(2,12,Math.abs(x)))}
 const fortified=fortIds.includes(i),fortZ=.37*r
 function terrain(x,z){
  const d=Math.hypot(x,z)/radius(x,z);
  const margin=(1-d)*r, s=Math.abs(x);
  const hill=(port?1.05:2.55)*(sin(.17*x+phase)*cos(.19*z)+1.2)*smooth(.12,.48,s/r)*smooth(.8,.42,d);
  const path= smooth(3,8,s);
  const undulate=sin(.4*x+z*.13)*cos(.46*z-x*.19)*.17+.12*sin(x*.93+z*.55);
  const beach=margin<0 ? Math.max(-4,margin*.43) : (1-Math.exp(-margin*.16)) * 1.53;
  if(haven){
   // A continuous foundation for arbitrary building positions. A low ridge
   // rolls down to the shore without a step at the edge of the plateau.
   const shelf=2.61+.139*sin(x*.085+z*.035)*cos(z*.083)+.042*sin(.18*z-.06*x);
   const hills=(hill*.94+undulate)*smooth(49,58,Math.hypot(x,z))*smooth(.99,.78,d);
   return shelf+(beach-shelf)*smooth(50,Math.max(58,radius(x,z)-6),Math.hypot(x,z))+hills
  }
  const level=beach+smooth(.84,.46,d)*(port?.55:1)+hill+(undulate*path+.06*cos(z*.4))*smooth(1,.8,d)
  const pad=fortified?1-smooth(0,5,Math.max(s-9.6,Math.abs(z-fortZ)-6.65)):0
  return level+(2.39-level)*pad
 }
 function collide(x,z,rad,h){colliders.push({x,z,r:rad,h})}
 // The render mesh and walk surface use identical piecewise linear interpolation.
 const n=haven?116:port?84:66,L=r*1.21,dx=2*L/n;

 // A contact map painted into the sand. The falloff is broader for bushes
 // and crevices than for shells, pots and the feet of the jetty.
 const extent=2*L,px=start||haven?640:port?448:320,mapData=new Uint8Array(px*px*4),k=px/extent;
 const fillGround=(x,z,rx,rz,amount,channel=0)=>{
   const u=(x+L)*k-.5,v=(z+L)*k-.5;
   rx=Math.max(.92,rx*k);rz=Math.max(.92,rz*k);
   const left=Math.max(0,Math.floor(u-rx)),right=Math.min(px-1,Math.ceil(u+rx));
   const first=Math.max(0,Math.floor(v-rz)),last=Math.min(px-1,Math.ceil(v+rz));
   for(let j=first;j<=last;j++)for(let i=left;i<=right;i++){
     let d=((u-i)/rx)**2+((v-j)/rz)**2;
     if(d<1){const off=4*(i+px*j)+channel;
      mapData[off]=Math.min(255,Math.max(mapData[off],Math.round(255*amount*(1-d)**2)));
     }
   }
 };
 const groundTex=canvasTexture(mapData,px,false);
 const vertices=[],colors=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
  const x=i*dx-L,z=j*dx-L,y=terrain(x,z),d=Math.hypot(x,z)/radius(x,z);
  const p=haven?Math.min(Math.abs(x+.72*sin(.23*z))+Math.max(0,27-z),Math.hypot(x,z-30)-3.5):Math.abs(x+.55*sin(.3*z));
  const mask=.756-d+sin(x*1.04+z*.7)*.043+sin(.22*x-.44*z)*.067;
  const grass=smooth(-.035,.035,mask)*smooth(1.65,3.8,p)*(port?.65:1);
  const sand=mix(0xb17a52,lightStone,smooth(-.1,.55,y));
  const soil=mix(lane,lightStone,random()*.38);
  const leaf=mix(frond,meadow,.32+.33*cos(.42*x+.2*z)+.27*random());
  let base=mix(mix(sand,soil,smooth(.83,.58,d)),leaf,grass);
  if(port&&d<.75)base=mix(base,0xc19675,smooth(.75,.55,d)*.38);
  vertices.push([x,y,z]);colors.push(tint(base,.926+random()*.12));
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   let a=i*(n+1)+j,b=a+1,c=b+n+1,d=a+n+1;
   if([a,b,c,d].every(k=>vertices[k][1]<=-3.85))continue;
   ground.quad(vertices[a],vertices[b],vertices[c],vertices[d],colors[a],colors[b],colors[c],colors[d]);
 }
 function height(x,z){
  let u=(x+L)/dx,v=(z+L)/dx,i=Math.floor(u),j=Math.floor(v);
  if(i<0||j<0||i>=n||j>=n)return -4;
  u-=i;v-=j;let k=i*(n+1)+j,a=vertices[k][1],b=vertices[k+1][1],d=vertices[k+n+1][1],c=vertices[k+n+2][1];
  return u+v<=1?a+(b-a)*v+(d-a)*u:c+(b-c)*(1-u)+(d-c)*(1-v);
 }
 let tower=null;
 const used=(x,z,rr=0)=>haven&&Math.hypot(x,z)<50+rr||fortified&&Math.abs(x)<10+rr&&Math.abs(z-fortZ)<7+rr||colliders.some(p=>(x-p.x)**2+(z-p.z)**2<(rr+p.r)**2)||
  (tower && Math.abs(x-tower.x)<3.15+1.3*rr && z>tower.z-5.8-rr && z<tower.z+5.4+rr);
 // Broken basalt and sun-bleached limestone. Rings taper and shift independently.
 const basalt=strata|| (volcanic?[0x544557,0x443d52,0x534560]:jade?[0x697f6c,0x538077,0x82a088]:[0x675870,0x806573,0x666478,0x796a77,0x8e7478]),sandstone=frost?[0x7bb5c7,0xaedfd9,0x7caff1]:strata||[0xb88163,0xac7664,0xa26d5b,0xc08d6b];
 function rock(B,x,y,z,w,h,d,c,grass=false){
  const oldStyle=B.style; B.style=mesa?15:ember?16:frost?17:3;
  let rot=random(),n=6,b=ring(x,y-h*.28,z,w*.88,d*.88,n,rot),m=ring(x,y+h*.34,z,w,d,n,rot),u=ring(x+w*range(-.16,.16),y+h*.87,z,w*.7,d*.66,n,rot+.15);
  for(let i=0;i<n;i++){
   m[i][0]+=range(-.2,.2)*w;m[i][1]+=range(-.12,.12)*h;
   u[i][1]+=range(-.16,.12)*h;u[i][2]+=range(-.18,.18)*d;
  }
  B.skin(b,m,tint(c,.27),tint(c,.81));B.skin(m,u,tint(c,.77),c);
  if(grass){
    const t=u.map(a=>[a[0],a[1]+.28,a[2]]);
    B.skin(u,t,region?tint(caps[2],.54):0x5c692b,region?caps[0]:0x87a733);u=t;
  }
  for(let i=0;i<n;i++)B.tri(u[i],[x,y+h+(grass?.32:0),z],u[(i+1)%n],grass?pick(caps):tint(c,1.16)); B.style=oldStyle;
    if(y<height(x,z)+.13)fillGround(x,z,.084+w*1.88,.073+d*1.94,.76);
 }
 // Five lipped petals and an arching stamen. Rendered with the leaf litter,
 // so flowers only cost triangles on approaching their island.
 function hibiscus(fx,fy,fz,h,colour){
    const twist=rand(0,tau),r=h*rand(.096,.177),angle=rand(.3,1.3);
    const p=(u,v,w,t=.037)=>[fx+cos(twist)*u+sin(twist)*(w*cos(angle)+v*sin(angle)),
        fy+v*cos(angle)-w*sin(angle),fz-sin(twist)*u+cos(twist)*(w*cos(angle)+v*sin(angle)),t*h];
    const center=p(0,0,0);
    for(let i=0;i<5;i++){
      const a=i*tau/5,x=cos(a),z=sin(a);
      const q=(u,v,w)=>p(r*(x*u+z*w),r*v,r*(z*u-x*w),h>.8?.055:.035);
      const s0=q(.7,.44,-.58),s1=q(.61,.33,.41),s2=q(1,.72,-.15);
      const head=tint(colour,1.29);
      fine.tri(center,s0,s1,0x86143d,colour,colour);
      fine.tri(s0,s2,s1,colour,head,mix(head,0xffd685,.24));
    }
    const tip=p(.19*r,.88*r,.1*r,.051);
    fine.tri(p(-r*.15,.18*r,0),tip,p(r*.16,.18*r,0),0xff7800,0xffef82,0xffa615);
    fine.tri(p(.22*r,.15*r,-.12*r),tip,p(.04*r,.16*r,.17*r),0xffe217,0xfff691,0xe68815);
 }
 function bush(x,y,z,h,flower=false){
   const prev=fine.style;fine.style=2;
   fillGround(x,z,h*1.16,h*.96,.67);if(!frost&&!ember&&!mesa)fillGround(x,z,h*1.54,h*1.58,.65,1);const palette=frost?[0x39607b,0x6db8b2,0xecfeff]:ember?[0x5b2548,0xc14128,0xff9838]:mesa?[0x965a26,0xcb863c,0xffcc66]:pick([[0x256340,0x61b441,0x9cdb42],[0x11634c,0x22984b,0x6fcd43],[0x136150,0x16945c,0x5cb564]]);
   let a=random()*tau;
   for(let i=0;i<9;i++){
     a+=2.4;const p=local(x,y,z,a),len=range(.4,.96)*h,target=range(.19,.89)*h,w=range(.065,.17)*h,tip=p(0,target,len,.04*h);
     const o=p(0,-.07,0),m=p(0,target*.75+len*.34,len*.56,.019*h);
     for(const side of [-1,1]){
       let q=p(side*w,target*.68+len*.28,len*.51,.02*h);
       fine.tri(o,m,q,palette[0],palette[2],palette[1]);fine.tri(m,q,tip,palette[2],palette[1],palette[2]);
     }
   }
   if(flower)for(let i=0;i<4;i++){
    let fx=x+range(-.36,.36)*h,fz=z+range(-.36,.36)*h,fy=y+range(.66,1.18)*h,c=pick([0xf64234,0xff760e,0xffae22,0xff5652]);
    // Stems anchor individual flowers to each clump.
    const tip=[fx,fy,fz,.037*h],tone=tint(palette[0],.72);
    fine.tri([x-.018*h,y,z],[x+.034*h,y,z],tip,tone,palette[1],palette[2]);
    fine.tri([x,y,z-.015*h],[x,y,z+.037*h],tip,tone,palette[1],palette[2]);
    if(i===1||i===3||detailSeed()>.63)hibiscus(fx,fy,fz,h,c);
    else{
     for(let j=0;j<5;j++){
       const p=local(fx,fy,fz,j*tau/5);
       fine.tri(p(0,-.18*h,0,.022*h),p(.066*h,.1*h,.13*h,.044*h),p(-.059*h,.12*h,.11*h,.048*h),0xa02621,c,tint(c,1.23));
     }
     fine.tri([fx-.055*h,fy,fz,.033*h],[fx+.055*h,fy,fz,.033*h],[fx,fy+.19*h,fz,.047*h],0xffda28)
    }
   }
   fine.style=prev;
 }
 const distantTrees=new Batch(2);
 // The outer seas use region-specific terrain, landmarks and silhouettes.
 function iceSpear(x,z,radius,h,c=0x5eccef){
   const old=land.style;land.style=17;const y=height(x,z)-.35,dx=rand(-.43,.43)*radius,dz=rand(-.39,.39)*radius;
   const v=(f,r1)=>ring(x+dx*f,y+h*f,z+dz*f,radius*r1,radius*r1*.81,6,.47);
   const a=v(0,.84),b=v(.66,1),t=v(.82,.93);
   for(let j=0;j<6;j++){
     let k=(j+1)%6,B=tint(c,j%2?.6:.91),C=tint(c,j%2?1.09:.89),q=[x+dx,y+h,z+dz];
     land.quad(a[j],b[j],b[k],a[k],0x275993,B,C,0x346794);
     land.quad(b[j],t[j],t[k],b[k],B,0xe9ffff,0xc0f4ff,C);
     land.tri(t[j],q,t[k],0xe8f9ff,0xffffff,0x96edff);
     if(j%2){
      const low=v(.21,.91)[k],high=v(.79,.99)[k];
      function ribbon(P,B,f){return [P[0]*(1-f)+B[0]*f,P[1],P[2]*(1-f)+B[2]*f]}
      lit.tri(low,ribbon(high,t[j],.051),high,0x2789ba,0xe7fbff,0x62ccff)
     }
   }
   land.style=old;fillGround(x,z,radius*1.67,radius*1.67,.66);collide(x,z,radius*.98,h);
 }
 function basaltFan(x,z,radius,h,tall=false){
   const y=height(x,z)-.55,towerH=tall?h:h*.66;
   const count=10;
   let a=rand(0,tau),offset=rand(-.11,.11);
   const contour=(t,k)=>ring(x+t*radius*offset,y+t*towerH,z,radius*k,radius*k,count,a);
   const loops=[[0,1.08],[.39,.8],[.72,.44],[.91,.37],[1,.31],[.92,.261]].map(([u,w])=>contour(u,w));
   for(let i=0;i<loops.length;i++)for(let j=0;j<count;j++){
    const p=loops[i][j];p[0]+=rand(-.017,.017)*radius;p[1]+=rand(-.03,.03)*towerH;p[2]+=rand(-.026,.026)*radius;
   }
   land.style=16;
   for(let j=0;j<count;j++){
     let angle=j*tau/count,k=(j+1)%count,lava=(j%3===0?0xfa6314:0xf32709);
     for(let i=1;i<loops.length;i++){
       let c=i===5?0xc33819:strata[(i+j)%4],q=loops[i],p=loops[i-1];
       land.quad(p[j],q[j],q[k],p[k],tint(c,.6),c,c,tint(c,.71));
       if(j%3===0){
        const edge=(row,f)=>[row[j][0]*(1-f)+row[k][0]*f+cos(a+angle)*.34,row[j][1]*(1-f)+row[k][1]*f+.16,row[j][2]*(1-f)+row[k][2]*f+sin(a+angle)*.34];
        lit.quad(edge(p,0),edge(q,0),edge(q,.11),edge(p,.11),lava,lava,0xffcf33,0xff7c18);
       }
     }
     lit.tri(loops[5][j],loops[5][k],[x,y+towerH*.97,z],0xff3d0b,0xff8a0b,0xfff138);
   }
   land.style=0;
   lamps.push({x,y:y+towerH+.3,z,color:0xff5412});
   fillGround(x,z,radius*1.6,radius*1.6,.81);
   collide(x,z,radius*.96,towerH);
 }
 function hoodoo(x,z,radius,h,lean=1){
   const y=height(x,z)-.49,n=8,rot=rand(0,tau),shift=rand(-.12,.12);
   const strataLine=[[0,1.04],[.13,.97],[.29,.8],[.4,.61],[.495,.63],[.515,.79],[.56,.81],[.56,.59],[.69,.55],[.79,.52],[.79,.82],[.86,.87],[.965,.74],[.978,.72],[1,.68]];
   const slopes=Array.from({length:n},()=>rand(.91,1.09));
   const sections=strataLine.map(([f,w])=>ring(x+radius*lean*.29*f,y+f*h,z+shift*f*radius,radius*w,.9*radius*w,n,rot).map(([u,v,q],j)=>[x+(u-x)*slopes[j],v+h*.012*sin(6*rot+j*3+f*2),z+(q-z)*slopes[j]]));
   const hues=[0x963c32,0xc45c38,0xc06034,0xbc4622,0xed9b62,0x883626,0xf08a46,0x973936,0xaa3e2e,0xcb522b,0x673430,0xf5a055,0xb4492a,0xffbd66,0xe6713d];
   land.style=15;
   for(let i=1;i<sections.length;i++)land.skin(sections[i-1],sections[i],tint(hues[i],.8),hues[i]);
   for(let j=0;j<n;j++)land.tri(sections.at(-1)[j],[x+radius*.2,y+h,z],sections.at(-1)[(j+1)%n],0xffb051);
   land.style=0;
   collide(x,z,radius*.91,h);fillGround(x,z,radius*1.55,radius*1.55,.7)
 }
 function strap(B,p0,p1,r0,r1,c,n=6){
   let a=ring(...p0,r0,r0,n),b=ring(...p1,r1,r1,n);
   B.skin(a,b,tint(c,.6),c);
 }
 function kelp(B,x,y,z,w,c){
   const n=7,rot=rand(0,tau),a=ring(x,y,z,w*.54,w*.47,n,rot),b=ring(x,y+w*.39,z,w,w*.87,n,rot+.22),t=ring(x,y+w*.69,z,.67*w,.69*w,n,rot+.44);
   for(let j=0;j<n;j++){
     const i=(j+1)%n;
     const dark=tint(c,.36),mid=tint(c,.68),p=[x,y+.75*w,z],rim=mix(c,0xaeec37,rand(.13,.41));
     B.quad(a[j],b[j],b[i],a[i],dark,mid,mid,dark);
     B.quad(b[j],t[j],t[i],b[i],mid,c,rim,mid);
     B.tri(t[j],p,t[i],c,rim,c);B.tri(a[j],[x,y-.08*w,z],a[i],dark)
   }
 }
 function mangrove(x,z,h,giant=false){
   const y=height(x,z)-.28,r=h*.056,biome=[0x268b47,0x17765b,0x398834,0x135e48,0x21753e];
   const center=[x+h*.09,y+h*.32,z-h*.04],top=[x+h*.17,y+h*.75,z+h*.11];
   const leaf=giant?land:fine;
   const limbs=giant?9:5;
   leaf.style=10;
   const trunk=0x674137;
   strap(leaf,center,top,r*1.21,r*.79,trunk);
   for(let j=0;j<limbs;j++){
     const a=tau*j/limbs,p=local(x,y,z,a),u=p(0,h*.145,h*.19),w=p(0,-.8,h*.26);
     w[1]=Math.min(y-.37,height(w[0],w[2])-.27);
     strap(leaf,w,u,r*.46,r*.71,trunk,5);
     strap(leaf,u,center,r*.71,r*1.02,0x905537,5);
     const rootShade=w;fillGround(rootShade[0],rootShade[2],r*1.67,r*1.45,.63);
     let d=rand(giant?.24:.13,giant?.43:.22)*h;
     const joint=p(-h*.03,h*.51,d*.66),crown=p(0,rand(.58,.8)*h,d);
     strap(leaf,center,joint,r,r*.79,0x704638,5);
     strap(leaf,joint,crown,r*.79,r*.55,0x6a483d,5);
     leaf.style=2;
     const col=biome[j%5];
     kelp(leaf,...crown,h*.21,col);
     if(!giant){
       let lo=ring(crown[0],crown[1]-.08,crown[2],h*.128,h*.122,5),hi=ring(crown[0],crown[1]+h*.095,crown[2],h*.217,h*.193,5,.31);
       distantTrees.skin(lo,hi,tint(col,.43),col);
       for(let n=0;n<5;n++)distantTrees.tri(hi[n],hi[(n+1)%5],[crown[0],crown[1]+.17*h,crown[2]],col,tint(col,1.08),mix(col,0xace236,.22));
     }
     for(let i=0;i<3;i++){
       const q=local(...crown,rand(0,tau)),w=h*rand(.12,.19),A=q(0,.28*w,w),B=q(0,-h*rand(.11,.38),w+.08,.087);
       fine.tri(q(-.063,.31*w,w),q(.12,.34*w,w),B,0x2d8140,0x357142,0x98bf33);
       for(let j=0;j<4;j++){
         const f=j/4,v=A[1]*(1-f)+B[1]*f;
         fine.tri([A[0]-.06,v,A[2]],[A[0]+.07,v,A[2]],[B[0]+(j%2?-.18:.16),v-.264,B[2]+.12,.08],0x27622f,0x95b62e,0x469638)
       }
     }
     leaf.style=10;
   }
   leaf.style=2;kelp(leaf,...top,h*.24,0x2f9347);
   leaf.style=0;
   if(!giant)strap(distantTrees,[x,y,z],top,r*1.31,r,0x684031);
   collide(x,z,h*.164,h);fillGround(x,z,h*.51,h*.51,.77)
 }
 function pine(x,z,h){
   const y=height(x,z)-.27;
   let dark=0x14475c,blue=0x308594,white=0xe8faff;
   fine.style=10;
   fine.pole(x,y,z,.046*h,h*.83,.014*h,0x7d5140,7);
   distantTrees.pole(x,y,z,.035*h,h*.37,.026*h,0x65443f,5);
   distantTrees.pole(x,y+h*.245,z,h*.205,.77*h,.057,0x97cedd,7);
   fine.style=2;
   for(let j=0;j<5;j++){
    const start=(.21+j*.144)*h,w=(.216-j*.029)*h,tipY=y+start+.25*h;
    let a=ring(x,y+start,z,w,w,10,j*.71),b=ring(x,y+start+.36*w,z,w*.79,w*.79,10,j*.71);
    for(let i=0;i<10;i++){
     a[i][1]-=rand(0,.25)*w;b[i][1]-=rand(0,.28)*w;
    }
    for(let i=0;i<10;i++){
     const k=(i+1)%10;
     fine.tri(a[i],a[k],[x,y+start,z],dark);
     fine.quad(a[i],b[i],b[k],a[k],dark,blue,blue,dark);
     fine.tri(b[i],[x,tipY,z],b[k],i%2?0xaed8f0:white,white,white)
    }
   }
   fine.style=0;fillGround(x,z,h*.37,h*.37,.61);collide(x,z,h*.055,h)
 }
 function cactus(x,z,h){
   let y=height(x,z)-.33,r=.081*h,green=0x568b50;
   land.pole(x,y,z,r,h,r*.84,green,8);land.pole(x,y+h,z,r*.84,r*.9,.02,0x83a34a,8);
   for(let s of [-1,1]){
    let k=.39+.1*s,dx=x+s*h*.19,a=[x,y+h*k,z],b=[dx,y+h*(k+.14),z],c=[dx,y+h*.9,z];
    strap(land,a,b,r*.64,r*.75,0x4c985c);
    strap(land,b,c,r*.75,r*.65,green);
    land.pole(dx,c[1],z,r*.656,r*.66,.005,0x7fb554,6);
    hibiscus(dx,c[1]+r*.55,z,h*.47,0xf94629);
   }
   fillGround(x,z,h*.31,h*.28,.69);collide(x,z,h*.119,h)
 }
 function burned(x,z,h){
   const y=height(x,z)-.33,c=0x392937,ash=0x563942,a=[x,y,z],b=[x+.29,y+.4*h,z],tip=[x-.25,y+.87*h,z+.24];
   strap(land,a,b,h*.074,h*.044,c);strap(land,b,tip,h*.054,.026,ash);
   for(let i=0;i<4;i++){
    let p=local(x,y,z,i*2.39),u=p(.12,.55*h,h*.18),v=p(.08,.75*h,h*.24);
    strap(land,b,u,h*.046,h*.034,c,5);strap(land,u,v,h*.041,.052,ash,5);
    land.pole(...v,.08,.23,.015,0x944e36,5)
   }
   fillGround(x,z,h*.35,h*.32,.7);collide(x,z,h*.076,h)
 }

 function palm(x,z,h,bend=0,tilt=0){
   if(frost)return pine(x,z,h*1.22);
   if(ember)return burned(x,z,h*.78);
   if(mesa)return cactus(x,z,h*.54);
   if(delta)return mangrove(x,z,h*1.34);
   const y=height(x,z)-.13, girth=.17+h*.018;
   const center=t=>[x+bend*(t*1.8-.8*t*t)+.18*sin(t*5),y+h*t,z+tilt*t*(1.7-.7*t)];
   fine.style=10;fillGround(x,z,1.53,1.45,.64);
   const cross=(t,r1)=>{const a=center(t);return ring(...a,girth*r1*(1.3-.67*t),girth*r1*(1.3-.67*t),6,.24)};
   for(let i=0;i<12;i++){
     let t=i/12,e=(i+1)/12;
     fine.skin(cross(t,1),cross(e-.015,.91),pick([0x8a4729,0x7d482e,0x88492e]),pick([0xcd8550,0xd78c54,0xc28852]));
     fine.skin(cross(e-.015,.91),cross(e,1),0x6c3826,0xc17a42);
   }
   for(let j=0;j<7;j++){
    const p=local(x,y,z,j*tau/7),t=rand(.21,.51),length=girth*rand(1.54,2.4);
    const f0=p(-girth*.53,-.01,girth*.97),f1=p(girth*.5,-.01,girth*.97);
    const f2=p(.03,.07,length),f3=p(0,t,girth*.88);
    fine.tri(f0,f2,f3,0x4c3027,0x704132,0xbc7544);
    fine.tri(f1,f2,f3,0x64352d,0x804832,0xa96434);
   }
   collide(x,z,girth*1.08,h);
   fine.style=2;const top=center(1),off=random()*tau;
   distantTrees.skin(cross(0,1.1),cross(.45,1.1),0x935333);distantTrees.skin(cross(.45,1.1),cross(1,1.08),0xb2662b);
   for(let j=0;j<10;j++){
    const p=local(...top,off+j*2.4),l=h*.35+.93,k=j<5?.19:.39;
    const c=j<5?0x278537:0x58b330;
    const a=p(-l*.15,k*l,l*.36),b=p(l*.15,k*l,l*.36);
    distantTrees.tri(p(0,0,0),a,b,c);distantTrees.tri(a,b,p(0,(k-.45)*l,l),c,tint(c,.86),tint(c,.75));
   }
   const colors=[[0x176d39,0x449c28,0x8dcc33],[0x125336,0x188c45,0x68bb31],[0x20662c,0x5aa623,0xa7cb32],[0x1b7245,0x16904e,0x5fb632]];
   for(let i=0;i<13;i++){
    const p=local(...top,off+i*2.4),l=(h*.37+1.18)*range(.8,1.05)*(i>9?.72:1),rise=l*(i<5?.19:i<10?.38:.63),drop=l*(i<5?.49:i<10?.33:.35);
    const C=colors[i<5?(i%2?1:3):i<10?i%4:2];
    // Split fronds taper into light and curl down past the crown.
    let prev=null;
    const steps=(start&&z<-14)?16:11;
    const roll=rand(-.57,.57),bow=rand(-.091,.091);
    for(let j=0;j<=steps;j++){
      const t=j/steps,width=(.025+.117*Math.pow(sin(pi*t),.78))*l*(j===steps?.02:1),
            z1=l*t, y1=rise*(1-(1-t)**3)-drop*t*t,
            offset=bow*t*t*l;
      const edge=(side,slit,variation=1)=>p(offset+side*width*variation,y1-width*(.49+.32*side*roll)*variation,z1-width*.74+slit,.16*t);
      const rib=p(offset,y1,z1,.12*t),left=edge(-1,0,rand(.71,1.15)),right=edge(1,0,rand(.73,1.12));
      const centerC=mix(C[1],0xb0de5e,.26+Math.min(.5,t*.63));
      if(prev){
        const c0=mix(C[0],C[2],.54*t),c1=mix(C[1],C[2],t*.67);
        fine.quad(prev[1],prev[0],rib,left,c0,prev[3],centerC,c1);
        fine.quad(prev[0],prev[2],right,rib,prev[3],tint(c0,.69),c0,centerC);
        if(steps>11&&j<steps-1){
         // Individual pinnae catch sunlight below the main silhouette.
         const side=(j%2?1:-1),f0=side===1?right:left;
         fine.tri(rib,f0,edge(side,-l*.045,1.29),c1,c1,c0);
        }
      }
      const serration=j<2?.001:l/steps;
      prev=[rib,edge(-1,serration*rand(.21,.58)),edge(1,serration*rand(.17,.48)),centerC];
    }
   }
   for(let i=0;i<4;i++)rock(fine,top[0]+cos(i*1.5)*.32,top[1]-.34,top[2]+sin(i*1.5)*.32,.19,.4,.18,pick([0x85451d,0xc58724,0xaa7130]));
   fine.style=0;bush(x,y+.12,z,1.3,random()>.5);
 }
 const banners=f===2?[0xb42329,0xa21f2c,0x53263f,0xee7921]:f===1?[0x187052,0xedc166,0x59ad49,0x106559]:[0xd3422a,0x0f8895,0xe89c16,0xfcde87,0x9b2f48];
 const walls=frost?[0x7a867b,0xa04d44,0x8e684d,0x34637d,0xce8f59]:ember?[0x8a4538,0x8e6870,0x4e3e52,0xa46248]:delta?[0x68ab7e,0xffbf4b,0x90b451]:mesa?[0xce7e53,0xe9a46c,0xfad597]:[0xffdda1,0xefa455,0xf2d999,0x97c6b6,0xffb873,0xf1ba86];
 const roofs=frost?[0xe8f6ff,0xc9f0ff,0xcceaff]:ember?[0x352a3e,0x8f2626,0x513a3c]:delta?[0x226f49,0x27664f,0x50a442]:mesa?[0x116c72,0x00968c,0x357486]:f===2?[0x6d2d3e,0x90263e,0xa13429]:f===1?[0x477d51,0x57834a,0x178479]:[0xbd3c25,0xe6632d,0x20738a,0xd94722,0x267880];
 const deck=0xa6643f;
 function flag(x,y,z,size,c){
   land.pole(x,y,z,.055*size,2.4*size,.036*size,tar,5);
   let a=[x,y+size*2.35,z], b=[x,y+size*1.35,z];
   for(let i=1;i<=5;i++){
      const v=i/5,w=.03+v*.097,q=z+sin(v*tau)*.18*size;
      const t=[x+v*1.8*size,y+size*(2.35-v*.18),q,w],u=[x+v*1.8*size,y+size*(1.35+v*.3),q,w];
      land.quad(a,b,u,t,c,tint(c,.73),c,c);a=t;b=u
   }
   land.tri(a,b,[x+2.6*size,y+size*1.45,z+.3,.2],c);
 }
 function ropeLine(x0,y0,z0,x1,y1,z1,sag,bannersOn=true){
  const n=14,p=(t,off)=>[x0+(x1-x0)*t,y0+(y1-y0)*t-sag*4*t*(1-t)+off,z0+(z1-z0)*t];
  for(let i=0;i<n;i++){
   let t=i/n,s=(i+1)/n;
   fine.quad(p(t,0),p(s,0),p(s,.039),p(t,.039),tar);
   if(bannersOn){
    let a=p(t+.009,0),b=p(s-.009,0),c=p((s+t)*.5,-range(.45,.87));c[0]+=.16;c[2]+=.14;c.push(.095);
    fine.tri(a,b,c,pick(banners));
   }
  }
 }
 function building(x,z,w,d,rot,levels){
   const y=height(x,z),H=levels*3.2,wall=pick(walls),roof=pick(roofs),p=local(x,y,z,rot);
   const cube=(B,a,b,c,W,H,D,C)=>B.box(...p(a,b,c),W,H,D,C,rot,C===wall?4:1);
   fillGround(x,z,w*.98,d*.98,.75);
   cube(land,0,H/2-.6,0,w,H+1.2,d,wall);
   cube(land,0,.07,0,w+.21,1.1,d+.21,0x8e6856);
   for(let s of [-1,1])for(let t of [-1,1]){
    let v=p((w*.5-1.42)*s,0,(d*.5-1.42)*t);
    collide(v[0],v[2],1.61,H);
    cube(land,s*w*.5,H*.5,t*d*.5,.19,H+.2,.19,timber);
    for(let i=0;i<3;i++)cube(fine,s*(w*.5-.16),.6+i*.4,t*(d*.5-.05),.53,.36,.33,0xc48957)
   }
   collide(x,z,Math.min(w,d)*.51,H);
   for(let i=0;i<levels;i++){
    const row=(i+1)*3.2;
    cube(land,0,row-.17,0,w+.21,.21,d+.22,timber);
    for(let s of [-1,1]){
     let x1=s*(w/2+.03);
     for(let v of [-1,1]){
      const z1=v*d*.24,y1=row-1.6;
      cube(land,x1,y1,z1,.134,1.58,1.18,tar);
      lit.quad(p(x1+s*.08,y1-.59,z1-.44),p(x1+s*.08,y1+.59,z1-.44),p(x1+s*.08,y1+.59,z1+.44),p(x1+s*.08,y1-.59,z1+.44),0xf3a541,0xffe797,0xffe797,0xffaf54);
      cube(fine,x1+s*.091,y1,z1,.052,.077,1.04,tar);
      cube(fine,x1+s*.087,y1,z1,.051,1.3,.069,tar);
      cube(fine,x1+s*.09,y1-.78,z1,.31,.095,1.43,timber);
     }
    }
    for(const side of [-1,1]){
     let z1=side*d*.5;
     for(const j of [-1,0,1]){
      const cell=j*w*.324;
      const door=!i&&!j;
      if(side<0&&door)continue;
      const y1=door?.97:row-1.67,h=door?2.16:1.55,width=door?1.32:1.07;
      cube(land,cell,y1,z1,width+.13,h+.18,.135,timber);
      cube(fine,cell,y1,z1+side*.074,width,h,.064,door?deck:tar);
      if(door){
       for(let s of [-1,1])cube(fine,cell,y1+s*.73,z1+.12*side,width,.1,.048,tar);
       cube(fine,cell+.41,y1,z1+.14*side,.107,.107,.088,gold);
       cube(fine,cell,.1,z1+.26*side,1.7,.22,.57,0xa37e6d)
      }else{
       lit.quad(p(cell-.38,y1-.5,z1+.114*side),p(cell+.38,y1-.5,z1+.114*side),p(cell+.38,y1+.5,z1+.114*side),p(cell-.38,y1+.5,z1+.114*side),0xf09337,0xfaa42e,0xffd260,0xffd260);
       cube(fine,cell,y1,z1+.135*side,.081,1.4,.044,tar);
       cube(fine,cell,y1,z1+.133*side,1.05,.082,.048,tar);
       cube(fine,cell,y1-h/2,z1+.114*side,1.4,.099,.35,0xf7cb85);
       if(side===1)for(let s of [-1,1])cube(fine,cell+s*.763,y1,z1+.11*side,.413,1.35,.13,roof);
      }
     }
    }
   }
   if(levels>1){
    cube(land,0,3.09,d*.5+.45,w+.54,.21,1.28,timber);
    cube(fine,0,4.08,d*.5+1,w+.48,.13,.14,timber);
    for(let i=-6;i<=6;i++)cube(fine,i*w/12,3.6,d*.5+1,.085,1,.085,timber);
    for(let s of [-1,1])cube(land,s*(w*.5-.08),1.52,d*.5+.87,.222,3.1,.22,timber);
   }
   if(Math.abs(x)<12){
    // Market street. Painted trade signs, vented shutters and planter boxes.
    const front=.5*d;
    for(let i=0;i<levels;i++)for(let side of [-1,1]){
     const cx=side*w*.324,cy=i*3.2+1.53;
     for(let c of [-1,1]){
      const x1=cx+.763*c;
      for(let j=0;j<5;j++){
       const y1=cy+(j-2)*.24;
       fine.quad(p(x1-.18,y1,front+.18),p(x1+.18,y1,front+.18),
          p(x1+.18,y1+.053,front+.21),p(x1-.18,y1+.053,front+.21),tint(roof,.43),tint(roof,.58),tint(roof,1.08),tint(roof,1.26));
      }
     }
     if(i===1||!i&&detailSeed()>.5){
       const y1=cy-.99;
       cube(fine,cx,y1,front+.283,1.369,.32,.487,0xa87547);
       cube(fine,cx,y1+.158,front+.285,1.43,.094,.514,timber);
       for(let j=-4;j<=4;j++){
          const ox=cx+j*.127,oy=y1+rand(.35,.52),oz=front+rand(.14,.41),pt=p(ox,oy,oz);
          fine.tri(p(ox-.12,y1+.23,oz),p(ox+.12,y1+.23,oz),p(ox+rand(-.18,.18),oy+.09,oz+.17,.041),0x026743,0x29934b,0x9aca42);
          if(j%2===0)hibiscus(...pt,.61,detailSeed()<.5?0xff4036:0xff9f28);
       }
     }
    }
    const u=-w*.328,h=levels>1?2.75:2.84,hang=front+(levels>1?1.31:.87),
      bg=detailSeed()<.5?0x075667:0x912a2b;
    cube(fine,u,h+.13,(front+hang)*.5,.115,.164,hang-front+.2,timber);
    for(let s of [-1,1])cube(fine,u,h-.111,hang-.36+s*.247,.065,.51,.084,tar);
    cube(fine,u,h-.62,hang-.36,.16,.839,.926,timber);
    const sign=(v,x1,y1)=>p(u+v,h-.62+y1,hang-.36+x1);
    const med=(v,a,r)=>sign(v,r*cos(a),r*sin(a));
    for(let side of [-1,1]){
      for(let i=0;i<12;i++){
       let a=i*tau/12,b=a+tau/12;
       fine.tri(sign(.098*side,0,0),med(.098*side,a,.34),med(.098*side,b,.34),bg);
       fine.quad(med(.097*side,a,.34),med(.097*side,b,.34),med(.084*side,b,.396),med(.084*side,a,.396),gold);
       fine.tri(med(.106*side,a,.066),med(.106*side,b,.066),med(.106*side,(a+b)*.5,i%3?.14:.267),sun)
      }
    }
   }
   const peak=H+w*.32;
   for(let s of [-1,1]){
     land.tri(p(0,peak,s*d*.5),p(w/2,H-.04,s*d*.5),p(-w/2,H-.04,s*d*.5),wall);
     fine.style=9;land.style=9;const plane=(t,a,off=0)=>p(s*t*(w*.5+.54),peak+.06-(peak-H+.18)*t+off,a*(d*.5+.64));
     land.quad(plane(0,-1),plane(1,-1),plane(1,1),plane(0,1),roof);
     for(let j=1;j<=6;j++){
      const t=j/6;
      fine.quad(plane(t,-1,.012),plane(t,1,.012),plane(t,1,.075),plane(t,-1,.075),tint(roof,.61));
      fine.quad(plane(t,-1,.075),plane(t,1,.075),plane(t-.157,1,.012),plane(t-.157,-1,.012),tint(roof,range(.94,1.22)))
     }
     fine.style=land.style=0;cube(land,s*(w*.5+.5),H-.16,0,.16,.29,d+1.42,timber);
     for(let e of [-1,1])land.quad(plane(0,e,.12),plane(1,e,.086),plane(1,e,-.2),plane(0,e,-.19),timber);
   }
   cube(land,0,peak+.093,0,.29,.26,d+1.59,tint(roof,1.26));
   if(frost){
    for(let s of [-1,1])for(let i=-5;i<6;i++){
      const a=i/5,v=p(s*(w*.5+.53),H-.11,a*d*.5);
      fine.pole(...v,.088,-rand(.24,.81),.014,0x9eeaff,5);
    }
   }else if(ember){
     const u=p(1.26,peak+.18,-d*.25);
     land.pole(...u,.92,3.57,.54,0x382d3c,8);
     lit.pole(u[0],u[1]+3.57,u[2],.54,.21,.53,0xff5609,8);
     land.pole(u[0],u[1]+3.78,u[2],.73,.19,.72,0x4c3b4e,8)
   }else if(mesa&&levels>1){
     let a=p(0,peak-.23,0);
     land.pole(...a,1.31,1.06,1.36,0x077982,9);
     land.pole(a[0],a[1]+1.06,a[2],1.36,.97,.19,0x14ac9b,9);
     land.pole(a[0],a[1]+2.03,a[2],.21,1.1,.02,gold,7)
   }
   cube(land,-1.34,peak-.55,-d*.22,.8,2.3,.74,0xcf8662);
   cube(land,-1.34,peak+.55,-d*.22,.97,.25,.9,timber);
   if(random()>.65)flag(...p(0,peak+.12,.2),1.3,roof)
 }
 function barrel(x,z,s=1,y=height(x,z)){
   const r=.42*s; if(y<height(x,z)+.07)fillGround(x,z,r*1.88,r*1.71,.78);
   const body=(t,w)=>ring(x,y+t*s,z,r*w,r*w,9);
   let old=fine.style;fine.style=1;
   fine.skin(body(0,.84),body(.54,1),timber,deck);
   fine.skin(body(.54,1),body(1.09,.84),deck,timber);
   for(let t of [.1,.89])fine.skin(body(t,.928),body(t+.095,.963),tar);
   fine.pole(x,y+1.07*s,z,r*.855,.029*s,r*.855,0xb47a47,9);
   for(let j=0;j<9;j++){
    const p=(a,t,w)=>[x+cos(a)*r*w,y+t*s,z+sin(a)*r*w];
    const a=j*tau/9,b=a+.031;
    fine.quad(p(a,.22,.924),p(b,.22,.924),p(b,.54,1.006),p(a,.54,1.006),timber);
    fine.quad(p(a,.54,1.006),p(b,.54,1.006),p(b,.89,.908),p(a,.89,.908),timber)
   }
   fine.style=old;
 }
 function market(x,z,rot){
   let y=height(x,z),p=local(x,y,z,rot),color=pick(banners);
   const cube=(a,b,c,w,h,d,v)=>fine.box(...p(a,b,c),w,h,d,v,rot);
   for(let v of [-1,1])for(let s of [-1,1])cube(2*s,1.1,.92*v,.122,2.9,.13,timber);
   cube(0,.37,.79,4.14,.91,.86,deck);cube(0,.84,.79,4.28,.14,.95,timber);
   for(let i=0;i<8;i++){
    let a=(i-4)*.57,b=a+.57,hue=i%2?0xffdda2:color;
    for(let side of [-1,1])land.quad(p(a,2.97,0),p(b,2.97,0),p(b,2.48,1.4*side),p(a,2.48,1.4*side),hue);
    land.quad(p(a,2.48,1.4),p(b,2.48,1.4),p(b,2.21,1.4),p(a,2.21,1.4),hue);
    land.tri(p(a,2.21,1.4),p(b,2.21,1.4),p(a+.285,2.05,1.4),hue);
    const v=p(a*.81,0,.77);collide(v[0],v[2],.53,.98);
   }
   for(let i=0;i<18;i++){
    const v=p(range(-1.78,1.78),.98,range(.61,1.04));
    rock(fine,...v,.145,.2,.14,pick([0xe35024,0xf9aa1a,0xa4c638,0x69a236]));
   }
 }
 function watchtower(x,z,h,w,lighthouse=false){
   let y=height(x,z);
   collide(x,z,w,h+4);
   land.style=5;land.pole(x,y-2,z,w*1.23,h+2,w*.78,0xffd598,12);
   for(let i=0;i<5;i++){
     let t=.2*i,d=w*(1.22-.425*t);
     land.pole(x,y+t*h,z,d,h*.094,d-w*.026,lighthouse?0xd4321f:0xce805d,12)
   }
   land.style=0;land.pole(x,y+h-1,z,w*.84,.84,w*1.06,0x844133,12);
   land.pole(x,y+h-.24,z,w*1.11,.41,w*1.06,0xf3b754,12);
   if(lighthouse){
     lit.pole(x,y+h,z,w*.61,3.21,w*.61,0xffca4e,12);lamps.push({x,y:y+h+1.6,z});
     for(let i=0;i<8;i++)land.pole(x+cos(i*pi/4)*w*.67,y+h,z+sin(i*pi/4)*w*.67,.11,3.42,.09,tar,5);
     land.pole(x,y+h+3.1,z,w*.94,.39,w*.94,tar,12);
     land.pole(x,y+h+3.4,z,w*.96,3,.12,0x20768d,12);
     flag(x,y+h+6.27,z,2.18,0xd9412b)
   }else{
     for(let i=0;i<12;i++){
      let a=i*pi/6;
      land.box(x+sin(a)*w*.91,y+h+.6,z+cos(a)*w*.91,w*.34,1,w*.38,0xffd28e,a)
     }
     flag(x,y+h,z,1.82,pick(banners))
   }
   for(let j=0;j<3;j++)for(let i=0;i<6;i++){
    let a=i*pi/3+j*.24,d=w*(1.087-j*.084);
    land.box(x+sin(a)*d,y+h*(.32+.2*j),z+cos(a)*d,.48,1.67,.31,tar,a)
   }
 }
 function jetty(x){
  const startZ=r*.765,endZ=r+3,y=1.09;
  for(let i=startZ;i<endZ;i+=.57)land.box(x,y-.125,i,3.15,.22,.537,pick([0xa9643e,0xb77948,0xb87149]),range(-.014,.014));
  for(let s of [-1,1]){
   const j=x+s*1.36;
   for(let z=startZ;z<endZ;z+=3.8){
    land.pole(j,-2,z,.17,3.59,.18,timber,7);
    fine.pole(j,y+.17,z,.192,.217,.192,rope,7);
    if(z+3.8<endZ)ropeLine(j,y+.31,z,j,y+.31,z+3.8,.22,false)
   }
  }
  barrel(x+.88,r-.6,.96,y);barrel(x+.7,r-1.8,.84,y);
 }
 if(port){
  for(let s of [-1,1]){
   const x=s*9;
   jetty(x);
   // Cargo lashings and mooring lamps at the tips of the piers.
   const postX=x+1.36*s,postZ=.765*r+3.8*Math.floor((r+2.98-.765*r)/3.8);
   land.pole(postX,1.52,postZ,.088,1.83,.083,tar,6);
   fine.pole(postX,3.32,postZ,.31,.16,.207,gold,6);
   lit.pole(postX,3.44,postZ,.181,.45,.233,0xffcf6d,6);
   fine.pole(postX,3.89,postZ,.35,.28,.041,tar,6);
   lamps.push({x:postX,y:3.71,z:postZ,color:0xffbb60});
   watchtower(s*14,r*.665,range(7,10),3.16);
   for(let j=0;j<5;j++){
    const zz=(.48-j*.23)*r;
    building(x+s*range(0,1.1),zz,range(5.35,6.52),6.1,-s*pi*.5,[2,1,2,2,1][j]);
    if(j!==4)building(s*20,zz+range(1,4),6.6,6.6,range(-.46,.46),pick([1,2,2,3]));
    barrel(s*6.4,zz+3.91,.92);barrel(s*7.32,zz+4.19,.84);
   }
   for(let j=-1;j<2;j++)building(s*30,11*j,7.36,6.57,-s*.75,2);
   market(s*5.8,r*.37,-s*pi/2);market(s*5.8,-r*.10,-s*pi/2);
   watchtower(s*23,-r*.44,13,3.88)
  }
  for(const z of [.48,.02,-.22].map(t=>r*t))ropeLine(-6.86,8.15,z,6.86,8.15,z-1.2,1.84);

  watchtower(f===2?10:-10,-r*.735,f===2?18:22,3.98,true);
  // Distinct harbours on the two faction frontiers.
  if(f===2){
   const z=.66*r,y=height(0,z),brick=0xa3634d,red=0x9f252c;
   for(let s of [-1,1]){
    let x=s*8.46;
    land.box(x,y+3.06,z,5.08,8.2,3.79,brick);
    for(let n=0;n<3;n++)collide(s*(7+n*1.57),z,1.94,8.16);
    for(let i=0;i<5;i++)land.box(x,y+.38+i*1.47,z,5.15,.22,3.96,0xca8660);
    for(let a of [-1,1]){
      const zz=z+a*2.08;
      land.box(x,y+5.73,zz,.27,2.7,.22,tar);
      land.box(x,y+4.77,zz+.16*a,2.42,3.36,.12,red);
      land.tri([x-1.21,y+3.1,zz+.16*a],[x+1.21,y+3.1,zz+.16*a],[x,y+2.1,zz+.18*a],red);
      const p=(u,v)=>[x+u,y+4.87+v,zz+.26*a];
      for(let j=0;j<8;j++){
       let t=j*pi/4;
       land.tri(p(0,0),p(cos(t)*.49,sin(t)*.49),p(cos(t+.38)*.87,sin(t+.38)*.87),sun)
      }
    }
   }
   land.box(0,y+7.13,z,23,1.79,3.81,brick);
   land.box(0,y+7.94,z,23.1,.38,4,0xe29d64);
   for(let a=-9;a<=9;a++)land.box(a*1.14,y+8.38,z+1.5,.65,.79,.78,brick);
   for(let a=-7;a<=7;a++){
    land.pole(a*.74,y+6.32,z,.134,-(.6+Math.abs(a)*.09),.01,tar,5)
   }
   flag(0,y+8.04,z,2.45,red);
   for(let v of [-1,1])watchtower(v*30,-r*.295,16,2.28)
  }
  if(f===1){
   const z=r*.665,y=height(0,z);
   for(let s of [-1,1]){
    let x=s*14;
    const h=12.72;
    land.pole(x,y+7,z,2.77,h-7,1.7,0xd19c69,8);
    land.pole(x,y+h-1,z,3.8,5.56,.04,0x236e4c,8);
    land.pole(x,y+h-1.22,z,3.86,.24,3.81,gold,8);
    flag(x,y+h+4.11,z,1.81,0x30936f);
    palm(s*6.92,z+1.39,7.23,-s*1.52,1.36);
   }
   ropeLine(-13,y+10.72,z,13,y+10.72,z,5.6);
   ropeLine(-13,y+11.79,z+.23,13,y+11.79,z+.23,4.27);
  }
  for(let i=0;i<6;i++){
   let x=i%2?4.7:-4.7,z=r*(.69-i*.17),y=height(x,z);
   fillGround(x,z,.59,.56,.67);collide(x,z,.17,3.54);
   land.pole(x,y,z,.135,2.7,.091,tar,6);
   for(let j=0;j<3;j++)fine.pole(x,y+.13*j,z,.29-.051*j,.13,.29-.051*j,j===1?0xc49460:timber,6);
   fine.pole(x,y+2.49,z,.13,.19,.38,gold,6);
   lit.pole(x,y+2.68,z,.27,.68,.33,0xffbc47,6);lamps.push({x,y:y+3,z,color:0xffb051});
   for(let j=0;j<6;j++){
    const p=(b,w,t)=>[x+cos(b)*w,y+t,z+sin(b)*w];
    let a=j*pi/3;
    fine.quad(p(a-.084,.28,2.64),p(a+.084,.28,2.64),p(a+.084,.34,3.38),p(a-.084,.34,3.38),tar)
   }
   fine.pole(x,y+3.356,z,.47,.266,.055,0x26373e,6);
   fine.pole(x,y+3.611,z,.068,.19,.013,gold,6);
   fine.pole(x,y+2.64,z,.33,.083,.32,tar,6)
  }
 }
 function jewel(x,y,z,h,c){
  if(h>1.3&&lamps.length<10)lamps.push({x,y:y+h*.68,z,color:c});
  const points=ring(x,y+h*.54,z,h*.23,h*.23,5);
  for(let i=0;i<5;i++){
   let a=points[i],b=points[(i+1)%5],v=tint(c,i%2?1:.56);
   lit.tri([x,y,z],a,b,tint(c,.44),v,c);
   lit.tri([x,y+h,z],a,b,0xe6ffff,c,v);
  }
 }
 if(temple){
  land.style=5;const y=height(0,0),stone=frost?0x8cb5c8:ember?0x403448:delta?0x52926d:mesa?0xd88854:jade?0x9ca67c:0xaf8667,shade=frost?0x38588b:0x5a4b53,lichen=caps[1],teal=frost?0x345698:ember?0xba3723:delta?0x10605c:mesa?0x009d9b:jade?0x394977:theme===8?0x852d32:0x066264;
  for(let s of [-1,1]){
    for(let i=0;i<5;i++){
     let x=5.21*s,z=4.5*(i-2),t=height(x,z),h=i===0||i===4?8.3:9.6;
     collide(x,z,1.58,h);
     land.box(x,t+2,z,1.55,7.48,1.55,shade);
     for(let q=0;q<7;q++)land.box(x,y+q*1.1+.36,z,2.5-q*.11,1.04,2.53-q*.11,pick(region?[stone,tint(stone,1.3),tint(stone,.85)]:jade?[stone,0xa0a579,0x80916a]:[stone,0xb38a5d,0xc4905d,0xb9844d]));
     land.box(x,y+6.85,z,2.7,.32,2.7,teal);land.box(x,y+7.13,z,2.99,.23,2.99,gold);
     land.box(x,y+7.52,z,3.43,.57,3.13,stone);land.box(x,y+.35,z,3.3,1.2,3.3,stone);

     for(let j=0;j<4;j++)for(let side of [-1,1]){

       if((j+1+i)%2!==0)continue;
       let width=1.255-(j+1)*.056,X=x-s*width,Y=y+1.48+j*1.1;
       fine.box(X,Y,z,.108,.79,.79,teal);
       fine.box(x,Y,z+side*width,.79,.79,.108,teal);
       for(let k=0;k<4;k++){
        let a=k*pi/2,b=(k+1)*pi/2;
        const mark=t=>[.34*cos(t),.34*sin(t)];
        const rune=(t,v)=>[x+mark(t)[0]*v,Y+mark(t)[1]*v,z+side*(width+.061)];
        const inner=(t,v)=>[X-s*.061,Y+mark(t)[1]*v,z+mark(t)[0]*v];
        lit.quad(rune(a,1),rune(b,1),rune(b,.65),rune(a,.65),0xe2bf53);
        lit.quad(inner(a,1),inner(b,1),inner(b,.65),inner(a,.65),0xe2bf53);
        if(k%2===0)lit.tri(rune(a,.48),rune(a+.93,.35),rune(a-.93,.35),0x42c7b9)
       }
     }
     if(i!==2)jewel(x,y+1.23,z+1.42,.84,region?crystal:0x33efe5);
     if(i<4)land.box(x,y+7.58,z+2.25,2.41,.7,2.3,stone);
    }
    for(let step=0;step<4;step++)land.box(s*(9+step*1.49),y+1.5-step*.79,0,3.6,6.3-step*1.2,14.4-step*.46,step%2?0xa38e63:0xbda270);

    for(let j=0;j<4;j++){
     let z=-5.7+j*3.86;
     collide(s*9.5,z,2.4,6);
     collide(s*12.69,z,2.08,Math.max(1.93,y+3-height(s*12.69,z)));
    }
    for(let j=0;j<7;j++)bush(s*range(8.15,10.45),y+4.62,range(-6.51,6.6),range(.8,2.26),true);
    let z=s*9;
    for(let k=0;k<4;k++){
     land.box(0,y+7.84+k*.7,z,15.4-k*2,.68,3.6-k*.28,k===1?teal:stone);
     land.box(0,y+8.13+k*.7,z,15.9-k*2,.17,3.81-k*.28,k===0?lichen:gold);
    }
    for(let j=0;j<18;j++){
     let x=range(-7.3,7.3);
     if(Math.abs(x)<3.46)continue;
     let v=z+s*1.899,h=y+8.16,len=range(1.06,5.26);
     fine.tri([x-.135,h,v],[x+.4,h,v],[x-.4,h-len,v,.08],0x277446,0x698939,0x50852f);
     for(let k=0;k<8;k++){
      let m=h-k*len*.114,u=x-.04*k;
      fine.tri([u-.088,m,v+.012],[u+.21,m+.198,v+.015],[u+(k%2?-.31:.39),m-.54,v+.204,.08],0x5c9650,0x73a44e,0x4c883e)
     }
   }
   const p=(a,r1,of)=>[cos(a)*r1,y+9.7+sin(a)*r1,z+s*(1.9+of)];
    for(let j=0;j<16;j++){
     let a=tau*j/16,b=tau*(j+1)/16;
     land.tri(p(a,1.59,0),p(b,1.59,0),p(0,0,0),teal);
     land.quad(p(a,1.59,.05),p(b,1.59,.05),p(b,1.34,.05),p(a,1.34,.05),gold);
     land.tri(p(a,1.33,.06),p(b,1.33,.06),p((a+b)*.5,2.02,.06),gold);
     lit.tri(p(a,.88,.07),p(b,.88,.07),p(0,0,.07),0xff9121,0xffe913,0xfffde2);
    }
    for(let j=0;j<3;j++){
     let x=(j-1)*3.36;
     land.pole(x,y+10.06,z,.86,2.05,.08,0xa57656,5);
     jewel(x,y+11.47,z,j===1?2.16:1.04,region?crystal:0x20ffd6)
    }
  }
  for(let i=0;i<4;i++)land.box(0,y+8.2+i*.81,0,14.3-2.27*i,.81,12.76-2.26*i,i%2?stone:0x8e674a);

  if(theme===8||theme===13||region){
   for(let s of [-1,1]){
    const x=s*7.45,z=16,y=height(x,z),C=region?stone:theme===8?0xb97453:0x678867;
    let h=theme===8?8.2:10.4;
    land.box(x,y+.38,z,3.21,1.73,3.16,stone);
    land.box(x,y+1.44,z,2.43,.44,2.46,teal);
    land.pole(x,y+1.64,z,1.51,h,1.03,C,4);
    land.pole(x,y+1.64+h,z,1.46,.4,1.4,gold,4);
    land.pole(x,y+2+h,z,1.44,2,.04,C,4);
    collide(x,z,1.54,h+4);
    if(theme===8||frost||ember||mesa){
      jewel(x,y+3.74+h,z,2.86,region?crystal:0xffcb29);
      for(let i=0;i<4;i++)land.pole(x,y+2.29+i*2,z,1.6-.13*i,.28,1.58-.13*i,teal,4)
    }else{
      for(let i=0;i<3;i++)land.pole(x,y+2.74+i*2.5,z,1.68-.14*i,.31,1.69-.14*i,teal,4)
    }
   }
   if(theme===13||delta){
    land.box(0,y+10.11,16,14.74,2.24,2.1,0x739674);
    land.box(0,y+9.16,16,15.28,.58,2.58,0x527556);
    land.box(0,y+11.62,16,16.12,.96,2.38,0x407651);
    for(let j=0;j<14;j++)bush(range(-7,7),y+12.07,16,range(.82,1.64),true)
   }
  }
  land.pole(0,y+11,0,2.51,3.11,.26,teal,7);jewel(0,y+13,0,3,region?crystal:0xffbb29);
 }
 land.style=0;
 if(cave){
  const y=height(0,0);
  for(let i=0;i<7;i++){
   const z=(i-3)*3.3;
   for(let s of [-1,1]){
    const x=s*8;
    rock(land,x,y-.58,z,4.38,range(10,15),4.4,pick(basalt),true);
    collide(x,z,4.3,11);
    for(let j=0;j<2;j++)jewel(s*range(3.43,4.35),height(s*4,z)-.35,z+range(-1.5,1.5),range(.8,2.3),pick(region?[crystal,mix(crystal,0xffffee,.28),tint(crystal,.73)]:theme===7?[0xff6224,0xffac20,0xff5038]:theme===14?[0xbee8ff,0xa361ff,0x6974ff]:[0x21f4db,0x0ccbf6,0xc267ff]));
    const sx=s*range(1,4.1);
    land.pole(sx,y+8,z,.41,-range(1.48,2.85),.03,0x534969,5);
   }
   rock(land,range(-.55,.55),y+8.34,z,8.45,range(4.44,6.71),4.86,pick(basalt),true);
   if(i!==0&&i!==6)rock(land,range(-3,3),y+11,z,5.25,range(3.75,8.56),3.12,pick(basalt),true);
  }

  // Mineral veins transition into fans of translucent shards. Matching
  // colour on the ground and the stalactite roots carries bounced light.
  const vein=region?crystal:theme===7?0xf77629:theme===14?0x9a8bff:0x18e1de;
  for(let v of [-1,1])for(let n=0;n<8;n++){
    let x=rand(2.94,3.66)*v,z=rand(-1,1)+(n-3.5)*3.31,y1=height(x,z)-.23;
    const bg=[0x554569,0x323762,0x443957][n%3];
    for(let j=0;j<6;j++){
     let h=rand(.3,1.26),w=h*rand(.12,.225),lean=rand(-.77,.67),shift=rand(-.51,.7),
      bx=x+rand(-.51,.43),bz=z+rand(-.32,.42),
      a=ring(bx,y1,bz,w,w,5),b=ring(bx+lean*h*.8,y1+h*.83,bz+shift*h*.8,w*.89,w*.89,5),
      t=[bx+lean*h,y1+h,bz+shift*h],colour=mix(vein,0xf1ffed,rand(.01,.38));
     for(let i=0;i<5;i++){
       const k=(i+1)%5;
       lit.quad(a[i],a[k],b[k],b[i],tint(bg,.36),bg,tint(colour,i%2?.54:.91),tint(colour,i%2?.81:1));
       lit.tri(b[i],b[k],t,colour,tint(colour,.72),0xf3ffff)
     }
    }
    // Asymmetrical, mineral-encrusted ceiling sockets.
    const bx=rand(1.05,3.8)*v,bz=z+rand(-.87,.74),h=rand(.96,2.42);
    land.style=3;
    land.pole(bx,y+8.77,bz,.71,-h,.028,bg,7);
    for(let k=0;k<4;k++){
      const tx=bx+rand(-.6,.6),tz=bz+rand(-.71,.69);
      land.pole(tx,y+8.96,tz,.42,-rand(.74,h),.015,bg,6);
    }
    land.style=0;
  }
  for(let i=0;i<76;i++){
    let x=pick([-1,1])*range(3.47,5.1),z=range(-12.4,12.4),y1=height(x,z);
    rock(fine,x,y1-.17,z,range(.27,.98),range(.23,1.13),range(.45,1.26),pick(basalt));
  }
  for(let i=0;i<60;i++){
   let x=range(-7.3,7.3),z=pick([-1,1])*range(12.54,13.97),bottom=range(5.41,8.29)+y,top=range(9.8,11.7)+y;
   fine.tri([x-.25,top,z],[x+.25,top,z],[x+.37,bottom,z+.2,.08],0x367535,0x549334,0x479445);
  }
 }

 // The uninhabited islands have distinctive silhouettes for navigation without a map.
 if(kind==='wild'){
  if(theme===5||theme===11){
    function formation(x,z,h,w){
      const y=height(x,z)-.61;
      rock(land,x,y,z,w,h*.46,w,pick(basalt),false);collide(x,z,w,h);
      const points=[[0,1.03],[.33,.81],[.42,.64],[.58,.57],[.71,.47],[.88,.41],[.97,.28],[1,.17]];
      let last=null;
      for(let j=0;j<points.length;j++){
        const [t,v]=points[j],q=ring(x+t*1.94,y+h*t,z,w*v,w*v*.86,8,.28*t);
        for(let pt of q)pt[1]+=range(-.041,.041)*h;
        if(last)land.skin(last,q,pick(basalt),j===7?(theme===5?0xf4753d:0xB0cf55):pick(basalt));last=q
      }
      if(theme===5)for(let k=0;k<8;k++)lit.tri(last[k],last[(k+1)%8],[x+1.94,y+h-.17,z],0xf94a1e,0xffb316,0xfe7833);
      else for(let k=0;k<8;k++)land.tri(last[k],last[(k+1)%8],[x+1.94,y+h+.28,z],0x6f972e);
    }
    if(theme===11){formation(-11.6,-2.27,23,6.48);formation(11.6,2.27,23,6.48)}
    else{formation(-17.51,-3.3,27,9.1);formation(-13.3,6.8,14,4.9);formation(-13.6,-11.6,16,5.61)}
  }
  if(theme===6||theme===15){
    for(let i=0;i<16;i++){
      const a=i*pi/8, x=10.14*sin(a),z=10.14*cos(a),y=height(x,z);
      if(Math.abs(x)<4.4)continue;
      let h=theme===6?range(2.12,6.4):range(5.5,9.4);
      collide(x,z,1.1,h);
      if(theme===6){
        for(let j=0;j<h/1.49;j++)land.box(x,y+j*1.45+.56,z,1.58,1.39,1.42,pick([0x7d8267,0x85916c,0x869878]),a);
        for(let j=0;j<4;j++)bush(x+range(-.8,.8),y+1.49*Math.ceil(h/1.49)-.22,z+range(-.4,.4),range(.81,1.47));
        jewel(x,y+.89,z-.86,.83,0x1dfa87)
      }else{
         let a=ring(x,y-.33,z,1.2,1.2,6),b=ring(x,y+h*.68,z,.92,.92,6),c=ring(x+.21,y+h,z,.061,.061,6);
         land.skin(a,b,0x453b69,0x6358a6);land.skin(b,c,0x9086ed,0xe9f9ff);
         jewel(x+.21,y+h*.93,z,1.15,0xaaaaef)
      }
    }
  }
  if(theme===9){
   for(let j=0;j<52;j++){
    const a=range(0,tau),rad=range(.89,1.044)*r,x=cos(a)*rad,z=sin(a)*rad,y=height(x,z);
    if(Math.abs(x)<5.22||y<-.6)continue;
    const c=pick([0xcd345b,0xff7350,0xde443f,0xff914a,0xd64684]),size=range(.51,1.54);
    for(let i=0;i<10;i++){
     let p=local(x,y,z,i*2.39),d=range(.22,.88)*size,w=range(.44,.8)*size;
     const a=ring(x,y-.1,z,.1,.1,5),b=ring(...p(0,.41*w,d),.092,.092,5),t=ring(...p(.04,w*1.57,d*1.04),.054,.054,5);
     fine.skin(a,b,tint(c,.66),c);fine.skin(b,t,c,mix(c,0xffce98,.4));
    }
   }
  }
  if(theme===12){
    const y=height(0,0),ivory=0xffe6b5;
    for(let s of [-1,1]){
      const arc=t=>[s*(6.9*cos(t*pi/2)),y+7.86*sin(t*pi/2),-4.11];
      collide(s*6.9,-4.11,.7,7);
      const cross=t=>{
        let [x,u,z]=arc(t),out=[];
        for(let j=0;j<6;j++){
          let a=j*pi/3;out.push([x+.69*cos(a)*cos(t*pi/2),u+.69*cos(a)*s*sin(t*pi/2),z+.78*sin(a)])
        }
        return out
      };
      for(let j=0;j<13;j++){
        let t=j/13,u=(j+1)/13,[x,v,z]=arc(t),[x1,v1]=arc(u);
        land.skin(cross(t),cross(u),0xddb380,ivory);
        const point=[(x+x1)*.5-s*cos(t*pi/2)*1.84,(v+v1)*.5-1.94*sin(t*pi/2),z];
        land.tri([x,v,z+.42],[x1,v1,z+.4],point,ivory);
        land.tri([x,v,z-.4],[x1,v1,z-.4],point,0xedc389)
      }
    }
  }
 }
 let fort=null
 if(fortified){
  fort=fortress(i)
  fort.position.set(0,height(0,fortZ),fortZ)
  group.add(fort)
  for(const c of fort.userData.blocks)collide(c.x,fortZ+c.z,c.r,c.h)
 }
 // Navigation lookouts. All coordinates refer to the centre of the bottom rung.
 // Reserve the landing and approach before placing the surrounding vegetation.
 if(port||kind==='wild'){
   let best=Infinity;
   const preferred=theme%2?-1:1;
   for(let q of [preferred,-preferred])for(let i=0;i<8;i++)for(let j=0;j<7;j++){
    const x=q*((port?.51:.32)+i*.033)*r,z=((port?.61:.42)+j*.036)*r;
    const base=height(x,z),top=base+7.6;
    const clear=Math.min(...colliders.map(c=>Math.hypot(x-c.x,z-1.85-c.z)-c.r));
    const front=height(x,z+3.3),rear=height(x,z-3.85);
    const score=i*.27+j*.35+(q===preferred?0:1.75)+Math.abs(rear-base)+Math.abs(front-base)*1.5+
      Math.max(0,4.4-clear)*22+Math.max(0,.54-front)*33+Math.max(0,1.04-base)*16;
    if(score<best){tower={x,z,base,top};best=score}
   }
   const {x,z,base,top}=tower;
   const wood=0x9d5a35,light=0xe0a14f,hemp=0xf4c26c,ink=0x4b2f2a,accent=[0x087d92,0x13835e,0xbe3536][f];
   const pole=(xx,zz,radius,y0,y1,c,n=7,B=land)=>B.pole(x+xx,y0,z+zz,radius,y1-y0,radius,c,n);
   const beam=(xx,zz,y,w,h,d,c,B=land)=>B.box(x+xx,y,z+zz,w,h,d,c);
   const collision=(xx,zz,rr)=>collide(x+xx,z+zz,rr,top-height(x+xx,z+zz)-.22);
   const weather=rng('plank'+seed);
   collision(0,-1.96,1.83);
   for(let side of [-1,1]){
    const xx=side*1.83;
    for(let dz of [-3.65,-.05]){
      const groundY=height(x+xx,z+dz);
      pole(xx,dz,.196,groundY-.38,top+.98,wood);
      pole(xx,dz,.238,groundY-.12,groundY+.49,ink);
      pole(xx,dz,.221,top+.84,top+.99,light);
      for(let y1 of [groundY+.51,base+3.45,top-.87,top+.61])for(let i=0;i<3;i++){
        pole(xx,dz,.221,y1+i*.054,y1+i*.054+.046,i%2?light:hemp,7,fine);
      }
      collision(xx,dz,.235);
    }
    // Cross ties are actual slanted timbers, made of rectangular sections.
    for(let level=0;level<2;level++)for(let sign of [-1,1]){
      const a=base+level*3.48+.21,b=a+3.28;
      const end=(p,y,dir)=>{
        let u=sign*p*1.76;
        const out=[];
        for(let [v,w] of [[-.075,-.12],[.075,-.12],[.075,.12],[-.075,.12]]){
          out.push(dir?[x+xx+sign*.09+v,y+w,z+u-1.85]:[x+u,y+w,z-3.66+sign*.09+v])
        }
        return out
      };
      for(let dir of side===1?[true,false]:[true])land.skin(end(-1,a,dir),end(1,b,dir),0x6a3b2b,sign===1?0xbb774c:0x9a5738);
    }
    for(let y1 of [base+3.53,top-.56]){
     beam(xx,-1.83,y1,.245,.34,4.27,ink);
     beam(0,-1.85+1.82*side,y1,4.32,.32,.23,timber);
    }
    ropeLine(x+xx,top+.71,z-.05,x+xx,top+.71,z-3.65,.32,false);
    ropeLine(x+xx,top+.38,z-.05,x+xx,top+.38,z-3.65,.21,false);
    beam(side*1.37,.103,top-.39,1.45,.42,.13,accent);
    beam(side*1.37,.181,top-.54,1.4,.046,.048,hemp,fine);
    // Two separately lashed ropes and a continuous set of rungs.
    pole(side*.43,.19,.055,base-.12,top+.02,hemp);
    pole(side*.43,.19,.087,base-.16,base+.22,ink);
   }
   ropeLine(x-1.83,top+.71,z-3.65,x+1.83,top+.71,z-3.65,.32,false);
   // The shaded space below the ladder is the lookout's supply store.
   function crate(u,v,y1,size){
    const plank=tint(0xa5663b,.7+weather()*.42),edge=tint(plank,1.58);
    beam(u,v,y1+size*.5,size,size,size,plank,fine);
    for(let s of [-1,1]){
     beam(u,v,y1+size*(.5+s*.437),size+.04,.108,size+.062,edge,fine);
     beam(u+size*.448*s,v,y1+size*.5,.087,size,size+.051,edge,fine);
    }
    const rear=z+v+.518*size;
    for(let k=1;k<5;k++){
     let yy=y1+size*k/5;
     fine.quad([x+u-size*.4,yy,rear],[x+u+size*.4,yy,rear],[x+u+size*.4,yy+.013,rear],[x+u-size*.4,yy+.013,rear],ink);
    }
    const p=(s,g)=>[x+u+s*.41*size,y1+size*(.5+s*.385+g*.054),rear+.018];
    fine.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),edge)
   }
   for(let j=0;j<3;j++){
    const u=(j-1)*1.12,v=-2.77,y1=height(x+u,z+v)-.24;
    crate(u,v,y1,1.1);if(j)crate(u,v,y1+1.12,1.01)
   }
   const y1=height(x-.84,z-1.25)-.2;
   crate(-.84,-1.25,y1,1.33);
   barrel(x+.66,z-1.04,1.31);
   barrel(x+.29,z-1.93,.98);
   barrel(x-.89,z-1.32,.91,y1+1.35);
   beam(0,-1.85,top-.214,4.14,.16,4.11,ink);
   for(let j=0;j<12;j++){
    const v=-3.85+(j+.5)/3;
    const color=tint(0xbf7a43,.85+.3*weather());
    beam(0,v,top-.084,4+.057*weather(),.168,.315,color);
    for(let side of [-1,1]){
     pole(side*1.728,v,.034,top-.003,top+.01,ink,5,fine);
     const a=x+side*(1.28+weather()*.58),b=z+v+(weather()-.5)*.24;
     fine.tri([a,top+.003,b],[a,top+.003,b+.02],[a-side*weather()*1.25,top+.003,b+.011],timber);
    }
   }
   for(let j=0;j<21;j++){
    const y1=base+(j+1)*7.6/21-.057;
    beam(0,.221,y1,1.061,.12,.143,j%3?0xcb8947:0xf0af5c);
    for(let side of [-1,1])beam(side*.437,.217,y1,.091,.171,.187,0x975028,fine);
   }
   const lampX=-1.24;
   beam(lampX,.2,top-1.04,.42,.093,.37,ink);
   pole(lampX,.2,.028,top-1.01,top-.52,tar,5,fine);
   lit.pole(x+lampX,top-1.51,z+.2,.161,.44,.155,0xffcb53,6);lamps.push({x:x+lampX,y:top-1.3,z:z+.2});
   beam(lampX,.2,top-1.54,.38,.085,.38,ink);
   for(let s of [-1,1])pole(lampX+s*.15,.248,.021,top-1.52,top-1.08,ink,5,fine);
   flag(x+1.83,top+.87,z-3.65,1.37,accent);
 }
 if(region){
   // Distinct landmarks for each island. Reserve the complete central
   // passage and a broad view from the climbable platform.
   if(!port){
     for(let s of [-1,1]){
       let x=s*r*.54,z=r*(s*.091-.04),big=kind==='wild';
       if(frost){
        const h=big?(s<0?34:27):21;
        for(let i=0;i<6;i++){
         let dx=x+rand(-4.3,4.3),dz=z+rand(-8,8),u=i===0?h:rand(.36,.86)*h;
         iceSpear(dx,dz,i?rand(1.33,3.54):4.77,u)
        }
       }else if(ember){
        let size=r*(big?.24:.158);
        basaltFan(x,z,size,s<0?34:22,big)
       }else if(delta){
        mangrove(x,z,big?20:14,true);
       }else{
        let size=big?r*.156:6.72;
        hoodoo(x,z,size,big?rand(22,32):rand(14,21),-s);
        if(big)hoodoo(x+s*4,z-r*.18,size*.53,rand(14,21),s)
       }
     }
     if(theme===17){
      for(let s of [-1,1]){
       iceSpear(s*11,-10,3.21,17.74);
       iceSpear(s*14,-12,2.52,22.94);
      }
      const frostBridge=(u,v)=>[u,13.43+u*u*.013+v,-10+sin(u*.34)];
      for(let j=-12;j<12;j++){
       const q=(x,y,z)=>{let p=frostBridge(x,y);p[2]+=z;return p};
       land.quad(q(j,0,1.77),q(j,1.44,1.77),q(j+1,1.44,1.77),q(j+1,0,1.77),0x6bbbe7,0xf2ffff,0xeaffff,0xa4ebff);
       land.quad(q(j,0,-1.77),q(j,1.44,-1.77),q(j+1,1.44,-1.77),q(j+1,0,-1.77),0x83aacc,0xbdffff,0xc0ffff,0x729de3);
       land.quad(q(j,1.44,1.77),q(j,1.44,-1.77),q(j+1,1.44,-1.77),q(j+1,1.44,1.77),0xe2faff);
       land.quad(q(j,0,1.77),q(j,0,-1.77),q(j+1,0,-1.77),q(j+1,0,1.77),0x5883b1);
       land.pole(...q(j,.17,1.3),.38,-rand(.7,3.23),.022,0x9de6ff,5);
      }
     }
     if(theme===28||theme===31){
      // A weathered sandstone arch in the east.
      const z=theme===31?-6:6,span=theme===31?18:12;
      for(let s of [-1,1])hoodoo(span*s,z,span*.37,15,-s);
      let prev=null;land.style=15;
      for(let j=-10;j<=10;j++){
        const t=j/10,x=span*t,y=14+6*(1-t*t),w=rand(1.9,2.9),v=rand(.77,1.36),h=1.5+t*t*1.63;
        let section=[[x,y+h*v,z-w],[x,y+h*v,z+w],[x,y-h,z+w*.87],[x,y-h,z-w*.9]];
        if(prev){
          land.quad(prev[0],section[0],section[1],prev[1],0xffb069);
          land.quad(prev[1],section[1],section[2],prev[2],0xd56c41,0xe2793f,0x99392a,0x97392a);
          land.quad(prev[2],section[2],section[3],prev[3],0x773330);
          land.quad(prev[3],section[3],section[0],prev[0],0x973424,0x943124,0xd55938,0xce5834)
        }
        prev=section
      }
     }
   }
   land.style=0;
   for(let j=0;j<(port?48:71);j++){
     let a=rand(0,tau),d=rand(.54,.91)*r,x=cos(a)*d,z=sin(a)*d,w=rand(.69,2.2);
     if(Math.abs(x)<w+5.23||used(x,z,w+1.66)||height(x,z)<.57||(port&&Math.abs(x)<16))continue;
     if(frost)iceSpear(x,z,w,rand(2,7));
     else if(ember){
       const y=height(x,z)-.35,h=rand(2.6,6.93);
       for(let n=0;n<6;n++){
        const p=local(x,y,z,n*1.047),u=p(0,0,w*.71);
        const length=h*rand(.52,1);
        land.pole(...u,w*.41,length,w*.43,basalt[n%4],6);
        if(n%2===0)lit.pole(u[0],u[1]+length,u[2],w*.37,.046,w*.37,0xf14519,6);
       }
       land.pole(x,y,z,w*.47,h*1.22,w*.47,basalt[2],6);
       fillGround(x,z,w*1.8,w*1.8,.8);collide(x,z,w*1.04,h)
     }else if(delta){
       if(j%2)mangrove(x,z,rand(6.6,10.57));
       else palm(x,z,6);
     }else hoodoo(x,z,w,rand(2.17,6.01))
   }
 }
 // Crags break the silhouette above the beach. Keep a continuous sandy aisle.
 const side=pick([-1,1]);
 if(haven){
   // A pair of leaning palms frames the south approach. The natural arch
   // above the north beach is also a landmark when sailing back home.
   for(const s of [-1,1]){
     palm(6*s,54,10.1+s,-s*2.35,.67);
     palm(10.3*s,56.9,6.94,1.04*s,1.45);
     for(let j=0;j<12;j++){
       const x=s*range(4.5,12),z=range(51.5,60);
       bush(x,height(x,z)-.09,z,range(.41,1.46),j%3===0)
     }
     for(let j=0;j<5;j++){
       const x=s*(10.3+j*2.39),z=-59-j*.65,h=18-j*2.94;
       rock(land,x,height(x,z)-1,z,4.7,h,4.8,basalt[j],true);
       collide(x,z,4.21,h)
     }
   }
   let previous;
   land.style=3;
   for(let j=0;j<=16;j++){
     const a=j*pi/16,x=12*cos(a),y=13+7*sin(a),d=2.56+.51*cos(a*6);
     const section=[[x,y-1.6,-59-d],[x,y+1.85,-59-d*.89],[x,y+1.85,-59+d],[x,y-1.6,-59+d*.86]];
     if(previous)for(let k=0;k<4;k++){
       const b=(k+1)%4;
       land.quad(previous[k],previous[b],section[b],section[k],k===1?0x87b531:k===3?0x4a3f51:basalt[j%4])
     }
     previous=section
   }
   land.style=0
 }
 if(start){
   palm(-5.3,-20.4,6.6,1.65,-.86);palm(5.74,-21.6,6.51,-.82,-1.57);
   palm(7.7,-23.7,4.84,1.67,-1.84);palm(-8.96,-18.54,4.32,-2.14,-.91);
   for(let s of [-1,1]){
    for(let i=0;i<9;i++){
     let x=s*range(3.6,7),z=range(-22.2,-16.71);
     bush(x,height(x,z),z,range(.66,1.45),i%3===0)
    }
    for(let j=0;j<4;j++){
     let x=s*range(4.74,7.52),z=range(-21.92,-18.96);
     rock(fine,x,height(x,z)-.23,z,range(.46,.93),range(.63,1.01),.68,pick(sandstone))
    }
   }
   barrel(-5.76,-23.98,.93);barrel(-6.62,-23.14,.86)
 }
 for(let s of [-1,1])for(let i=0;i<(port?3:6);i++){
  let a=port?range(-.39,.38):range(-.79,.93),R=r*(port?.8:range(.43,.69)),size=port?3.5:range(r*.076,r*.15);
  let x=s*R*cos(a),z=R*sin(a),h=range(.66,1.41)*size*(s===side?2.17:1.21);
  if(start&&z<-8||Math.abs(x)<size+4||used(x,z,size*.74))continue;
  const y=height(x,z)-.52;
  rock(land,x,y,z,size,h,size*.89,pick(basalt),true);collide(x,z,size*.91,h);
  for(let j=0;j<4;j++){
   let an=j*pi/2,w=size*range(.28,.65),u=x+cos(an)*size,v=z+sin(an)*size;
   if(Math.abs(u)<4+w||used(u,v,w*.14))continue;
   rock(land,u,height(u,v)-.49,v,w,h*range(.38,.67),w,pick(basalt),true);
   collide(u,v,w*.85,h*.47)
  }
 }
 for(let i=0,j=0;i<(haven?220:120)&&j<(haven?34:port?12:19);i++){
   const a=range(0,tau),d=range(haven?.69:.33,.86)*r,x=cos(a)*d,z=sin(a)*d;
   if(Math.abs(x)<4.87||used(x,z,2.84)||(start&&(z<-15||(x<0&&z<-8))))continue;
   palm(x,z,range(4.57,8.42),range(-2.87,2.87),range(-2.4,2.4));j++;
 }
 for(let i=0;i<47;i++){
  const a=range(0,tau),d=range(.74,1.08)*r,x=cos(a)*d,z=sin(a)*d,s=range(.54,2.3);
  if(Math.abs(x)<s+4||used(x,z,s*.6)||(start&&z<-17)||(port&&z>r*.64&&Math.abs(x)<12))continue;
  let h=range(.57,1.55)*s;
  rock(land,x,height(x,z)-.19,z,s,h,s*.76,pick(sandstone));
  if(h>.77)collide(x,z,s*.79,h*.76)
 }
 for(let i=0;i<(port?100:197);i++){
  let a=range(0,tau),d=range(haven?.66:.15,.83)*r,x=cos(a)*d,z=sin(a)*d;
  if(Math.abs(x)<3.07||used(x,z,.13)||(start&&z<-19))continue;
  bush(x,height(x,z)-.058,z,range(.49,1.47),random()<.32);
 }
 for(let j=0;j<650;j++){
  const a=range(0,tau),d=range(.22,.91)*r,x=cos(a)*d,z=sin(a)*d;
  if(Math.abs(x)<2.57||d>r*.764||(start&&z<-20))continue;
  if(haven&&d<48)continue;
  let y=height(x,z);
  for(let k=0;k<6;k++){
   let b=x+range(-.38,.38),v=z+range(-.37,.37),h=range(.12,.49),c=pick(region?caps:[0xadd64a,0xe3da4f,0x90b731]);
   fine.tri([b-.041,y-.09,v],[b+.045,y-.09,v+.04],[b+range(-.19,.25),y+h,v+.12,.041],region?tint(c,.31):0x667b21,region?tint(c,.48):0x719131,c)
  }
 }
 for(let j=0;j<(start?774:420);j++){
   let a=range(0,tau),d=range(.54,.971)*r,x=cos(a)*d,z=sin(a)*d;
   if(start&&j<295){x=range(-8,8);z=range(-33,-17)}
   const y=height(x,z)+.014,u=range(.038,.17),c=pick([0xfbe195,0xecac64,0xc18951,0xffedb5]);
   if(start&&Math.hypot(x,z+21)<.73)continue;
   if(j%47===0&&d>r*.76){
     for(let i=0;i<5;i++){
      const p=local(x,y,z,i*tau/5);
      fine.tri(p(-.094,.019,.042),p(.094,.019,.042),p(.065,0,.28),0xfa6131,0xf43e1d,0xff9842);
     }
   }else if(j%10===0)rock(fine,x,y-.01,z,u,.12,u*.76,pick([0xffeaab,0xde8f4e,0xab7656]));
   else fine.tri([x-u,y,z],[x+u,y+.012,z+.02],[x+.04,y,z+.053],c);
 }

 // Terrain colour holds contact occlusion and light leaking out of the geodes.
 let occlusion=new Float32Array(vertices.length);
 for(let c of colliders){
   let range=c.r*1.3+2.25;
   const lo=Math.max(0,Math.floor((c.x+L-range)/dx)),hi=Math.min(n,Math.ceil((c.x+L+range)/dx));
   const slo=Math.max(0,Math.floor((c.z+L-range)/dx)),shi=Math.min(n,Math.ceil((c.z+L+range)/dx));
   for(let i=lo;i<=hi;i++)for(let j=slo;j<=shi;j++){
    const u=i*(n+1)+j,pt=vertices[u],d=Math.hypot(pt[0]-c.x,pt[2]-c.z),shade=smooth(range,c.r*.69,d);
    occlusion[u]=Math.max(occlusion[u],shade*.39);
   }
 }
 const indoor=(x,z)=>smooth(16,7,Math.abs(z))*smooth(11,5,Math.abs(x));
 function tinted(x,z,c,u){
  let base=tint(c,1-occlusion[u]);
  if(cave){
    const glow=Math.exp(-((Math.abs(x)-3.11)**2)*.62);
    base=mix(base,mix(0x473a5f,region?crystal:theme===7?0xc76536:theme===14?0x6f6bb0:0x528698,glow),indoor(x,z)*.98)
  }else if(temple)base=mix(base,0x8e7152,indoor(x,z)*.82);
  else if(port&&Math.abs(z)<r*.7)base=mix(base,0x91644c,smooth(5.1,3.8,Math.abs(x))*.8);
  return base;
 }
 for(let q=0;q<ground.p.length;q+=3){
   let x=ground.p[q],z=ground.p[q+2],u=Math.round((x+L)/dx)*(n+1)+Math.round((z+L)/dx);
   const cv=tinted(x,z,colors[u],u);
   for(let k=0;k<3;k++)ground.c[q+k]=cv[k];
 }
 const pavement=new Batch(7);
 if(port||temple){
  const reach=port?r*.643:13,step=port?.54:.89;
  for(let j=-Math.floor(reach/step);j<reach/step;j++){
    let z=j*step,x=-range(3.4,4.27)+(j%2)*.34;
    while(x<3.36){
     const w=range(step*1.16,step*2.2),v=z+step;
     let c=port?pick([0xd1a27f,0xc79973,0xdeac7c,0xd4a477,0xbf936e]):pick([0xae8d66,0xbb9768,0xb99667,0xad8d5b]);
     if(port)c=tint(c,1-smooth(2,4.76,Math.abs(x))*.22);
     let edge=range(.018,.049);
     const pt=(a,b)=>[a,height(a,b)+range(.023,.037),b];
     let a=pt(x+edge,z+.011),b=pt(x+w-.022,z+edge),d=pt(x+.012,v-edge),e=pt(x+w-edge,v-.023);
     if(random()>.054||Math.abs(x)<2.4){
      if(region)c=mix(c,frost?0x92aec8:ember?0x503749:delta?0x839651:0xba6637,.65);
      pavement.quad(a,d,e,b,tint(c,.95),tint(c,1.11),c,c);
      pavement.tri(a,d,pt(x+.078,z+.072),tint(c,1.23))
     }
     x+=w;
    }
  }
 }
 if(temple){
   const p=(a,r1,h=.078)=>[cos(a)*r1,height(cos(a)*r1,sin(a)*r1)+h,sin(a)*r1];
   for(let i=0;i<32;i++){
    const a=i*pi/16,b=a+pi/16;
    fine.quad(p(a,2.64),p(a,2.3),p(b,2.3),p(b,2.64),0x066264);
    lit.quad(p(a,2.55,.096),p(a,2.49,.096),p(b,2.49,.096),p(b,2.55,.096),gold);
    fine.tri(p(a,2.29),p(b,2.29),p(a+pi/32,1.49),gold)
   }
 }
 // Low resolution scenery remains visible from the open sea.
 const far=new Batch;
 const segs=36,loops=9;
 const loop=t=>Array.from({length:segs},(_,i)=>{
   const a=tau*i/segs,co=cos(a),si=sin(a),radius1=radius(co*r,si*r)*(t*1.06+.001);
   const x=co*radius1,z=si*radius1,yp=height(x,z),u=Math.round((x+L)/dx)*(n+1)+Math.round((z+L)/dx);
   return [[x,yp,z],colors[u]||lightStone]
 });
 let prev=loop(0);
 for(let j=1;j<=loops;j++){
   const next=loop(j/loops);
   for(let i=0;i<segs;i++){
     let k=(i+1)%segs;
     const a=prev[i],b=next[i],c=next[k],d=prev[k];
     far.quad(a[0],b[0],c[0],d[0],a[1],b[1],c[1],d[1]);
   }
   prev=next
 }
 // Keep the main skyline at a distance while hiding leaf litter and house trim.

 for(const c of colliders){
   fillGround(c.x,c.z,c.r*1.29+.88,c.r*1.29+.8,.65);
 }
 if(!port&&!haven){
   const x=start?1:0,z=start?-26:0;
   fillGround(x,z,1.48,1.06,.54);fillGround(x,z,.98,.69,.76)
 }
 const landscape=land.mesh(),main=ground.mesh(surfaceMaterial(groundTex,extent),false),detail=fine.mesh(),coarse=far.mesh(mat,false),lod=new T.LOD;
 const near=new T.Group,low=new T.Group;near.add(main,detail);
 if(pavement.p.length)near.add(pavement.mesh(mat,false));
 low.add(coarse);if(distantTrees.p.length)low.add(distantTrees.mesh(mat,false));
 lod.addLevel(near,0);lod.addLevel(low,Math.max(port?132:109,2.25*r),.08);
 group.add(landscape,lod);group.userData.detail=detail;
 if(lit.p.length)group.add(lit.mesh(glow,false));
 function walkHeight(x,z){
   const h=height(x,z);
   if(port&&Math.abs(Math.abs(x)-9)<1.56&&z>=r*.765-.26&&z<r+3)return Math.max(h,1.076);
   return h
 }
 return {group,height:walkHeight,colliders,tower,lamps,fort,animate(t){wind.value=t}};
}
