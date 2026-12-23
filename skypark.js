import {IslandBatch} from './islands.js'

const {sin,cos,hypot,max,ceil,PI}=Math
const inside=(p,o,r=0)=>(p.x-o.x)**2+(p.z-o.z)**2<(o.r+r)**2

// Only the route markers belong to a pack. Terrain, weather, lighting and
// collision volumes all come from the same world as the solo campaign.
export function createSkyPark(scene,mode,world){
 const ground=p=>world.terrain(p),near=p=>world.colliders(p)
 const surface=p=>world.surface(p)
 const coins=[],stars=[],targets=[],climbs=[],platforms=[]
 function safe(x,z,room=1.05){
  function free(x,z){
   const p={x,z},y=ground(p)
   if(y<.22||near(p).some(o=>inside(p,o,room)))return
   return {x,y,z}
  }
  const exact=free(x,z)
  if(exact)return exact
  for(let r=1.5;r<=180;r+=r<22?1.5:5){
   const n=Math.min(64,ceil(r*3.5))
   for(let j=0;j<n;j++){
    const a=2*PI*j/n,p=free(x+r*sin(a),z-r*cos(a))
    if(p)return p
   }
  }
  return free(3300,1368)
 }
 function terrain(p){
  let y=ground(p)
  // Use the same cylindrical footprints as the main game, with landable
  // tops. A player at street level cannot be pulled up onto a roof.
  if(p.y!=null)for(const o of near(p)){
   const top=o.base+o.h
   if(top>y&&p.y>=top-.09&&inside(p,o,.18))y=top
  }
  return y
 }
 function resolve(p,prev,body){
  world.hulls?.(p)
  let normal=null
  for(let pass=0;pass<2;pass++){
   let touched=false
   for(const o of near(p)){
    if(prev>=o.base+o.h-.09||prev+body<o.base-.4||!inside(p,o,.37))continue
    const dx=p.x-o.x,dz=p.z-o.z,len=hypot(dx,dz)
    const nx=len?dx/len:0,nz=len?dz/len:1
    p.x=o.x+nx*(o.r+.371);p.z=o.z+nz*(o.r+.371)
    normal={nx,nz};touched=true
   }
   if(!touched)break
  }
  return normal
 }
 const blocked=p=>p.y<ground(p)+.21||near(p).some(o=>p.y<o.base+o.h+.23&&p.y>o.base-.5&&inside(p,o,.38))
 const local=(x,z,r)=>safe(3300+x,1350+z,r)
 const raised=(x,z,h)=>{const p=local(x,z);p.y+=h;return p}
 const race=mode===1,start=local(0,18,3),goal=race?local(0,-153,2.4):local(-19,-11,2.4)
 // A sprint along the northern road or a clockwise loop of the market.
 // Leave the opening stretch clear for practising the throw and dive.
 const route=race?[[0,18],[0,-25],[0,-70],[0,-116],[0,-153]]:
  [[0,18],[0,-18],[9,-19],[19,-11],[21,2],[14,15],[3,21],[-11,18],[-20,8],[-19,-11]]
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[u,v]=route[i]
  const n=ceil(hypot(u-x,v-z)/(race?4.1:3.3))
  for(let j=1;j<=n;j++){
   if(i===route.length-1&&j===n)continue
   const f=j/n,h=i%3===0?1+1.86*sin(PI*f):1
   coins.push(raised(x+(u-x)*f,z+(v-z)*f,h))
  }
 }
 const gems=race?[[0,-12,1.4],[0,-40,2.8],[0,-70,1.5],[0,-102,3],[0,-136,1.4]]:
  [[0,-10,1.45],[15,-14,3.05],[19,10,1.45],[7,19,3.85],[-20,5,1.5]]
 for(const [x,z,h] of gems)stars.push(raised(x,z,h))
 for(const [x,z] of [[4,-5],[17,-3],[7,16],[-13,11],[-17,-4],[-8,-17]])targets.push(local(x,z,2.2))
 // Climbable signal masts rendered in the same timber and cloth shader as
 // the port. Keep the packed vertices local to the square.
 const wood=new IslandBatch(1),gold=0xffbf4f,col=[0xd32741,0x793acf,0x00b8a5][mode]
 for(const [x,z,h] of [[-5,-17,5.6],[15,5,6.1],[-3,21,4.6]]){
  const p=local(x,z,1.25)
  climbs.push({...p,h})
  const X=p.x-3300,Z=p.z-1350,Y=p.y
  wood.pole(X,Y-.1,Z,.195,h+.24,.127,0x824521)
  wood.pole(X,Y-.12,Z,.34,.52,.28,0x39263a)
  for(const a of [.43,.64,h-1.42,h-.17])wood.pole(X,Y+a,Z,.236,.13,.236,gold)
  wood.pole(X,Y+h+.13,Z,.24,.43,.01,gold)
  for(let j=0;j<2;j++){
   const y=Y+h-.23-j*.56
   wood.tri([X,y,Z],[X,y-.58,Z],[X+1.92,y-.48,Z,.65],j?gold:col)
  }
 }
 const mesh=wood.mesh()
 mesh.position.set(3300,0,1350);scene.add(mesh)
 function dispose(){mesh.removeFromParent();mesh.geometry.dispose()}
 function explore(){
  // Leave one small local challenge at every travel destination.
  for(const [i,d] of world.places.entries()){
   if(!i)continue
   const c=safe(d.x,d.z)
   for(let j=1;j<=6;j++){
    const a=PI*j/3,v=safe(c.x+sin(a)*6,c.z-cos(a)*6)
    v.y+=j===1?2.45:1
    if(j===1)stars.push(v);else coins.push(v)
   }
  }
 }
 return {explore,start,goal,coins,stars,targets,climbs,platforms,terrain,surface,blocked,resolve,safe,dispose,update(){}}
}
