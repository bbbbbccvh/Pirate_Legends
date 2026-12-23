import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'

import costume from './costume.bin'
// Game-ready rig compiled from the supplied model. © Nintendo.
// Model extraction by Random Talking Bush & SciresM.
const {PI,sin,cos,min,max,exp,abs}=Math
const clip=x=>min(1,max(0,x))
export async function loadSkin(){
 const bytes=unzlibSync(costume),size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true)
 const [joints,parts,images]=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)))
 const offset=bytes.byteOffset+4+Math.ceil(size/4)*4
 const array=(type,[start,length])=>new type(bytes.buffer,offset+start,length/type.BYTES_PER_ELEMENT)
 const mats=new Map()
 function rigFrom(container){
  const bones=[]
  for(const [name,parent,x,y,z,rx,ry,rz] of joints){
   const b=new T.Bone()
   b.name=name;b.position.set(x,y,z);b.rotation.set(rx,ry,rz,'ZYX')
   ;(parent<0?container:bones[parent]).add(b);bones.push(b)
  }
  container.updateMatrixWorld(true)
  return new T.Skeleton(bones)
 }
 function surface(name,skin){
  const [groups,index,pos,nor,uv,bones,weights]=parts[name],geo=new T.BufferGeometry(),refs=[]
  const attr=(name,type,chunk,n,norm=false)=>geo.setAttribute(name,new T.BufferAttribute(array(type,chunk),n,norm))
  geo.setIndex(new T.BufferAttribute(array(Uint16Array,index),1))
  attr('position',Float32Array,pos,3);attr('normal',Int16Array,nor,3,true);attr('uv',Float32Array,uv,2)
  for(const [key,start,count] of groups){geo.addGroup(start,count,refs.length);refs.push(mats.get(key))}
  if(!skin)return new T.Mesh(geo,refs)
  attr('skinIndex',Uint8Array,bones,4);attr('skinWeight',Uint16Array,weights,4,true)
  const mesh=new T.SkinnedMesh(geo,refs)
  mesh.bind(skin,new T.Matrix4());mesh.frustumCulled=false;mesh.castShadow=true
  return mesh
 }
 const model=new T.Group(),hat=new T.Group(),root=new T.Group(),rig=new T.Group()
 const skeleton=rigFrom(rig)
 function dispose(){
  model.removeFromParent();hat.removeFromParent()
  skeleton.dispose()
  for(const g of [model,hat])g.traverse(o=>o.geometry?.dispose())
  for(const m of mats.values()){m.map.image.close?.();m.map.dispose();m.dispose()}
 }
 try{
  for(const [key,chunk] of Object.entries(images)){
   const buf=array(Uint8Array,chunk)
   const img=await createImageBitmap(new Blob([buf],{type:'image/png'}),{imageOrientation:'flipY',premultiplyAlpha:'none'})
   const map=new T.Texture(img)
   map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
   const pupil=key==='MarioEyePupil_alb.png'
   mats.set(key,new T.MeshStandardMaterial({map,roughness:.83,alphaTest:pupil?.25:0,
    polygonOffset:pupil,polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
  }
  const main=surface('Mario',skeleton)
  const cap=surface('Mario_Cap',skeleton),hair=surface('Mario_Hair',skeleton)
  const lids=new T.Group()
  for(const side of ['L','R'])lids.add(surface('Mario_'+side+'EyelidClose',skeleton))
  rig.add(main,cap,hair,lids)
  const flying=surface('MarioCapThrow')
  flying.geometry.center()
  flying.rotation.set(-PI/2,PI,0,'YXZ')
  flying.scale.setScalar(1.55/104);flying.castShadow=true;hat.add(flying)
  const orient=new T.Group(),scale=2/153
  rig.rotation.x=-PI/2;rig.position.y=-58.5
  orient.rotation.y=PI;orient.scale.setScalar(scale)
  model.add(orient);orient.add(root);root.add(rig)
  const animate=motion(root,skeleton,lids,cap,hair)
  const pose=groundedPose(model,orient,animate,[main,cap,hair])
  pose(0,0,{})
  return {model,hat,pose,dispose}
 }catch(e){dispose();throw e}
}

// Sample the silhouette of each body region once. While rolling the cap or a
// glove can be the lowest point, so anchoring only the boots clips the head.
function groundedPose(model,orient,animate,meshes){
 const pt=new T.Vector3(),directions=Array.from({length:24},(_,i)=>[cos(i*PI/12),sin(i*PI/12)])
 const samples=meshes.map(mesh=>{
  const {position,skinIndex}=mesh.geometry.attributes
  const regions=new Map()
  for(let i=0;i<position.count;i++){
   const name=mesh.skeleton.bones[skinIndex.getX(i)].name
   const region=name.match(/^(?:Toe|Foot|Leg)(L|R)/)?.[1]||(/Hand|Finger|Thumb/.test(name)?'glove':'body')
   if(!regions.has(region))regions.set(region,directions.map(()=>({d:-Infinity,i:0})))
   const r=regions.get(region),y=position.getY(i),z=position.getZ(i)
   for(let j=0;j<directions.length;j++){
    const d=y*directions[j][0]+z*directions[j][1]
    if(d>r[j].d){r[j].d=d;r[j].i=i}
   }
  }
  return {mesh,indices:[...new Set([...regions.values()].flat().map(x=>x.i))]}
 })
 return (t,dt,state)=>{
  animate(t,dt,state)
  if(state.ground===false){orient.position.y*=exp(-dt*20);return}
  const before=orient.position.y
  orient.position.y=0
  model.updateMatrixWorld(true)
  let low=Infinity
  for(const {mesh,indices} of samples)if(mesh.visible){
   for(const i of indices){
    mesh.getVertexPosition(i,pt).applyMatrix4(mesh.matrixWorld)
    low=min(low,pt.y)
   }
  }
  const floor=model.matrixWorld.elements[13]-low+.009
  // Keep the short airborne phase of a running stride.
  const target=floor+(state.mode==='run'?min(.075,max(0,-floor)*.52):0)
  orient.position.y=state.mode==='roll'?floor+.01:max(floor,target+(before-target)*exp(-dt*28))
 }
}

// Conjugate rotations through each joint's own reference axes. This keeps
// mirrored arms, the thigh twist and the unusual foot axes in a common frame.
function motion(root,skeleton,lids,cap,hair){
 const joints=new Map(),q=new T.Quaternion(),e=new T.Euler()
 const upright=new T.Quaternion().setFromEuler(e.set(-PI/2,0,0))
 for(const [i,bone] of skeleton.bones.entries()){
  const basis=new T.Quaternion().setFromRotationMatrix(skeleton.boneInverses[i]).invert().premultiply(upright)
  joints.set(bone.name,{bone,right:basis,left:bone.quaternion.clone().multiply(basis.clone().invert())})
 }
 let stride=0,blend=1,first=true,modeWas='',stroke=0,climbStep=0
 function turn(name,x=0,y=0,z=0){
  const j=joints.get(name)
  if(!j)return
  q.setFromEuler(e.set(x,y,z,'XYZ')).multiply(j.right).premultiply(j.left)
  j.bone.quaternion.slerp(q,blend)
 }
 return function pose(t,dt,{speed=0,vy=0,ground=true,mode='idle',phase=0,hasHat=true,climbDelta=0}={}){
  const u=clip(phase),walk=clip(speed/7),onFoot=ground&&['idle','run','throw'].includes(mode)
  const running=onFoot&&speed>.18,jump=mode==='jump'||(!ground&&['run','idle'].includes(mode))
  const dive=mode==='dive',roll=mode==='roll',pound=mode==='pound',swim=mode==='swim'
  const crouch=mode==='crouch',spin=mode==='spin',throwing=mode==='throw',flip=mode==='flip'
  const hurt=mode==='stun',wall=mode==='wall',glide=mode==='glide',climb=mode==='climb'
  const wave=sin(t*3.4),fall=clip(.43-vy*.085)
  if(running)stride=(stride+dt*(4.4+min(speed,13.5)*1.32))%(2*PI)
  if(swim)stroke=(stroke+dt*(3.25+min(speed,9)*.58))%(2*PI)
  if(climb)climbStep+=climbDelta*2.85
  const paddle=clip(speed/4.5)
  const cycle=running?sin(stride)*walk:0
  blend=first?1:1-exp(-dt*(throwing||roll?31:21))
  cap.visible=hasHat;hair.visible=!hasHat
  lids.visible=hurt||t%3.87>3.74
  let lean=dive?1.34:swim?.34+.81*paddle:wall||climb?-.21:hurt?-.42:0
  const drop=roll?-2:pound?-6:crouch?-17:swim?-14+5*paddle+2*cos(stroke*2):running?(abs(cycle)*5-2)*walk:wave*.74
  let turnAngle=0
  if(roll||flip)lean=2*PI*u
  if(spin)turnAngle=2*PI*u
  if(modeWas!==mode&&(modeWas==='roll'||modeWas==='spin'||modeWas==='flip')){
   // Follow the shorter arc on an interrupted somersault.
   const r=root.rotation
   r.x=Math.atan2(sin(r.x),cos(r.x));r.y=Math.atan2(sin(r.y),cos(r.y))
  }
  if(first||roll||flip||spin){
   root.rotation.set(lean,turnAngle,0,'YXZ')
  }else root.rotation.x+=(lean-root.rotation.x)*blend
  if(!spin)root.rotation.y*=1-blend
  root.position.y+=(58.5+drop-root.position.y)*blend
  const forward=crouch?.65:roll||pound?.52:dive||swim?-.12:jump?.08:running?.28*walk:.045
  const twist=throwing?1.16*sin(PI*(u-.2))*(1-u*u):swim?.22*sin(stroke)*paddle:climb?.17*cos(climbStep):cycle*.29
  turn('Spine1',forward*.58,twist*.42,0)
  turn('Spine2',forward*.42,twist*.58,running?-.056*cycle:.018*wave)
  turn('Head',dive?-.7:swim?-.25-.55*paddle:crouch?-.36:roll?.38:-forward*.75+.026*wave,-.64*twist+.04*sin(t*1.7),-.03*wave)
  turn('Hip',0,-cycle*.22)
  for(const s of [-1,1]){
   const side=s===1?'L':'R',c=s*cycle
   let thigh=-.08-c*.89,knee=.13+(running?walk*(.47-.43*s*cos(stride)):0),foot=-thigh-knee
   let swing=-c*1.14+.02,lower=1.19+.03*wave,elbow=.39+.56*walk,hand=.56
   if(jump){
    thigh=s>0?-.29+fall*.41:-1.17+.91*fall
    knee=s>0?.96:1.04-fall*.55;foot=-.24
    swing=s>0?-1.07+fall*1.18:2.55-fall*2.15
    lower=s>0?.85-fall*.72:1.28-fall*.96;elbow=.45;hand=.81
   }
   if(crouch||pound||roll||flip){
    thigh=crouch?-1:roll||flip?-1.68:-1.41
    knee=crouch?1.91:roll||flip?2.19:.76
    foot=-thigh-knee
    swing=pound?1.75:roll||flip?.65:-.72;lower=pound?.68:.88;elbow=.51;hand=.88
   }
   if(dive||swim||glide){
    const kick=swim?.46*s*sin(2*stroke):0
    thigh=.28+kick;knee=.31-kick*.5;foot=.2
    swing=glide?.08:swim?.66+1.05*paddle+(.38+.81*paddle)*s*sin(stroke):2.78
    lower=glide?.12:swim?.74+.47*s*cos(stroke):1.23;elbow=.2;hand=.05
   }
   if(spin||hurt){lower=.04;elbow=.13;swing=0;hand=.18}
   if(wall){thigh=-.89-.58*s;knee=1.2;foot=-.55;swing=1.55+s*.52;lower=1.25;elbow=.28;hand=.13}
   if(climb){
    const reach=s*sin(climbStep)
    thigh=-1.24+.44*reach;knee=1.05-.3*reach;foot=-thigh-knee
    swing=1.57+.56*reach;lower=1.44;elbow=.62;hand=.76
   }
   if(throwing){
    if(s<0){swing=2.7-2.85*u;lower=1.36-u;elbow=.44;hand=clip(.85-u*3)}
    else{swing=-.59;lower=.55;elbow=.45}
   }
   turn('Leg'+side+'1',thigh,0,.088*s)
   turn('Leg'+side+'2',knee)
   turn('Foot'+side,foot,s*.145,-s*.088)
   turn('Arm'+side+'1',-swing,0,-s*lower)
   turn('Arm'+side+'2',0,-s*elbow)
   turn('Hand'+side,0,s*.14,-s*.08)
   for(const finger of ['Index','Middle','Third','Little']){
    turn(finger+'Finger1'+side,0,0,-s*.92*hand)
    turn(finger+'Finger2'+side,0,0,-s*1.14*hand)
    turn(finger+'Finger3'+side,0,0,-s*.91*hand)
   }
   turn('Thumb1'+side,0,-s*.48*hand,-.24*s*hand)
   turn('Mustache'+side+'01',0,0,.034*s*sin(t*9))
  }
  first=false;modeWas=mode
 }
}
