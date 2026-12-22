import * as T from 'three'

// One coloured surface per joint, including the painted markings.
const {PI,sin,cos,min}=Math,tau=2*PI,V=T.Vector3
const ink=0x14182f,cream=0xffefbf,white=0xfffdf3,gold=0xffc235,shine=0xffed86
function batch(parent,material,x=0,y=0,z=0){
 const geo=new T.BufferGeometry(),mesh=new T.Mesh(geo,material)
 mesh.castShadow=true;mesh.receiveShadow=true
 mesh.position.set(x,y,z);parent.add(mesh)
 const pos=[],tint=[],index=[]
 function grid(n,m,c,at){
  const first=pos.length/3,shade=new T.Color()
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,p=at(u,v)
   pos.push(p.x,p.y,p.z)
   shade.set(typeof c==='function'?c(u,v):c)
   shade.multiplyScalar(.74+.26*v)
   tint.push(shade.r,shade.g,shade.b)
   if(i<n&&j<m){
    const a=first+j*(n+1)+i,b=a+n+1
    index.push(a,b,a+1,b,b+1,a+1)
   }
  }
 }
 function oval(c,x,y,z,w,h,d,tilt=0,n=12){
  grid(n,8,c,(u,v)=>{
   const a=tau*u,b=PI*(v-.5),dx=w*cos(a)*cos(b),dy=h*sin(b)
   return new V(x+dx*cos(tilt)-dy*sin(tilt),y+dx*sin(tilt)+dy*cos(tilt),z+d*sin(a)*cos(b))
  })
 }
 function pipe(c,r,...points){
  const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p))),m=points.length*3
  const {normals,binormals}=curve.computeFrenetFrames(m,false)
  grid(8,m,c,(u,v)=>{
   const i=Math.round(v*m),a=u*tau,w=typeof r==='function'?r(v):r
   return curve.getPointAt(v).addScaledVector(normals[i],w*cos(a)).addScaledVector(binormals[i],w*sin(a))
  })
 }
 function done(){
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.setIndex(index);geo.computeVertexNormals()
  return mesh
 }
 return {grid,oval,pipe,done}
}

function face(b,x,y,z,r){
 for(const s of [-1,1]){
  const a=x*s
  b.oval(ink,a,y,z,r,r*1.17,r*.82)
  b.oval(white,a,y,z-r*.14,r*.93,r*1.1,r*.8)
  b.oval(0x235073,a*.95,y,z-r*.65,r*.67,r*.87,r*.4)
  b.oval(ink,a*.95,y+.005,z-r*.74,r*.53,r*.72,r*.4)
  b.oval(white,a*.95-r*.19,y+r*.29,z-r*1.12,r*.21,r*.24,r*.1,0,8)
  b.oval(0x93f6ff,a*.95+r*.19,y-r*.31,z-r*1.12,r*.09,r*.1,r*.08,0,6)
 }
}
function smile(b,w,y,z){
 b.pipe(ink,.012,[-w,y+.035,z+.014],[0,y,z],[w,y+.035,z+.014])
}
function legs(body,mat,red,moves){
 for(const s of [-1,1]){
  const b=batch(body,mat,s*.24,-.05,0)
  for(const z of [-.23,0,.23]){
   const tint=red?0xe7463b:0x432978
   b.pipe(tint,v=>.059-.045*v,[0,0,z],[s*.23,.013,z*1.31],[s*.32,-.13,z*1.49],[s*.35,-.28,z*1.61])
   b.oval(red?0xff8446:gold,s*.23,0,z*1.28,.062,.054,.064,0,8)
   b.oval(red?0x922541:ink,s*.35,-.26,z*1.61,.045,.055,.065,0,8)
  }
  const foot=b.done()
  moves.push((t,k,fly)=>{foot.rotation.x=.21*s*k*sin(14*t);foot.rotation.z=s*(.12*k*cos(14*t+s)+.5*fly)})
 }
}
function crab(body,mat,moves){
 const b=batch(body,mat)
 b.oval(0xc52c47,0,0,0,.51,.28,.393)
 b.oval(0xff5946,0,.078,.026,.495,.275,.384)
 b.oval(0xffb762,0,-.076,-.049,.417,.178,.36)
 b.oval(cream,0,-.093,-.064,.37,.143,.359)
 for(const s of [-1,1]){
  b.oval(0xff6961,.29*s,.031,-.285,.092,.04,.055)
  b.pipe(0xe54432,.065,[s*.165,.119,-.12],[s*.208,.37,-.154])
  b.oval(0xff8846,s*.208,.35,-.135,.162,.183,.124)
  b.oval(0xff7748,.5*s,.117,-.1,.089,.056,.075,s*.4)
  for(let j=0;j<3;j++)b.oval(shine,s*(.09+.115*j),.28-.023*j,.21-j*.067,.046,.026,.055)
  const arm=batch(body,mat,s*.4,.04,-.11)
  arm.pipe(0xdd2b43,.068,[0,0,0],[s*.18,.052,-.05],[s*.265,.12,-.175])
  arm.oval(0xff4b36,s*.28,.154,-.254,.173,.162,.182)
  arm.pipe(0xff4b36,v=>.098*(1-v)+.009,[s*.342,.216,-.259],[s*.39,.344,-.286],[s*.352,.454,-.29])
  arm.oval(0xff9372,s*.32,.23,-.387,.068,.025,.02,s*.35)
  const claw=arm.done(),jaw=batch(claw,mat,s*.218,.16,-.26)
  jaw.pipe(0xff8145,v=>.094*(1-v)+.006,[0,0,0],[-s*.076,.135,-.013],[-s*.041,.251,0])
  const finger=jaw.done()
  moves.push((t,k,fly)=>{
   claw.rotation.z=s*(.12*sin(4*t+s)+.31*fly-.11)
   claw.rotation.x=.22*sin(3*t+s)+k*.22
   finger.rotation.z=-s*(.22+.33*sin(t*5+s))
  })
 }
 face(b,.206,.36,-.196,.139)
 smile(b,.08,.008,-.415);b.done()
 legs(body,mat,true,moves)
 return .62
}

function ray(body,mat,moves){
 const b=batch(body,mat)
 b.oval(0x1354a3,0,.02,0,.395,.22,.502)
 b.oval(0x17bfd0,0,.052,-.01,.385,.196,.5)
 b.oval(0xb3faff,0,-.079,-.043,.362,.154,.493)
 for(const s of [-1,1]){
  b.pipe(0x18b6d2,v=>.083*(1-v)+.01,[s*.234,0,-.32],[s*.35,-.06,-.53],[s*.312,.055,-.635])
  const wing=batch(body,mat,s*.25,0,0)
  wing.grid(20,12,(u,v)=>u<.07?0x75fff7:u<.19?0x0a738f:u>.88?0x184477:v<.25?0x43e8e7:0x119ec4,(u,v)=>{
   const span=.78*v
   return new V(s*span,.087*sin(PI*u)*(1-v)-.045*sin(v*PI)+.17*v*v,.26*v+(u-.49)*.84*(1-v**1.31))
  })
  for(let j=0;j<4;j++)wing.oval(j?0x9bfff2:gold,s*(.14+j*.113),.06+j*.004,.02+j*.059,.044-j*.006,.018,.05-j*.007)
  const fin=wing.done()
  moves.push((t,k,fly)=>{fin.rotation.z=s*(.07+(.36-.19*fly)*sin(t*(3+1.6*k)))})
 }
 face(b,.174,.054,-.402,.114);smile(b,.081,-.083,-.54)
 b.done()
 const tail=batch(body,mat,0,.024,.33)
 tail.pipe(0x1e6796,v=>.073*(1-v)+.009,[0,0,0],[0,.12,.33],[0,.015,.6],[0,.155,.78])
 tail.oval(0x54f7d8,0,.129,.748,.064,.06,.098)
 const tip=tail.done()
 moves.push(t=>{tip.rotation.y=.32*sin(4*t);tip.rotation.x=.19*cos(2*t)})
 return .4
}
function beetle(body,mat,moves){
 const b=batch(body,mat)
 b.oval(ink,0,.05,.083,.392,.324,.536)
 b.oval(0x462877,0,.134,-.259,.374,.31,.294)
 b.oval(0x383699,0,.067,-.33,.342,.245,.242)
 for(const s of [-1,1]){
  const shell=batch(body,mat,0,.11,-.077)
  shell.oval((u,v)=>v>.8?0x6877ff:v<.42?0x242058:0x4241bc,s*.166,.087,.264,.26,.29,.45,-s*.2)
  shell.pipe(gold,.024,[0,.265,-.035],[s*.061,.377,.237],[s*.071,.29,.532],[s*.032,.14,.692])
  shell.oval(gold,s*.256,.36,.33,.079,.03,.106,-s*.35)
  shell.oval(shine,s*.35,.276,.464,.042,.027,.05,-s*.46)
  const wing=shell.done()
  moves.push((t,k,fly)=>{wing.rotation.z=s*(.015+.043*k+.51*fly)*(.81+.19*sin(17*t))})
  b.pipe(0x34224d,.016,[s*.21,.245,-.34],[s*.32,.395,-.32],[s*.38,.44,-.264])
  b.oval(gold,s*.38,.44,-.264,.038,.045,.04)
 }
 b.pipe(gold,v=>.113*(1-v)+.018,[0,.234,-.498],[0,.344,-.64],[0,.505,-.703],[0,.693,-.61])
 for(const s of [-1,1])b.pipe(shine,v=>.04*(1-v)+.004,[0,.49,-.69],[s*.07,.57,-.676],[s*.113,.676,-.63])
 b.oval(0x78ffff,0,.265,-.599,.054,.065,.037)
 face(b,.178,.076,-.513,.126);smile(b,.065,-.047,-.56)
 b.done();legs(body,mat,false,moves)
 return .61
}
export function skyPet(i){
 const root=new T.Group(),body=new T.Group(),moves=[]
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:i===2?.18:.02})
 root.add(body)
 const high=[crab,ray,beetle][i](body,mat,moves)
 const b=batch(body,mat,0,high,0)
 b.grid(40,2,(u,v)=>v<.5?0xc66812:0xffcb35,(u,v)=>{
  const a=tau*u,r=.139+.044*v,h=.088+.129*(.5+.5*cos(a*5))
  return new V(sin(a)*r,h*v,cos(a)*r)
 })
 b.oval(0x50faff,0,.09,-.166,.036,.047,.022)
 for(let j=0;j<5;j++)b.oval(shine,.183*sin(tau*j/5),.22,.183*cos(tau*j/5),.025,.025,.025)
 const crown=b.done();crown.visible=false
 root.userData.animate=(t,dt,{speed=0,ground=true,owned=false}={})=>{
  const k=min(1,speed/7),fly=ground?0:1
  body.position.y=(i===1?.59+.093*sin(t*3):.375+.014*sin(t*4)+.036*k*Math.abs(sin(14*t)))
  body.rotation.y=.048*k*sin(11*t)
  body.rotation.z=.034*sin(3*t)+.06*k*sin(14*t)
  body.rotation.x=.13*k-.11*fly
  crown.visible=owned;crown.position.y=high+.046*sin(t*3)
  for(const move of moves)move(t,k,fly)
 }
 root.userData.dispose=()=>{root.traverse(o=>o.geometry?.dispose());mat.dispose()}
 root.userData.animate(0,0)
 return root
}
