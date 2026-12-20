import * as T from 'three'
import {clamp,smooth,tide} from './world.js'

// Hull curls, stern wash, breaking crests and airborne droplets are drawn
// in one transparent batch per ship. World-space samples stay behind in turns.
export function shipWake(scene){
 const {sin,cos,hypot,min,max,exp,abs}=Math
 const capacity=2048,history=56
 const geo=new T.BufferGeometry()
 const points=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const faces=new T.BufferAttribute(new Uint16Array(capacity*5),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',points);geo.setAttribute('color',colors);geo.setIndex(faces)
 const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,vertexColors:true,depthWrite:false})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Bugwelle und Kielwasser'
 mesh.frustumCulled=mesh.visible=false
 scene.add(mesh)
 const path=Array.from({length:history},()=>({x:0,z:0,nx:1,nz:0,time:0,power:0,run:0}))
 let head=0,count=0,time=0,run=0,speed=0,dir=1,prevX,prevZ,vertices=0,indices=0,light=1
 function reset(){
  count=head=speed=run=0;prevX=prevZ=undefined;mesh.visible=false
 }
 function face(a,b,c){
  const dst=faces.array
  dst[indices++]=a;dst[indices++]=b;dst[indices++]=c
 }
 function point(x,y,z,alpha,shade){
  points.setXYZ(vertices,x,y,z)
  colors.setXYZW(vertices,light*(.15+.77*shade),light*(.69+.31*shade),(.17+.83*light)*(.85+.15*shade),alpha)
  vertices++
 }
 function ribbon(x,z,nx,nz,r,alpha,crest,join){
  if(join)for(let i=vertices-4;i<vertices-1;i++){
   face(i,i+4,i+1);face(i+1,i+4,i+5)
  }
  for(let i=0;i<4;i++){
   const offset=(i===0?-1:i===1?-.22:i===2?.37:1)*r
   const u=x+nx*offset,v=z+nz*offset
   const h=i===1?.44:i===2?1:0
   point(u,tide(u,v,time)+.027+h*crest,v,h*alpha,h)
  }
 }
 function update(t,dt,object3d,scale=1,visible=true){
  if(!visible||!object3d){reset();return}
  const {x,z}=object3d.position
  const dx=x-prevX,dz=z-prevZ,distance=hypot(dx,dz)
  if(prevX===undefined||dt<=0||dt>.35||distance>max(3,dt*62)||t<time){
   reset();prevX=x;prevZ=z;time=t;return
  }
  prevX=x;prevZ=z;time=t
  const yaw=object3d.rotation.y,rx=cos(yaw),rz=-sin(yaw)
  const forward=(rz*dx-rx*dz)/dt
  speed+=(forward-speed)*(1-exp(-dt*9))
  if(speed*dir<-.6){dir=-dir;count=0}
  const power=smooth(.3,13,abs(speed))**.61
  while(count&&t-path[(head+history-count+1)%history].time>2.65)count--
  if(!count&&power<.01){mesh.visible=false;return}
  const fx=rz*dir,fz=-rx*dir
  const stern=dir>0?5.4:5.7
  const sx=x-fx*stern*scale,sz=z-fz*stern*scale
  run+=distance
  if(power>.01&&(!count||run-path[head].run>.52||t-path[head].time>.12)){
   head=(head+1)%history
   const sample=path[head]
   sample.x=sx;sample.z=sz;sample.nx=rx;sample.nz=rz
   sample.time=t;sample.power=power;sample.run=run
   count=min(history,count+1)
  }
  vertices=indices=0
  light=clamp(.19+(scene.fog?.color.g??.83)*1.02,.24,1)
  for(let side=-1;side<=1;side+=2){
   const nx=side*rx,nz=side*rz
   // A narrow curl at the cutwater rolls outwards past the gunports.
   for(let j=0;j<=24;j++){
    const u=j/24,v=6.4-(6.4+stern)*u
    const outward=.56+1.68*(1-(1-u)**6)+u*(.24+.88*power)
    const width=(.16+.38*power)*(.9+.16*sin(23*u-6*t+side))
    const p=(outward+.07*sin(33*u-5*t+side))*scale
    const foam=power*smooth(0,.1,u)*(.78+.14*sin(16*u-t*4))
    ribbon(x+fx*v*scale+nx*p,z+fz*v*scale+nz*p,nx,nz,width*scale,foam,.25*power*(1-u)**2,j)
   }
   // Offset three independent crests from the historical stern positions.
   for(let band=0;band<3;band++)for(let j=0;j<=count;j++){
    const a=path[(head+history-j+1)%history]
    const age=j?t-a.time:0,k=j?a.power:power
    const trail=j?run-a.run:0
    const phase=(j?a.run:run)*1.6+side*7+band*3+t*2.35
    const decay=(1-smooth(.25,2.65,age))*(1-smooth(history*.65,history,j))
    const f=clamp(age*.82+trail*.033)
    const offset=band===0?2.48+.88*k+trail*.17+age*.63:band===1?2.3+trail*.115:1.55-f*.7
    const width=band===0?.45+.62*f:band===1?.18+.27*f:1.05+f*.79
    const noise=sin(phase)+.47*sin(phase*2.31)
    const p=(offset+noise*(.05+f*.24))*side*scale
    const u=j?a.nx:rx,v=j?a.nz:rz
    const lace=clamp(.75+noise*(.2+.49*f))
    const intensity=(band===0?.87:band===1?.63:.34)*k*decay*lace
    ribbon((j?a.x:sx)+u*p,(j?a.z:sz)+v*p,u*side,v*side,width*(1-.38*f)*scale,intensity,.07*k*decay,j)
   }
   // Tiny double-sided spray flecks, in staggered ballistic arcs at the bow.
   if(power>.05)for(let i=0;i<24;i++){
    const seed=i*7.31+side*.8
    const u=(t*(1.55+.25*sin(seed))+i*.618+side+2)%1,h=4*u*(1-u)
    const along=(4.68-4.9*u+sin(seed*2))*scale
    const off=(1.68+u*(1.17+power*.78)+.24*cos(seed))*scale
    const xx=x+fx*along+nx*off,zz=z+fz*along+nz*off
    const y=tide(xx,zz,t)+.1+h*power*(.5+.32*cos(seed*1.9))
    const r=(.02+.055*h)*power*scale,alpha=h*power*.94
    face(vertices,vertices+1,vertices+2)
    point(xx-fx*r,y-r,zz-fz*r,alpha,.6)
    point(xx+fx*r,y,zz+fz*r,alpha,1)
    point(xx+nx*r*1.7,y+2*r,zz+nz*r*1.7,alpha,1)
   }
  }
  points.needsUpdate=colors.needsUpdate=faces.needsUpdate=true
  geo.setDrawRange(0,indices)
  mesh.visible=true
 }
 return {update,reset}
}
