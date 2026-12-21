import * as T from 'three'
import {pirate} from './characters.js'
import {dist,clamp} from './world.js'
const V=T.Vector3, center={x:3300,z:-750}
export const depots=[[-115,100],[115,100],[-115,-100],[115,-100]].map(([x,z],i)=>({x:center.x+x,z:center.z+z,name:['Pulverlager','Funkmast','Kornspeicher','Rüstkammer'][i]}))
export const arena={x:3300,z:-810,name:'Marschall Veyr'}
const waveRadius=[5,7,9]
const members=240
export function maxLife(id){return id===members?1850:id%13===0?256:id%4===0?196:154}
// Distant ranks use one batched mesh. Only nearby soldiers need skeletons.
function distant(geoCount){
 const vertices=[],colors=[]
 function add(shape,x,y,z,c,rz=0){
  const g=shape.index?shape.toNonIndexed():shape
  g.rotateZ(rz);g.translate(x,y,z)
  const tint=new T.Color(c)
  for(const n of g.attributes.position.array)vertices.push(n)
  for(let i=0;i<g.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b)
  g.dispose();if(g!==shape)shape.dispose()
 }
 const tube=(a,b,h,...args)=>add(new T.CylinderGeometry(a,b,h,6),...args)
 for(const s of [-1,1]){
  tube(.11,.085,.74,.15*s,.42,0,0x272235,s*.08)
  tube(.12,.078,.69,.32*s,1.08,0,0x922532,s*.21)
  add(new T.BoxGeometry(.21,.17,.34),s*.17,.08,-.05,0x34202d)
 }
 tube(.32,.23,.69,0,1.06,0,0xbf2833)
 tube(.28,.28,.09,0,.91,0,0xffbb4a)
 tube(.18,.15,.37,0,1.59,0,0xbd6b40)
 tube(.34,.32,.068,0,1.76,0,0x201e32,.09)
 tube(.18,.22,.21,0,1.88,0,0x2d2332)
 tube(.32,.35,.024,0,1.784,0,0xffbb56,.09)
 tube(.018,.035,.86,.54,1.11,0,0xb6eded,-.28)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true}),geoCount)
 mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return mesh
}
export function garrison({scene,S,crew,foes,ground,free,defeat,attachShade,harm,toast,play,burst,reward,save,avoid}){
 const R=S.realm,units=[],pool=[],active=new Map(),tmp=new T.Object3D()
 let far,ring,wind=0,cool=4.8,stage=0
 const activeCount=()=>members-units.filter(u=>u.dead&&!u.commander).length
 const ready=()=>R.depots===15||R.losses>=50
 const hurt=id=>(R.damage[id]||0)+(R.peer[id]||0)
 function spawn(){
  if(units.length)return
  far=distant(280);scene.add(far)
  // 16 x 16 staggered patrol grid with a clear 4 x 4 command court.
  for(let row=0;row<16;row++)for(let col=0;col<16;col++){
   if(row>=4&&row<8&&col>=6&&col<10)continue
   const x=(col-7.5)*24+Math.sin(col*7+row*14)*5,z=(row-7.5)*24+Math.cos(col*9+row*8)*5
   add(free(center.x+x,center.z+z,2))
  }
  add(arena,true)
  const geo=new T.RingGeometry(.9,1,80);geo.rotateX(-Math.PI/2)
  ring=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xff562f,transparent:true,opacity:.73,side:T.DoubleSide,depthWrite:false}))
  ring.visible=false;scene.add(ring)
 }
 function add(home,commander=false){
  const id=units.length,maxhp=maxLife(id),hp=maxhp-hurt(id)
  units.push({x:home.x,z:home.z,home,realm:true,i:32,id,hp,maxhp,dead:hp<=0,commander,
   name:commander?'Marschall Veyr':id%13===0?'Rotrock · Offizier':id%4===0?'Schwarzstahl · Elite':'Wache der Roten Flotte',
   wait:.6+id%6*.21,yaw:Math.PI,stun:0,wind:0})
 }
 function outfit(f){
  let m
  if(f.commander){
   m=pirate({coat:2,hat:2,hair:1,beard:3,ornament:3,skin:2})
   m.scale.setScalar(1.48)
  }else{
   m=pool.pop()||pirate({variant:5+f.id%2})
   m.scale.setScalar(f.id%13===0?1.19:1.04)
  }
  if(!m.userData.guardShade){attachShade(m);m.userData.guardShade=true}
  m.visible=true;scene.add(m);f.model=m
  active.set(f.id,f);foes.push(f)
 }
 function release(f){
  const i=foes.indexOf(f)
  if(i>=0)foes.splice(i,1)
  active.delete(f.id);f.model.removeFromParent()
  if(!f.commander)pool.push(f.model)
  else f.model.userData.dispose()
  f.model=null;f.wind=0;f.stun=0
 }
 function death(f){
  if(f.dead)return
  f.dead=true
  if(f.model){
   const i=foes.indexOf(f);if(i>=0)foes.splice(i,1)
   f.death=0
  }
  R.fallen[f.id]=[+f.x.toFixed(2),+f.z.toFixed(2)]
  if(f.commander){
   R.captured=true;R.depots=15
   play('victory');burst(new V(f.x,ground(f)+1,f.z),90,'gold')
   reward(850,550,'Kronhafen ist frei · Veyr ist besiegt')
  }else{
   R.losses++
   if(f.id%4===0)S.fruit++
   S.gold+=9;S.xp+=14
   if(R.losses===50)toast('Die Legion bricht · Veyr stellt sich euch!',5)
  }
  save()
 }
 function strike(f,amount){
  R.damage[f.id]=(R.damage[f.id]||0)+Math.ceil(amount*(R.done.includes(2)?1.2:1))
  f.hp=f.maxhp-hurt(f.id)
 }
 function merge(packet){
  for(const [id,n] of packet){
   if((R.peer[id]||0)>=n)continue
   R.peer[id]=n
   const f=units[id]
   if(f&&!f.dead){
    f.hp=f.maxhp-hurt(id);f.stun=.16
    if(f.hp<=0)death(f)
   }else if(!f&&!R.fallen[id]&&hurt(id)>=maxLife(id)){
    R.fallen[id]=[arena.x,arena.z]
    if(id===members){R.captured=true;R.depots=15;reward(850,550,'Kronhafen befreit')}
    else{R.losses++;S.gold+=9;S.xp+=14}
   }
  }
 }
 function update(t,dt){
  if(!units.length)return
  const nearby=dist(S,center)<620
  far.visible=nearby;ring.visible=false
  const list=[],canFight=ready()&&!R.captured
  for(const f of active.values())if(f.dead){
   f.death+=dt
   if(f.death>1.55||!nearby)release(f)
   else f.model.userData.animate(t,dt,{defeat:clamp(f.death/1.53)})
  }
  if(!nearby){
   for(const f of active.values())release(f)
   return
  }
  let n=0
  function pose(x,z,a,fallen=false){
   tmp.position.set(x,ground({x,z})+(fallen?.28:0),z)
   tmp.rotation.set(fallen?Math.PI/2:0,a,fallen?.12:0,'YXZ')
   tmp.updateMatrix();far.setMatrixAt(n++,tmp.matrix)
  }
  for(const f of units){
   if(f.dead){
    const p=R.fallen[f.id]
    if(!f.model&&p&&Math.hypot(S.x-p[0],S.z-p[1])<95)pose(p[0],p[1],f.id,true)
    continue
   }
   if(R.captured||f.commander&&!canFight){if(f.model)release(f);continue}
   f.range=dist(f,S)
   if(f.range<45)list.push(f)
   else if(f.model)release(f)
   if(f.range<290&&!f.model)pose(f.x,f.z,-f.yaw)
  }
  list.sort((a,b)=>a.range-b.range)
  for(const [j,f] of list.entries()){
   if(j<14||f.commander){
    if(!f.model)outfit(f)
    f.engage=j<4||f.commander
    for(let k=0;k<j;k++){
     const a=list[k],d=dist(a,f)
     if(d>0&&d<1.3){f.x+=(f.x-a.x)*(.13/d);f.z+=(f.z-a.z)*(.13/d)}
    }
   }else if(f.model)release(f)
  }
  far.count=n;far.instanceMatrix.needsUpdate=true
  const boss=units[members]
  if(!canFight||!boss.model||boss.range>26){wind=0;cool=3.8;return}
  const phase=boss.hp>boss.maxhp*.66?0:boss.hp>boss.maxhp*.33?1:2
  if(stage!==phase){stage=phase;toast(phase===1?'Veyr zündet den Pulvergürtel!':'Letzte Phase · Veyrs Sturm!',3);play('thunder')}
  boss.name='Marschall Veyr · '+['Eiserne Faust','Pulvergürtel','Letzter Sturm'][phase]
  if(wind<=0){
   if((cool-=dt)<=0){wind=1.65;play('bell');toast('Roter Kreis! Mit Q ausweichen oder heraussprinten.',1.6)}
   return
  }
  const radius=waveRadius[phase]
  ring.visible=true;ring.position.set(boss.x,ground(boss)+.16,boss.z)
  ring.scale.setScalar(radius);ring.material.opacity=.65+.28*Math.sin(t*18)
  boss.stun=.12
  if((wind-=dt)<=0){
   cool=5.1-phase
   burst(ring.position,62,'fire');play('boom')
   if(boss.range<radius&&!avoid())harm((R.done.includes(7)?19:32)+phase*6)
  }
 }
 function dispose(){
  for(const f of active.values())release(f)
  for(const m of pool)m.userData.dispose()
  for(const m of [ring,far])if(m){m.removeFromParent();m.geometry.dispose();m.material.dispose();m.dispose?.()}
 }
 return {spawn,death,merge,strike,update,dispose,ready,units,active,activeCount}
}
