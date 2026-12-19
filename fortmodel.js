import * as T from 'three'

// The keep is drawn in four batches. Stone variation and recess shadows are
// baked into the vertex colours so the whole courtyard can cast one shadow.
export function fortress(index=0){
 const fort=new T.Group(),blocks=[],flags=[]
 const {sin,cos,PI}=Math,tau=2*PI
 let seed=(index+1)*1777
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const masonry=0x8e6651,iron=0x283642,pine=0x532f29,oak=0x985635,
       brass=0xe6a348,cream=0xffe6a3,edge=0xe0b77f
 const stones=[0xc4916e,0xd7ac7d,0xcfa77a,0xd8b891,0xb98567,0xd2a47a]
 const stone=()=>stones[Math.floor(rand()*stones.length)]
 const wall={p:[],c:[]},trim={p:[],c:[]},lights={p:[],c:[]},cloth={p:[],c:[]}
 const tint=new T.Color()
 const faction=-1,fire=-2
 function quad(a,b,c,d,color,shade=1,flag=false){
  const dst=flag?cloth:color===faction?trim:color===fire?lights:wall
  tint.setHex(color===fire?0xffbd4b:color===faction?0xffffff:color).multiplyScalar(shade)
  for(const p of [a,b,c,a,c,d]){
   dst.p.push(...p)
   dst.c.push(tint.r,tint.g,tint.b)
  }
 }
 function brick(base,top,color,wash=1){
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   quad(base[i],base[j],top[j],top[i],color,wash*(i%2?.87:1))
  }
  quad(...top,color,1.08*wash)
  quad(...base.slice().reverse(),color,.6*wash)
 }
 function box(x,y,z,w,h,d,color,angle=0,wash=1){
  const dx=cos(angle)*w/2,dz=-sin(angle)*w/2,sx=sin(angle)*d/2,sz=cos(angle)*d/2
  const row=Y=>[[x-dx+sx,Y,z-dz+sz],[x+dx+sx,Y,z+dz+sz],[x+dx-sx,Y,z+dz-sz],[x-dx-sx,Y,z-dz-sz]]
  brick(row(y-h/2),row(y+h/2),color,wash)
 }
 function column(x,y,z,r,h,color,n=12,top=r){
  const p=(i,t)=>[x+sin(i*tau/n)*(t?top:r),y+t*h,z+cos(i*tau/n)*(t?top:r)]
  for(let i=0;i<n;i++){
   quad(p(i,0),p(i+1,0),p(i+1,1),p(i,1),color)
   quad(p(i,1),p(i+1,1),[x,y+h,z],[x,y+h,z],color)
  }
 }
 function gun(x,y,z){
  for(const side of [-1,1]){
   box(x+side*.27,y-.18,z-.24,.13,.41,.83,oak)
   box(x+side*.27,y-.29,z-.23,.16,.086,.89,brass)
  }
  const p=(i,d,r)=>[x+sin(i*tau/12)*r,y+cos(i*tau/12)*r+d*.09,z+d]
  const profile=[[-.84,.12],[-.7,.32],[-.62,.34],[-.52,.32],[-.15,.245],[-.12,.27],[-.06,.27],[.02,.24],[.69,.2],[.74,.265],[.83,.265],[.83,.144],[.64,.144],[.64,0]]
  for(let i=0;i<12;i++)for(let j=1;j<profile.length;j++){
   const a=profile[j-1],b=profile[j]
   quad(p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b),j>11?0x0b1219:[3,6,10,11].includes(j)?brass:iron)
  }
 }
 function lantern(x,y,z){
  box(x,y,z,.27,.54,.27,fire)
  for(const sign of [-1,1]){
   box(x,y+sign*.293,z,.37,.09,.37,iron)
   box(x+sign*.13,y,z+.13,.036,.55,.036,oak)
  }
  column(x,y+.32,z,.236,.17,brass,6,.05)
 }
 function mast(x,y,z,L){
  const h=L*.57,top=y+h+.65
  column(x,y,z,.064,h+.86,pine,7,.04)
  column(x,top+.09,z,.125,.23,brass,6,.01)
  const start=cloth.p.length
  for(let i=0;i<24;i++)for(let j=0;j<12;j++){
   const P=(u,v)=>[x+L*u/24,top-h*v/12,z]
   const emblem=Math.abs(i-9)+Math.abs(j-5.5)
   const stitch=j===0||j===11||i===1||emblem<4&&emblem>2||emblem<1
   if(i>19+Math.abs(j-5.5))continue
   quad(P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j),stitch?0xffe09a:0xffffff,1,true)
  }
  flags.push({start,end:cloth.p.length,x,L})
 }
 // Wall strips have a receding mortar core and staggered blocks on both faces.
 function curtain(x,z,length,a){
  const part=(u,y,v,w,h,d,c)=>box(x+cos(a)*u+sin(a)*v,y,z-sin(a)*u+cos(a)*v,w,h,d,c,a)
  part(0,-.18,0,length,6.85,.82,masonry)
  const count=Math.round(length/1.26),width=length/count
  for(let j=0;j<8;j++){
   const shift=j%2*.5
   for(let i=0;i<count+shift;i++){
    const start=Math.max(0,i-shift),end=Math.min(count,i+1-shift),u=(start+end)*.5*width-length/2
    part(u,j*.51-.59,0,width*(end-start)-.025,.49,.93+rand()*.04,stone())
   }
  }
  part(0,3.3,0,length,.19,1.09,edge)
  part(0,3.05,0,length,.086,1.06,oak)
  for(let i=0;i<count;i++){
   const u=(i+.5)*width-length/2
   part(u,3.7,0,.78,.62,.87,stone())
   part(u,4.04,0,.88,.105,.95,edge)
   blocks.push({x:x+cos(a)*u,z:z-sin(a)*u,r:width*.61,h:4.1})
  }
 }
 curtain(0,-4.43,15.38,0)
 for(const s of [-1,1]){
  curtain(7.23*s,-1.19,6.98,PI/2)
  const X=s*6.01,Z=3.03,H=5.94+(s===-1?.6:0)
  blocks.push({x:X,z:Z,r:1.75,h:H+1.23})
  column(X,-3.6,Z,1.79,H+3.6,masonry,16,1.49)
  for(let j=0;j<13;j++){
   const y=H-(13-j)*.523,r=1.6+(13-j)*.014
   const p=(i,t,v)=>[X+sin((i+j%2*.5)*tau/12)*(r-v),y+t,Z+cos((i+j%2*.5)*tau/12)*(r-v)]
   for(let i=0;i<12;i++){
    const a=i+.017,b=i+.983
    brick([p(a,0,0),p(b,0,0),p(b,0,.19),p(a,0,.19)],
     [p(a,.503,.014),p(b,.503,.014),p(b,.503,.19),p(a,.503,.19)],stone(),.79+.2*j/12)
   }
  }
  for(const [dy,r,h,c] of [[-3.1,1.8,.17,edge],[-1.21,1.69,.12,oak],[-.58,1.69,.23,masonry],[-.35,1.77,.2,edge],[-.15,1.86,.19,masonry],[.04,1.9,.13,edge]])
   column(X,H+dy,Z,r,h,c,16)
  for(let i=0;i<10;i++){
   const a=(i+.5)*tau/10,x=X+sin(a)*1.62,z=Z+cos(a)*1.62
   box(x,H+.57,z,.57,.81,.45,stone(),a)
   box(x,H+1.01,z,.65,.11,.5,edge,a)
   box(x,H-.57,z,.23,.63,.36,oak,a)
  }
  for(const a of [-1.4,-.54,.54,1.4]){
   const x=X+sin(a)*1.63,z=Z+cos(a)*1.63
   box(x,H-1.95,z,.24,.77,.13,iron,a)
   box(x,H-2.37,z,.46,.115,.22,edge,a)
   box(x,H-1.51,z,.49,.14,.22,edge,a)
  }
  gun(X,H+.6,Z+1.46)
  mast(X,H+.15,Z-.55,1.76)
  // Hanging swallowtail with brass compass diamond.
  box(X,H-2,Z+1.739,.89,2.38,.05,faction)
  box(X,H-.82,Z+1.76,1.12,.105,.12,brass)
  for(const q of [-1,1]){
   box(X+q*.38,H-2,Z+1.774,.032,2.32,.014,cream)
   quad([X,H-3.19,Z+1.74],[X+q*.445,H-3.59,Z+1.74],[X+q*.445,H-3.19,Z+1.74],[X,H-3.19,Z+1.74],faction)
  }
  quad([X,H-1.35,Z+1.78],[X-.31,H-1.94,Z+1.78],[X,H-2.53,Z+1.78],[X+.31,H-1.94,Z+1.78],cream)
  // The posts leave a wide unobstructed central approach.
  const x=s*3.48
  blocks.push({x,z:4.18,r:1.04,h:5.7})
  box(x,.88,4.18,2,9,1.48,masonry)
  for(let j=0;j<11;j++)box(x,j*.52-.52,4.18,2.05,.49,1.55,j%4?stone():edge)
  for(const q of [-1,1])box(x+q*.78,1.45,4.99,.16,6.91,.12,pine)
  lantern(x,2.47,5.08)
  for(const y of [1.71,3.25,4.68])box(x,y,5,1.94,.104,.18,oak)
 }
 // Segmental arch: inner curve remains above the camera and player.
 const point=(a,r,z)=>[cos(a)*2.56*r,3.37+sin(a)*1.03*r,z]
 for(let i=0;i<13;i++){
  const a=i*PI/13+.004,b=(i+1)*PI/13-.004
  const face=z=>[point(a,.96,z),point(a,1.45,z),point(b,1.45,z),point(b,.96,z)]
  brick(face(3.43),face(i===6?5.16:5.018),i===6?brass:i%2?edge:0xe9c691)
 }
 box(0,5.04,4.15,8.52,.55,1.42,pine)
 for(let i=-5;i<=5;i++){
  box(i*.76,5.12,4.16,.728,.44,1.6,oak)
  box(i*.76,5.11,4.99,.085,.085,.09,brass)
 }
 for(let i=-4;i<=4;i++)box(i,5.74,4.2,.53,.76,1.32,stone())
 box(0,5.39,4.18,8.91,.14,1.77,edge)
 mast(0,5.73,4.3,3.64)
 for(const s of [-1,1]){
  column(s*6.97,3.35,-4.2,.094,2.52,pine,6)
  lantern(s*6.97,5.8,-4.2)
 }
 function batch(data,material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(data.c,3))
  g.computeVertexNormals()
  const m=new T.Mesh(g,material)
  m.castShadow=data===wall;m.receiveShadow=true
  fort.add(m)
  return g
 }
 const paint=()=>new T.MeshToonMaterial({vertexColors:true,side:T.DoubleSide})
 const standard=paint()
 batch(wall,paint());batch(trim,standard)
 batch(lights,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 const fabric=batch(cloth,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 const pos=fabric.attributes.position,colors=fabric.attributes.color
 pos.setUsage(T.DynamicDrawUsage)
 let player
 fort.userData.blocks=blocks
 fort.userData.animate=(t,owned)=>{
  if(player!==!!owned){
   player=!!owned
   standard.color.setHex(player?0x078a8c:0xaf242c)
   for(let j=0;j<colors.count;j++){
    if(cloth.c[j*3+1]===1)tint.setHex(player?0x05a6a7:0xd32932)
    else tint.setHex(player?0xffc241:0xffe5a5)
    colors.setXYZ(j,tint.r,tint.g,tint.b)
   }
   colors.needsUpdate=true
  }
  for(const f of flags)for(let j=f.start;j<f.end;j+=3){
   const u=(cloth.p[j]-f.x)/f.L,a=t*4.3-u*7+f.x
   pos.array[j+1]=cloth.p[j+1]+(.068*sin(a)-.055)*u
   pos.array[j+2]=cloth.p[j+2]+(.183*cos(a)+.082*sin(a*2.15+cloth.p[j+1]))*u
  }
  pos.needsUpdate=true
 }
 fort.userData.animate(0,false)
 fort.userData.dispose=()=>fort.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
 return fort
}
