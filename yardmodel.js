import * as T from 'three'

// Local batches based on the hull lofting utilities in ships.js. These meshes
// belong to a single project so a part replacement cannot affect the game fleet.
const {sin,cos,PI,max,min,abs,sqrt}=Math, tau=2*PI;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), mix=(a,b,t)=>a.clone().lerp(b,t);
const up=v(0,1,0), right=v(1), col=new Map();
const color=c=>{ if(c.isColor)return c; if(!col.has(c))col.set(c,new T.Color(c));return col.get(c) };
const shade=(c,k)=>color(c).clone().multiplyScalar(k);
const timber=0x8e4524, plank=0xab5b32, rail=0x522733, oak=0x673329, tar=0x292138, trim=0xf6b144, brass=0xbf652e, highlight=0xffe9a1, rope=0x794435, linen=0xffebba, steel=0x49405a;


const all=[-1,1];
class Batch{
 constructor(){ this.p=[];this.c=[];this.uv=[];this.wave=[] }
 tri(a,b,c,k){
  const co=color(k);
  for(const d of [a,b,c]) {
   this.p.push(d.x,d.y,d.z); this.c.push(co.r,co.g,co.b);
   const uv=d.uv||[0,0];
   this.uv.push(uv[0],uv[1]);this.wave.push(d.wave||0);
  }
 }
 q(a,b,c,d,k){this.tri(a,b,c,k);this.tri(c,d,a,k)}
 // Tapered cross-sections, including curved ribs, cables and claws.
 tube(path,r,k,n=6,cap=true){
  let last,axis;
  for(let i=0;i<path.length;i++){
   const p=path[i], rad=Array.isArray(r)?r[i]:r;
   const tangent=path[min(path.length-1,i+1)].clone().sub(path[max(0,i-1)]).normalize();
   if(!axis)axis=abs(tangent.y)>.96?right:up;
   const x=tangent.clone().cross(axis).normalize(),y=axis=x.clone().cross(tangent).normalize();
   const row=[];
   for(let j=0;j<n;j++){
    const a=tau*(j+.5)/n;
    const d=p.clone().addScaledVector(x,rad*cos(a)).addScaledVector(y,rad*sin(a));
    row.push(d);
   }
   for(let j=0;j<n;j++){
    const u=(j+1)%n;
    if(last)this.q(last[j],last[u],row[u],row[j],k);
    if(cap&&i===0)this.tri(p,row[u],row[j],k);
    if(cap&&i===path.length-1)this.tri(p,row[j],row[u],k)
   }
   last=row;
  }
 }
 rod(a,b,r,k,n=6,r2=r){this.tube([a,b],[r,r2],k,n)}
 cord(a,b,slack=.09,r=.025,k=rope){
  const path=[];
  for(let j=0;j<7;j++){
   const u=j/6,p=mix(a,b,u);
   p.y-=slack*sin(u*PI);path.push(p)
  }
  this.tube(path,r,k,3,false)
 }
 box(x,y,z,w,h,d,k){
  const p=(a,b,c)=>v(x+a*w*.5,y+b*h*.5,z+c*d*.5);
  for(const s of all){
   this.q(p(s,1,1),p(s,-1,1),p(s,-1,-1),p(s,1,-1),k);
   this.q(p(1,s,1),p(-1,s,1),p(-1,s,-1),p(1,s,-1),k);
   this.q(p(1,1,s),p(-1,1,s),p(-1,-1,s),p(1,-1,s),k);
  }
 }
 oval(x,y,z,a,b,c,k,n=10,m=6,lean=0){
  let last;
  for(let j=0;j<=m;j++){
   const lat=PI*(j/m-.5), row=[];
   for(let i=0;i<n;i++){
    const lon=tau*i/n;
    row.push(v(x+a*cos(lon)*cos(lat)+lean*sin(lat),y+b*sin(lat),z+c*sin(lon)*cos(lat)))
   }
   if(last)for(let i=0;i<n;i++){
    const f=(i+1)%n;
    this.q(last[i],last[f],row[f],row[i],k);
   }
   last=row
  }
 }
 mesh(material,wind=false){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  if(wind){g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('ripple',new T.Float32BufferAttribute(this.wave,1))}
  g.computeVertexNormals();
  const o=new T.Mesh(g,material);o.castShadow=o.receiveShadow=true;
  return o;
 }
}

// Distinct hand-inked pennants. A full-size design goes on the main sail.
function canvasMark(sail,paint,emblem){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=c.height=512
 const p=c.getContext('2d')
 p.fillStyle='#fff';p.fillRect(0,0,512,512)
 p.fillStyle='#58372618'
 for(let i=0;i<850;i++)p.fillRect(i*787%512,i*677%512,.5,5+sin(i)*5)
 for(let i=1;i<10;i++){
  p.fillStyle='#5e382530';p.fillRect(i*51,0,1.8,512)
  p.fillStyle='#70442846'
  for(let j=0;j<512;j+=9)p.fillRect(i*51+4,j,1.5,4)
 }
 const dark=color(sail).getHSL({}).l<.27
 const ink=dark?'#ffe9a0':'#281e32'
 const trim=dark?'#dca251':'#9a4434'
 p.strokeStyle='#553528aa';p.lineWidth=3;p.strokeRect(25,28,462,456)
 p.strokeStyle='#382522';p.lineWidth=4
 p.setLineDash([6,7]);p.strokeRect(30,33,452,446);p.setLineDash([])
 p.strokeStyle='#000';p.lineWidth=16;p.strokeRect(9,9,494,494)
 // Recover the base hue before drawing the colored device on top.
 p.globalCompositeOperation='multiply';p.fillStyle='#'+color(sail).getHexString();p.fillRect(0,0,512,512);p.globalCompositeOperation='source-over'
 p.strokeStyle=trim;p.lineWidth=9;p.strokeRect(10,10,492,492)
 p.translate(256,246);p.lineJoin='round';p.lineCap='round'
 const stroke=(d,col=ink,w=10)=>{p.strokeStyle=col;p.lineWidth=w;p.stroke(new Path2D(d))}
 const fill=(d,col=ink)=>{p.fillStyle=col;p.fill(new Path2D(d))}
 const ring=(r,k,w)=>{p.strokeStyle=k;p.lineWidth=w;p.beginPath();p.arc(0,0,r,0,tau);p.stroke()}
 for(const s of all)for(const h of all){
  p.save();p.scale(s,h)
  fill('M-246 -231L-167 -231 Q-222 -217 -246 -140Z',trim)
  fill('M-207 -199L-164 -188L-198 -183L-205 -153Z',ink)
  p.restore()
 }
 ring(119,trim,6);ring(109,trim,2)
 if(emblem===0){
  for(let i=0;i<8;i++){
   p.rotate(PI/4)
   p.save();if(i%2===0)p.scale(.72,.72)
   fill('M-27 -25L0 -176L27 -25L0 0Z')
   fill('M0 -155L18 -24L0 -10Z',trim);p.restore()
  }
  ring(23,ink,16);ring(15,trim,17)
 }else if(emblem===1){
  for(const s of all){
   p.save();p.scale(s,1)
   fill('M-1 116C31 102 87 81 109 23L131 31L129 -28L72 -4L94 7Q63 69 11 71L9 -59L67 -67L62 -84L7 -80L9 -100L-1 -99Z')
   fill('M46 111Q93 100 127 62Q105 114 46 111Z',trim);p.restore()
  }
  p.translate(0,-123);ring(26,ink,14);p.translate(0,123)
  stroke('M-73 -52Q80 -8 8 24T-3 87',trim,10)
 }else{
  for(const s of all){
   p.save();p.scale(s,1)
   fill('M-1 -27L55 -71L189 -99Q154 -47 90 -44L36 -16L146 -35Q120 -5 72 -4L18 17L105 11Q94 26 54 34L14 56L48 109L9 88L0 135Z')
   p.restore()
  }
  fill('M-20 1L-14 -99L12 -96L39 -75L10 -78L19 1Z')
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 return texture
}

export function yardShip({size=1,timber:kind=0,paint='#197478',sail='#ffe3ac',emblem=0,build=false,missing=[]}={}){
 const group=new T.Group(),spots=[],absent=new Set(missing)
 const has=id=>!absent.has(id),broken=id=>!build&&!has(id)
 const timberwork=new Batch(),cloth=new Batch(),glass=new Batch()
 const b=timberwork
 const X=[3.35,4.6,5.92][size],W=[1.11,1.48,1.93][size],H=[1.89,2.38,2.98][size],M=[6,8,10][size]
 const n=[20,26,34][size],rows=[7,10,13][size],centre=[.1,.01,-.1][size]
 const timber=[0x9b5431,0x6b402d,0x72362b][kind],plank=[0xc7834c,0x945f42,0x9a4930][kind],oak=[0x804124,0x523023,0x461e23][kind]
 const enamel=has('paint')?paint:0x9b5933,bronze=has('paint')?trim:0xc9894a
 const dark=0x291e28,black=0x18172a,gold=0xffcb63,grain=[0x9a552f,0x754028,0x692d22][kind],clothTint=0xe6d5aa
 const spot=(id,q)=>spots.push({id,x:q.x,y:q.y,z:q.z})
 const bean=(p,x,y,z,c)=>b.oval(p.x,p.y,p.z,x,y,z,c,7,5)
 const lerp=(a,b,u)=>a+(b-a)*u
 const rand=i=>.5+.5*sin(i*27.37+3.1)
 function skin(u,t,s=1,offset=0){
  const rocker=(.15+.12*size)*u**4+(.16+.075*size)*max(0,-u)**3
  const bloom=.13+.87*sin(t*1.77)**.74
  const half=W*(max(0,1-(u<0?.55+.12*(1-t):1)*u*u)**.73)*bloom
  return v(X*u*(.87+.13*t),.77+(H-.77)*t+rocker*(.6+.4*t),s*max(.001,half+offset))
 }
 const at=(u,s=1,h=0,o=0)=>{let p=skin(u,1,s,o);p.y+=h;return p}
 const along=(lo,hi,num,fn)=>Array.from({length:num+1},(_,i)=>fn(lerp(lo,hi,i/num),i))
 const xAt=i=>i/n*2-1
 const strip=(u,t,s,k,thick)=>b.tube(along(-1,1,n,x=>skin(x,t,s,u)),thick,k,5,false)

 // Centerline keel, ribs swept from the bilge, sternpost and stem.
 spot('keel',v(0,.71,.18))
 spot('frames',skin(-.4,.78,1,.05))
 if(has('keel')){
  b.tube(along(-1,1,n,u=>skin(u,0,0)),.143,oak,6)
  for(const s of all)b.tube(along(0,1,7,t=>skin(s,t,0)),.116,timber,6)
 }else{
  for(const h of all){
   b.box(h*X*.47,.79,build?h*.17:0,.74*X,.19,.25,oak)
   b.box(h*X*.45,.893,build?h*.17:0,X*.69,.02,.08,plank)
   for(let j=0;j<4;j++)b.box(h*X*(.12+j*.21),.91,build?h*.17:0,.017,.024,.18,linen)
  }
 }
 // Survey lines show the future sheer and the arc of each frame on an empty slip.
 if(build&&absent.size>=10){
  const chalk=(a,e,count)=>{
   for(let j=0;j<count;j++)b.rod(mix(a,e,j/count),mix(a,e,(j+.51)/count),.012,highlight,4)
  }
  for(const s of all){
   for(let i=0;i<n;i++)chalk(at(xAt(i),s),at(xAt(i+1),s),2)
   if(!has('frames'))for(let i=0;i<=6;i++){
    const u=i/3-1
    for(let j=0;j<6;j++)chalk(skin(u,j/6,s),skin(u,(j+1)/6,s),2)
   }
  }
 }
 if(has('frames')||!build)for(let i=0;i<=n;i+=2){
  const u=xAt(i)
  for(const s of all){
   const cut=broken('frames')&&s===1&&abs(u+.4)<.28
   const frame=along(0,cut?.36:.996,9,t=>skin(u,t,s,-.065))
   frame.unshift(skin(u,0,0));b.tube(frame,.085,shade(oak,.83+.4*rand(i)),5)
   if(cut)b.rod(frame.at(-1),frame.at(-1).clone().add(v(.2,.37,.09)),.065,plank,4,.01)
  }
 }
 for(let i=0;i<3;i++)spot('plank'+(i+1),skin((i-1)*.66,.47,1,.07))
 for(const s of all){
  for(let i=0;i<n;i++){
   const u=xAt(i),w=xAt(i+1),mid=(u+w)*.5
   const id='plank'+(mid<-.333?1:mid>.333?3:2)
   for(let j=0;j<rows;j++){
    const t=j/rows,r=(j+1)/rows
    const code=i*32+j
    const near=abs(mid*3-Math.round(mid*1.5)*2)
    const gap=broken(id)&&s===1&&abs((t+r)*.5-.52)<.31-near*.315+.062*sin(j*6.8+code)
    if((!has(id)&&build)||gap){
     if(gap){
      // The charred inner lining sits behind the ribs. Tapered cross-grain
      // fragments catch raking light at the rim of the missing outer boards.
      const rim=(a,h)=>skin(a,h,s,-.21)
      b.q(rim(u,t),rim(w,t),rim(w,r),rim(u,r),shade(dark,.38+.39*rand(code)))
      for(const h of [r,t])if(abs(h-.52)>.245-near*.315)b.q(skin(u,h,s),skin(w,h,s),rim(w,h),rim(u,h),shade(0x56321e,.5+.48*rand(code)))
     }
     if(gap)for(const dir of all){
      const o=dir===1?w:u,edge=near>.25&&dir*(mid*3-Math.round(mid*1.5)*2)>0
      if(!edge)continue
      const a=skin(o,t,s),e=skin(o,r,s),tip=skin(o-dir*.065*rand(code),t+.48/rows,s,.1)
      b.tri(a,e,tip,grain);b.tri(e,tip,skin(o,r,s,-.11),0xdd9b52)
     }
     continue
    }
    const a=skin(u,t,s),e=skin(w,t,s),f=skin(w,r,s),g=skin(u,r,s)
    const k=j===rows-1||j===rows-3&&size===2?enamel:j===0?oak:j<rows*.39?grain:plank
    const faded=broken('paint')&&j>=rows-3&&rand(i+j*4)<.39
    b.q(a,e,f,g,shade(faded?0x704638:k,.71+.36*rand(j*5+(i+j*3>>2))))
    b.q(a,e,skin(w,t+.072/rows,s,.004),skin(u,t+.072/rows,s,.004),oak)
    if((i+j*3)%4===0){
     b.q(a,g,skin(u+.003,r,s,.002),skin(u+.003,t,s,.002),rail)
     if(j>1)bean(skin(u+.012,(t+r)/2,s,.004),.016,.016,.018,brass)
    }
    if(j>=2&&rand(code)>.18){
     const u1=lerp(u,w,.11),m=t+(.3+.32*rand(code*4))/rows
     b.tri(skin(u1,m,s,.01),skin(u1,m+.06/rows,s,.01),skin(lerp(u,w,.96),m+.06/rows,s,.01),shade(k,rand(code*3)>.47?.65:1.31))
    }
   }
  }
  if(!build||has('plank1'))for(let j=0;j<rows;j++){
   const a=skin(-1,j/rows,s),d=skin(-1,(j+1)/rows,s)
   b.q(a,d,skin(-1,(j+1)/rows,0),skin(-1,j/rows,0),shade(timber,1-j%2*.16))
  }
  if(has('deck')){
   strip(.022,.98,s,rail,.064);strip(.036,.98,s,bronze,.031)
   strip(.018,1-1/rows,s,bronze,.039)
   if(size===2)strip(.024,1-3/rows,s,bronze,.027)
  }
 }

 spot('deck',at(.3,1,.13))
 spot('paint',skin(-.6,.94,1,.1))
 spot('bow',at(.98,0,.2))
 spot('rudder',v(-X-.19,1.56,.32))
 // Planked deck, coaming, hatch, wheel, lanterns.
 if(has('deck')||!build){
  for(let i=0;i<n;i++)for(let j=-6;j<6;j++){
   if(broken('deck')&&abs(i/n-.66)<.16&&j>=-1&&j<=4)continue
   const pt=(a,d)=>at(xAt(a),d/6,-.024)
   const a=pt(i,j),e=pt(i+1,j),g=pt(i,j+1),f=pt(i+1,j+1)
   b.q(a,e,f,g,shade(0xd38a4a,.76+.19*rand(j+(i>>2)*34)))
   b.q(a,e,pt(i+1,j+.062),pt(i,j+.062),grain)
  }
  for(const s of all){
   for(let i=0;i<=n;i+=2){
    const u=xAt(i)
    b.rod(at(u,s),at(u,s,.22),.045,oak,6)
    bean(at(u,s,.24),.049,.056,.049,bronze)
   }
   b.tube(along(-1,1,n,u=>at(u,s,.19)),.037,timber,5,false)
   if(size)for(let i=0;i<size*3;i++){
    const u=(i/(size*3-1)-.5)*.98
    if(broken('deck')&&abs(u-.3)<.2)continue
    const base=at(u,s,.1)
    b.box(base.x,base.y,base.z-s*.19,.28,.18,.36,oak)
    b.rod(at(u,s,.17,-.38),at(u,s,.17,.22),.105,steel,8,.073)
    b.rod(at(u,s,.17,.19),at(u,s,.17,.24),.09,brass,8)
    b.rod(at(u,s,.17,.231),at(u,s,.17,.245),.058,black,8)
   }
  }
  if(!size){
   for(let i=-1;i<=1;i++)b.box(i*1.53,H+.046,0,.34,.11,1.88,timber)
  }else if(has('deck')){
   b.box(X*.29,H+.07,0,1.12,.12,.85,oak)
   for(let j=0;j<7;j++)b.box(X*.29+(j-3)*.146,H+.135,0,.116,.032,.8,plank)
  }
  if(size){
   const x=-X*.795,h=.45+.21*size,y=H+.37,w=W*.63
   b.box(x,y+.22,0,.38*X,h*1.18,w*2,oak)
   for(let i=0;i<5;i++){
    const z=(i-2)*w*.36
    glass.box(x-X*.193,y+.28,z,.048,h*.59,w*.25,0xffcb63)
    b.box(x-X*.205,y+.28,z,.025,h*.61,.029,oak)
   }
   b.box(x-X*.205,y+.28,0,.034,.023,w*2,oak)
   for(const s of all){
    for(let i=-1;i<=1;i++){
     const a=x+i*.11*X
     glass.box(a,y+.23,s*w,X*.08,h*.54,.04,0xffcc70)
     b.box(a,y+.23,s*(w+.026),.025,h*.56,.028,oak)
    }
    b.box(x,y+.23,s*(w+.026),X*.37,.022,.028,oak)
    for(const dy of [-.31,.31])b.box(x,y+.23+h*dy,s*w,X*.39,.057,.086,bronze)
    const z=(w+.11)*s
    b.rod(v(x-X*.17,y,z),v(x-X*.17,y+h+.66,z),.034,steel)
    glass.oval(x-X*.17,y+h+.49,z,.102,.164,.102,0xffda73)
    for(const dy of [.34,.65])b.oval(x-X*.17,y+h+dy,z,.133,.066,.133,brass)
   }
   b.box(x,y+.25+h*.6,0,X*.43,.14,2*w+.2,enamel)
   b.box(x,y+.32+h*.6,0,X*.43,.05,2*w+.2,bronze)
   for(let i=0;i<4;i++)b.box(-X*.59+i*.146,H+.88-i*.22,-W*.4,.195,.11,.52,timber)
  }
  const wp=-X*.4
  b.box(wp,H+.31,0,.13,.61,.14,oak)
  const wheel=(a,r)=>v(wp,H+.59+sin(a)*r,r*cos(a))
  b.tube(along(0,tau,22,a=>wheel(a,.29)),.036,oak,5,false)
  for(let i=0;i<8;i++)b.rod(wheel(0,0),wheel(i*PI/4,.387),.026,bronze)
  bean(wheel(0,0),.074,.074,.074,bronze)
 }
 if(has('rudder')||!build){
  const axis=v(-.93*X,1.23,0)
  b.rod(axis,at(-1,0,.31),.094,oak)
  const foot=broken('rudder')?1.36:.77
  for(let i=0;i<3;i++)b.box(-.93*X-.15*(i+1),.5*(foot+1.98),0,.145,1.98-foot,.148,shade(timber,1-.08*i))
  for(let j=0;j<2;j++)b.box(-.93*X-.21,1.32+.41*j,0,.69,.056,.171,steel)
  if(broken('rudder'))b.rod(axis,axis.clone().add(v(-.28,-.38,.42)),.077,plank,4,.02)
 }
 if(has('bow')){
  b.rod(at(.78,0,.14),v(X*1.19,H+1.04,0),.104,timber,8,.049)
  b.rod(at(.96,0,.06),v(X*1.09,H+.83,0),.126,bronze,7,.065)
  bean(v(X*1.081,H+.82,0),.138,.125,.11,gold)
  for(const s of all)for(let i=0;i<4;i++){
   const k=1-i*.104
   b.rod(v(X*.99,H+.44,s*.13),at(k,s,.12),.054,bronze,6,.019)
  }
 }else if(!build)b.rod(at(.78,0,.14),at(.98,0,.34),.097,oak,5,.05)

 const mx=centre*X
 spot('mast',v(mx,H+1.25,.25));spot('rig',v(mx-.96,(H+M)*.5,W*.77))
 spot('sail',v(mx-.22,M-.98,.42))
 const mastList=size===2?[[mx,M,3.98],[X*.54,M-.83,2.77],[-X*.72,M-2.26,1.86]]:[[mx,M,size?4.8:3.64]]
 const flagColor=shade(paint,1.25)
 for(let m=0;m<mastList.length;m++){
  const [x,y,width]=mastList[m]
  const bottom=H+(m===2?1.88:.84)
  const top=y-.72
  const stop=broken('mast')&&m===0?H+1.1:y
  if(!has('mast')&&build)continue
  b.rod(v(x,H,0),v(x,stop,0),.121,plank,9,.058)
  if(stop<y){
   for(let j=0;j<5;j++)b.rod(v(x,stop-.23,0),v(x+.07*sin(j*4),stop+rand(j)*.42,.09*cos(j*4)),.042,timber,4,.003)
   continue
  }
  for(const h of [H+.18,top-.24,top+.23,y-.1])b.rod(v(x,h-.048,0),v(x,h+.048,0),.129,bronze,8)
  bean(v(x,y,0),.096,.106,.096,bronze)
  if(size>0){
   b.rod(v(x,top-.23,0),v(x,top,0),.14,oak,9,.32)
   b.rod(v(x,top-.065,0),v(x,top,0),.335,brass,9)
  }
  const yard=(u,h)=>v(x+(u-.5)*width*.9,h,(u-.5)*width*.437)
  if(has('rig')||!build){
   b.rod(yard(-.072,top),yard(1.072,top),.065,oak,8)
   for(const s of all){
    const base=x/X
    const rigA=at(base-.18,s,.19),rigB=at(base+.125,s,.19)
    const join=v(x,top-.12,s*.13)
    for(const u of [0,.5,1]){
     const start=mix(rigA,rigB,u)
     if(broken('rig')&&s===1){
      b.cord(start,start.clone().add(v(.4*u,-.81,.14)),.32,.022,dark)
      b.cord(join,join.clone().add(v((u-.35)*.75,-1.3,s*.48)),.21,.021,rope)
     }else b.cord(start,join,.05,.024,dark)
    }
    if(has('rig')||s<0)for(let j=0;j<14;j++){
     const u=.065+j*.058
     b.rod(mix(rigA,join,u),mix(rigB,join,u),.016,rope,4)
    }
    b.cord(yard(s>0?1:0,top),v(x,y-.05,0),.09,.018,rope)
   }
   if(m>0)b.cord(v(x,y-.05,0),v(mx,M-.12,0),.22,.025,dark)
   if(has('bow')&&m===(size===2?1:0))b.cord(v(x,top,0),v(X*1.19,H+1.04,0),.14,.026,dark)
  }
  if(!has('sail')&&build)continue
  if(!has('rig')&&build)continue
  // Curved cloth loft. Missing canvas is torn into triangles and loose tails.
  const point=(u,t)=>{
   const curve=sin(t*PI),f=u*2-1
   const p=yard(.5+(u-.5)*(1-.105*t-.063*curve),top-t*(top-bottom)+.18*(1-f*f)*t)
   const bend=curve*(1-.38*f*f)
   p.z+=.39*bend+.025*sin(PI*u*12)*curve
   p.x-=bend*.16;p.uv=[u,1-t];p.wave=bend+.28*t
   return p
  }
  for(let i=0;i<24;i++)for(let j=0;j<18;j++){
   const u=i/24,t=j/18
   if(broken('sail')&&(j/18>.51+.32*sin(i*1.6)||j>3&&abs(i-10)<j*.48))continue
   const c=1-.069*(i%2)-.08*(j/18)**3
   cloth.q(point(u,t),point((i+1)/24,t),point((i+1)/24,(j+1)/18),point(u,(j+1)/18),shade(0xffffff,c))
  }
  if(has('rig'))for(const u of [0,1]){
   const edge=point(u,1)
   if(has('sail'))b.cord(edge,at((edge.x/X),u?1:-1,.08),.068,.022,rope)
  }
 }

 const clock={value:0},owned=[]
 function add(batch,mat,wave=false){
  if(batch.p.length===0)return
  const mesh=batch.mesh(mat,wave);group.add(mesh);owned.push(mesh)
  if(wave){
   const wind=shader=>{
    shader.uniforms.windTime=clock
    shader.vertexShader='uniform float windTime;attribute float ripple;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.z += ripple*(.065*sin(windTime*2.35+position.y*1.6)+.036*sin(windTime*3.+position.x*2.6));
    transformed.y += .035*ripple*sin(position.x*1.6+windTime*2.1);
    `)
   }
   mat.onBeforeCompile=wind
   mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
   mesh.customDepthMaterial.onBeforeCompile=wind
  }
 }
 const solid={vertexColors:true,side:T.DoubleSide}
 add(b,new T.MeshStandardMaterial({...solid,roughness:.83}))
 if(glass.p.length)add(glass,new T.MeshBasicMaterial(solid))
 if(cloth.p.length)add(cloth,new T.MeshLambertMaterial({...solid,map:canvasMark(sail,paint,emblem)}),true)
 let banner
 if(has('mast')&&has('rig')){
  const flag=new Batch()
  const fp=(u,t)=>v(-u*1.35,M-.46*t+.055*sin(u*8)+.15*(t-.5)*u,0)
  for(let i=0;i<14;i++){
   const u=i/14,w=(i+1)/14
   for(let j=0;j<4;j++)flag.q(fp(u,j/4),fp(w,j/4),fp(w,(j+1)/4),fp(u,(j+1)/4),j===3?gold:flagColor)
  }
  banner=flag.mesh(new T.MeshLambertMaterial(solid))
  banner.position.x=mx;group.add(banner);owned.push(banner)
 }
 function update(t){
  clock.value=t
  if(banner){
   const a=banner.geometry.attributes.position
   for(let i=0;i<a.count;i++){const u=-a.getX(i);a.setZ(i,u*(.12*sin(4*t-u*4)+.04*sin(8*t-u*6)))}
   a.needsUpdate=true
  }
 }
 function dispose(){
  for(const mesh of owned){
   mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();mesh.customDepthMaterial?.dispose()
  }
  group.clear()
 }
 return {group,spots,update,dispose}
}
