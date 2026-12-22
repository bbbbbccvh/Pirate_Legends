import * as T from 'three'
import {unzipSync} from 'three/addons/libs/fflate.module.js'

// Optional, user-supplied SMD rig. No artwork is fetched or uploaded.
const {PI,sin,cos,min,max,exp,abs}=Math
const clip=x=>min(1,max(0,x))
const parts=['Mario','Mario_Cap','Mario_Hair','MarioCapThrow','Mario_LEyelidClose','Mario_REyelidClose']
const colors=['Body','Hand','Face','Hair','HairFace','Eye','EyeBall','EyePupil','Cap']
const filesNeeded=new Set([...parts.map(k=>k+'.SMD'),...colors.map(k=>'Mario'+k+'_alb.png')])
function unzipSkin(bytes){
 const fail=()=>{throw Error('Die ZIP enthält kein passendes SMD-Modell mit Texturen.')}
 if(!(bytes instanceof Uint8Array)||bytes.length>48*1024*1024)fail()
 let n=0
 const names=new Set()
 const selected=unzipSync(bytes,{filter:entry=>{
  const name=entry.name.split('/').pop()
  if(!filesNeeded.has(name)||entry.name.includes('Hack Start')||names.has(name))return false
  names.add(name)
  n+=entry.originalSize
  if(n>16*1024*1024)fail()
  return true
 }})
 const files=new Map(Object.keys(selected).map(k=>[k.split('/').pop(),selected[k]]))
 if(files.size!==filesNeeded.size)fail()
 return files
}

function rigFrom(lines,container){
 const bones=[],start=lines.indexOf('time 0')+1
 const joints=lines.indexOf('end')-2
 if(joints<85||joints>130||start<1)throw Error('Skelett unvollständig.')
 for(let i=0;i<joints;i++){
  const row=lines[i+2].match(/"(.*?)"\s+(-?\d+)/)
  const [,x,y,z,rx,ry,rz]=lines[start+i].trim().split(/\s+/).map(Number)
  const b=new T.Bone()
  b.name=row[1];b.position.set(x,y,z);b.rotation.set(rx,ry,rz,'ZYX')
  const parent=+row[2]
  ;(parent<0?container:bones[parent]).add(b)
  bones.push(b)
 }
 container.updateMatrixWorld(true)
 return new T.Skeleton(bones)
}

// Triangles carry up to four weighted bone links per corner. Each source
// surface has a draw range, including the alpha-tested pupil layer.
function surface(lines,mats,skeleton){
 const start=lines.indexOf('triangles')+1
 if(start<=0||lines.length>70000)throw Error('Ungültige SMD-Geometrie.')
 const geo=new T.BufferGeometry(),pos=[],normal=[],uv=[],indices=[],weights=[],refs=[]
 let last,group
 for(let i=start;i<lines.length&&lines[i]!=='end';i+=4){
  const key=lines[i]
  if(key!==last){
   const mat=mats.get(key)
   if(!mat)throw Error('Fehlende Textur im Archiv.')
   group={start:pos.length/3,count:0,materialIndex:refs.length}
   refs.push(mat);geo.groups.push(group);last=key
  }
  group.count+=3
  for(let j=1;j<=3;j++){
   const v=lines[i+j].trim().split(/\s+/).map(Number)
   if(v.length<9||v.length>18||!v.every(Number.isFinite))throw Error('Unvollständige SMD-Daten.')
   pos.push(v[1],v[2],v[3]);normal.push(v[4],v[5],v[6]);uv.push(v[7],v[8])
   if(!skeleton)continue
   const links=v[9]||0
   for(let b=0;b<4;b++){
    const index=b<links?v[10+b*2]:!links&&!b?v[0]:0
    if(!skeleton.bones[index])throw Error('Ungültige Knochenbindung.')
    indices.push(index);weights.push(b<links?v[11+b*2]:!links&&!b?1:0)
   }
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(!skeleton)return new T.Mesh(geo,refs)
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const mesh=new T.SkinnedMesh(geo,refs)
 mesh.normalizeSkinWeights();mesh.bind(skeleton,new T.Matrix4())
 mesh.frustumCulled=false;mesh.castShadow=true
 return mesh
}

export async function loadSkin(bytes){
 const files=unzipSkin(bytes),mats=new Map(),decoder=new TextDecoder()
 const lines=name=>decoder.decode(files.get(name+'.SMD')).trim().split(/\r?\n/)
 const model=new T.Group(),hat=new T.Group(),root=new T.Group(),rig=new T.Group(),body=lines('Mario')
 const skeleton=rigFrom(body,rig)
 function dispose(){
  model.removeFromParent();hat.removeFromParent()
  skeleton.dispose()
  for(const g of [model,hat])g.traverse(o=>o.geometry?.dispose())
  for(const m of mats.values()){m.map.image.close?.();m.map.dispose();m.dispose()}
 }
 try{
  for(const name of colors){
   const key='Mario'+name+'_alb.png',buf=files.get(key)
   const header=new DataView(buf.buffer,buf.byteOffset,buf.byteLength)
   if(header.getUint32(0)!==0x89504e47||header.getUint32(16)>1024||header.getUint32(20)>1024)throw Error('Ungültige Textur.')
   const img=await createImageBitmap(new Blob([buf],{type:'image/png'}),{imageOrientation:'flipY',premultiplyAlpha:'none'})
   const map=new T.Texture(img)
   map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
   const pupil=name==='EyePupil'
   mats.set(key,new T.MeshStandardMaterial({map,roughness:.83,alphaTest:pupil?.25:0,
    polygonOffset:pupil,polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
  }
  const main=surface(body,mats,skeleton)
  const cap=surface(lines('Mario_Cap'),mats,skeleton),hair=surface(lines('Mario_Hair'),mats,skeleton)
  const lids=new T.Group()
  for(const side of ['L','R'])lids.add(surface(lines('Mario_'+side+'EyelidClose'),mats,skeleton))
  rig.add(main,cap,hair,lids)
  const flying=surface(lines('MarioCapThrow'),mats)
  flying.geometry.center()
  flying.rotation.set(-PI/2,PI,0,'YXZ')
  flying.scale.setScalar(1.55/104);flying.castShadow=true;hat.add(flying)
  const orient=new T.Group(),scale=2/153
  rig.rotation.x=-PI/2;rig.position.y=-58.5
  orient.rotation.y=PI;orient.scale.setScalar(scale)
  model.add(orient);orient.add(root);root.add(rig)
  const pose=motion(root,skeleton,lids,cap,hair)
  pose(0,0,{})
  return {model,hat,pose,dispose}
 }catch(e){dispose();throw e}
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
 let stride=0,blend=1,first=true,modeWas=''
 function turn(name,x=0,y=0,z=0){
  const j=joints.get(name)
  if(!j)return
  q.setFromEuler(e.set(x,y,z,'XYZ')).multiply(j.right).premultiply(j.left)
  j.bone.quaternion.slerp(q,blend)
 }
 return function pose(t,dt,{speed=0,vy=0,ground=true,mode='idle',phase=0,hasHat=true}={}){
  const u=clip(phase),walk=clip(speed/7),onFoot=ground&&['idle','run','throw'].includes(mode)
  const running=onFoot&&speed>.18,jump=mode==='jump'||(!ground&&['run','idle'].includes(mode))
  const dive=mode==='dive',roll=mode==='roll',pound=mode==='pound',swim=mode==='swim'
  const crouch=mode==='crouch',spin=mode==='spin',throwing=mode==='throw',flip=mode==='flip'
  const hurt=mode==='stun',wall=mode==='wall',glide=mode==='glide'
  const wave=sin(t*3.4),fall=clip(.43-vy*.085)
  stride=(stride+dt*(6.4+min(speed,12)*1.44))%(2*PI)
  const cycle=running?sin(stride)*walk:0
  blend=first?1:1-exp(-dt*(throwing||roll?31:21))
  cap.visible=hasHat;hair.visible=!hasHat
  lids.visible=hurt||t%3.87>3.74
  let lean=dive?1.34:swim?1.27:wall?-.21:hurt?-.42:0
  const drop=roll?-2:pound?-6:crouch?-17:swim?-12:running?(abs(cycle)*5-2)*walk:wave*.74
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
  const twist=throwing?1.28*sin(PI*(u-.2)):cycle*.29
  turn('Spine1',forward*.58,twist*.42,0)
  turn('Spine2',forward*.42,twist*.58,running?-.056*cycle:.018*wave)
  turn('Head',dive||swim?-.7:crouch?-.36:roll?.38:-forward*.75+.026*wave,-.64*twist+.04*sin(t*1.7),-.03*wave)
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
    const kick=swim?.48*s*sin(t*11):0
    thigh=.28+kick;knee=.31-kick*.5;foot=.2
    swing=glide?.08:swim?2.36+.6*sin(t*7):2.78
    lower=glide?.12:swim?.86+.46*cos(t*7):1.23;elbow=.2;hand=.05
   }
   if(spin||hurt){lower=.04;elbow=.13;swing=0;hand=.18}
   if(wall){thigh=-.89-.58*s;knee=1.2;foot=-.55;swing=1.55+s*.52;lower=1.25;elbow=.28;hand=.13}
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
