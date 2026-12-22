import * as T from 'three'
import {IslandBatch} from './islands.js'

const palette=['#9e2039','#156481','#137568','#452959','#242433','#d58623']
const {sin,cos,PI}=Math,turn=PI*2
export function flagCanvas(flag={}){
 const c=document.createElement('canvas')
 c.width=300;c.height=180
 const g=c.getContext('2d'),cream='#fff0c4',edge='#ffc663',ink='#291e2e'
 g.fillStyle=palette[flag.color]||palette[0];g.fillRect(0,0,300,180)
 g.strokeStyle=edge;g.lineWidth=4;g.strokeRect(7,7,286,166)
 g.setLineDash([6,6]);g.lineWidth=1.5;g.strokeRect(14,14,272,152);g.setLineDash([])
 g.translate(150,90)
 const path=(d,c=cream)=>{g.fillStyle=c;g.fill(new Path2D(d))}
 function star(x,y,r,n=4,k=.36,c=edge){
  g.beginPath()
  for(let i=0;i<n*2;i++){
   const a=i*PI/n,s=r*(i%2?k:1)
   g.lineTo(x+sin(a)*s,y-cos(a)*s)
  }
  g.closePath();g.fillStyle=c;g.fill()
 }
 for(let s of [-1,1]){star(s*106,0,18);star(s*93,31,6);star(s*93,-31,6)}
 g.shadowColor='#220e2477';g.shadowOffsetY=4
 if(flag.icon===1){
  g.beginPath();g.arc(0,-46,13,0,turn);g.lineWidth=9;g.strokeStyle=cream;g.stroke()
  path('M-6 -35H6V-24H32V-12H6V37Q38 32 41 13L28 12L57 -4L62 30L51 23Q44 45 12 51L0 63L-12 51Q-44 45 -51 23L-62 30L-57 -4L-28 12L-41 13Q-38 32 -6 37V-12H-32V-24H-6Z')
 }else if(flag.icon===2){
  star(0,0,67,16,.55)
  g.fillStyle=cream;g.beginPath();g.arc(0,0,30,0,turn);g.fill()
 }else if(flag.icon===3){
  star(0,0,58,8,.35);star(0,0,69,4,.27,cream);star(0,0,23,4,.33,ink)
 }else{
  for(const a of [-.61,.61]){
   g.save();g.rotate(a)
   path('M-66 -5Q-78 -17 -80 -7Q-88 -4 -80 2Q-80 17 -66 5H66Q79 17 81 6Q88 1 81 -5Q79 -17 66 -5Z')
   g.restore()
  }
  path('M-46 -10C-46 -66 46 -66 46 -10L40 21L23 27L21 48H-21L-23 27L-40 21Z',ink)
  path('M-40 -11C-40 -59 40 -59 40 -11L35 17L18 23L16 43H6V33H2V43H-5V33H-9V43H-16L-18 23L-35 17Z')
  path('M-31 -8L-6 -3Q-7 12 -23 10Q-33 10 -31 -8M31 -8L6 -3Q7 12 23 10Q33 10 31 -8M0 10L7 22H-7Z',ink)
 }
 return c
}

const timber=0x77412b,oak=0xb06a36,bark=0x4c2b26,warm=0xe6a45e,ink=0x2d2330,
 metal=0x394659,dark=0x172b3b,stone=0xa7907c,gold=0xf8b139,linen=0xffe6a3,tile=0xc04225,
 teal=0x147a81,red=0xad302c
const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const cache=new Map()
function craft(kind,flag){
 const root=new T.Group(),body=new IslandBatch(1),glow=new IslandBatch()
 const box=(...args)=>body.box(...args),post=(...args)=>body.pole(...args)
 const accent=parseInt((palette[flag.color]||palette[0]).slice(1),16)
 // Turned timbers, rope, braces and gun barrel rings can share one painted batch.
 const cyl=(p,q,r,c,end=r,n=7,b=body)=>{
  const a=new T.Vector3(...p),d=new T.Vector3(...q).sub(a).normalize()
  const u=new T.Vector3(1,0,0)
  if(Math.abs(d.x)>.86)u.set(0,0,1)
  u.cross(d).normalize()
  const v=new T.Vector3().crossVectors(d,u)
  const ring=(pt,s)=>Array.from({length:n},(_,i)=>new T.Vector3(...pt)
   .addScaledVector(u,s*cos(turn*i/n)).addScaledVector(v,s*sin(turn*i/n)).toArray())
  const lo=ring(p,r),hi=ring(q,end)
  b.skin(lo,hi,c)
  for(let j=2;j<n;j++){
   b.tri(lo[0],lo[j-1],lo[j],c);b.tri(hi[0],hi[j],hi[j-1],c)
  }
 }
 const cord=(a,b,r=.028)=>cyl(a,b,r,0xe6b16b,r,5)
 const lamp=(x,y,z)=>{
  post(x,y,z,.17,.1,.17,metal)
  glow.pole(x,y+.1,z,.143,.32,.135,0xffcd46,6)
  post(x,y+.42,z,.21,.17,.055,metal)
  for(let i of [-1,1])box(x+i*.13,y+.24,z,.028,.42,.056,dark)
 }
 const crate=(x,y,z,s=.76)=>{
  box(x,y+s*.5,z,s,s,s,oak)
  for(let i of [-1,1]){
   box(x,y+s*.5+i*s*.4,z,s*1.03,s*.115,s*1.03,timber)
   box(x+i*s*.42,y+s*.5,z,s*.12,s*1.01,s*1.05,warm)
   cyl([x-i*s*.41,y+s*.14,z+s*.53],[x+i*s*.41,y+s*.86,z+s*.53],.055,timber,.055,4)
  }
 }
 function banner(x,y,z,w){
  const tex=new T.CanvasTexture(flagCanvas(flag));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const material=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide})
  const geo=new T.PlaneGeometry(w,w*.6,16,5)
  geo.translate(w*.5,-w*.3,0)
  const cloth=new T.Mesh(geo,material)
  cloth.name='colours';cloth.position.set(x,y,z);cloth.frustumCulled=false
  root.add(cloth)
  for(const h of [0,.6*w])post(x,y-h-.04,z,.104,.094,.1,gold)
 }
 function frame(w,d,h){
  box(0,.14,0,w+.26,.74,d+.26,stone,0,5)
  box(0,h/2+.24,0,w,h-.48,d,0xf5c684,0,4)
  for(let y of [.51,h-.12])box(0,y,0,w+.23,.22,d+.23,bark)
  for(const s of [-1,1]){
   for(const t of [-1,1]){
    box(s*w/2,h/2,t*d/2,.27,h+.36,.27,timber)
    cyl([s*w/2,.66,t*d*.46],[s*w/2,h-.17,0],.109,oak,.109,4)
   }
   box(s*w/2,1.9,0,.25,2.95,.25,timber)
   box(0,h-.51,s*d/2,w,.13,.17,oak)
  }
  box(0,1.48,d*.5,1.37,2.27,.13,bark)
  for(let n=-2;n<=2;n++)box(n*.23,1.46,d*.5+.086,.218,2.05,.072,n%2?teal:0x1b6065)
  for(let n of [-1,1]){
   box(.64*n,1.48,d*.5+.095,.118,2.32,.19,timber)
   box(0,1.47+n*.71,d*.5+.17,1.14,.095,.075,dark)
   const x=n*w*.309
   box(x,1.86,d*.5,.92,1.04,.17,bark)
   glow.box(x,1.86,d*.5+.088,.73,.85,.044,0xffbd51)
   box(x,1.86,d*.5+.124,.049,.95,.055,timber)
   box(x,1.86,d*.5+.124,.87,.054,.06,timber)
   box(x,1.29,d*.5+.13,1.16,.14,.29,oak)
   for(let j of [-1,1])box(x+j*.57,1.86,d*.5+.11,.23,.95,.07,0x337c76)
  }
  box(0,2.61,d*.5+.13,1.6,.19,.3,timber)
  cyl([.4,1.46,d*.5+.18],[.4,1.46,d*.5+.25],.076,gold)
  box(0,.085,d*.5+.49,1.8,.22,.93,stone,0,5)
  box(0,.25,d*.5+.34,1.66,.25,.61,stone,0,5)
 }
 function roof(w,d,h,pitch,color){
  for(const side of [-1,1]){
   const z=side*d*.44
   body.tri([-w*.46,h,z],[w*.46,h,z],[0,h+pitch,z],oak)
   for(let n=-1;n<=1;n++)box(n*w*.2,h+pitch*(n?.25:.46),z,.14,pitch*(n?.5:.92),.16,bark)
   cyl([-w*.5,h,z],[w*.5,h,z],.14,timber)
   const edge=(t,f,up=0)=>[side*t*w*.5,h+pitch*(1-t)+.099*cos(f*PI*2)+up,(f-.5)*d]
   body.style=9
   // Follow the sweep of the eaves on the underside as well as the tiles.
   for(let j=0;j<10;j++){
    const f=j/10,g=(j+1)/10
    body.quad(edge(0,f,-.025),edge(0,g,-.025),edge(1,g,-.025),edge(1,f,-.025),bark)
   }
   for(let row=0;row<7;row++)for(let j=0;j<10;j++){
    const a=row/7,b=(row+1.23)/7,f=j/10,g=(j+1)/10
    const c=new T.Color(color).multiplyScalar(.77+((row*11+j*5)%7)*.064+(j%3)*.07).getHex()
    body.quad(edge(a,f,.032),edge(a,g,.032),edge(b,g,.107),edge(b,f,.107),c)
    body.quad(edge(b,f,.107),edge(b,g,.107),edge(b,g,.013),edge(b,f,.013),timber)
   }
   body.style=1
   for(let i of [0,1])cyl(edge(0,i,.09),edge(1.05,i,.09),.123,timber)
   cyl(edge(1,0),edge(1,1),.124,bark)
  }
  cyl([0,h+pitch+.09,-d*.52],[0,h+pitch+.09,d*.52],.16,0xfc9b45)
 }
 function logs(x,y,z,length){
  for(let n=0;n<3;n++)for(let j=0;j<3-n;j++){
   const Y=y+n*.39+.21,Z=z+(j-1+n*.5)*.49,L=length+.054*((j+n)%3)
   const log=(a,b,r,c)=>cyl([x+a,Y,Z],[x+b,Y,Z],r,c,r,9)
   log(-L,L,.239,(j+n)%2?timber:bark)
   for(let s of [-1,1]){
    log(L*s,(L+.012)*s,.191,warm);log((L+.013)*s,(L+.021)*s,.083,oak)
    log(L*.58*s,L*.66*s,.255,0xddb168)
   }
  }
 }
 if(kind==='house'||kind==='mill'){
  const mill=kind==='mill'
  frame(4.84,3.55,3.15);roof(5.96,4.52,3.12,mill?2.54:1.75,mill?teal:tile)
  lamp(-.86,2.44,2.03)
  if(mill){
   logs(0,0,-2.62,2.18)
   const wheel=new IslandBatch()
   for(let j=0;j<4;j++){
    const a=PI*j/2,pt=(x,y)=>[cos(a)*x-sin(a)*y,sin(a)*x+cos(a)*y,0]
    cyl(pt(0,0),pt(0,2.25),.071,timber,.043,6,wheel)
    wheel.quad(pt(0,.64),pt(.43,.64),pt(.68,2.14),pt(0,2.14),linen)
    for(let i=0;i<5;i++){
     let r=.64+i*.37
     cyl(pt(0,r),pt(.43+i*.064,r),.039,oak,.037,5,wheel)
    }
   }
   const rotor=wheel.mesh()
   rotor.position.set(0,5.02,2.57);rotor.name='rotor'
   root.add(rotor)
   cyl([0,5.02,1],[0,5.02,2.8],.225,metal,.22)
   cyl([0,5.02,2.8],[0,5.02,2.94],.16,gold)
  }else{
   box(-1.6,4.74,-.87,.76,2.46,.72,stone,0,4)
   box(-1.6,5.96,-.87,.9,.27,.87,0x874238,0,4)
   post(.86,4.21,-.51,.068,2.65,.054,timber);banner(.86,6.8,-.51,1.92)
   crate(1.84,0,2.31)
  }
 }else if(kind==='tower'){
  box(0,.31,0,3.32,1.05,3.32,stone,0,5)
  for(const s of [-1,1])for(const t of [-1,1]){
   const x=s*1.23,z=t*1.23
   post(x,.66,z,.233,7.49,.136,timber)
   for(let y of [1.01,3.35,5.21,6.19])post(x,y,z,.265,.14,.245,metal)
   for(let y of [1,3.27]){
    cyl([x,y,z],[-x,y+2.01,z],.086,oak,.086,5)
    cyl([x,y,z],[x,y+2.01,-z],.086,oak,.086,5)
   }
   box(s*1.63,6.05,0,.17,.19,3.44,oak)
   box(0,6.05,t*1.63,3.44,.19,.17,oak)
  }
  for(let y of [.94,3.21,5.32])box(0,y,0,3.52,.265,3.52,timber)
  for(let i=0;i<17;i++)box(0,.23+i*.3,1.44,.94,.096,.11,warm)
  for(let s of [-1,1])box(s*.46,2.7,1.44,.09,5.4,.15,oak)
  for(let n=-4;n<=4;n++)for(let s of [-1,1]){
   box(n*.38,5.74,s*1.62,.35,.64,.12,timber)
   box(s*1.62,5.74,n*.38,.12,.64,.35,timber)
  }
  roof(4.36,4.22,7.92,1.73,tile)
  post(0,9.33,0,.086,2.38,.066,timber);banner(0,11.58,0,2.62)
  lamp(0,7.23,1.44)
 }else if(kind==='market'){
  for(let j=-5;j<=5;j++)box(j*.47,.11,0,.46,.39,3.97,oak)
  for(let s of [-1,1])for(let t of [-1,1])post(s*2.15,0,t*1.47,.123,3.24,.104,timber)
  for(let n=0;n<12;n++){
   const x=-2.7+n*.45,c=n%2?linen:accent
   for(let s of [-1,1]){
    const p=(u,v)=>[x+u,3.9-v*.89-.22*sin(v*PI),v*1.9*s]
    for(let k=0;k<4;k++){
     let a=k*.25,b=a+.25
     body.quad(p(0,a),p(.45,a),p(.45,b),p(0,b),c)
    }
    body.tri(p(0,1),p(.45,1),[x+.225,2.71,1.9*s],c)
   }
  }
  box(0,1.01,1.25,4.31,1.37,.79,timber)
  box(0,1.72,1.25,4.56,.14,.96,warm)
  for(let i=-1;i<=1;i++){
   crate(i*1.24,.34,-1.12)
   for(let n=0;n<11;n++)post(i*1.35+.125*(n%5-2),1.79+.1*Math.floor(n/10),1.1+.225*Math.floor(n/5),.111,.16,.073,[tile,0x99cc40,gold][i+1],6)
  }
  post(2.77,-.16,-.71,.205,5.46,.165,timber)
  cyl([2.77,3.72,-.71],[2.77,5.61,1.87],.116,oak)
  cyl([2.77,5.14,-1.25],[2.77,5.14,1.68],.164,timber)
  cord([2.77,5.54,1.79],[2.77,2.1,1.79])
  crate(2.77,1.21,1.79,.9);lamp(-2.15,2.29,1.74)
 }else if(kind==='gun'){
  for(let j=-3;j<=3;j++)box(j*.389,.075,0,.38,.32,2.8-.088*j*j,oak)
  for(let s of [-1,1]){
   box(s*.53,.71,-.11,.26,.81,1.83,red)
   for(let z of [-.61,.62]){
    cyl([s*.61,.59,z],[s*.88,.59,z],.365,bark,.365,12)
    cyl([s*.88,.59,z],[s*.933,.59,z],.251,oak,.251,11)
    cyl([s*.93,.59,z],[s*.982,.59,z],.092,metal)
   }
  }
  const muzzle=z=>[0,1.14+.145*z,z]
  cyl(muzzle(-1.05),muzzle(1.77),.46,metal,.317,16)
  for(let z of [-1.12,-.72,.38,1.55])cyl(muzzle(z),muzzle(z+.143),z<0?.505:.389,z===.38?gold:dark,z<0?.505:.389,16)
  cyl(muzzle(1.77),muzzle(1.787),.268,0x111422,.267,16)
  cyl(muzzle(-1.31),muzzle(-1.07),.134,dark,.24)
 }else if(kind==='wall'){
  for(let n=-5;n<=5;n++){
   const x=n*.454,h=2.53+.25*cos(n*4.8)
   post(x,-.19,0,.244,h+.19,.216,n%3?timber:oak)
   post(x,h,0,.215,.49,0,warm)
  }
  for(let s of [-1,1])for(let y of [.52,1.97]){
   box(0,y,s*.224,5,.209,.154,bark)
   for(let i=-2;i<=2;i++)box(i,y,s*.323,.113,.108,.073,metal)
  }
  cyl([0,1.26,.295],[0,1.26,.46],.82,gold,.82,8)
  cyl([0,1.26,.46],[0,1.26,.49],.741,accent,.741,8)
  cyl([0,1.26,.49],[0,1.26,.64],.31,metal,.134,8)
 }else if(kind==='mast'){
  post(0,-.16,0,1.24,.49,1.09,stone,10)
  post(0,.33,0,.617,.59,.429,metal)
  post(0,.9,0,.21,9.13,.098,timber)
  for(let y of [.42,.81,1.41,6.52,9.94])post(0,y,0,y<1?.65:.22,.16,y<1?.63:.22,gold)
  post(0,10.07,0,.19,.47,.02,gold)
  for(let s of [-1,1])cord([0,6.51,0],[s*1.16,.52,-.37])
  banner(0,9.84,0,4.87)
  crate(-.91,.13,-.31,.86);lamp(-.91,.99,-.31)
  for(let s of [-1,1])post(s*.66,.14,1,.074,.893,.071,timber)
  box(0,1.04,1,1.74,.134,.91,oak)
  box(0,1.122,1,1.32,.031,.74,linen,.08)
  for(let j=0;j<6;j++)box(-.49+j*.168,1.147,1+sin(j)*.14,.097,.022,.083,0x915236)
  post(.42,1.15,.88,.084,.093,.062,red,6)
 }else if(kind==='wood')logs(0,0,0,1.18)
 else if(kind==='stone'||kind==='iron'){
  const ore=kind==='iron'
  body.style=ore?16:3
  for(let i=0;i<12;i++){
   const r=i===0?.81:.39+.17*sin(31*i),h=i===0?1.54:.79+.39*cos(i*4)
   const x=i===0?0:cos(i*2.4)*.947,z=i===0?0:sin(i*2.4)*.924
   post(x,-.165,z,r*1.07,h*.85,r,ore?metal:0x887879,6)
   post(x,h*.85-.165,z,r,h*.34,r*.52,ore?0x5e7184:0xd9bf9f,6)
   if(ore&&i%2===0)cyl([x,h-.25,z],[x+.215,h+.34,z-.083],r*.43,0xe48541,r*.186,5)
  }
 }
 root.add(body.mesh())
 if(glow.p.length)root.add(glow.mesh(lit,false))
 return root
}

// A settlement can have many identical structures. Keep one copy of each
// mesh and texture on the GPU and release it when its final instance leaves.
export function estateModel(kind,flag={color:0,icon:0}){
 const key=['wall','market','house','mast','tower'].includes(kind)?kind+'-'+flag.color+'-'+flag.icon:kind
 let entry=cache.get(key)
 if(!entry){
  entry={template:craft(kind,flag),refs:0}
  cache.set(key,entry)
 }
 entry.refs++
 const model=entry.template.clone(),rotor=model.getObjectByName('rotor'),cloth=model.getObjectByName('colours')
 let alive=true
 model.userData.animate=t=>{
  if(rotor)rotor.rotation.z=-t*.73
  if(!cloth||entry.tick===t)return
  entry.tick=t
  const p=cloth.geometry.attributes.position,uv=cloth.geometry.attributes.uv,w=cloth.geometry.parameters.width
  for(let n=0;n<p.count;n++){
   const u=uv.getX(n),v=uv.getY(n)
   p.setY(n,w*((v-1)*.6+u*(.026*sin(9*u-3*t+v)-.056)))
   p.setZ(n,w*.066*u*(sin(10*u-3.1*t+v*.73)+.35*sin(17*u-5.22*t)))
  }
  p.needsUpdate=true
  cloth.geometry.computeVertexNormals()
 }
 model.userData.dispose=()=>{
  if(!alive)return
  alive=false
  if(--entry.refs===0){
   entry.template.traverse(o=>{
    o.geometry?.dispose()
    if(o.name==='colours'){o.material.map.dispose();o.material.dispose()}
   })
   cache.delete(key)
  }
 }
 return model
}
