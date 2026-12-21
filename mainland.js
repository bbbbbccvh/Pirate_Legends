import * as T from 'three'

// Coordinates here are metres relative to Kronhafen. The chart and the ground
// share the same centre lines, including the junctions outside the towns.
const quay=[0,1350],market=[-480,850],forge=[520,830],cove=[-1030,270]
const city=[0,360],ruins=[1010,180],mine=[-770,-480],grove=[790,-500]
const towns=[quay,market,forge,cove,city,ruins,mine,grove]
const fort=[0,-750],gate=[0,-443]
const camps=[[120,1150],[330,1090],[-260,630],[320,490],[-920,570],[780,560],[-710,-120],[700,-145],[-310,-280],[300,-270],[0,-350],[1210,-110],[-1200,0],[0,950]]
const [a,b,c,d,e,f,g,h,i,j,k,l,m,n]=camps
export const mainRoads=[
 [[0,1598],quay,[0,1170],n,[0,755],[30,600],[0,486],city],
 [quay,[-128,1234],[-191,1103],[-333,1030],market],
 [quay,a,b,forge], [market,[-198,920],n,[255,902],forge],
 [market,c,[-174,506],city,d,[411,659],forge],
 [market,[-750,769],e,cove], [forge,f,[872,336],ruins],
 [cove,[-800,348],[-516,393],[-300,309],city,[276,332],[497,240],[810,185],ruins],
 [cove,m,[-1064,-210],mine],[mine,[-864,-281],g,[-877,71],cove],
 [mine,[-516,-327],i,k,j,[539,-341],grove],
 [mine,[-1044,-783],[-856,-1030],[-536,-1130],[-92,-1046],[407,-1100],[726,-972],[884,-741],grove],
 [ruins,l,[1048,-325],grove],[ruins,[829,33],h,[689,-322],grove],
 [i,[-118,-28],[-103,201],city,[142,97],j],
 [g,[-569,-202],i],[j,[511,-112],h],
 [city,[0,148],[-31,-76],[0,-212],k,gate]
]
const {sin,cos,hypot,floor,max,min,abs,sqrt,PI,exp}=Math
const TAU=2*PI
const clip=x=>min(1,max(0,x))
function soft(x){x=clip(x);return x*x*(3-2*x)}
const dist2=(x,z,[u,v])=>(x-u)**2+(z-v)**2
const peaks=[[-1280,-290,75,180],[-50,-1280,90,189],[340,-1250,66,156],[1280,-570,77,184],[670,410,62,140],[-550,220,56,138],[-716,1055,49,164],[826,947,42,172]]
const flats=[6,21,18,14,24,16,41,22]
const size=3328,half=size/2,step=8,res=size/step,N=res+1,grain=2048,ratio=grain/size
function randomStream(s){
 return ()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296}
}
function hill(x,z){
 const r=sqrt(x*x+z*z)
 if(r>1616)return -4
 const shore=1595-r
 const sand=shore<0?max(-4,shore*.36):shore*.085
 if(shore<37)return sand
 let y=25+7.5*sin(x*.0167+sin(z*.023))+5.1*cos(z*.023+sin(x*.012))
    +2.6*cos(.041*x+.037*z)+1.4*sin(.068*z+.031*x)*cos(.046*x)
    +1.1*cos(.072*x+.121*z)
 for(const p of peaks){
  const u=dist2(x,z,p)/(p[3]*p[3])
  if(u<6)y+=p[2]*exp(-u)*(1+.065*sin(.031*x)*cos(.038*z))
 }
 y+=(sand-y)*(1-soft((shore-37)/127))
 let d=dist2(x,z,fort)
 if(d<520*520)y+=(34-y)*(1-soft((sqrt(d)-315)/205))
 for(let i=0;i<towns.length;i++){
  const d=dist2(x,z,towns[i]),extent=i===4?181:126
  if(d<(extent+110)**2)y+=(flats[i]-y)*(1-soft((sqrt(d)-extent)/110))
 }
 return y
}
function relief(){
 const field=new Float32Array(N*N)
 for(let row=0;row<N;row++)for(let col=0;col<N;col++)field[row*N+col]=hill(col*step-half,row*step-half)
 // Interpolate the identical diagonal used by terrain triangles. Boots,
 // shadows and distant shots all test the same ground.
 const height=(x,z)=>{
  x=(x+half)/step;z=(z+half)/step
  if(x<0||z<0||x>=res||z>=res)return -4
  const i=floor(x)+N*floor(z)
  x-=floor(x);z-=floor(z)
  return x+z<1?field[i]*(1-x-z)+field[i+1]*x+field[i+N]*z:
   field[i+N+1]*(x+z-1)+field[i+N]*(1-x)+field[i+1]*(1-z)
 }
 return {field,height}
}

// One shared chart texture records road margins, paving and soft contact
// shadows. A second much smaller repeating tile adds the dry-brush grain.
function atlas(){
 const data=new Uint8Array(grain*grain*4)
 const coord=x=>floor((x+half)*ratio)
 function wash(x,z,r,channel,width=.5,power=255){
  const u=(x+half)*ratio-.5,v=(z+half)*ratio-.5,R=r*ratio
  const x0=max(0,floor(u-R)),x1=min(grain-1,floor(u+R)),z1=min(grain-1,floor(v+R))
  for(let j=max(0,floor(v-R));j<=z1;j++){
   let c=4*(j*grain+x0)+channel
   const z2=(j-v)**2
   for(let i=x0;i<=x1;i++,c+=4){
    const d=(i-u)**2+z2
    if(d<R*R)data[c]=max(data[c],floor(soft((R-sqrt(d))/(R*width))*power))
   }
  }
 }
 function road(x,z,u,v,r){
  const steps=Math.ceil(hypot(u-x,v-z)/2.75)
  for(let k=0;k<=steps;k++)wash(x+(u-x)*k/steps,z+(v-z)*k/steps,r,0,.49)
 }
 for(let idx=0;idx<mainRoads.length;idx++){
  const route=mainRoads[idx]
  for(let n=1;n<route.length;n++)road(...route[n-1],...route[n],idx===0||idx===mainRoads.length-1?10:7.6)
 }
 for(let i=0;i<towns.length;i++){
  const [x,z]=towns[i]
  wash(x,z,i===4?189:134,1,.48);wash(x,z,26,0,.4)
 }
 for(const p of camps)wash(...p,15,0,.35)
 wash(...fort,316,1,.08)
 const tex=new T.DataTexture(data,grain,grain)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 const rand=randomStream(522)
 const noise=new Uint8Array(256*256*4)
 for(let i=0;i<noise.length;i+=4){
  noise[i]=128;noise[i+1]=floor(rand()*255);noise[i+2]=128;noise[i+3]=255
 }
 for(let i=0;i<9600;i++){
  const a=floor(rand()*256),b=floor(rand()*256),n=2+floor(rand()**2*43),w=floor(rand()**3*5+1),col=floor(rand()*256)
  const dy=rand()*.45-.15
  for(let k=0;k<n;k++)for(let j=0;j<w;j++){
   const ix=(a+k)&255,iy=(b+j+floor(k*dy))&255,off=4*(ix+iy*256)
   noise[off]=floor(.32*noise[off]+.68*col)
   if(w>1&&n>8)noise[off+2]=col
  }
 }
 const brush=new T.DataTexture(noise,256,256)
 brush.wrapS=brush.wrapT=T.RepeatWrapping;brush.magFilter=T.LinearFilter;brush.minFilter=T.LinearMipmapLinearFilter
 brush.generateMipmaps=true;brush.needsUpdate=true
 return {brush,tex,wash,road,read:(x,z,ch=0)=>data[4*(coord(z)*grain+coord(x))+ch]||0}
}
function groundPaint({tex,brush}){
 const mat=new T.MeshLambertMaterial()
 mat.onBeforeCompile=s=>{
  s.uniforms.roads={value:tex};s.uniforms.paper={value:brush}
  s.vertexShader='attribute vec2 plaza; varying vec2 vSquare; varying vec3 vLand;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vSquare=plaza;vLand=position;')
  s.fragmentShader=`varying vec2 vSquare; varying vec3 vLand;uniform sampler2D roads,paper;
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 xz=vLand.xz;
   vec3 stroke=texture2D(paper,xz*.121).rgb-.5;
   vec3 patchInk=texture2D(paper,xz*.018).rgb-.5;
   vec3 wear=texture2D(paper,xz*.62).rgb-.5;
   vec3 track=texture2D(roads,.5+xz/3328.+stroke.rb*.00016).rgb;
   float plazaR=length(vSquare);
   float square=1.-smoothstep(27.,29.,plazaR);
   float tiles=track.g;
   float dapple=sin(xz.x*.056+xz.y*.041)*sin(xz.y*.079)+stroke.r*.41+patchInk.b*.35;
   float dry=clamp(.42+.23*dapple+.37*sin(xz.x*.004)-.17*sin(xz.y*.009),.04,.95);
   vec3 field=mix(vec3(.073,.31,.095),vec3(.47,.67,.11),dry);
   float rock=smoothstep(40.,87.,vLand.y+patchInk.b*4.);
   field=mix(field,vec3(.31,.28,.26)+dapple*.05,rock*.85);
   vec3 path=mix(vec3(.55,.28,.104),vec3(.84,.59,.274),.52+.25*dapple);
   field=mix(field,vec3(.88,.717,.394),1.-smoothstep(2.2,6.4,vLand.y+dapple*.5));
   field=mix(field,path,smoothstep(.15,.83,track.r+.26*stroke.b+.15*wear.r));
   vec2 cobble=xz*vec2(1.37,2.14)+.068*wear.rb+.035*stroke.rb;
   cobble.x+=mod(floor(cobble.y),2.)*.5;
   vec2 edge=abs(fract(cobble)-.5);
   float linen=fract(sin(dot(floor(cobble),vec2(12.,57.)))*32.);
   float detail=1.-smoothstep(.20,.71,length(fwidth(cobble)));
   float joint=smoothstep(.43,.5,max(edge.x,edge.y));
   vec3 brick=mix(vec3(.29,.215,.17),vec3(.552,.428,.30),track.r);
   brick*=1.+detail*(.19*(linen-.5)-.38*joint);
   field=mix(field,brick,smoothstep(.09,.87,tiles+patchInk.r*.13));
   if(square>.0){
    float angle=atan(vSquare.y,vSquare.x);
    float star=abs(cos(4.*angle));
    float rays=abs(cos(2.*angle));
    float radius=2.18+pow(star,12.)*(4.6+3.45*rays);
    float rose=1.-smoothstep(radius-.04,radius+.052,plazaR);
    vec3 inlay=mix(vec3(.043,.165,.183),vec3(.80,.453,.101),step(.0,sin(angle*8.)));
    field=mix(field,inlay,rose*.87);
    float band=abs(plazaR-10.95);
    float line=max(1.-smoothstep(.34,.43,band),1.-smoothstep(.095,.168,abs(plazaR-12.)));
    line=max(line,1.-smoothstep(.12,.21,abs(plazaR-1.6)));
    field=mix(field,mix(vec3(.073,.19,.19),vec3(.87,.615,.212),step(.0,sin(40.*angle))),line*.9);
   }
   field*=1.+.22*stroke.r+.17*wear.r+.08*patchInk.r+.13*wear.g;
   field*=mix(vec3(1.),vec3(.44,.48,.54),track.b);
   diffuseColor.rgb=max(vec3(.01),field);
   `)
 }
 return mat
}
function landscape(group,field,paint){
 const material=groundPaint(paint),pieces=[]
 for(let row=0;row<res;row+=32)for(let col=0;col<res;col+=32){
  const centreX=(col+16)*step-half,centreZ=(row+16)*step-half
  if(centreX**2+centreZ**2>1800**2)continue
  const p=[],uv=[],norm=[],idx=[]
  for(let i=0;i<=32;i++)for(let j=0;j<=32;j++){
   const x=(col+j)*step-half,z=(row+i)*step-half,k=(row+i)*N+col+j
   const h=field[k]
   p.push(x,h,z)
   const ax=(field[k-1]??h)-(field[k+1]??h),az=(field[k-N]??h)-(field[k+N]??h)
   const L=sqrt(ax*ax+az*az+4*step*step)
   norm.push(ax/L,2*step/L,az/L)
   let dx=72,dz=72
   for(const a of towns)if(dist2(x,z,a)<64**2){dx=x-a[0];dz=z-a[1];break}
   if(dx===72){dx=abs(x)%144+72;dz=72}
   uv.push(dx,dz)
   const k0=i*33+j
   if(i<32&&j<32)idx.push(k0,k0+33,k0+1,k0+1,k0+33,k0+34)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('plaza',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  const piece=new T.Mesh(geo,material)
  piece.receiveShadow=true;piece.visible=false;group.add(piece)
  pieces.push({x:centreX,z:centreZ,mesh:piece})
 }
 return pieces
}

// Immutable building and foliage kits are instanced by neighbourhood.
const colors=new Map()
function rgb(v){
 if(Array.isArray(v))return v
 if(!colors.has(v))colors.set(v,new T.Color(v).toArray())
 return colors.get(v)
}
const tint=(c,m)=>rgb(c).map(n=>n*m)
const beam=0x5c3027,rafter=0x783c28,iron=0x243b48,rope=0xcb8d4e,cream=0xffe6ab,
 gold=0xf2ab37,stone=0xaf9070,dark=0x473538,glass=0x1d5262,rose=0xb84430,
 emerald=0x137272,sea=0x229898,brick=0xbf553e,ruby=0xad2633
class Kit{
 constructor(){this.p=[];this.c=[];this.s=0;this.flags=[]}
 v(p,col){
  this.p.push(...p);this.c.push(...rgb(col));this.flags.push(this.s)
 }
 tri(a,b,c,col,top=col){this.v(a,col);this.v(b,top);this.v(c,top)}
 q(a,b,c,d,col,top=col){this.tri(a,b,c,col,top);this.v(a,col);this.v(c,top);this.v(d,col)}
 box(x,y,z,w,h,d,c){
  const u=w/2,v=h/2,t=d/2
  const p=(a,b,c)=>[x+a*u,y+b*v,z+c*t]
  const l=tint(c,.78)
  for(const s of [-1,1]){
   this.q(p(s,-1,-1),p(s,1,-1),p(s,1,1),p(s,-1,1),l,c)
   this.q(p(-1,-1,s),p(-1,1,s),p(1,1,s),p(1,-1,s),l,c)
  }
  this.q(p(-1,1,-1),p(-1,1,1),p(1,1,1),p(1,1,-1),c)
  this.q(p(-1,-1,-1),p(-1,-1,1),p(1,-1,1),p(1,-1,-1),l)
 }
 line(a,b,r,c,q=r,n=5){
  const o=new T.Vector3().fromArray(a),v=new T.Vector3().fromArray(b).sub(o).normalize()
  const u=v.clone().cross(abs(v.y)<.8?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize(),w=u.clone().cross(v)
  const p=(A,R,i)=>A.map((t,j)=>t+R*(u.getComponent(j)*cos(i*TAU/n)+w.getComponent(j)*sin(i*TAU/n)))
  for(let i=0;i<n;i++)this.q(p(a,r,i),p(b,q,i),p(b,q,i+1),p(a,r,i+1),c)
 }
 cyl(x,y,z,r,h,c,t=r,n=9){
  const p=(s,i)=>[x+(s?t:r)*cos(i*TAU/n),y+s*h,z+(s?t:r)*sin(i*TAU/n)]
  for(let i=0;i<n;i++){
   if(t===0)this.tri(p(1,0),p(0,i),p(0,i+1),c,tint(c,.83))
   else{
    this.q(p(0,i),p(1,i),p(1,i+1),p(0,i+1),tint(c,.75),c)
    this.tri([x,y+h,z],p(1,i),p(1,i+1),c)
   }
  }
 }
 disc(x,y,z,r,c,n=18){
  const p=i=>[x+r*cos(i*TAU/n),y+r*sin(i*TAU/n),z]
  for(let i=0;i<n;i++)this.tri([x,y,z],p(i),p(i+1),c)
 }
 flag(x,y,z,col){
  this.cyl(x,y,z,.068,2.4,beam,.05,5)
  this.s=1
  this.q([x,y+1.24,z],[x,y+2.35,z],[x+1.6,y+2.25,z+.26],[x+1.6,y+1.14,z+.26],col)
  this.tri([x+1.58,y+2.25,z+.26],[x+1.58,y+1.14,z+.26],[x+2.64,y+1.61,z-.06],col)
  this.s=0
 }
 build(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(this.c.map(x=>Math.round(255*clip(x))),3,true))
  g.setAttribute('leaf',new T.Float32BufferAttribute(this.flags,1))
  g.computeVertexNormals();return g
 }
}
function coat(brush,wind){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.brush={value:brush};s.uniforms.wind=wind
  s.vertexShader='varying vec3 localP;varying vec3 flatN;attribute float leaf;uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  localP=position;flatN=abs(normal);
  if(leaf>0.){
   float move=sin(wind*2.7+position.z+position.x*1.52+instanceMatrix[3].x);
   transformed.x+=.094*leaf*move;
   transformed.z+=.076*leaf*cos(wind*2.2+position.x*2.7);
  }`)
  s.fragmentShader='varying vec3 localP;varying vec3 flatN;uniform sampler2D brush;\n'+s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(dot(vViewPosition,vViewPosition)<20000.){
   vec2 st=flatN.y>.72?localP.xz:vec2(flatN.x>flatN.z?localP.z:localP.x,localP.y);
   vec3 dab=texture2D(brush,st*vec2(.18,.48)).rgb-.5;
   vec3 grit=texture2D(brush,st*.83).rgb-.5;
   vec3 paint=diffuseColor.rgb;
   float plaster=smoothstep(.35,.8,paint.r)*(1.-smoothstep(.15,.55,paint.r-paint.g));
   vec2 block=vec2(st.x*1.06,st.y*2.24)+.053*dab.rb;
   block.x+=.5*mod(floor(block.y),2.);
   vec2 edge=abs(fract(block)-.5);
   float grout=smoothstep(.43,.50,max(edge.x,edge.y))*(1.-smoothstep(.15,.6,length(fwidth(block))));
   float cracked=smoothstep(.18,.47,dab.z+grit.r*.22);
   float roof=smoothstep(.25,.55,flatN.y)*(1.-smoothstep(.90,1.,flatN.y))*step(.035,paint.r-paint.g);
   float seam=smoothstep(.2,.48,abs(fract(st.y*3.+dab.b*.04)-.5));
   paint*=1.+.23*dab.r+.14*grit.b+.08*grit.g-.36*grout*plaster*cracked-.25*roof*seam;
   diffuseColor.rgb=paint;
  }`)
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   if(vColor.r>.99 && vColor.g>.32 && vColor.g<.75 && vColor.b<.09)
      totalEmissiveRadiance+=vec3(.94,.50,.07);
  `)
 }
 return m
}
const lantern=0xffb837
function shingle(t,x,y,z,w,d,h,colour){
 for(const s of [-1,1]){
  const X=x+s*w/2,F=z+d/2,B=z-d/2
  t.q([X,y,B],[x,y+h,B],[x,y+h,F],[X,y,F],tint(colour,.72),colour)
  t.box(X,y-.14,z,.31,.39,d+.14,beam)
  for(const Z of [F,B])t.line([X,y,Z],[x,y+h,Z],.153,rope,.16,5)
 }
 for(const s of [-1,1]){
  const Z=z+s*(d/2-.53)
  t.tri([x,y+h,Z],[x+w/2,y,Z],[x-w/2,y,Z],cream)
  t.box(x,y+.24,Z+s*.085,w-.56,.27,.25,beam)
  t.box(x,y+h*.47,Z+s*.08,.23,h*.98,.22,beam)
 }
 t.box(x,y+h,z,.32,.27,d+.44,brick)
}
function windowKit(t,x,y,z,sash,lit){
 t.box(x,y,z,1.52,2.14,.23,beam)
 t.box(x,y,z+.13,1.21,1.79,.16,lit?lantern:glass)
 t.box(x,y,z+.24,.11,1.85,.11,rafter)
 t.box(x,y+.16,z+.24,1.31,.1,.11,rafter)
 for(const s of [-1,1])t.box(x+s*.99,y,z+.04,.43,1.96,.21,sash)
 t.box(x,y-1.09,z+.12,1.87,.18,.52,cream)
}
function house(variant){
 const t=new Kit(),h=[7,10.5,7.8,11,6,9,13,7.4][variant]
 const paint=[cream,0xe29d55,0xe7d59e,0xf5bd75,0xeca16a,0xe9cd91,0xf4deaf,0xe69d67][variant]
 const roof=[rose,emerald,brick,0x224f6a,0xac3a20,0x50687c,rose,brick][variant]
 const shutters=[emerald,ruby,0x1d768f,0x25445f,rose,0x26636e,0x903139,emerald][variant]
 t.box(0,h*.5-.7,0,10,h+1.45,8,paint)
 t.box(0,-.35,0,10.26,2.48,8.36,stone)
 for(const x of [-4.94,4.94])for(const z of [-3.96,3.96])t.box(x,h*.5,z,.35,h,.34,beam)
 for(const y of [3.58,h-.23])t.box(0,y,0,10.4,.28,8.3,beam)
 t.box(0,1.61,4.14,2.34,3.22,.34,beam);t.box(0,1.48,4.36,1.91,2.96,.18,rafter)
 t.box(0,1.48,4.47,.085,2.91,.1,beam);t.box(.3,1.32,4.55,.16,.3,.15,gold)
 for(const x of [-3,3])windowKit(t,x,2.01,4.09,shutters,variant%3===0)
 for(let y=5.39;y<h-.53;y+=3.17){
  for(const x of [-3,0,3])windowKit(t,x,y,4.04,shutters,(x+y+variant)%3<1.6)
  if(variant%2&&y>6)for(const x of [-1.52,1.52])t.box(x,y,4.13,.14,3.21,.2,beam)
 }
 for(const s of [-1,1]){
  for(const y of [2.28,h-1.43]){
   for(const z of [-1.76,1.76]){
    t.box(5*s,y,z,.29,1.72,1.19,beam)
    t.box(5.15*s,y,z,.12,1.42,.97,glass)
   }
   for(const x of [-2.7,0,2.7])t.box(x,y,-4,.99,1.46,.28,glass)
  }
 }
 shingle(t,0,h,0,11.44,9.74,2.8+variant%3*.38,roof)
 t.box(2.64,h+1.44,-1.7,1.1,4,1.16,stone);t.box(2.64,h+3.26,-1.7,1.49,.47,1.49,brick)
 if(variant%2===0){
  // Scalloped shop awning.
  for(let k=0;k<11;k++){
   const x=-4.4+k*.8,y=3.67,z=6.1,c=k%2?cream:shutters
   t.q([x,y,4],[x+.8,y,4],[x+.8,y-.87,z],[x,y-.87,z],c)
   t.tri([x,y-.87,z],[x+.8,y-.87,z],[x+.4,y-1.23,z],c)
  }
  for(const s of [-1,1])t.cyl(4.23*s,0,6,.086,2.9,rafter)
 }else{
  t.box(0,3.84,4.83,8.92,.31,1.92,beam)
  for(let k=-8;k<=8;k++)t.box(k*.51,4.43,5.72,.1,1.19,.1,rope)
  t.box(0,5.06,5.72,8.96,.16,.21,rafter)
 }
 return t.build()
}
function landmark(id){
 const t=new Kit()
 function tower(x,z,H,r,c,roof,flag){
  t.cyl(x,-1,z,r*1.13,3,stone,r*1.06,12)
  t.cyl(x,2,z,r,H-2,c,r*.76,12)
  for(const band of [.4,.73,.96]){
   const y=band*H,R=(1.03-band*.23)*r
   t.cyl(x,y,z,R,.59,roof,R*1.04,12)
   for(let j=0;j<8;j++){
    const u=j*PI/4
    t.cyl(x+sin(u)*(R-.18),y-3.3,z+cos(u)*(R-.18),.47,2.4,glass,.3,5)
   }
  }
  t.cyl(x,H,z,r*.95,1.3,beam,r,12)
  t.cyl(x,H+1.3,z,r*.71,3.8,lantern,r*.71,10)
  for(let j=0;j<10;j++)t.cyl(x+r*.75*sin(j*TAU/10),H+1.2,z+r*.75*cos(j*TAU/10),.14,4.1,beam)
  t.cyl(x,H+5.23,z,r*1.23,r*1.85,roof,0,10)
  t.flag(x,H+5+r*1.8,z,flag)
 }
 if(id===4){
  // Basilica of the sea. The aisle terminates at the rose window.
  t.box(0,8,0,23,17,18,0xf5c67f);shingle(t,0,16.5,0,25.4,20,7.8,emerald)
  for(const s of [-1,1]){
   tower(12*s,6,23,4.6,cream,emerald,ruby)
   for(let j=0;j<4;j++)t.box(11.9*s,5.6,-8+j*4,2.1,13.4,1.89,stone)
  }
  for(const [z,r,c] of [[9.13,4.67,stone],[9.2,4.13,gold],[9.28,3.78,glass],[9.34,1.31,gold],[9.4,.93,lantern]])t.disc(0,14.4,z,r,c,24)
  for(let j=0;j<12;j++){
   const x=sin(j*PI/6),y=cos(j*PI/6)
   t.line([x*1.29,14.4+y*1.29,9.34],[x*3.86,14.4+y*3.86,9.35],.105,gold)
  }
  t.disc(0,5.5,9.09,3.4,beam);t.box(0,2.71,9.17,6.8,5.6,.37,beam)
  for(const s of [-1,1]){
   t.box(s*1.53,2.92,9.47,2.91,5.8,.26,rafter)
   for(let j=0;j<4;j++)t.box(s*1.53,.61+j*1.37,9.67,2.81,.16,.12,gold)
  }
 }else if(id===2){
  t.box(0,4.7,0,17,10,14,stone);shingle(t,0,9.73,0,18,16,4.4,iron)
  for(const x of [-5,0,5]){
   const y=18+(x+5)*.81
   t.cyl(x,0,-6,2.26,y,brick,1.53)
   for(let j=0;j<4;j++)t.cyl(x,y-j*2.9,-6,1.88+j*.1,.5,iron)
   t.disc(x,3,7.08,1.87,beam);t.box(x,1.58,7.11,3.7,3.1,.22,beam)
   t.disc(x,2.33,7.22,1.28,lantern);t.box(x,1.12,7.22,2.56,2.25,.25,lantern)
   for(let j=-1;j<2;j++)t.box(x+j*.7,1.72,7.51,.19,3.52,.23,iron)
  }
 }else if(id===5||id===7){
  const tone=id===5?stone:ruby
  for(let j=0;j<4;j++)for(const x of [-6.4,6.4]){
   const z=8-j*5
   t.cyl(x,-.3,z,1.52,1.8,stone,1.33)
   t.cyl(x,1.5,z,1.09,9,tone,.83)
   t.cyl(x,10.5,z,1.27,1.1,gold,1.41)
   t.box(x,12.2,z,4.4,.95,2.2,rafter)
   t.line([x,8.2,z],[.47*x,12,z],.41,tone)
   if(x<0){
    t.box(0,13,z,19.5,1.29,1.64,tone)
    t.box(0,13.81,z,20.56,.54,2.43,id===7?emerald:stone)
   }
  }
  if(id===7){
   for(let j=0;j<4;j++)t.cyl(0,14+j*3,0,13-j*2.4,4.73,emerald,1.5,8)
   t.cyl(0,26,0,1.24,6,gold,0)
  }else{
   t.cyl(0,0,-2,3,3,stone)
   t.cyl(0,3,-2,2,12,stone,.42)
   t.cyl(0,15,-2,.69,2.47,gold,0)
  }
 }else if(id===6){
  for(const x of [-5,5])for(const z of [-4,4]){
   t.line([x,0,z],[x*.69,20,z*.58],.55,beam)
   for(let a=0;a<3;a++)t.line([x*(1-a*.1),a*6,z],[x*(.9-a*.1),a*6+6,-z],.35,rafter)
  }
  for(let j=0;j<4;j++)t.box(0,j*6,0,12,1,9.1,beam)
  t.disc(0,19,3.9,5.4,iron);t.disc(0,19,4.1,4.47,rafter)
  for(let j=0;j<14;j++)t.line([0,19,4.32],[4.7*cos(TAU*j/14),19+4.7*sin(TAU*j/14),4.32],.24,gold)
  t.flag(4,20,2,ruby)
 }else if(id===1){
  for(const x of [-6,6])for(const z of [-6,6])t.cyl(x,-1,z,.35,8.78,rafter)
  t.cyl(0,0,0,2.22,6.74,rose)
  for(let j=0;j<16;j++){
   const p=(a,r,y)=>[cos(a*PI/8)*r,y,sin(a*PI/8)*r]
   t.tri([0,16,0],p(j,11,7),p(j+1,11,7),j%2?rose:gold)
   t.tri(p(j,11,7),p(j+1,11,7),p(j+.5,11,5.67),j%2?cream:rose)
  }
  t.flag(0,15.8,0,emerald)
 }else{
  tower(0,0,id===0?24:29,6,cream,id===0?emerald:ruby,rose)
  t.disc(0,14,5.31,2.97,gold);t.disc(0,14,5.39,2.56,iron)
  t.line([0,14,5.5],[-.57,16.11,5.57],.17,cream)
  t.line([0,14,5.5],[1.82,13.49,5.57],.123,cream)
  for(const s of [-1,1]){
   t.box(s*7,3.8,0,5.8,8,7.5,stone)
   shingle(t,s*7,7.81,0,6.86,8.9,3.5,id===0?emerald:rose)
   windowKit(t,s*7,4.2,3.86,emerald,true)
  }
 }
 return t.build()
}
function stall(col){
 const t=new Kit()
 for(const x of [-2.4,2.4])for(const z of [-1.34,1.34])t.cyl(x,-.3,z,.1,3.35,beam,.085,5)
 for(let j=0;j<9;j++){
  const x=-2.7+j*.6,c=j%2?cream:col
  for(const z of [-1.76,1.76]){
   t.q([x,2.85,z],[x,3.88,0],[x+.6,3.88,0],[x+.6,2.85,z],c)
   t.tri([x,2.85,z],[x+.6,2.85,z],[x+.3,2.43,z],c)
  }
 }
 t.box(0,.52,1,5,1.08,1.4,rafter)
 for(let j=0;j<20;j++){
  const x=-2.14+(j%10)*.476,z=.68+floor(j/10)*.51
  t.cyl(x,1.03,z,.19,.38,[gold,rose,0x6da428][j%3],.123,5)
 }
 return t.build()
}
function lanternPost(){
 const t=new Kit()
 t.cyl(0,-.7,0,.24,5.6,beam,.125,6)
 t.cyl(0,0,0,.42,.71,stone,.29,8)
 t.box(.45,4.44,0,1.47,.16,.17,rafter)
 t.line([0,3.48,0],[.7,4.4,0],.075,beam)
 t.cyl(.91,3.38,0,.25,.68,lantern,.25,6)
 for(let j=0;j<2;j++)t.cyl(.91,3.26+j*.79,0,.38,.26,iron,.128,6)
 return t.build()
}
function foliage(id){
 const t=new Kit(),rand=randomStream(id+15824)
 function bulb(x,y,z,w,h,c,n=7){
  const ring=(R,Y,q)=>Array.from({length:n},(_,i)=>[x+R*w*cos(i*TAU/n+q),y+Y*h,z+R*w*sin(i*TAU/n+q)])
  let prev=ring(.47,-1,0)
  for(const [R,Y,q,C] of [[1,-.28,.25,.68],[.83,.56,.52,1],[.33,.97,.27,1.22]]){
   const next=ring(R,Y,q)
   for(let j=0;j<n;j++){
    const u=(j+1)%n,k=tint(c,C*(.91+.2*rand()))
    t.q(prev[j],next[j],next[u],prev[u],tint(k,.72),k)
   }
   prev=next
  }
  for(let j=2;j<n;j++)t.tri(prev[0],prev[j-1],prev[j],tint(c,1.17))
 }
 if(id===0){
  t.cyl(0,-.8,0,.54,4.84,rafter,.31,6)
  t.line([0,4,0],[.82,7.44,0],.32,rope,.257,6)
  t.s=1
  for(let j=0;j<12;j++){
   const angle=j*2.39,y=j%3,L=4.94-.36*y
   const pt=(u,k)=>[.82+L*cos(angle)*u-k*sin(angle),7.4+sin(u*PI)*1.51+(y-1)*1.62*u-.49*u*u-abs(k)*.49,L*sin(angle)*u+k*cos(angle)]
   for(let i=0;i<5;i++){
    const a=i/5,b=(i+1)/5,w=u=>sin(PI*u)*.64+.07
    for(const s of [-1,1])t.q(pt(a,0),pt(a+.046,s*w(a)),pt(b,s*w(b)),pt(b,0),s>0?0x268845:0x196b40,s>0?0x8dbb36:0x66ac2c)
   }
  }
 }else if(id===1||id===2){
  t.cyl(0,-1.15,0,.59,6.81,beam,.32,6)
  for(const s of [-1,1])t.line([0,2.38,0],[s*1.95,5.78,.53],.31,rafter,.15,5)
  t.s=.82
  bulb(.2,7,0,3.54,3.72,id===1?0x329344:0x286a54)
  bulb(-2.01,5.77,.5,2.61,2.63,id===1?0x7db534:0x2d8360)
  bulb(2.24,5.95,.3,2.68,2.78,id===1?0x58a83d:0x469b66)
 }else if(id===3){
  bulb(0,.39,0,2.95,2.6,0x806968,6)
  bulb(1.41,.03,1.2,2.37,1.97,0xac846c,6)
 }else if(id===4){
  t.s=.72
  bulb(0,.53,0,1.83,.99,0x68a834,6)
  bulb(1.52,.38,.51,1.16,.83,0x45872f,5)
  for(let j=0;j<6;j++)t.cyl(cos(j)*1.34,.86,sin(j)*1.1,.19,.3,j%2?rose:gold,.09,5)
 }else{
  t.s=.7
  for(let i=0;i<11;i++){
   const x=rand()*1.23-.63,z=rand()*1.25-.62
   t.tri([x,0,z],[x+.174,0,z-.071],[x+.23,.15+.49*rand(),z+.073],0x277638,0xa9d53b)
  }
 }
 return t.build()
}

export function buildMainland(){
 const group=new T.Group(),colliders=[],lamps=[],wind={value:0},rand=randomStream(411002)
 group.name='Kronhafen'
 const {height,field}=relief(),land=atlas()
 const terrain=landscape(group,field,land)
 const material=coat(land.brush,wind),cells=new Map(),index=new Map()
 const squareKey=(u,v)=>u*512+v
 function nearby(x,z){return index.get(squareKey(floor(x/48),floor(z/48)))||empty}
 const empty=[]
 function collider(x,z,r,h){
  const o={x,z,r,h,base:height(x,z)}
  colliders.push(o)
  const u=floor(x/48),v=floor(z/48)
  for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
   const id=squareKey(i,j)
   if(!index.has(id))index.set(id,[])
   index.get(id).push(o)
  }
  land.wash(x,z,max(2.3,r*1.85),2,.79,r>.9?224:140)
 }
 const kits={},assets=new Map()
 for(let n=0;n<8;n++){
  kits['house'+n]=()=>house(n)
  kits['spire'+n]=()=>landmark(n)
 }
 for(let n=0;n<6;n++)kits['plant'+n]=()=>foliage(n)
 kits.post=lanternPost
 for(let n=0;n<3;n++)kits['stall'+n]=()=>stall([emerald,ruby,gold][n])
 const temp=new T.Object3D()
 function place(key,x,z,rot,scale=1){
  const u=floor(x/240),v=floor(z/240),id=squareKey(u,v)
  if(!cells.has(id))cells.set(id,{x:240*u+120,z:240*v+120,sets:new Map()})
  const entry=cells.get(id)
  if(!entry.sets.has(key))entry.sets.set(key,[])
  const y=height(x,z)
  temp.position.set(x,y,z);temp.rotation.y=rot;temp.scale.setScalar(scale);temp.updateMatrix()
  entry.sets.get(key).push(temp.matrix.clone())
 }
 function free(x,z,r,roads=true){
  if(x*x+z*z>(1588-r)**2||dist2(x,z,fort)<(316+r)**2)return false
  for(const p of camps)if(dist2(x,z,p)<(13+r)**2)return false
  for(const p of towns)if(dist2(x,z,p)<(27+r)**2)return false
  if(roads){
   if(land.read(x,z) > 61)return false
   if(r>2)for(let j=0;j<8;j++)if(land.read(x+r*.86*cos(PI*j/4),z+r*.86*sin(PI*j/4))>64)return false
  }
  for(const o of nearby(x,z))if((o.x-x)**2+(o.z-z)**2<(o.r+r+.7)**2)return false
  return true
 }
 function lamp(x,z,yaw,halo){
  if(!free(x,z,.6,false))return
  place('post',x,z,yaw);collider(x,z,.26,4.4)
  if(halo)lamps.push({x:x+.91*cos(yaw),z:z-.91*sin(yaw),y:height(x,z)+3.71})
 }
 for(let idx=0;idx<towns.length;idx++){
  const [x,z]=towns[idx],big=idx===4
  const rad=big?49:42,R=big?16:11
  let best=Infinity,angle=0
  for(let j=0;j<48;j++){
   const a=j*TAU/48
   const x1=x+sin(a)*rad,z1=z-cos(a)*rad
   let pen=land.read(x1,z1)*15+abs(sin(a/2))*170
   for(let m=0;m<12;m++)pen+=land.read(x1+R*cos(m*PI/6),z1+R*sin(m*PI/6))
   if(pen<best){best=pen;angle=a}
  }
  const X=x+sin(angle)*rad,Z=z-cos(angle)*rad
  place('spire'+idx,X,Z,-angle);collider(X,Z,R,33)
  // Surround the open central square with a ring of stalls, arcades
  // and a second belt of roofs. Leave clear radial approaches.
  const rings=big?[44,62,82,102,128,150]:[43,60,81,104]
  for(const r of rings){
   const total=floor(r*TAU/(idx===5||idx===7?24:15)),off=rand()
   for(let j=0;j<total;j++){
    const a=(j+off)*TAU/total,dx=sin(a),dz=cos(a),u=x+dx*r,v=z+dz*r
    if(!free(u,v,6.33))continue
    if((idx===5||idx===7)&&rand()<.53){
     const key=idx===5?3:2
     place('plant'+key,u,v,a,1.74);collider(u,v,idx===5?4.5:1.04,10)
    }else{
     const s=.92+rand()*.22
     place('house'+floor(rand()*8),u,v,a+PI,s)
     collider(u,v,5.57*s,14*s)
     if(r<64&&rand()<.5)lamp(u-8*dx+5*dz,v-8*dz-5*dx,-a,true)
    }
   }
  }
  for(let j=0;j<28;j++){
   const a=j*TAU/28,dx=sin(a),dz=cos(a),u=x+dx*31.4,v=z+dz*31.4
   if(!free(u,v,2.91,false)||land.read(u,v)>24)continue
   if(j%4===0)lamp(u,v,PI-a,true)
   else if(j%4===1||idx===1&&j%2) {
    place('stall'+j%3,u,v,a+PI);collider(u,v,2.41,3.8)
   }else{
    place('plant'+(idx===7?2:0),u,v,a,.77+.28*rand());collider(u,v,.53,6)
   }
  }
 }
 for(const route of mainRoads)for(let n=1;n<route.length;n++){
  const [x,z]=route[n-1],[u,v]=route[n],d=hypot(u-x,v-z)
  for(let p=30;p<d;p+=61){
   const dx=(u-x)/d,dz=(v-z)/d,s=rand()<.5?-1:1
   const X=x+dx*p,Z=z+dz*p
   if(land.read(X,Z,1)>10)continue
   lamp(X+s*dz*8.6,Z-s*dx*8.6,Math.atan2(dx,dz),false)
   if(rand()<.21){
    const U=X-s*dz*17,V=Z+s*dx*17
    if(free(U,V,6.3)&&abs(height(U+5,V)-height(U-5,V))+abs(height(U,V-5)-height(U,V+5))<2.8){
     place('house'+floor(rand()*8),U,V,Math.atan2(s*dz,-s*dx),.85)
     collider(U,V,4.7,12)
     land.road(U,V,X,Z,3.4)
    }
   }
  }
 }
 // Tree groves grow around the relief. The shoreline is sparser and
 // lower; rocky mountain outcrops break up the distant silhouettes.
 for(let i=0;i<34000;i++){
  const x=(rand()-.5)*3180,z=(rand()-.5)*3180
  if(x*x+z*z>1582**2||land.read(x,z,1)>100||land.read(x,z,0)>24)continue
  const y=height(x,z),lush=sin(x*.029+cos(z*.028))+sin(z*.033)+.48*cos(x*.094+z*.051)
  if(lush<-.19&&rand()<.69)continue
  const n=rand(),type=n<.29?4:n<.39||y>56&&n<.84?3:y<10||x<-740&&z>0||z>860?0:x>410&&z<50||x<0&&z<-230?2:1
  const size=type===3?.64+rand()*(y>56?3.5:1.5):type===4?.42+rand()*.76:.63+rand()*(lush>1?1.32:.85)
  const r=(type===3?2.54:type===4?.48:.48)*size
  if(!free(x,z,r))continue
  place('plant'+type,x,z,rand()*TAU,size)
  if(type!==4)collider(x,z,r,type===3?2.55*size:6*size)
 }
 const chunks=[]
 for(const cell of cells.values()){
  const root=new T.Group();root.visible=false;group.add(root)
  for(const [key,transforms] of cell.sets){
   if(!assets.has(key))assets.set(key,kits[key]())
   const mesh=new T.InstancedMesh(assets.get(key),material,transforms.length)
   transforms.forEach((v,i)=>mesh.setMatrixAt(i,v))
   mesh.receiveShadow=true;mesh.castShadow=true;mesh.name=key
   root.add(mesh)
  }
  chunks.push({x:cell.x,z:cell.z,root})
 }
 land.tex.needsUpdate=true
 const grass=new T.InstancedMesh(foliage(5),material,2500)
 grass.frustumCulled=false;grass.receiveShadow=true
 group.add(grass)
 let X=Infinity,Z=Infinity
 function animate(t,x,z){
  wind.value=t
  for(const o of terrain)o.mesh.visible=(o.x-x)**2+(o.z-z)**2<885**2
  for(const o of chunks)o.root.visible=(o.x-x)**2+(o.z-z)**2<635**2
  if(abs(X-x)<13&&abs(Z-z)<13)return
  X=x;Z=z;let n=0
  for(let i=floor(x/2)-24;i<=floor(x/2)+24;i++)for(let j=floor(z/2)-24;j<=floor(z/2)+24;j++){
   const f=sin(i*265.12+j*99.41)*4794.7,q=f-floor(f)
   const u=2*i+1.93*q,v=2*j+cos(f)
   if(height(u,v)<4.2||land.read(u,v)>43||land.read(u,v,1)>50||dist2(u,v,fort)<305**2)continue
   temp.position.set(u,height(u,v)-.054,v);temp.rotation.y=f;temp.scale.setScalar(.71+q*.69);temp.updateMatrix()
   grass.setMatrixAt(n++,temp.matrix)
  }
  grass.count=n;grass.instanceMatrix.needsUpdate=true
 }
 return {group,height,colliders,nearby,animate,lamps}
}
