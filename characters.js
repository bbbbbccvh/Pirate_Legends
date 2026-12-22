import * as T from 'three'
import {fitBoot} from './footwork.js'
import {poseAt} from './dueling.js'
import {swimPose} from './swim.js'

// All lengths in metres. Each joint draws one indexed surface, including its ornaments.
const {sin,cos,PI,abs,max,min}=Math, TAU=2*PI
const grad=new T.DataTexture(new Uint8Array([5,12,17,28,63,115,192,255]),8,1,T.RedFormat)
grad.needsUpdate=true
const mat=new T.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:T.DoubleSide})
// Fine strokes stay attached to each articulated part. Fading them in the
// distance avoids crawl. Metal catches a much smaller glint than fabric.
mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vPaint; attribute float metal; varying float vMetal;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvPaint=position;vMetal=metal;')
  shader.fragmentShader='varying vec3 vPaint; varying float vMetal;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',[
      'vec3 vEye=normalize(vViewPosition);',
      'float edge=max(dot(normal,vEye),0.);',
      'float side=smoothstep(.22,.62,edge);',
      'float detail=1.-smoothstep(3.,10.,length(vViewPosition));',
      'vec3 st=vPaint*vec3(127.,183.,119.);',
      'float stroke=sin(st.x+st.y*.26+st.z*.9+sin(st.y*.17)*1.6);',
      'float fleck=sin(st.x*.25+st.y+st.z*.4);',
      'outgoingLight*=1.+detail*(stroke*.034+fleck*.021);',
      'float glint=dot(normal,normalize(vEye+vec3(-.57,.79,.07)));',
      'vec3 sheen=mix(vec3(.44,.67,1.),vec3(1.,.94,.72),smoothstep(-.4,.65,normal.y));',
      'float rim=(1.-side)*smoothstep(.06,.32,edge)*smoothstep(-.2,.65,normal.y);',
      'outgoingLight+=sheen*(rim*(.061+.19*vMetal)+vMetal*(.48*smoothstep(.96,.995,glint)+.1*smoothstep(.72,.93,glint)));',
      'outgoingLight=mix(outgoingLight*.37+vec3(.008,.003,.009),outgoingLight,smoothstep(.035,.23,edge));',
      '#include <opaque_fragment>'
    ].join('\n'))
}
const metals=new Set([0xffc64a,0xcd7b31,0x33cbd1,0x22bdb5,0xf9fff3,0x94c4d2,0xa5eef0])
const shades=new Map()
function joint(p,x=0,y=0,z=0){
  const g=new T.Group(); g.position.set(x,y,z); p.add(g)
  g.data={p:[],c:[],i:[],m:[]}
  return g
}
function finish(g){
  for(const item of g.children)finish(item)
  const data=g.data
  if(!data || !data.i.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3))
  geo.setAttribute('metal',new T.Float32BufferAttribute(data.m,1))
  if(g.drape){
    // Linear combinations of two precomputed bend shapes. The seams,
    // gold trim and stitches travel with the cloth instead of separating.
    const tip=new Float32Array(data.p.length), wave=new Float32Array(tip.length)
    const {size,amount,phase}=g.drape
    for(let i=0;i<tip.length;i+=3){
      const x=data.p[i],y=data.p[i+1],z=data.p[i+2]
      const f=min(1,max(0,-y/size)),k=f*f*amount
      tip[i]=k*sin(f*3.1+phase)
      tip[i+1]=k*(.37+z)
      tip[i+2]=k*cos(f*3.1+phase)
      wave[i]=k*cos(f*3.1+phase)
      wave[i+1]=k*(.33+.46*sin(x*9))
      wave[i+2]=-k*sin(f*3.1+phase)
    }
    geo.morphTargetsRelative=true
    geo.morphAttributes.position=[new T.BufferAttribute(tip,3),new T.BufferAttribute(wave,3)]
  }
  geo.setIndex(data.i); geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,mat)
  if(g.drape)g.drape.weights=mesh.morphTargetInfluences
  if(g.name==='Aurum')g.steelMesh=mesh
  mesh.castShadow=data.i.length>400; mesh.receiveShadow=false
  g.add(mesh)
  delete g.data
}
function grid(g,color,w,h,point,ring=false){
  if(!shades.has(color))shades.set(color,new T.Color(color))
  const {r,g:green,b}=shades.get(color),{p,c,i,m}=g.data,polish=metals.has(color)?1:0
  const start=p.length/3, n=ring?w:w+1
  for(let v=0;v<=h;v++)for(let u=0;u<n;u++){
    const [x,y,z,shade=1]=point(u/w,v/h,v,u)
    m.push(polish); p.push(x,y,z); c.push(shade*r,shade*green,shade*b)
    if(v===h||u===w)continue
    let a=start+v*n+u,j=(u+1===n?a+1-n:a+1)
    i.push(a,j,j+n,a,j+n,a+n)
  }
}
// Profile shaped by height, breadth, depth, centre z and x and tint.
function loft(g,c,rows,n=10){
  grid(g,c,n,rows.length-1,(u,v,i)=>{
    const [y,w,d=w,z=0,x=0,k=.83+.27*v]=rows[i],a=TAU*u
    return [x+w*sin(a),y,z+d*cos(a),k*(1+.045*cos(3*a))]
  },true)
}
function gem(g,c,x,y,z,w,h=w,d=w,n=7){
  loft(g,c,[ [y-h,0,0,z,x], [y-.49*h,w*.89,d*.89,z,x],[y+.2*h,w,d,z,x],[y+.72*h,w*.71,d*.71,z,x],[y+h,0,0,z,x] ],n)
}
function pipe(g,c,r,pts,n=5){
  const frames=[]
  for(let i=0;i<pts.length;i++){
    const D=new T.Vector3().fromArray(pts[min(i+1,pts.length-1)]).sub(new T.Vector3().fromArray(pts[max(0,i-1)])).normalize()
    const X=i?frames[i-1][0].clone():abs(D.x)<.9?new T.Vector3(1,0,0):new T.Vector3(0,0,1)
    X.addScaledVector(D,-X.dot(D)).normalize()
    frames.push([X,new T.Vector3().crossVectors(X,D)])
  }
  grid(g,c,n,pts.length-1,(u,v,i)=>{
    const [x,y,z,rad=r]=pts[i],[X,Z]=frames[i], a=sin(u*TAU)*rad,b=cos(u*TAU)*rad
    return [x+X.x*a+Z.x*b,y+X.y*a+Z.y*b,z+X.z*a+Z.z*b,.88+.17*v]
  },true)
}
function panel(g,c,rows){
  grid(g,c,1,rows.length-1,(u,v,i)=>rows[i][u])
}
function stripe(g,c,y,w,d,h,z=0,x=0){
  loft(g,c,[[y-h*.5,w,d,z,x,.65],[y+h*.42,w,d,z,x,1.14],[y+h*.5,w*.94,d*.94,z,x]])
}
function star(g,x,y,z,r,c){
  grid(g,c,16,1,(u,v,i,k)=>{
    const d=v?r*((k%2)?.28:k%4?.59:1):0
    return [x+sin(u*TAU)*d,y+cos(u*TAU)*d,z*(1+.05*(1-v)),k%2?.62:1.55]
  },true)
}
// Built on first use, so only a pirate doing repairs needs this extra draw.
// The origin is at the grip. Forward (-Z) is the striking face.
function maul(root){
  const tool=joint(root)
  tool.name='Shipwright'
  loft(tool,0xa75529,[[-.156,0],[-.148,.04,.034],[-.109,.032,.029],
    [.145,.028,.025],[.29,.041,.034],[.367,.043,.039]],8)
  stripe(tool,brass,-.133,.041,.036,.033)
  for(let i=0;i<6;i++)stripe(tool,i%2?leather:dark,-.094+i*.034,.035,.032,.034)
  stripe(tool,gold,.107,.035,.033,.016)
  stripe(tool,brass,.268,.044,.038,.06)
  // Octagonal iron head, turned poll, brass hoops and inset rivets.
  const y=.365
  pipe(tool,0x344259,.1,[[0,y,-.169,.001],[0,y,-.169,.084],[0,y,-.145,.097],
    [0,y,-.098,.089],[0,y,-.07,.102],[0,y,.067,.102],[0,y,.156,.064],[0,y,.16,.001]],8)
  pipe(tool,0x94c4d2,.098,[[0,y,-.172,.001],[0,y,-.172,.086],[0,y,-.15],[0,y,-.137]],8)
  for(const s of [-1,1]){
    pipe(tool,brass,.107,[[0,y,s*.047],[0,y,s*.073]],8)
    pipe(tool,gold,.108,[[0,y,s*.051],[0,y,s*.059]],8)
    gem(tool,gold,s*.101,y,0,.012,.038,.038,6)
    gem(tool,0x22bdb5,s*.111,y,0,.01,.022,.022,6)
  }
  finish(tool)
  return tool
}
const coats=[0x195069,0xae3039,0x237664,0x5c397d,0x392e3c,0xe1b870],
skins=[0xd28a5a,0xf3b982,0x8b4935,0x603627],hairs=[0x3c2125,0x8f3c23,0xe4ad55,0xded8ce],
presets=[[0,0,0,0],[2,1,2,1],[1,2,1,3],[5,1,3,0],[3,0,1,2],[4,1,0,1],[1,2,2,0]]
const gold=0xffc64a,brass=0xcd7b31,paper=0xffedc4,black=0x1e1928,dark=0x38212a,leather=0x6a362b,copper=0xa2522d,pearl=0xfffbdf
const variants=(id)=>id===0?0:1+(id-1)%6
export function pirate({variant=0,coat,hat,skin,hair,beard,ornament,hairStyle=0,sandboxHat=false}={}){
  const id=variants(variant),[a,b,c,d]=presets[id]
  if(id!==0){ornament=beard=undefined;hairStyle=0}
  coat=coat??a; hat=hat??b; skin=skin??c; hair=hair??d
  const sea=coats[coat%6],tan=skins[skin%4],locks=hairs[hair%4],
    trim=new T.Color(sea).multiplyScalar(1.7).getHex(),
    shade=new T.Color(sea).multiplyScalar(.47).getHex(),
    glint=new T.Color(locks).multiplyScalar(1.5).getHex(),
    warm=new T.Color(tan).multiply(new T.Color(0xffcbbd)).getHex(),
    female=id===1||id===4, hostile=id>=5, broad=id===2||id===3||id===6,
    scarf=coat===1?0x11a9b0:(coat===3?0xff9637:0xd12633),
    rib=coat===1?0x0b6a7c:0x852339
  const hero=new T.Group(),root=joint(hero),spine=joint(root),head=joint(spine,0,.59,-.017)
  const mane=joint(head,0,.153,.143)
  mane.drape={size:hairStyle?.5:.33,amount:hairStyle?.078:.041,phase:.42}
  const tails=[],arms=[],legs=[]
  const hip=.887
  const W=broad?1.13:female?.94:1
  hero.name='Corsair '+id
  // Breeches, officer's boots, broad toe, turned-down cuff, leather straps.
  gem(root,dark,0,.002,0,.233*W,.144,.146,10)
  for(const s of [-1,1]){
    let x=s*.112*W
    const thigh=joint(root,x,-.002,0),shin=joint(thigh,0,-.387,0)
    const foot=joint(shin,0,-.353,0)
    thigh.name='Thigh '+s;shin.name='Shin '+s;foot.name='Boot '+s
    legs.push({thigh,shin,foot,s})
    loft(thigh,0x332e42,[[-.457,0],[-.385,.081,.094],[-.25,.094,.1,.015],[-.204,.105,.115,.014],[-.19,.114,.117,.01],[-.154,.104,.116],[-.063,.118,.141],[.032,.121,.133],[.085,.06]])
    pipe(thigh,0x66505b,.007,[[s*.116,.015,0],[s*.105,-.18,.025],[s*.092,-.243,.021],[s*.078,-.374,.012]],4)
    loft(shin,dark,[[-.406,0,0],[-.378,.076,.085],[-.335,.084,.085],[-.29,.073,.089],[-.237,.094,.096,.008],[-.198,.083,.086],[-.125,.091,.109,.015],[-.031,.109,.111],[.02,.089,.092]])
    loft(foot,black,[[-.501,0],[-.498,.098,.169,-.067],[-.466,.1,.17,-.067],[-.452,.092,.17,-.067]])
    loft(foot,leather,[[-.458,.098,.168,-.067],[-.412,.096,.172,-.071],[-.366,.089,.151,-.053],[-.334,.08,.096,-.01],[-.31,0,0,0]])
    for(let i=1;i<foot.data.p.length;i+=3)foot.data.p[i]+=.353
    loft(shin,leather,[[-.156,.116,.13],[-.119,.115,.122],[-.105,.111,.117],[-.039,.109,.112],[-.018,.117,.119],[-.007,.095,.102]])
    stripe(shin,copper,-.14,.118,.132,.019)
    stripe(shin,leather,-.294,.088,.099,.042)
    gem(shin,gold,s*.082,-.293,-.032,.014,.026,.025,4)
    stripe(shin,brass,-.043,.114,.117,.013)
    pipe(shin,leather,.007,[[s*.069,-.322,.045],[s*.079,-.235,.059],[s*.086,-.175,.055]],4)
    for(let j=0;j<3;j++){
      const y=-.336+j*.034
      pipe(shin,copper,.007,[[-.033,y,-.086],[.033,y+.026,-.086]],4)
      pipe(shin,leather,.007,[[.033,y,-.089],[-.033,y+.026,-.089]],4)
    }
    stripe(foot,copper,-.106,.097,.171,.012,-.068)
    pipe(foot,copper,.006,[[-.07,-.066,-.166],[-.051,-.04,-.168],[0,-.024,-.168],[.051,-.04,-.168],[.07,-.066,-.166]],4)
  }
  // White linen and open justaucorps.
  loft(spine,sea,[[-.05,.249,.152],[.02,.245,.16],[.159,.202,.133],[.267,.224,.151],[.389,.268,.17,-.007],[.476,.27,.15],[.537,.193,.112],[.548,0]],14)
  loft(spine,tan,[[.474,.096],[.615,.096],[.692,.076]])
  panel(spine,paper,[
    [[-.04,.135,-.139],[.04,.135,-.139]],
    [[-.105,.376,-.185],[.105,.376,-.185]],
    [[-.112,.489,-.149],[.112,.489,-.149]],
    [[-.078,.542,-.085],[.078,.542,-.085]]
  ])
  for(let i=0;i<3;i++){
    let y=.33+i*.04,z=-.194+.009*i
    pipe(spine,copper,.006,[[-.032,y,z],[.032,y+.026,z]],4)
    pipe(spine,copper,.006,[[.032,y,z],[-.032,y+.026,z]],4)
  }
  // High turned collar, folded lapels.
  loft(spine,shade,[[.483,.2,.125,.024],[.548,.196,.134,.034],[.601,.219,.146,.039],[.602,.179,.116,.048]],14)
  stripe(spine,gold,.599,.219,.149,.014,.039)
  for(let s of [-1,1]){
    const lapel=[[.04,.126,-.142],[.077,.282,-.156],[.109,.402,-.174],[.128,.48,-.153],[.075,.566,-.124]]
    const edge=[[.077,.125,-.14],[.153,.304,-.128],[.199,.415,-.134],[.173,.48,-.117],[.215,.585,-.075]]
    const fold=([x,y,z])=>[x*s,y,z]
    panel(spine,trim,lapel.map((p,i)=>[fold(p),fold(edge[i])]))
    pipe(spine,gold,.008,lapel.map(fold))
    for(let i=0;i<4;i++){
      const k=i*.062
      gem(spine,gold,s*(.092+.335*k),.182+k,-.137-k*.08,.013,.013,.012,5)
    }
    // Back vents and embroidery
    pipe(spine,trim,.008,[[s*.115,.117,.125],[s*.16,.352,.137],[s*.203,.471,.106]],4)
  }
  // Embroidered eight-point rose and a brass compass on the back of the coat.
  const hoop=(g,c,x,y,z,r,wire)=>{
    pipe(g,c,wire,Array.from({length:21},(_,i)=>[x+r*cos(i*PI*.1),y+r*sin(i*PI*.1),z]),4)
  }
  hoop(spine,brass,-.073,.393,.156,.085,.007)
  star(spine,-.073,.393,.163,.119,gold)
  gem(spine,0x33cbd1,-.073,.393,.182,.026,.026,.013)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const y=.188+j*.037
      pipe(spine,trim,.006,[[s*.153,y,.109],[s*.183,y+.011,.091],[s*.205,y+.029,.062]],4)
    }
  }
  // Diagonal leather strap wrapped around shoulder and rib cage.
  for(const s of [-1,1]){
    const pts=[[-.185,.1,.091],[-.103,.196,.133],[0,.292,.179],[.096,.386,.168],[.203,.483,.121],[.219,.512,.073],[.221,.524,0]]
    const side=(w)=>pts.map(([x,y,z],i)=>[x+w,y-(i>4?.3:1)*w,s*(z+(s<0?.025:0))])
    const A=side(-.027),B=side(.027)
    panel(spine,leather,A.map((p,i)=>[p,B[i]]))
    pipe(spine,copper,.006,A,4); pipe(spine,dark,.007,B,4)
    for(let j=0;j<6;j++){
      const x=-.076+j*.042,y=.217+j*.043,z=(.167+.019*sin(j*.64))*(s<0?-1:1)
      pipe(spine,brass,.0035,[[x,y,z],[x+.014,y+.014,z]],4)
    }
    if(s===1){
      gem(spine,brass,.077,.366,.18,.035,.038,.016,5)
      gem(spine,gold,.077,.366,.191,.021,.022,.009,5)
    }
    else {
      gem(spine,gold,.096,.391,-.198,.045,.045,.013,6)
      gem(spine,0x22bdb5,.096,.391,-.21,.026,.027,.008,6)
    }
  }
  // Waist sash, belt, buckle and pouch
  loft(spine,scarf,[[.032,.239,.159],[.075,.244,.169],[.088,.228,.151],[.102,.239,.16],[.125,.231,.151],[.147,.221,.143]],14)
  stripe(spine,rib,.121,.232,.155,.009)
  stripe(spine,dark,.028,.252,.175,.094)
  stripe(spine,leather,.037,.254,.178,.072)
  pipe(spine,gold,.012,[[-.058,.064,-.186],[.058,.064,-.186],[.058,-.004,-.186],[-.058,-.004,-.186],[-.058,.064,-.186]],6)
  pipe(spine,gold,.007,[[-.054,.031,-.184],[.017,.031,-.191]],4)
  for(const s of [-1,1])for(let i=0;i<3;i++)gem(spine,brass,s*(.102+i*.044),.037,-.159+i*.02,.009,.009,.012,4)
  loft(spine,leather,[[-.12,.071,.04,.144,.134],[-.098,.092,.052,.149,.134],[.024,.09,.05,.141,.129],[.039,.08,.04,.14,.132]],6)
  panel(spine,copper,[[[.123,-.076,.206],[.148,-.076,.206]],[[.05,-.008,.209],[.219,-.008,.209]],[[.044,.034,.153],[.215,.034,.153]]])
  gem(spine,brass,.134,-.052,.212,.017,.017,.011)
  gem(spine,scarf,-.222,.105,.036,.078,.073,.076)
  // Weighted half skirts, with brass piping and split tips.
  for(const s of [-1,1]){
    const skirt=joint(root,s*.098,.022,.049)
    skirt.drape={size:.56,amount:.062,phase:s*.68}
    tails.push({skirt,s})
    const cut=(u,v)=>{
      const x=sin(u*2.35),z=cos(u*2.35),pleat=.015*cos(19*u+.61*v)*v
      return [s*((.251+.119*v+pleat)*x-.097+.032*v+.065*v*(1-u)), -v*(.584-.223*u+.025*cos(u*21)), (.131+.115*v+pleat)*z+.124*v*v,.67+.26*cos(19*u)+.41*v]
    }
    grid(skirt,sea,24,8,cut)
    grid(skirt,brass,24,1,(u,v)=>{let [x,y,z]=cut(u,.921+.04*v);return [x+.005*s,y,z+.004]})
    for(const u of [0,1])pipe(skirt,u?gold:brass,.009,Array.from({length:7},(_,i)=>cut(u,i/6).slice(0,3)),4)
    gem(skirt,gold,...cut(.152,.827).slice(0,3),.019,.038,.011,4)
    grid(skirt,trim,24,1,(u,v)=>{let [x,y,z]=cut(u,.855+.014*v);return [x+.006*s,y,z+.004]})
    for(let n=0;n<5;n++){
      const u=.063+n*.148
      let [x,y,z]=cut(u,.91)
      gem(skirt,brass,x+s*.004,y,z+.007,.012,.02,.009,4)
    }
    const edge=Array.from({length:7},(_,i)=>cut(.035+.045*sin(i*.57),i/7).slice(0,3))
    pipe(skirt,trim,.006,edge.map(([x,y,z])=>[x,y,z+.006]),4)
    if(s===-1){
      for(const q of [-1,1]){
        const end=-.42+.103*q
        panel(skirt,scarf,[
          [[-.301+.083*q,end-.049, .354],[-.218+.083*q,end,.362]],
          [[-.256+.046*q,-.259,.251],[-.181+.046*q,-.237,.24]],
          [[-.211+.013*q,-.109,.159],[-.142+.013*q,-.079,.138]],
          [[-.174,.078,-.012],[-.128,.078,-.011]]
        ])
      }
    }
  }
  for(const s of [-1,1]){
    const arm=joint(spine,s*.266,.45,0),elbow=joint(arm,0,-.294,0)
    arm.name='Shoulder '+s;elbow.name='Forearm '+s
    arms.push({s,arm,elbow})
    loft(arm,sea,[[-.355,0],[-.31,.091,.096],[-.243,.091,.095],[-.228,.106,.106],[-.18,.094,.098],[-.089,.115,.117],[-.021,.116,.12],[.058,.095,.094],[.087,.041,.046],[.088,0]])
    stripe(arm,shade,-.21,.109,.105,.032)
    if(s<0||id===2){
      loft(arm,shade,[[-.035,.13,.142],[.025,.134,.143],[.083,.113,.121],[.105,.051,.056],[.108,0]])
      stripe(arm,brass,-.004,.139,.149,.04)
      stripe(arm,gold,.019,.137,.148,.019)
      gem(arm,gold,.071*s,.086,.031,.023,.023,.021,5)
      for(let i=-2;i<=2;i++){
        const x=s*.125*cos(i*.44),z=.136*sin(i*.44)
        pipe(arm,brass,.014,[[x,-.011,z],[x*1.07,-.075,z*1.07],[x*1.12,-.116+.014*abs(i),z*1.1,.008]],4)
      }
    }else{
      stripe(arm,scarf,-.115,.118,.117,.046)
      stripe(arm,rib,-.146,.116,.115,.017)
    }
    loft(elbow,sea,[[-.245,.065,.065],[-.164,.082,.084],[-.046,.094,.091],[.007,.089,.091],[.042,.059,.069]])
    loft(elbow,leather,[[-.224,.073,.078],[-.197,.084,.09],[-.135,.098,.107],[-.103,.106,.111],[-.081,.11,.115],[-.075,.082,.091]])
    stripe(elbow,brass,-.192,.089,.095,.024)
    stripe(elbow,gold,-.098,.108,.114,.012)
    stripe(elbow,paper,-.237,.078,.081,.047)
    for(let j=0;j<3;j++)gem(elbow,brass,s*.092,-.139,(j-1)*.032,.009,.009,.009,5)
    gem(elbow,dark,0,-.306,-.011,.071,.096,.078)
    gem(elbow,leather,-s*.038,-.293,-.066,.038,.066,.044)
    for(let i=0;i<3;i++)gem(elbow,leather,s*.032,-.328,-.05+i*.039,.049,.052,.023,6)
  }
  // Cutlass in the right hand, hilt at the grip. The curve has a bevel on both faces.
  const sword=joint(root)
  sword.name='Aurum'
  pipe(sword,dark,.029,[[0,0,-.16],[0,0,.136]],8)
  gem(sword,gold,0,0,.13,.037,.036,.042,6)
  gem(sword,brass,0,0,-.133,.096,.097,.036,10)
  pipe(sword,gold,.018,[[0,0,.121],[.071,-.079,.096],[.078,-.111,-.024],[.067,-.082,-.113],[0,0,-.131],[0,.095,-.162],[0,.11,-.205]],6)
  const blade=[[-.14,0,.044],[-.201,0,.05],[-.236,.004,.046],[-.619,.026,.051],[-.774,.053,.058],[-.861,.096,.048],[-.924,.162,0]]
  const bladeStart=sword.data.p.length/3
  for(const s of [-1,1])for(const q of [-1,1]){
    panel(sword,q<0?0xf9fff3:0x94c4d2,blade.map(([z,y,w])=>[[s*.017,y-w*.28,z],[0,y+q*w,z]]))
  }
  const inlay=sword.data.p.length/3
  for(const s of [-1,1]){
    const x=s*.019
    pipe(sword,brass,.005,[[x,.007,-.17],[x,.009,-.275],[x,.014,-.461],[x,.022,-.579,.002]],4)
    for(let j=0;j<3;j++){
      const y=.012+.003*j,z=-.224-.094*j
      panel(sword,gold,[[[x,y,z-.033],[x,y,z-.033]],[[x,y-.017,z],[x,y+.017,z]],[[x,y,z+.033],[x,y,z+.033]]])
    }
  }
  gem(sword,0x22bdb5,.085,.003,-.132,.023,.034,.023)
  gem(sword,0x22bdb5,-.085,.003,-.132,.023,.034,.023)
  stripe(spine,shade,-.031,.235,.145,.024)
  // Sculpted jaw, bridge of the nose, cheekbones, brows and hair line.
  const jaw=female?.118:.144
  loft(head,tan,[
    [-.013,0,0,-.061],[.01,jaw*.7,.104,-.056],[.055,jaw,.137,-.031],[.112,.166,.167,-.009],[.152,.184,.174,-.008],[.211,.18,.171,-.003],
    [.253,.184,.177],[.322,.162,.169,.012],[.356,.126,.136,.013],[.398,0]
  ],16)
  loft(head,tan,[[.104,.026,.031,-.175],[.119,.05,.031,-.189],[.137,.034,.042,-.193],[.197,.02,.023,-.163],[.222,.016,.018,-.158]],7)
  const eyes=joint(head,0,.175,0)
  const patch=id===2||id===5
  const antique=new T.Color(locks).multiplyScalar(.56).getHex()
  if(ornament===1){
    // The domed patch follows the curve of the temple. Keep its strap and
    // stitching on the skull joint, independent of the eyelid animation.
    const edge=(u,r)=>{
      const a=TAU*u,x=.08+.066*sin(a)*r,y=.175+.055*cos(a)*r+.006*cos(2*a)*r
      return [x,y,-.205+2.55*x*x-.018*(1-r)]
    }
    pipe(head,dark,.012,[[-.032,.257,-.185],[.026,.218,-.206],[.11,.185,-.172],[.16,.172,-.116],[.195,.145,-.057]],6)
    grid(head,black,20,3,(u,v)=>edge(u,v),true)
    pipe(head,leather,.007,Array.from({length:21},(_,i)=>edge(i/20,1)),5)
    for(let i=0;i<10;i++){
      const [x,y,z]=edge(i/10,.88)
      gem(head,brass,x,y,z-.003,.0038,.0038,.003,4)
    }
    star(head,.076,.176,-.212,.032,gold)
    gem(head,0x33cbd1,.076,.176,-.222,.009)
  }
  if(ornament===2){
    gem(head,gold,-.033,.128,-.214,.013,.013,.009)
    gem(head,0x33cbd1,-.034,.128,-.221,.008,.008,.005)
  }
  if(ornament===3){
    // A split brow and a healed cut, with a pale raised ridge on one edge.
    const cut=new T.Color(tan).multiply(new T.Color(0xa05455)).getHex()
    const ridge=new T.Color(tan).lerp(new T.Color(0xffcd9c),.73).getHex()
    pipe(head,cut,.009,[[.128,.261,-.14,0],[.104,.233,-.169],[.093,.204,-.184,.005]])
    pipe(head,ridge,.004,[[.119,.255,-.151,0],[.097,.231,-.174],[.088,.212,-.181,0]])
    pipe(head,cut,.009,[[.081,.152,-.171,.007],[.069,.134,-.175],[.059,.118,-.175],[.042,.089,-.177,0]])
    pipe(head,ridge,.0045,[[.074,.147,-.178,0],[.062,.133,-.182],[.052,.114,-.181],[.044,.102,-.176,0]])
    for(let i=0;i<2;i++){
      const dx=i*.011,dy=i*.018
      pipe(head,cut,.004,[[.057-dx,.151-dy,-.177,0],[.074-dx,.141-dy,-.174],[.091-dx,.133-dy,-.167,0]],4)
    }
  }
  pipe(head,black,.006,[[-.055,.084,-.167],[-.031,.076,-.176],[.033,.079,-.176],[.073,.099,-.158]],5)
  if(id===1||id===3||id===0)panel(head,pearl,[[[-.027,.073,-.178],[.046,.077,-.174]],[[-.043,.08,-.174],[.062,.092,-.164]]])
  if(patch)pipe(head,dark,.012,[[-.173,.095,-.057],[-.111,.182,-.159],[-.001,.239,-.176],[.166,.315,-.087]],5)
  if(id===2||id===3||id===6||id===0&&beard===undefined){
    // Goatee, twirled ends to the moustache. Old captain has a forked beard.
    const long=id===2
    if(id!==3)for(const s of [-1,1]){
      const f=long?1:.53
      pipe(head,locks,.045,[[s*.108,.056,-.109,.061*f],[s*.066,.017,-.136,.081*f],[s*.034,-.045*f,-.158,.065*f],[s*(long?.048:.009),-.19*f,-.164-.036*f,0]],7)
      pipe(head,glint,.013,[[s*.049,.043,-.165,.005],[s*.046,.01,-.156-.05*f,.013*f],[s*.039,-.111*f,-.146-.048*f,0]],4)
    }
    const f=id===0?.73:1
    for(const s of [-1,1])pipe(head,locks,.023,[[s*.003,.101,-.18,.014],[s*.036,.094,-.184,.028*f],[s*.081,.083,-.165,.02*f],[s*.134,.091,-.147,.013*f],[s*.16,.115,-.132,0]],7)
  }
  if(beard>=1){
    if(beard>=2){
      loft(head,locks,[[-.054,0,0,-.116],[-.029,.073,.071,-.118],[.013,.115,.084,-.093],[.05,.145,.084,-.086],[.081,.148,.06,-.063],[.098,.124,.047,-.053]],14)
      for(const s of [-1,1]){
        pipe(head,locks,.038,[[s*.155,.134,-.056,.017],[s*.131,.063,-.098],[s*.072,.021,-.141,.053],[s*.033,-.027,-.17,.029],[s*.029,-.05,-.161,0]],8)
        pipe(head,glint,.009,[[s*.139,.094,-.095,0],[s*.11,.048,-.142],[s*.068,.018,-.192,.006],[s*.052,-.015,-.186,0]],5)
      }
      if(beard===3)for(const s of [-1,1]){
        // Alternating overlaps make the braid legible at portrait distance.
        const x=s*.05
        pipe(head,antique,.026,[[x,.024,-.158],[x,-.049,-.198,.032],[x,-.127,-.22,.021],[x,-.181,-.215,0]],7)
        for(let i=0;i<5;i++){
          const y=.004-i*.023,z=-.188-.007*i,q=(i%2?1:-1)*s
          pipe(head,i%2?locks:glint,.017,[[x+.018*q,y+.014,z],[x,y,z-.022],[x-.017*q,y-.016,z-.011,.012]],6)
        }
        stripe(head,brass,-.116,.028,.029,.026,-.222,x)
        stripe(head,gold,-.11,.029,.03,.008,-.222,x)
        gem(head,0x33cbd1,x,-.119,-.25,.011,.011,.008,5)
        pipe(head,locks,.017,[[x,-.127,-.217],[x,-.151,-.219,.023],[x+.021*s,-.183,-.214,0]],6)
      }
    }
    for(const s of [-1,1]){
      pipe(head,locks,.021,[[s*.003,.1,-.185,.013],[s*.033,.102,-.187,.023],[s*.077,.091,-.17],[s*.112,.09,-.15,.016],[s*.14,.111,-.133,.01],[s*.131,.123,-.134,0]],8)
      pipe(head,glint,.004,[[s*.018,.108,-.203,0],[s*.054,.102,-.198],[s*.094,.094,-.179,0]],4)
    }
  }
  for(const s of [-1,1]){
    gem(head,warm,s*.178,.144,-.006,.049,.066,.044)
    gem(head,tan,s*.179,.155,-.018,.046,.057,.032)
    if(ornament===2){
      const x=s*.212
      gem(head,gold,x,.115,-.044,.019,.016,.013)
      hoop(head,gold,x,.068,-.041,.044,.009)
      hoop(head,brass,x,.066,-.042,.032,.004)
      gem(head,gold,x,.027,-.044,.015)
      gem(head,0x33cbd1,x,.008,-.045,.017,.028,.013,6)
    }else if(ornament===undefined&&(s===1||female)){
      const ps=[]
      for(let j=0;j<=10;j++)ps.push([s*(.203+.032*cos(j*TAU/10)),.068+.045*sin(j*TAU/10),-.006])
      pipe(head,gold,.009,ps,4)
      if(female)gem(head,0x3be4e6,s*.203,.013,-.009,.013,.028,.013,5)
    }
    if(s===-1&&patch){
      gem(head,dark,-.079,.176,-.165,.069,.061,.023)
      star(head,-.079,.177,-.187,.029,gold)
    }else if(!(s===1&&ornament===1)){
      const k=female?1.17:1
      gem(eyes,dark,s*.078,.178,-.154,.06,.036*k,.023,9)
      gem(eyes,paper,s*.077,.175,-.159,.053,.029*k,.024,9)
      gem(eyes,id===1?0x27696a:id===0?0x307478:dark,s*.078,.173,-.179,.026,.029*k,.013,9)
      gem(eyes,black,s*.076,.174,-.188,.016,.02,.009,8)
      gem(eyes,pearl,s*.079-.009,.187,-.196,.008,.009,.005,5)
      gem(eyes,paper,s*.077+.01,.165,-.195,.003,.004,.004,4)
      pipe(eyes,dark,.004,[[s*.041,.193,-.166],[s*.083,.206,-.164],[s*.123,.194,-.139],[s*.136,.195,-.128,0]],4)
      if(!female&&(!beard||id!==0)){
        for(let i=0;i<4;i++){
          const x=.091+.012*i,y=.086+.007*sin(i*1.9)
          const v=(y-.055)/.057
          const cheek=-.031+.022*v-(.137+.03*v)*Math.sqrt(1-(x/(.144+.022*v))**2)
          gem(head,warm,s*x,y,id===0?cheek:.41*x-.198,.005,.006,.003,4)
        }
      }
      const browY=hostile?.201:.215
      if(s===1&&ornament===3){
        pipe(head,locks,.013,[[.018,browY,-.179,.01],[.062,.222,-.178,.018],[.085,.229,-.167,.013]],6)
        pipe(head,locks,.013,[[.115,.232,-.149,.013],[.146,.218,-.122,.003]],6)
      }else pipe(head,locks,.013,[[s*.018,browY,-.179,.01],[s*.062,.222,-.178,.018],[s*.111,.233,-.151,.017],[s*.146,.218,-.122,.003]],6)
      pipe(head,warm,.006,[[s*.082,.116,-.162],[s*.123,.124,-.135],[s*.134,.137,-.112,0]],4)
    }
    // Pointed locks around the ears.
    pipe(head,locks,.046,[[s*.142,.297,-.085,id===0?.034:.062],[s*.157,.224,-.084,.041],[s*.155,.146,-.071,.029],[s*.168,.082,-.055,0]],7)
    for(let i=0;i<3;i++){
      const dz=i*.056,x=.151+(i===1?.018:0)
      if(hairStyle===2){
        pipe(head,i===1?glint:locks,.045,[[s*x,.26,dz],[s*x,.186,dz+.036],[s*.121,.126,dz+.079,.031],[s*.076,.141,dz+.103,0]],7)
        continue
      }
      pipe(head,i===1?glint:locks,.061,[[s*x,.284,dz,id===0?.028:.061],[s*(x+.006),.139,dz+.045],[s*(x+.037),.026+dz*.4,dz+.053,.042],[s*(x+.064),-.03+dz*.3,dz+.085,0]],7)
    }
  }
  loft(head,locks,[[.065,.13,.115,.089],[.183,.186,.139,.07],[.303,.193,.18,.031],[.383,.151,.148,.014],[.411,0]],14)
  // The chosen silhouette, beads and loose kerchief share one wind deformation.
  if(hairStyle===1){
    for(let i=-4;i<=4;i++){
      const x=.049*i,y=-.53+.037*sin(i*1.68)+.016*abs(i)
      const z=.11-.0032*i*i
      pipe(mane,i%2?locks:glint,.048,[[x*.76,.086,z-.081],[x,-.028,z-.047],[x+.014,-.152,z+.012,.05],[x-.017,-.243,z+.028,.056],[x+.01,-.365,z+.018,.046],[x*.97,y+.047,z+.074,.031],[x+.024,y,z+.065,0]],8)
      pipe(mane,glint,.006,[[x,-.025,z,0],[x+.014,-.154,z+.061],[x-.012,-.24,z+.082],[x+.012,-.354,z+.062,0]],4)
      if(i===-3||i===2){
        stripe(mane,brass,-.361,.052,.054,.041,z+.022,x+.01)
        stripe(mane,gold,-.347,.054,.056,.011,z+.022,x+.01)
        gem(mane,0x33cbd1,x+.009,-.362,z+.076,.014,.014,.009,5)
      }
    }
  }else if(hairStyle===2){
    pipe(mane,locks,.084,[[0,.003,0,.137],[0,.055,.091,.091],[0,.095,.164,.067],[0,.075,.22,.072],[0,.005,.234,.073]],10)
    for(let i=-2;i<=2;i++){
      const x=.034*i,y=-.357+.042*cos(i*2)
      pipe(mane,i%2?glint:locks,.039,[[x*.5,.087,.194],[x,.02,.243],[x+.022,-.076,.233,.045],[x+.057,-.201,.182,.047],[x+.067,y+.057,.225,.03],[x+.11,y,.243,0]],7)
    }
    stripe(mane,scarf,.035,.109,.081,.058,.235)
    for(const y of [.01,.06])stripe(mane,gold,y,.11,.082,.009,.235)
    gem(mane,brass,0,.035,.314,.029,.031,.013)
    gem(mane,0x33cbd1,0,.035,.325,.019,.02,.009)
  }else{
    const length=female?.398:.214
    for(let i=-2;i<=2;i++){
      const s=i*.047
      pipe(mane,i%2?glint:locks,.053,[[s*.6,.066,.03],[s,-.035,.059],[s*1.1,-.114,.094,.049],[s*1.09,-length*.81,.095,.037],[s*1.44,-length+.048*sin(i*2),.124,0]],7)
    }
    for(let i=-1;i<=1;i++){
      const x=i*.071
      pipe(mane,glint,.012,[[x*.8,-.012,.12],[x*.75,-.088,.137],[x*.84,-length*.71,.144,.009],[x*1.29,-length-.014,.118,0]],5)
    }
    if(!hostile){
      stripe(mane,leather,-.027,.128,.071,.052,.059)
      stripe(mane,brass,-.004,.132,.076,.013,.06)
      gem(mane,gold,0,-.026,.129,.026,.021,.012,6)
    }
  }
  // Silk kerchief and loose ties.
  loft(head,scarf,[[.248,.205,.211,.005],[.259,.218,.221,.006],[.299,.212,.216,.009],[.349,.214,.214,.009],[.367,.197,.191,.013],[.417,.153,.149,.01],[.444,.059,.059,.01],[.447,0]],16)
  stripe(head,rib,.293,.221,.226,.018,.006)
  gem(head,scarf,-.141,.272,.183,.072,.062,.064)
  if(hat===1)star(head,.008,.327,-.216,.06,gold)
  const crown=sandboxHat?joint(head):head
  const plume=joint(crown,-.222,.408,.051)
  if(hat!==1){
    const brim=hat===2?shade:0x272235
    loft(crown,brim,[[.306,.228,.226,.01],[.395,.235,.234,.014],[.496,.224,.217,.024],[.523,.174,.18,.024],[.538,0]],18)
    stripe(crown,scarf,.362,.241,.237,.013,.014)
    // Swept turned-up felt with an embroidered hem.
    const hatShape=(u,v)=>{
      const a=u*TAU,f=cos(a),l=sin(a)
      if(hat===2)return [l*(.254+.243*v),.325+.075*v+.136*v*f*f+.037*l,f*(.225+.116*v-.075*v*f*f),.88+.23*v]
      const peak=Math.pow(max(0,-f),8),corner=Math.pow(abs(l),5)
      return [l*(.217+.167*v+.069*v*corner),.322+v*(.048+.159*peak+.135*corner+.107*max(0,f))+.029*l, .006+f*(.226+.131*v-.058*v*v-.039*v*peak)+.078*corner*v,.91+.19*v]
    }
    grid(crown,brim,40,5,hatShape,true)
    for(const [offset,color,r] of [[1,gold,.014],[.823,brass,.005]]){
      const seam=[]
      for(let k=0;k<=40;k++)seam.push(hatShape(k/40,offset).slice(0,3))
      pipe(crown,color,r,seam,5)
    }
    const front=hat===2?-.274:-.259
    for(const s of [-1,1]){
      const r=hat===2?.33:.31
      const verts=Array.from({length:6},(_,i)=>{let k=i*.027+.128;let [x,y,z]=hatShape(s*k,.64);return [x*1.02,y+.006*sin(i*PI*.4),z*1.045]})
      pipe(crown,brass,.005,verts,4)
      for(let j=0;j<4;j++){
        let [x,y,z]=hatShape(s*(.055+j*.048),.652)
        gem(crown,gold,x*1.018,y,z*1.036,.01,.012,.01,4)
      }
    }
    // Compass pin. Rear cockade remains visible in third person.
    gem(crown,brass,0,.423,front,.07,.07,.023,10)
    star(crown,0,.426,front-.027,.088,pearl)
    gem(crown,0x33cbd1,0,.425,front-.039,.026,.026,.014,7)
    gem(crown,brass,0,.389,.286,.054,.052,.017,8)
    star(crown,0,.39,.295,.065,gold)
    gem(crown,0x33cbd1,0,.39,.31,.017,.017,.013,8)
    gem(crown,scarf,-.289,.424,.093,.055,.05,.054)
    // A cut vane with a curved quill, high contrast against sea and sky.
    const feather=(u,v)=>{
      const x=-.044-.258*v,y=.022+.201*sin(v*1.91),z=.038+.21*v
      const w=(2*u-1)*Math.pow(max(0,sin(v*PI)),.67)*.073
      const notch=(Math.round(v*20)%4===1?.55:1)
      return [x-w*.77*notch,y-w*notch,z-.03*Math.sin(u*PI),.9+.45*u]
    }
    grid(plume,coat===1?pearl:0xff6146,2,20,feather)
    grid(plume,coat===1?gold:0xffb53a,2,20,(u,v)=>{let [x,y,z]=feather(.23+u*.36,v);return [x,y,z-.003]})
    for(let k=0;k<6;k++){
      const start=.14+k*.119
      const from=feather(.5,start),to=feather(.025,start+.085)
      pipe(plume,coat===1?brass:0xffa745,.003,[[from[0],from[1],from[2]-.005],[to[0],to[1],to[2]-.004,.001]],4)
    }
    pipe(plume,pearl,.005,Array.from({length:10},(_,i)=>feather(.5,i/9).slice(0,3)),4)
  }
  for(let i=0;i<2;i++){
    grid(mane,i?scarf:rib,1,6,(u,v)=>[-.139-.142*v-.053*i*v+u*.068,.115-v*(.343+i*.066)+.03*u,.039+.122*v+.044*i+.015*cos(8*v)])
  }
  for(let i=1;i<eyes.data.p.length;i+=3)eyes.data.p[i]-=.175
  finish(hero)
  const mix=(x,y,k)=>x+(y-x)*k
  const clamp=x=>max(0,min(1,x))
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  const ease=(v,f=12)=>1-Math.exp(-max(.001,v)*f)
  const {hypot,acos,sqrt,atan2}=Math
  // IK scratch variables are per character so animation never allocates per joint.
  const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),down=new T.Vector3(0,-1,0)
  const Q=new T.Quaternion(),I=new T.Quaternion()
  const colors=sword.steelMesh.geometry.attributes.color
  const steel=new Float32Array(colors.array)
  let metalTier=-1
  function tintBlade(level){
    if(level===metalTier)return
    metalTier=level
    const dye=level===1?[1,.565,.215]:level===2?[.238,.805,1.31]:[1,1,1]
    for(let i=bladeStart;i<inlay;i++){
      const m=i*3, width=steel[m]<.5?.71:1
      colors.setXYZ(i,steel[m]*dye[0],steel[m+1]*dye[1],steel[m+2]*dye[2]*width)
    }
    colors.needsUpdate=true
  }
  // Wrist locked to a point on the moving wheel, ladder rung or curved stroke.
  // Elbow pole is projected onto the plane normal to shoulder-to-wrist.
  function grip({arm,elbow,s},x,y,z,weight,bend=.56){
    if(weight<.001)return
    A.set(x,y,z).sub(root.position).applyQuaternion(I.copy(root.quaternion).invert())
    A.applyQuaternion(I.copy(spine.quaternion).invert())
    A.x/=W; A.sub(arm.position)
    const length=min(.605,max(.048,A.length()))
    A.normalize()
    B.set(s*bend,-1,.29)
    B.addScaledVector(A,-A.dot(B)).normalize()
    const along=(length*length+.294**2-.315**2)/(2*length)
    B.multiplyScalar(sqrt(max(0,.294**2-along**2))).addScaledVector(A,along)
    C.copy(A).multiplyScalar(length).sub(B).normalize()
    Q.setFromUnitVectors(down,B.normalize())
    C.applyQuaternion(I.copy(Q).invert())
    arm.quaternion.slerp(Q,weight)
    elbow.quaternion.slerp(Q.setFromUnitVectors(down,C),weight)
  }
  function drape(obj,amp,phase){
    const w=obj.drape.weights
    w[0]=amp*sin(phase);w[1]=amp*cos(phase)
  }
  // A stride contains one stance and one free swing per foot. While planted,
  // the ankle retreats at exactly the movement speed. The pelvis tracks
  // the maximum reachable distance so neither heel hangs above the ground.
  let gait=id*.154,run=0,motion=0,wet=0,onRope=0,jump=0,steer=0,first=true,
      recoil=0,lean=0,back=1,ropes=0,stagger=0,rollDir=0,wear=0
  const rung=7.6/21
  let guarding=0,ready=0,previousSpeed=0,drive=0,banking=0,support=0,jumpLead=1
  let hammer=null,work=0,workPhase=0
  const stroke=swimPose(),swingPose=new Float32Array(8),sole=new T.Euler()
  const signals=hero.userData.motion={phase:0,step:0,gait:0}
  // Contact on a flat deck is evaluated in hero space, before ship tilt.
  const rests=[]
  root.traverse(o=>{if(o.isMesh&&o!==sword.steelMesh)rests.push(o)})
  function floorPose(amount){
    if(amount<=0)return
    let bottom=10
    function pose(g){
      g.updateMatrix()
      g.matrixWorld.multiplyMatrices(g===root?identity:g.parent.matrixWorld,g.matrix)
      for(let child of g.children)pose(child)
    }
    pose(root)
    for(let o of rests){
      const mat=o.matrixWorld.elements,geo=o.geometry,xyz=geo.attributes.position.array
      const mx=mat[1],my=mat[5],mz=mat[9],bias=mat[13]
      for(let i=0;i<xyz.length;i+=3)bottom=min(bottom,xyz[i]*mx+xyz[i+1]*my+xyz[i+2]*mz+bias)
    }
    root.position.y-=(bottom+.016)*amount
  }
  const identity=new T.Matrix4(),fallDirection=new T.Euler()
  function rungTarget(h,offset,sign){
    const h0=(h+offset+.057)/rung,cycle=(h0-sign)/4
    const f=cycle-Math.floor(cycle)
    return (sign+4*(Math.floor(cycle)+smooth((f-.25)*2)))*rung-.057-h
  }
  function animate(t=0,dt=.016,{speed=0,sprint=false,air=false,swim=false,climb=false,attack=0,dodge=0,hurt=0,lie=0,helm=false,
    velocityY=0,moveX=0,moveZ=1,dodgeAngle=0,landing=0,shipScale=1,sword:level=0,rungY=null,combo=0,block=0,defeat=0,floor=null,turn=0,
    tension=0,load=0,flightY=0,hitSide=1,metres=null,repair=null}={}){
    const k=first?1:ease(dt,22),slow=first?1:ease(dt,12),blend=first?1:ease(dt,17)
    tintBlade(level)
    const fallen=clamp(defeat),shock=sin(PI*clamp(fallen/.292)),kneel=smooth((fallen-.09)/.264),collapse=smooth((fallen-.27)/.39)
    const still=smooth((fallen-.61)/.36),rebound=sin(PI*clamp((fallen-.657)/.25))
    if(fallen){
      t=mix(t,1.56,still)
      speed=0;air=false;attack=0;dodge=0;block=0
      if(still===1)motion=0
    }
    guarding=mix(guarding,clamp(block),blend)
    const guard=guarding*(1-max(fallen,clamp(attack*9),jump,wet,onRope,steer))
    ready=mix(ready,clamp(tension),slow)
    const stanceReady=ready*(1-max(wet,onRope,steer,jump,clamp(defeat*6)))
    if(air&&jump<.06)jumpLead=sin(TAU*gait)>0?1:-1
    motion=mix(motion,clamp(speed),k)
    run=mix(run,Number(sprint),slow)
    drive=mix(drive,clamp(.5+(motion-previousSpeed)/max(dt,.005)*.065)*2-1,slow)
    previousSpeed=motion
    banking=mix(banking,turn,slow)
    jump=mix(jump,Number(air),blend)
    wet=mix(wet,Number(swim),slow)
    steer=mix(steer,Number(helm),blend)
    onRope=mix(onRope,Number(climb),blend)
    recoil=mix(recoil,clamp(hurt),k)
    lean=mix(lean,moveX*motion,slow)
    back=mix(back,motion>.08?moveZ:1,blend)
    stagger=mix(stagger,landing,k)
    stroke.update(dt,wet,motion,run,lean,t)
    signals.phase=stroke.phase;signals.water=wet
    const jog=smooth((motion-.25)/.32),fast=smooth((motion-.57)/.43)
    const walk=smooth(motion/.32)*(1-wet)*(1-onRope)*(1-jump)*(1-steer)
    const period=.968-.289*jog-.163*fast
    const pace=min(1,motion/.245)
    const strideSpeed=metres??8.2*motion
    const stepRate=pace/period*max(1,strideSpeed/8.2)
    const lastGait=gait
    gait=(gait+dt*stepRate*(1-jump*.81))%1
    const stride=sin(TAU*gait),plant=cos(TAU*gait),idle=sin(t*2.7+id),wind=sin(t*4.77+id)+.36*cos(t*11.45)
    const slash=clamp(attack),cut=poseAt(swingPose,combo,slash,hostile)
    const press=sin(PI*smooth((slash-.12)/.77))*cut
    const extension=press*(combo===3?.154:combo===2?.114:.078)
    const roll=sin(PI*clamp(dodge))
    if(dodge>0)rollDir=dodgeAngle
    const backward=cos(rollDir)<.56
    const tuck=backward?0:smooth(roll/.767)
    const leap=backward?roll:0
    const lay=clamp(lie),hit=clamp(recoil),rise=sin(lay*PI)
    // Three strokes, with a slow backswing and accelerating descent. Keep
    // the last phase on cancellation so the wrist eases out of the pose.
    const fixing=Number.isFinite(repair)&&!fallen&&!swim&&!air&&!climb&&!helm&&!attack&&!dodge
    if(fixing)workPhase=clamp(repair)
    work=mix(work,fixing?1-smooth((workPhase-.9)*10):0,first?1:ease(dt,24))
    if(work<.001)work=0
    const beat=workPhase % .32
    const drop=work?(beat<=.2?clamp((beat-.093)/.107)**2:1-smooth((beat-.2)/.115)):0
    const recoilTool=work&&beat>.2 ? .146*sin(PI*clamp((beat-.2)/.055)) : 0
    const blow=drop-recoilTool
    const twist=.101*walk*stride
    const blink=smooth(1-abs(((t+id*.657)%4.71)-3.72)*13)
    eyes.scale.y=1-.9*max(smooth((lay-.8)*5),blink,smooth(hit),smooth(fallen*6))
    const stance=mix(.255,.127,jog)-.036*fast
    const distance=min(.411,strideSpeed/max(.001,stepRate)*stance)
    const flight=smooth((abs(stride)-.608)/.392)
    const bounce=mix(-.037-.032*stride**2,-.091-.042*fast+flight*(.117+.042*fast),jog)
    let height=hip-.018+idle*.005+walk*bounce-.068*hit-.056*steer-.143*stagger-.078*cut-.056*guard
      -.038*stanceReady-.124*load-.043*abs(banking)*walk-.036*max(0,-drive)
    height-=work*(.235+.071*drop)
    if(rungY!==null)ropes=rungY
    else if(climb)ropes+=dt*3.1
    const depth=clamp((velocityY+7)/15)
    const lateral=.029*walk*plant-.044*lean-.044*banking*walk
    const forward=-extension-.101*steer*(shipScale-.78)*2.65
    const legsDown=(1-max(jump,wet,steer,tuck,leap,onRope,lay,fallen))
    signals.gait=gait;signals.step=0
    const crossed=gait<lastGait?gait+1:gait
    let ceiling=1.62
    for(const step of legs){
      const offset=step.s===1?0:.5
      const phase=((gait+offset+.5)%1)-.5
      const contact=abs(phase)<=stance
      const q=phase<0?phase+1:phase
      const swing=clamp((q-stance)/(1-2*stance))
      const lift=contact?0:sin(PI*swing)
      if(walk>.24&&legsDown>.8&&Math.floor(lastGait+stance+offset)!==Math.floor(crossed+stance+offset))signals.step=step.s
      // Cubic swing with a backward tangent as the heel meets the floor.
      const dz=(contact?-phase/stance:2*smooth(swing)-1-.09*sin(swing*TAU))*distance*walk
      const toe=walk*lift*(-.19-.42*jog+.13*fast-.72*cos(PI*swing))
      const flex=walk*(lift*(.101+.109*jog+.059*fast)+max(0,-sin(toe))*.225)
      const combat=stanceReady*(1-.84*walk)
      let x=step.thigh.position.x+dz*lean/max(motion,.15)+step.s*(.045+.048*steer+.059*combat)
      x+=step.s*.081*work
      let z=-dz*back-step.s*(.164*combat-.135*work)
      fitBoot(step,floor,x,z,contact&&walk>.58&&lift<.04&&legsDown>.95,legsDown,lift,dt)
      step.y=.149+flex+step.rise
      step.x=step.localX-step.thigh.position.x-lateral
      step.z=step.localZ-forward
      step.toe=toe
      const reach=step.y+.002+sqrt(max(.08,.738**2-step.z**2-step.x**2))
      ceiling=min(ceiling,reach)
    }
    const available=min(0,ceiling-height)*legsDown
    support=first||dt===0?available:min(available,mix(support,available,ease(dt,29)))
    height+=support
    height=mix(height,.864-.069*depth-.054*flightY,jump)
    height=mix(height,.823+.032*sin(ropes*PI/rung),onRope)
    height=mix(height,.594+.202*roll**4,tuck)
    height+=leap*(.061*leap+.11)
    root.position.set(lateral+leap*.095*sin(rollDir),mix(height,.257,lay)-rise*.117,forward)
    root.rotation.set(lay*PI/2,0,0,'YXZ')
    if(!backward&&roll>0){
      D.set(-cos(rollDir),0,-sin(rollDir))
      const angle=TAU*smooth((dodge-.09)/.82)
      root.quaternion.premultiply(Q.setFromAxisAngle(D,angle))
      // The centre of mass shifts into the curled torso. Rolling around
      // the hips alone sends the hat under the deck and the boots skyward.
      const centre=.174*(1-cos(angle))+(.42-.35*smooth((dodge-.455)/.166))*sin(angle)
      const length=.32*(cos(angle)-1)+.14*sin(angle)
      root.position.y+=centre+.13*tuck+.035*sin(PI*dodge)
      root.position.z+=length*cos(rollDir)
      root.position.x-=length*sin(rollDir)
    }
    if(fallen){
      root.position.x+=.105*shock-.382*collapse
      root.position.z+=.165*shock+.13*kneel
      root.rotation.set(.15*shock+.081*collapse,-.221*kneel-.076*shock,
        -.199*shock+.162*kneel+1.366*collapse-.071*rebound,'ZYX')
    }
    spine.scale.x=W
    const foreLean=.088*walk+.161*walk*run+.097*jump+.087*onRope+.22*steer+.08*(shipScale-1)*steer+.137*drive+.33*load+.056*stanceReady
    spine.rotation.set(-.031-idle*.014-foreLean-.99*tuck-swingPose[7]*cut+.31*hit-.43*rise-.255*stagger+.24*leap*cos(rollDir),
      twist*1.35+.025*idle+swingPose[6]*cut+.105*stanceReady+.197*hit*hitSide,
      -.044*stride*walk-.063*onRope*sin(ropes*PI/(2*rung))-.09*roll+.09*cut+.169*hit*hitSide-.12*lean-.23*leap*sin(rollDir)-.166*banking*walk)
    spine.rotation.y+=guard*.285
    spine.rotation.x-=.084*guard
    spine.rotation.x-=work*(.54+.33*drop)
    spine.rotation.y+=work*(-.27+.43*blow)
    spine.rotation.z+=work*(.091-.145*drop)
    if(fallen){
      spine.rotation.x=mix(spine.rotation.x,.235*shock-.47*(1-collapse)-.106,kneel+shock*(1-kneel))
      spine.rotation.y=mix(spine.rotation.y,-.35*shock-.145,clamp(fallen*5))
      spine.rotation.z+=.18*shock-.242*collapse
    }
    head.rotation.set(.023+.027*idle+.62*foreLean-.53*tuck-.23*rise-.072*steer-.15*hit-.11*stagger-.14*flightY*jump,
      -spine.rotation.y*.71+.083*sin(1.43*t+id)-lay*.39-.27*lean-.28*banking,.04*sin(t*1.64)-.057*cut+.073*banking)
    if(wet>.001)stroke.body(root,spine,head)
    head.rotation.x+=.28*shock-.138*kneel
    head.rotation.x+=work*(.21*drop-.082)
    head.rotation.z+=(hat===1?.439:.074)*collapse
    mane.rotation.set(-.093+.087*wind-.449*walk-.803*wet+.28*tuck,.08*stride*walk+.19*banking,.133*wind+.125*walk*stride+.21*banking)
    drape(mane,.46+.35*walk+.25*steer+.16*jump,t*6.4+.22*wind)
    plume.rotation.set(.12*wind,.09*wind,.05*wind+.108*walk*plant)
    for(const step of legs){
      const {s,thigh,shin,foot}=step
      let reach=-step.z,drop=height-.002-step.y,off=step.x
      if(onRope>.001){
        const h=rungTarget(ropes,.321,s<0?0:2)
        reach=mix(reach,.16-.09*smooth((h-.245)/.26),onRope)
        off=mix(off,s*.08,onRope)
        drop=mix(drop,height-max(.07,.207+h),onRope)
      }
      const bend=atan2(off,max(.03,drop))
      const dist=hypot(drop,off)
      const extension=min(.739,max(.045,hypot(reach,dist)))
      const hinge=acos((extension**2-.387**2-.353**2)/(2*.387*.353))
      let strideAngle=atan2(reach,dist)+atan2(.353*sin(hinge),.387+.353*cos(hinge)),knee=-hinge
      const lead=s===jumpLead
      const gather=flightY*.79+depth*.21
      strideAngle=mix(strideAngle,lead?.175+.94*gather+.21*walk:.12-.51*depth+.28*flightY,jump)
      knee=mix(knee,lead?-.34-.98*gather:-.29-.81*depth-.59*flightY,jump)
      strideAngle=mix(strideAngle,.016,rise*.23+lay*.7)
      knee=mix(knee,-.096-.65*rise,lay)
      strideAngle=mix(strideAngle,.63+s*.38,leap)
      knee=mix(knee,-1.05-.11*s,leap)
      const z=mix(bend,s*(.092+.127*lay+.21*leap),max(jump,tuck,leap,lay,onRope))
      thigh.rotation.set(mix(strideAngle,1.73+s*.117,tuck)+rise*.52,0,z,'ZXY')
      shin.rotation.x=mix(knee,-2.16,tuck)-.649*rise
      // Cancel the entire hip/knee rotation before applying the measured
      // sole orientation. Adding Euler angles would twist a banked foot.
      Q.multiplyQuaternions(thigh.quaternion,shin.quaternion).invert()
      I.setFromEuler(sole.set(step.pitch+step.toe,-s*.098,step.bank,'ZXY'))
      foot.quaternion.multiplyQuaternions(Q,I)
      Q.setFromEuler(sole.set(-.185-.209*depth,-s*.076,-z,'XYZ'))
      foot.quaternion.slerp(Q,max(jump,lay,tuck,leap))
      if(wet>.001)stroke.leg(step)
      if(fallen){
        thigh.rotation.x=mix(thigh.rotation.x,(s>0?1.32:1.04)*(1-.73*collapse)+.231*collapse,kneel)+shock*(s>0?.15:.37)
        shin.rotation.x=mix(shin.rotation.x,-1.993+collapse*(s>0?1.31:1.68),kneel)-.52*shock
        thigh.rotation.z+=s*.067*shock+collapse*(s>0?-.231:-.081)
        foot.rotation.x=mix(foot.rotation.x,.39-.67*collapse,kneel)
      }
    }
    for(const side of arms){
      let {s,arm,elbow}=side
      let ax=-.125-.052*idle+s*stride*walk*(.579+.29*run)-run*walk*.226
      let ay=-s*.116,az=s*(.226+.032*idle+walk*.064),ex=.358+.066*idle+walk*(.249+.55*run)
      const leading=s!==jumpLead
      ax=mix(ax,leading?.17+1.23*depth+.36*flightY:-.69*depth+.24*flightY,jump)
      az=mix(az,s*(.42+.69*(1-depth)+.16*flightY),jump)
      ex=mix(ex,leading?.48+.52*depth:.25+.29*flightY,jump)
      ax-=.54*load+.27*stagger
      az+=s*(.22*stagger-.23*load)
      ax=mix(ax,.41+s*.83,leap);az=mix(az,s*.766,leap);ex=mix(ex,.795,leap)
      if(s<0){
        ax=mix(ax,-.41-.72*press+.51*swingPose[6],cut)
        az=mix(az,-.69-.39*press,cut)
        ex=mix(ex,.82-.4*press,cut)
      }
      arm.rotation.set(mix(ax,.56,tuck)+hit*.207+lay*.046-rise*.5,ay,az+s*(.398*hit+.59*lay+.315*rise),'YXZ')
      elbow.rotation.set(mix(ex,1.602,tuck)+hit*.719,-s*lay*.442,0)
      const prepared=stanceReady*(1-cut)*(1-.68*walk)
      grip(side,s>0?.47:-.29,s>0?1.09:1.28,s>0?-.41:-.31,prepared,.72)
      if(s>0)grip(side,swingPose[0],swingPose[1],swingPose[2],cut,.76)
      grip(side,s>0?.26:-.161,s>0?1.032:1.191,-.452,guard,.83)
      grip(side,s*.370*shipScale,1.18*shipScale,-.587*shipScale,steer,.68)
      if(work){
        if(s>0)grip(side,.407-.193*blow,1.364-.871*blow,-.426-.237*blow-.182*sin(PI*blow),work,.84)
        else grip(side,-.218,.612-.104*drop,-.674,work,.72)
      }
      if(wet>.001)stroke.arm(side)
      if(onRope>.001){
        const h=rungTarget(ropes,1.421,s<0?2:0)
        grip(side,s*.298, min(1.748,max(.989,h)), -.344+.069*sin(ropes*PI/(2*rung))**2,onRope,.94)
      }
    }
    for(const {skirt,s} of tails){skirt.scale.x=s<0?1-.825*kneel:1;skirt.position.x=s<0?-.098+.064*kneel:.098}
    plume.rotation.z-=.94*kneel
    if(fallen){
      for(const {s,arm,elbow} of arms){
        const left=s<0
        arm.rotation.x=mix(arm.rotation.x,left?2.54:.75,kneel)-shock*.527
        arm.rotation.z=mix(arm.rotation.z,left?.144:-.751,kneel)+s*shock*.862
        arm.rotation.y=mix(arm.rotation.y,left?.144:.485,kneel)
        elbow.rotation.x=mix(elbow.rotation.x,left?.97:.804,kneel)
      }
      floorPose(smooth(fallen/.17))
      root.position.y+=.084*rebound
    }
    // Compute the blade grip in root space independently of the elbow's local
    // swing so a cutlass can arc across the opponent instead of the wrist.
    const hand=arms[1]
    sword.position.set(0,-.316,-.015).applyQuaternion(hand.elbow.quaternion).add(hand.elbow.position)
      .applyQuaternion(hand.arm.quaternion).add(hand.arm.position).multiply(spine.scale).applyQuaternion(spine.quaternion)
    const striking=smooth((slash-.05)/.12)*(1-smooth((slash-.79)/.21))
    const armed=(id===0||hostile||id===2?1:striking)*(1-max(wet,onRope,steer,tuck,lay,leap))
    wear=mix(wear,armed,first?1:ease(dt,27))
    const show=smooth((wear-.28)/.68)*(1-smooth(work*2))
    sword.visible=show>.012
    sword.scale.setScalar(max(.001,show))
    if(work){
      hammer??=maul(root)
      hammer.visible=true
      hammer.position.copy(sword.position)
      hammer.scale.setScalar(smooth((work-.25)/.54))
      hammer.rotation.set(.24-2.44*blow,.14+.05*blow,-.165+.165*blow,'YXZ')
    }else if(hammer)hammer.visible=false
    const readyBlade=stanceReady*(1-.58*walk)
    const bladePitch=mix(mix(mix(-.51+.132*walk+.143*jump,.46,readyBlade),swingPose[3],cut),.83,guard)
    const bladeYaw=mix(mix(mix(-.39-.21*walk,-.29,readyBlade),swingPose[4],cut),1.26,guard)
    sword.rotation.set(bladePitch,bladeYaw,swingPose[5]*cut-.18*guard,'YXZ')
    if(fallen){
      const drop=clamp((fallen-.084)/.32),u=smooth(drop)
      // Release the hilt; the cutlass tumbles beside the fallen corsair.
      A.set(.344+.146*drop,.094+.37*sin(PI*drop),-.456-.311*drop)
      A.sub(root.position).applyQuaternion(I.copy(root.quaternion).invert())
      sword.position.lerp(A,u)
      Q.setFromEuler(fallDirection.set(0,1.36,-1.54,'YXZ')).premultiply(I)
      sword.quaternion.slerp(Q,u)
    }
    for(const {skirt,s} of tails){
      skirt.rotation.set(-.055-.067*wind-.254*walk-.216*run*walk+.112*s*stride*walk-.41*jump-.15*wet-.22*tuck,
        .12*wind+s*.051+.09*walk*stride+cut*.17-s*.24*banking,
        s*(.08+.119*walk+.198*jump+.043*wind))
      drape(skirt,.26+.36*walk+.11*jump+.22*steer,t*5.36+.7*wind+s*.54)
    }
    first=false
  }
  animate()
  first=true
  if(sandboxHat)hero.capGear={crown,sword,arms,root,spine}
  hero.userData.animate=animate
  hero.userData.dispose=()=>hero.traverse(o=>{if(o.geometry)o.geometry.dispose()})
  return hero
}
