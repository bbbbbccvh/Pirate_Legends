import * as T from 'three'

// The slipway and its fittings are batched by surface, not by object.
const V=(...p)=>new T.Vector3(...p),{PI,sin,cos,abs,min,max}=Math,tau=PI*2
const sides=[-1,1],up=V(0,1,0),right=V(1,0,0)
const shade=(c,k)=>new T.Color(c).multiplyScalar(k)
const walnut=0x5d3229,oak=0x995030,heart=0xbd6d37,light=0xd99757,trim=0xf0af47,
 iron=0x303345,steel=0x758699,tar=0x34202a,rope=0xc28b4d,pine=0x167579,red=0xbc3e2e,ivory=0xffe6ad

class Bench {
 constructor(){this.p=[];this.c=[];this.uv=[]}
 tri(a,b,c,k,u=[0,0],v=u,w=u){
  const {r,g,b:blue}=new T.Color(k)
  for(const p of [a,b,c]){this.p.push(p.x,p.y,p.z);this.c.push(r,g,blue)}
  this.uv.push(...u,...v,...w)
 }
 quad(a,b,c,d,k,t=0){
  this.tri(a,b,c,k,[0,0],[t,0],[t,t])
  this.tri(c,d,a,k,[t,t],[0,t],[0,0])
 }
 beam(a,b,w,h,k,grain=0){
  const d=b.clone().sub(a).normalize()
  const s=V().crossVectors(d,abs(d.y)>.99?right:up).normalize().multiplyScalar(w/2)
  const n=V().crossVectors(d,s).normalize().multiplyScalar(h/2)
  const loop=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p.clone().addScaledVector(s,i).addScaledVector(n,j))
  const l=loop(a),r=loop(b)
  this.quad(...l,k);this.quad(...r,k)
  for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(l[i],r[i],r[j],l[j],k,grain)}
 }
 box(x,y,z,w,h,d,k,grain=0){
  if(h>max(w,d))this.beam(V(x,y-h/2,z),V(x,y+h/2,z),d,w,k,grain)
  else if(d>w)this.beam(V(x,y,z-d/2),V(x,y,z+d/2),w,h,k,grain)
  else this.beam(V(x-w/2,y,z),V(x+w/2,y,z),d,h,k,grain)
 }
 rod(a,b,r,k,n=7,end=r){
  const d=b.clone().sub(a).normalize(),u=V().crossVectors(d,abs(d.y)>.99?right:up).normalize(),w=V().crossVectors(d,u)
  const at=(p,h,i)=>p.clone().addScaledVector(u,h*cos(i*tau/n)).addScaledVector(w,h*sin(i*tau/n))
  let l=at(a,r,0),m=at(b,end,0)
  for(let i=1;i<=n;i++){
   const j=at(a,r,i),q=at(b,end,i)
   this.quad(l,j,q,m,k);this.tri(a,l,j,k);this.tri(b,m,q,k)
   l=j;m=q
  }
 }
 line(f,n,r,k,s=4){
  let a=f(0)
  for(let i=1;i<=n;i++){const b=f(i/n);this.rod(a,b,r,k,s);a=b}
 }
 place(root,material,shadow=true){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.computeVertexNormals()
  const m=new T.Mesh(g,material)
  m.castShadow=m.receiveShadow=shadow;root.add(m);return m
 }
}

function grainTexture(random){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fffbef';ctx.fillRect(0,0,768,96)
 // Thin crescents follow the grain around occasional dark knots.
 for(let i=0;i<190;i++){
  const y=2+92*random(),x=random()*825-106,len=random()*365+22
  const wave=u=>y+3*sin(x*.013+u*.013+y*.09)+sin((x+u)*.039)
  ctx.fillStyle=i%6?'#54191d16':'#59201943';ctx.beginPath()
  for(let j=0;j<=16;j++){const u=len*j/16;ctx.lineTo(x+u,wave(u))}
  for(let j=15;j>0;j--){const u=len*j/16;ctx.lineTo(x+u,wave(u)+sin(PI*j/16)*1.8)}
  ctx.fill()
 }
 for(let i=1;i<=3;i++){
  ctx.strokeStyle='#662d1a42';ctx.beginPath();ctx.ellipse(493,47,i*18,i*3,-.05,0,tau);ctx.stroke()
 }
 ctx.fillStyle='#3c142247';ctx.fillRect(0,94,768,2)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}

export function yardRoom(scene){
 const oldFog=scene.fog,oldSky=scene.background,root=new T.Group()
 scene.add(root)
 scene.background=new T.Color(0xffedc4)
 scene.fog=new T.FogExp2(0xc3e6ee,.012)
 const skyLight=new T.HemisphereLight(0xfff3e1,0xc0adcc,1.56)
 const sun=new T.DirectionalLight(0xffe4ba,2.12)
 sun.position.set(-11,18,11);sun.target.position.set(0,2,0)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:13,bottom:-11,near:1,far:48})
 sun.shadow.camera.updateProjectionMatrix()
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00041
 const rim=new T.DirectionalLight(0x9de8ff,1.6);rim.position.set(6,7,-13)
 root.add(skyLight,sun,sun.target,rim)
 let seed=217983
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const wood=grainTexture(rand),a=new Bench(),harbor=new Bench(),lit=new Bench(),flags=new Bench()
 const timber=(c=oak)=>shade(c,.85+rand()*.32)
 const beam=(x,y,z,w,h,d,c)=>a.box(x,y,z,w,h,d,c,.82+.18*rand())
 const post=(x,z,h)=>{
  beam(x,h/2,z,.49,h,.53,walnut)
  beam(x-.08,h/2,z+.27,.25,h,.035,oak)
  for(const y of [.22,.63,2.45,h-.7]){
   a.box(x,y,z,.54,.145,.57,iron)
   for(const i of sides)a.rod(V(x+i*.16,y,z+.278),V(x+i*.16,y,z+.31),.039,trim)
  }
 }
 const shadow=(x,z,w,d)=>{
  for(let i=0;i<3;i++)shadeBatch.box(x,.004+i*.002,z,w*(1-.12*i),.001,d*(1-.12*i),0x310f16)
 }
 const shadeBatch=new Bench()
 // Sun-bleached deck boards, iron spikes and two keel trestles.
 a.box(0,-.24,1,22.8,.21,18,tar)
 beam(0,-.18,10.36,22.97,.41,.19,walnut)
 for(const s of sides)beam(11.45*s,-.2,1.21,.12,.41,18.3,walnut)
 for(let i=-5;i<=5;i++)a.rod(V(i*2,-1.34,10.07),V(i*2,-.12,10.07),.19,walnut)
 for(let j=0;j<39;j++){
  const z=j*.47-7.9
  for(let x=-11.4;x<11.38;){
   const w=min(11.4-x,x< -11?1.8+rand()*4:3.9+rand()*2.2)
   beam(x+w/2,-.07,z,w-.015,.14,.461,timber(j%3===0?0xac6f4d:0xb67951))
   if(w>1&&abs(z)<6){
    for(const s of sides)for(const e of sides){
     const px=x+.5*w+e*(.5*w-.09),pz=z+s*.127
     a.rod(V(px,0,pz),V(px,.006,pz),.023,tar,5)
    }
   }
   x+=w
  }
 }
 for(const s of sides){
  const x=s*2.5
  shadow(x,0,1.38,4.3)
  beam(x,.13,0,1,.26,4.05,oak)
  beam(x,.39,0,.7,.26,3.8,walnut)
  beam(x,.58,0,.88,.14,3.99,heart)
  for(const j of sides){
   a.box(x,.396,j*1.68,.74,.28,.18,iron)
   beam(x,.715,j*.62,.58,.13,.36,walnut)
   for(const e of sides)a.rod(V(x+e*.29,.16,j*2.01),V(x+e*.29,.16,j*2.047),.048,iron)
  }
 }
 // Thick oak portal and the shaded storage galleries either side of the slip.
 for(const s of sides){
  for(const z of [-8,-3.9,.45,3.35])post(s*10.86,z,10.3)
  post(s*8.15,-7.55,9.3)
  for(const y of [2.83,6.8,8.52])beam(s*10.87,y,-2.14,.45,.44,11.67,timber(walnut))
  for(let j=0;j<28;j++){
   if(j===8||j===19)continue
   beam(s*11.06,1.45,-7.94+.41*j,.16,2.86,.399,timber())
  }
  for(let j=0;j<11;j++)beam(s*9.79,.16+.31*j,-7.87,3.04,.295,.18,timber())
  a.beam(V(s*8.1,5.63,-7.56),V(s*5,8.71,-7.56),.31,.39,heart,1)
  a.beam(V(s*8,6.28,-7.39),V(s*5.73,8.55,-7.39),.25,.18,walnut,1)
  for(const z of [-7.56,-3.9,.44]){
   a.beam(V(s*10.75,5.04,z),V(s*10.75,6.77,z+1.97),.33,.33,oak,1)
   for(let j=0;j<6;j++)beam(s*10.97,7.23+j*.5,z+1.9,.22,.48,4.04,timber())
  }
  for(const y of [1.32,2.58,4.1]){
   beam(s*10.1,y,-4.99,1.55,.18,4.5,heart)
   for(let j=0;j<5;j++)beam(s*10.12,y+.17+j*.147,-5+rand()*.42,1.14,.136,3.92-rand(),timber())
  }
  for(const y of [2.75,5.71,7.66])beam(s*8.67,y,-7.52,1.54,.21,.33,oak)
  // Half roof above each timber store. The central gantry is open to daylight.
  for(let i=0;i<8;i++){
   const x=(11.23-i*.43)*s,y=9.9-i*.11
   beam(x,y,-4.08,.45,.125,9.12,timber(walnut))
  }
  for(const z of [-8,-3.9,.45]){
   a.beam(V(s*11.4,9.79,z),V(s*7.93,8.91,z),.23,.29,walnut,1)
   a.beam(V(s*10.85,7.36,z),V(s*8.63,9.08,z),.15,.22,heart,1)
  }
  beam(s*8.02,9.08,-4.08,.16,.3,9.19,oak)
 }
 beam(0,8.76,-7.55,22.5,.74,.58,walnut)
 beam(0,8.36,-7.41,22.5,.15,.41,heart)
 beam(0,9.43,-7.55,22,.54,.33,oak)
 for(let i=-9;i<=9;i++)a.rod(V(i,8.77,-7.28),V(i,8.77,-7.18),.062,iron)
 for(const x of [-8.15,8.15,-5.27,5.27]){
  a.box(x,8.76,-7.55,.23,.78,.62,iron)
  a.rod(V(x,8.76,-7.24),V(x,8.76,-7.19),.064,trim)
 }
 // Block and tackle, draped hawsers, and signal bunting.
 function sag(l,r,y,z,dip){
  return t=>V(l+(r-l)*t,y-sin(PI*t)*dip,z+.13*sin(t*PI))
 }
 for(const s of sides){
  const x=s*7.31
  const f=sag(x,0,8.32,-7.09,1.27)
  a.line(f,20,.022,tar)
  for(let j=0;j<11;j++){
   const l=f((j+.15)/11),r=f((j+.86)/11),m=f((j+.52)/11)
   m.y-=.53+.16*rand();m.z+=.13
   flags.tri(l,r,m,[pine,red,trim,ivory][j%4])
  }
  const y=s===1?5.4:4.89
  for(const d of sides)a.rod(V(x+d*.12,8.57,-6.8),V(x+d*.12,y,-6.8),.044,rope)
  for(const h of [y,8.27]){
   a.rod(V(x,h,-6.98),V(x,h,-6.59),.28,walnut,10)
   a.rod(V(x,h,-6.71),V(x,h,-6.55),.214,heart,10)
   a.rod(V(x,h,-6.74),V(x,h,-6.52),.079,iron,8)
  }
  a.line(u=>V(x+.155-.155*cos(5.3*u),y-.42-.19*sin(5.3*u),-6.75),14,.048,iron)
  a.rod(V(x,y-.22,-6.75),V(x,y-.52,-6.75),.057,iron)
  a.line(sag(x,s*8.1,7.82,-6.94,1.64),20,.033,rope)
 }
 // Low boarding rail. A clear central gap frames the opposite quay.
 for(const s of sides){
  beam(5.49*s,.7,-8.01,10.64,.15,.18,walnut)
  beam(5.49*s,.29,-8.01,10.64,.12,.17,oak)
  for(let i=0;i<=6;i++){
   const x=(i*1.5+.2)*s
   beam(x,.52,-8.02,.18,1.04,.18,walnut);a.box(x,.99,-8.02,.23,.07,.23,trim)
  }
 }
 function barrel(x,y,z,k=1){
  const p=h=>V(x,y+h*k,z)
  for(const s of sides){
   a.rod(p(.62),p(.62+s*.62),.498*k,oak,14,.418*k)
   for(const d of [.24,.527]){
    const r=(.517-.12*d)*k
    a.rod(p(.62+s*d-.05),p(.62+s*d+.05),r,iron,14)
   }
   for(let i=0;i<14;i++){
    const f=(r,h)=>V(x+k*r*cos(tau*i/14),y+k*h,z+k*r*sin(tau*i/14))
    a.rod(f(.499,.62),f(.422,.62+s*.61),.012*k,walnut,3)
   }
  }
  a.rod(p(1.235),p(1.262),.378*k,light,14)
  for(const d of [-.16,0,.16])beam(x,y+1.267*k,z+k*d,(.73-abs(d))*k,.006,.014,walnut)
  shadow(x,z,1.1*k,1.1*k)
 }
 function crate(x,y,z,w){
  a.box(x,y+w*.5,z,w,w,w,oak,1)
  for(const s of sides){
   beam(x+w*.45*s,y+w*.5,z,w*.09,w,w*1.09,light)
   beam(x,y+w*(.5+.435*s),z,w*1.03,w*.11,w*1.05,heart)
   a.beam(V(x-w*.4,y+w*.13,z+s*w*.53),V(x+w*.4,y+w*.87,z+s*w*.53),w*.047,w*.12,light,.87)
   a.beam(V(x+s*w*.512,y+.06,z-.43*w),V(x+s*w*.512,y+.93*w,z+.43*w),.11,.11,heart,.87)
  }
  shadow(x,z,w*1.2,w*1.2)
 }
 for(const s of sides){
  barrel(s*8.69,0,-.77,1.22);barrel(s*9.66,0,-1.34,.99)
  crate(s*9.66,0,-6,1.61);crate(s*9.48,1.61,-6.1,1.16)
  barrel(s*8.02,0,-5.53,1.12)
  for(let j=0;j<8;j++)beam(s*(8.1+rand()*.28),.103+j*.177,-3.72+rand()*.41,.94,.171,2.84-rand()*.61,timber(heart))
 }
 function coil(x,y,z,r,n){
  a.line(t=>V(x+cos(t*n*tau)*r*(.94+.05*sin(t*tau*4)),y+t*.3,z+sin(t*n*tau)*r),n*18,.034,rope,5)
 }
 coil(7.82,.044,-1.46,.375,5);coil(-8.37,.044,.23,.43,5)
 // Joiner's bench, vise, caulking mallets, augers, iron adze and blueprints.
 for(const side of sides){
  const x=side*6.37,z=-5.15
  for(const i of sides)for(const j of sides)beam(x+1.44*i,.524,z+.49*j,.19,1.05,.19,walnut)
  for(let j=0;j<4;j++)beam(x,1.066,z-.48+j*.32,3.36,.18,.312,timber(light))
  beam(x,.52,z,3.2,.12,1.1,oak)
  shadow(x,z,3.71,1.72)
  for(let j=0;j<7;j++)beam(x,.62+j*.058,z,.96+rand()*.84,.054,.64,timber(heart))
  for(const i of sides)beam(x+1.51*i,1.79,z-.52,.11,1.71,.13,walnut)
  for(let j=0;j<7;j++)beam(x,1.39+j*.187,z-.56,3.24,.183,.09,timber(walnut))
  for(const h of [1.75,2.39])beam(x,h,z-.438,3.2,.092,.14,oak)
  for(let j=0;j<8;j++){
   const px=x-1.27+j*.36,h=2.21+.047*sin(j)
   a.rod(V(px,h-.64,z-.31),V(px,h+.029,z-.31),.043,light)
   a.rod(V(px,h-.57,z-.31),V(px,h-.69,z-.31),.051,walnut)
   if(j%3!==1)a.rod(V(px-.14,h,z-.31),V(px+.14,h,z-.31),.091,j%2?steel:heart,6,.067)
   else a.box(px,h+.074,z-.31,.14,.248,.052,steel)
  }
  for(const i of sides){
   a.rod(V(x-.92,1.22,z+.19*i),V(x+.14,1.22,z+.19*i),.073,ivory)
   a.rod(V(x+.49,1.16,z+.13*i),V(x+1.31,1.16,z+.13*i),.054,light)
  }
  a.box(x-.4,1.161,z,1.05,.01,.42,ivory)
  a.box(x-1.17,1.06,z+.59,.39,.39,.21,iron)
  a.rod(V(x-1.17,.82,z+.72),V(x-1.17,1.3,z+.72),.032,steel)
 }
 // Warm pools of light, one lantern for each side of the slip.
 const bulbs=[]
 for(const s of sides){
  const x=s*8.15,y=4.04,z=-6.66
  beam(x,5.02,z-.4,.11,.14,1.25,walnut)
  a.rod(V(x,y,z),V(x,5.02,z),.027,tar)
  lit.rod(V(x,y-.29,z),V(x,y+.27,z),.227,0xffeca3)
  for(const d of sides){
   a.rod(V(x,y+d*.28,z),V(x,y+d*.34,z),.278,iron)
   for(const e of sides)beam(x+d*.137,y,z+e*.137,.037,.57,.037,walnut)
  }
  a.rod(V(x,y+.34,z),V(x,y+.57,z),.32,trim,6,.067)
  const bulb=new T.PointLight(0xff9d3e,9,5,1.7)
  bulb.position.set(x,y,z+.23);bulbs.push(bulb);root.add(bulb)
 }
 // Across the channel a pastel port rises above the quay.
 function house(x,z,w,h,body,roof){
  const top=V(x,h+1.6,z)
  const e=(s,t)=>V(x+s*w*.56,h,z+t*w*.48)
  harbor.box(x,h*.5-.4,z,w,h+.8,.79*w,body)
  for(const s of sides){
   harbor.tri(e(s,1),e(s,-1),top,roof)
   harbor.tri(e(1,s),e(-1,s),top,roof)
   harbor.box(x,h-.087,z,.99*w,.16,w*.82,walnut)
   for(let j=1.2;j<h-.48;j+=2.16){
    harbor.box(x+s*w*.23,j,z+.405*w,.18*w,1.2,.22,0x19526a)
    harbor.box(x+s*w*.23,j-.66,z+.405*w,.22*w,.18,.44,ivory)
    harbor.box(x+s*w*.23,j,z+.426*w,.049,1.2,.21,ivory)
   }
  }
  for(let j=0;j<7;j++){
   const k=j%2?ivory:roof,l=x-w*.44+j*w*.126,r=l+w*.127
   const corner=(u,d)=>V(u,2.77-.54*d,z+w*.388+1.23*d)
   harbor.quad(corner(l,0),corner(l,1),corner(r,1),corner(r,0),k)
   harbor.tri(corner(l,1),corner(r,1),V((l+r)/2,1.89,z+w*.388+1.23),k)
  }
  for(const s of sides)harbor.box(x+w*s*.424,1.16,z+w*.388+1.18,.075,2.32,.075,walnut)
 }
 for(let i=-12;i<=12;i++){
  const x=i*4.85,z=-36+rand()*2.2
  if(i<-2||i>0){
   house(x,z,4.27,3.8+rand()*6.4,[0xffdca0,0xf6c29d,0x91cfbd][i*i%3],i%2?0x27758a:red)
   house(x+1.27,z-4.9,5,6.6+rand()*7.8,ivory,0xad6142)
   harbor.box(x,-.5,z,5.5,1.26,9.3,0xba845a)
  }
 }
 for(let j=0;j<11;j++){
  const x=j*9-45,h=1+rand()*6,z=-54-rand()*4
  harbor.rod(V(x,-1.3,z),V(x,h,z),10,0x428c87,9,1.6)
 }
 function palm(x,z,h,s){
  const stem=u=>V(x+s*1.6*u*u,h*u-.5,z+.59*sin(u*PI))
  harbor.line(stem,10,.185,walnut,7)
  const top=stem(1)
  for(let i=0;i<11;i++){
   const k=i*2.39,l=2.1+rand()*1.1,f=t=>top.clone().add(V(l*t*cos(k),1.6*sin(t*2.68)-t*t*(.3+i*.16),l*t*sin(k)))
   const p=(u,d)=>f(u).add(V(-d*sin(k),-abs(d)*.7,d*cos(k)))
   for(let j=0;j<9;j++){
    const u=j/9,v=u+.11
    for(const d of sides)harbor.quad(f(u),f(v),p(v,d*.34*sin(v*PI)),p(u+.087,d*.39*sin(u*PI)),d<0?0x23725c:0x5ca548)
   }
  }
 }
 for(const s of sides){
  for(let j=0;j<4;j++)palm(s*(9+j*3.47),-30+rand(),5+rand()*6,-s)
  harbor.box(s*13.8,-1.15,-15.4,11.3,1.99,13,0xc1894c)
  for(let j=0;j<4;j++)palm(s*(9+j*2.21),-14+rand()*5,5+rand()*4,-s)
 }
 // Turquoise channel and moving glints.
 const time={value:0}
 const water=new T.Mesh(new T.PlaneGeometry(180,180),new T.ShaderMaterial({
  uniforms:{time},vertexShader:`varying vec3 p;
  void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p; uniform float time;
  void main(){
   float n=sin(p.z*4.3+1.6*sin(p.x*1.1+time*.7)+time*1.2)+sin(p.z*9.3+1.6*sin(p.x*1.93)-time*.67);
   vec3 c=mix(vec3(.015,.57,.53),vec3(.02,.29,.46),smoothstep(8.,34.,-p.z));
   c+=.036*n+.42*smoothstep(1.69,1.97,n);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}))
 water.rotation.x=-PI/2;water.position.set(0,-1.1,0);root.add(water)
 const sky=new T.Mesh(new T.SphereGeometry(106,32,14),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,vertexShader:`varying float h;
   void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float h;
   void main(){gl_FragColor=vec4(mix(vec3(1.,.865,.61),vec3(.121,.59,.97),smoothstep(-2.,22.,h)),1.);
   #include <colorspace_fragment>
  }`}))
 sky.renderOrder=-10;root.add(sky)
 const style={vertexColors:true,side:T.DoubleSide}
 a.place(root,new T.MeshLambertMaterial({...style,map:wood}))
 lit.place(root,new T.MeshBasicMaterial(style),false)
 const pennants=flags.place(root,new T.MeshLambertMaterial(style),false)
 harbor.place(root,new T.MeshLambertMaterial(style),false)
 shadeBatch.place(root,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.105,depthWrite:false,side:T.DoubleSide}),false)
 const dustGeo=new T.BufferGeometry(),points=[]
 for(let i=0;i<175;i++)points.push(rand()*21-10.5,rand()*8.5,rand()*11-7.5)
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffe6a1,size:.026,opacity:.53,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 root.add(dust)
 const cloth=pennants.geometry.attributes.position
 return {
  update(t){
   time.value=t
   dust.position.set(.66*sin(t*.4),.34*cos(t*.37),.2*sin(t*.8))
   for(let i=2;i<cloth.count;i+=3)cloth.setZ(i,-6.83+.18*sin(t*3.1+cloth.getX(i)))
   cloth.needsUpdate=true
   for(let i=0;i<bulbs.length;i++)bulbs[i].intensity=9+.5*sin(t*9+i)+.4*sin(t*13+i)
  },
  dispose(){
   root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.shadow?.dispose()})
   wood.dispose();root.removeFromParent();scene.fog=oldFog;scene.background=oldSky
  }
 }
}
