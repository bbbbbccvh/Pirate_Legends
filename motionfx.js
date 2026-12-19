import * as T from 'three'
import {smooth,tide} from './world.js'

const {PI,sin,cos,min,max}=Math

// Each cross-section has four colours, from a transparent inner edge to
// a bright crest and a soft outer edge. All ribbons share one draw call.
export function motionEffects(scene){
 const geo=new T.BufferGeometry(),capacity=512*4
 const pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const tint=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const index=new T.BufferAttribute(new Uint16Array(capacity/4*18),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('color',tint);geo.setIndex(index)
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Klingenschweif und Wellenschaum'
 mesh.frustumCulled=mesh.visible=false
 scene.add(mesh)
 let vertices=0,indices=0,clock=0
 function row(join){
  if(join){
   const faces=index.array
   for(let v=vertices-4;v<vertices-1;v++){
    faces[indices++]=v;faces[indices++]=v+4;faces[indices++]=v+1
    faces[indices++]=v+1;faces[indices++]=v+4;faces[indices++]=v+5
   }
  }
  vertices+=4
 }

 // The sharp edge follows the actual tip. Interpolate successive poses
 // between slow frames without extending the arc past the current blade.
 const blade=Array.from({length:36},()=>({base:new T.Vector3(),tip:new T.Vector3(),time:0}))
 const inner=new T.Vector3(),outer=new T.Vector3()
 let cuts=0,bladeHead=0,lastSwing=0,sword
 function sample(i){return blade[(bladeHead-i+blade.length)%blade.length]}
 function curve(out,a,b,c,d,k){
  const u=1-k
  out.copy(b).multiplyScalar((1+2*k)*u*u+.5*u*k*k)
  out.addScaledVector(c,(1+2*u)*k*k+.5*k*u*u)
  out.addScaledVector(a,-.5*k*u*u)
  out.addScaledVector(d,-.5*u*k*k)
 }
 function slash(attack,combo){
  if(attack<.19||attack>.92||!sword?.visible||sword.scale.x<.75){cuts=0;return}
  if(attack<lastSwing)cuts=0
  lastSwing=attack
  sword.updateWorldMatrix(true,false)
  bladeHead=(bladeHead+1)%blade.length
  const point=blade[bladeHead]
  point.time=clock
  point.base.set(0,.01,-.30).applyMatrix4(sword.matrixWorld)
  point.tip.set(0,.162,-.924).applyMatrix4(sword.matrixWorld)
  if(cuts&&point.tip.distanceToSquared(sample(1).tip)>4)cuts=0
  cuts=min(cuts+1,blade.length)
  const strong=combo%3===2
  const duration=strong?.145:.11
  const intensity=smooth(.19,.34,attack)*(1-smooth(.59,.82,attack))
  if(!intensity)return
  for(let i=0;i<cuts-1;i++){
   const a=sample(max(i-1,0)),b=sample(i),c=sample(i+1),d=sample(min(i+2,cuts-1))
   const span=b.time-c.time,n=span>.016?3:1
   for(let j=i?1:0;j<=n;j++){
    const u=j/n,age=min(1,(clock-b.time+u*span)/duration)
    curve(inner,a.base,b.base,c.base,d.base,u)
    curve(outer,a.tip,b.tip,c.tip,d.tip,u)
    const alpha=(1-age)**1.35*intensity
    inner.sub(outer).multiplyScalar(1-age*age)
    pos.setXYZ(vertices,outer.x+inner.x,outer.y+inner.y,outer.z+inner.z)
    pos.setXYZ(vertices+1,outer.x+.30*inner.x,outer.y+.30*inner.y,outer.z+.30*inner.z)
    pos.setXYZ(vertices+2,outer.x+.042*inner.x,outer.y+.042*inner.y,outer.z+.042*inner.z)
    pos.setXYZ(vertices+3,outer.x,outer.y,outer.z)
    tint.setXYZW(vertices,.24,.63,.94,0)
    tint.setXYZW(vertices+1,.65,.92,1,.29*alpha)
    tint.setXYZW(vertices+2,1,.92,strong?.44:.78,.83*alpha)
    tint.setXYZW(vertices+3,1,.85,.56,0)
    row(i+j>0)
    if(age>=1)return
   }
  }
 }

 const wake=Array.from({length:40},()=>({x:0,z:0,dx:0,dz:0,time:0,power:0}))
 const rings=Array.from({length:6},()=>({x:0,z:0,time:-10,life:1,radius:0,power:0}))
 let head=0,count=0,pulse=0,stroke=-1,nextIdle=0
 function ring(x,z,radius,life,power){
  const r=rings[pulse++%rings.length]
  r.x=x;r.z=z;r.time=clock;r.radius=radius;r.life=life;r.power=power
 }
 function foam(x,z,nx,nz,width,alpha,join){
  const dx=nx*width,dz=nz*width
  for(let k=0;k<4;k++){
   const v=k===0?-1:k===1?-.22:k===2?.35:1
   const xx=x+dx*v,zz=z+dz*v
   pos.setXYZ(vertices+k,xx,tide(xx,zz,clock)+.018,zz)
  }
  tint.setXYZW(vertices,.25,.84,.83,0)
  tint.setXYZW(vertices+1,.50,.96,.93,alpha*.42)
  tint.setXYZW(vertices+2,.88,1,.99,alpha)
  tint.setXYZW(vertices+3,.62,.97,1,0)
  row(join)
 }
 const right=new T.Vector3()
 function water(hero,swimming,walk,phase,entry){
  const {x,z}=hero.position
  if(swimming){
   right.set(1,0,0).applyQuaternion(hero.quaternion)
   const beat=Math.floor(phase/PI)
   if(entry){
    ring(x,z,1.52,1.04,.94);ring(x,z,.99,.73,.68)
    nextIdle=clock+.68
   }else if(walk>.45){
    // Alternate right and left hand entry, half a cycle apart.
    const side=beat%2?-1:1
    if(beat!==stroke)ring(x+.37*side*right.x+.94*right.z,z+.37*side*right.z-.94*right.x,.49,.59,.65)
    nextIdle=clock+.55
   }else if(clock>=nextIdle){
    ring(x,z,.91,1.34,.42);nextIdle=clock+1.04
   }
   stroke=beat
   if(walk>.16&&(!count||clock-wake[head].time>=.021)){
    head=(head+1)%wake.length;count=min(wake.length,count+1)
    const w=wake[head]
    // Keep the preceding samples anchored, so a turn bends the wake.
    w.x=x;w.z=z;w.dx=right.x;w.dz=right.z
    w.time=clock;w.power=smooth(.16,.88,walk)
   }
  }else stroke=-1
  for(let s=-1;s<=1;s+=2){
   for(let i=0;i<count;i++){
    const w=wake[(head-i+wake.length)%wake.length],age=(clock-w.time)/.67
    if(age>=1){count=i;break}
    const noise=sin(w.time*29+s)+.46*sin(w.time*51)
    const offset=s*(.25+.71*age+.025*noise)
    const alpha=w.power*(1-age)*(.49+.17*noise)*smooth(0,.09,age)
    foam(w.x+w.dx*offset,w.z+w.dz*offset,w.dx*s,w.dz*s,.096+.074*age+.028*noise,alpha,i!==0)
   }
  }
  for(let i=0;i<rings.length;i++){
   const r=rings[i],u=(clock-r.time)/r.life
   if(u<0||u>=1)continue
   const radius=r.radius*(.22+.78*u*(2-u)),strength=r.power*(1-u)**1.24
   for(let j=0;j<=48;j++){
    const a=PI*j/24,xn=cos(a),zn=sin(a)
    const noise=sin(5*a+i+u*3)+.58*sin(a*12+i*4-u*6)
    const d=radius*(1+noise*.032)
    foam(r.x+xn*d,r.z+zn*d,xn,zn,(.065+.032*noise)*r.radius+.013,strength*smooth(-.86,.31,noise),j>0)
   }
  }
 }

 let actor
 const last=new T.Vector3()
 function update(t,dt,hero,{swimming,walk,phase=0,attack,combo,swimStart,rolling}){
  if(actor!==hero||t<clock||t-clock>.24||last.distanceToSquared(hero.position)>4){
   actor=hero;sword=hero.getObjectByName('Aurum')
   cuts=count=0;stroke=-1;nextIdle=t
   for(let i=0;i<rings.length;i++)rings[i].time=t-10
  }
  clock=t;last.copy(hero.position)
  indices=vertices=0
  slash(swimming||rolling?0:attack,combo)
  water(hero,swimming,walk,phase,swimStart)
  mesh.visible=indices>0
  if(!mesh.visible)return
  geo.setDrawRange(0,indices)
  pos.needsUpdate=tint.needsUpdate=index.needsUpdate=true
 }
 function dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}
 return {update,dispose}
}
