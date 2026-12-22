// The chart, sea shader and both crews sample the same moving weather field.
const {sin,cos,sqrt,max,min,abs}=Math
const smooth=(a,b,x)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
export function fronts(t=0){
 return [
  {x:645*cos(t*.008+.6),z:-155-530*sin(t*.009+.7),r:320},
  {x:1240+305*sin(t*.008),z:1050*sin(t*.004),r:570},
  {x:3300+1580*cos(t*.0029+.85),z:1640*sin(t*.0029+.85),r:490}
 ]
}
export function fogBanks(t=0){
 return [
  {x:-665+310*sin(t*.007),z:240+730*sin(t*.005),r:365},
  {x:3040+1280*sin(.0037*t),z:-1320+245*cos(t*.007),r:640}
 ]
}
let cachedTime,storms,banks,seaTime
function sampleTime(t){
 if(t===cachedTime&&storms)return
 cachedTime=t;storms=fronts(t);banks=fogBanks(t)
}
export function setOceanTime(t){seaTime=t;sampleTime(t)}
function intensity(field,x,z){
 let value=0
 for(const c of field){
  const u=x-c.x,v=z-c.z,d=u*u+v*v
  if(d<c.r*c.r)value=max(value,1-smooth(.3,1,sqrt(d)/c.r))
 }
 return value
}
export function weatherAt(x,z,t=0){
 sampleTime(t)
 const storm=intensity(storms,x,z),mist=(1-storm)*intensity(banks,x,z)
 const a=.605+.19*sin(t*.17+x*.005-z*.004)+.09*sin(t*.47+z*.007)
 return {storm,mist,windX:cos(a),windZ:sin(a)}
}
// Shelter harbours and landing zones without changing rain or lightning on land.
function exposure(x,z,isles){
 let d=sqrt((x-3300)**2+z*z)-1600
 if(d<5)return 0
 for(const a of isles){
  const u=x-a.x,v=z-a.z
  if(abs(u)>a.r+52||abs(v)>a.r+52)continue
  d=min(d,sqrt(u*u+v*v)-a.r)
 }
 return smooth(5,52,d)
}
export function waterForce(x,z,storm,isles){
 return storm>0?storm*exposure(x,z,isles):0
}
export function oceanHeight(x,z,clock,isles){
 const t=seaTime??clock
 sampleTime(t)
 const small=.115*sin(x*.49+z*.22+t*1.52)+.088*sin(z*.73-t*1.19)+.047*sin(x*.94+z*.41-t*1.97)
 const g=waterForce(x,z,intensity(storms,x,z),isles)
 if(!g)return small
 const u=x*.067+z*.047-t*.89
 return small+g*(2.45*sin(u)-.32*cos(2*u)+1.16*sin(x*.112-z*.022-t*1.16)+.56*sin(x*.041+z*.154-t*1.34))
}
// Same Fourier components as oceanHeight. Sampled at bow, stern and both rails.
export const waveGLSL=`
 uniform vec3 places[33];
 float squall(vec2 p){
  float g=0.;
  for(int i=0;i<3;i++){
   vec3 c=cells[i];
   g=max(g,1.-smoothstep(.3,1.,length(p-c.xy)/c.z));
  }
  return g;
 }
 float waveY(vec2 p,float t){
  float x=p.x,z=p.y;
  vec3 a=vec3(x*.49+z*.22+t*1.52,z*.73-t*1.19,x*.94+z*.41-t*1.97);
  float smallWaves=dot(sin(a),vec3(.115,.088,.047));
  float g=squall(p);
  if(g<=0.)return smallWaves;
  float d=length(p-vec2(3300.,0.))-1600.;
  for(int i=0;i<33;i++)d=min(d,length(p-places[i].xy)-places[i].z);
  g*=smoothstep(5.,52.,d);
  float u=x*.067+z*.047-t*.89;
  return smallWaves+g*(2.45*sin(u)-.32*cos(2.*u)+1.16*sin(x*.112-z*.022-t*1.16)+.56*sin(x*.041+z*.154-t*1.34));
 }
`
export function floatHull(obj,x,z,angle,scale,bank,clock,isles){
 const t=seaTime??clock
 sampleTime(t)
 const wind=intensity(storms,x,z)
 const u=t*1.14+x*.083+z*.095,w=t*1.57+z*.153-x*.071
 let y=.079*sin(u)+.05*cos(w),pitch=.018*sin(u+.5)+.01*cos(w*1.11),heel=.028*cos(u)+.014*sin(w)
 if(wind>.001){
  const s=sin(angle),c=cos(angle),l=4.4*scale,r=2.1*scale
  const h=(dx,dz)=>oceanHeight(x+dx,z+dz,t,isles)
  const fore=h(s*l,-c*l),aft=h(-s*l,c*l),right=h(c*r,s*r),left=h(-c*r,-s*r)
  const mix=smooth(0,.27,wind)
  y+=mix*(.20*(fore+aft)+.15*(right+left)+.30*h(0,0)-y)
  pitch+=mix*(Math.atan((fore-aft)/(2*l))*.94-pitch)
  heel+=mix*(Math.atan((right-left)/(2*r))*.93-heel)
 }
 obj.position.set(x,y,z)
 obj.rotation.set(pitch,-angle,heel+bank,'YXZ')
}
