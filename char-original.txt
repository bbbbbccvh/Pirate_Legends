import * as T from 'three'

// All lengths in metres. Each joint draws one indexed surface, including its ornaments.
const {sin,cos,PI,abs,max,min}=Math, TAU=2*PI
const grad=new T.DataTexture(new Uint8Array([5,12,17,28,63,115,192,255]),8,1,T.RedFormat)
grad.needsUpdate=true
const mat=new T.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:T.DoubleSide})
const shades=new Map()
function joint(p,x=0,y=0,z=0){
  const g=new T.Group(); g.position.set(x,y,z); p.add(g)
  g.data={p:[],c:[],i:[]}
  return g
}
function finish(g){
  for(const item of g.children)finish(item)
  const data=g.data
  if(!data || !data.i.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3))
  geo.setIndex(data.i); geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,mat)
  mesh.castShadow=data.i.length>400; mesh.receiveShadow=false
  g.add(mesh)
  delete g.data
}
function grid(g,color,w,h,point,ring=false){
  if(!shades.has(color))shades.set(color,new T.Color(color))
  const {r,g:green,b}=shades.get(color),{p,c,i}=g.data
  const start=p.length/3, n=ring?w:w+1
  for(let v=0;v<=h;v++)for(let u=0;u<n;u++){
    const [x,y,z,shade=1]=point(u/w,v/h,v,u)
    p.push(x,y,z); c.push(shade*r,shade*green,shade*b)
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
const coats=[0x195069,0xae3039,0x237664,0x5c397d,0x392e3c,0xe1b870],
skins=[0xd28a5a,0xf3b982,0x8b4935,0x603627],hairs=[0x3c2125,0x8f3c23,0xe4ad55,0xded8ce],
presets=[[0,0,0,0],[2,1,2,1],[1,2,1,3],[5,1,3,0],[3,0,1,2],[4,1,0,1],[1,2,2,0]]
const gold=0xffc64a,brass=0xcd7b31,paper=0xffedc4,black=0x1e1928,dark=0x38212a,leather=0x6a362b,copper=0xa2522d,pearl=0xfffbdf
const variants=(id)=>id===0?0:1+(id-1)%6
export function pirate({variant=0,coat,hat,skin,hair}={}){
  const id=variants(variant),[a,b,c,d]=presets[id]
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
  star(spine,0,.39,.166,.11,gold)
  // Diagonal leather strap wrapped around shoulder and rib cage.
  for(const s of [-1,1]){
    const pts=[[-.185,.1,.091],[-.103,.196,.133],[0,.292,.179],[.096,.386,.168],[.203,.483,.121],[.219,.512,.073],[.221,.524,0]]
    const side=(w)=>pts.map(([x,y,z],i)=>[x+w,y-(i>4?.3:1)*w,s*(z+(s<0?.025:0))])
    const A=side(-.027),B=side(.027)
    panel(spine,leather,A.map((p,i)=>[p,B[i]]))
    pipe(spine,copper,.006,A,4); pipe(spine,dark,.007,B,4)
    if(s===1)gem(spine,brass,.077,.366,.18,.035,.038,.016,5)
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
    tails.push({skirt,s})
    const cut=(u,v)=>{
      const x=sin(u*2.35),z=cos(u*2.35)
      return [s*((.251+.116*v)*x-.097+.034*v+.106*v*(1-u)), -v*(.584-.223*u+.025*cos(u*21)), (.122+.119*v)*z+.17*v*v,.84+.1*cos(18*u)+.29*v]
    }
    grid(skirt,sea,14,6,cut)
    grid(skirt,brass,14,1,(u,v)=>{let [x,y,z]=cut(u,.921+.04*v);return [x+.005*s,y,z+.004]})
    for(const u of [0,1])pipe(skirt,u?gold:brass,.009,Array.from({length:7},(_,i)=>cut(u,i/6).slice(0,3)),4)
    gem(skirt,gold,...cut(.152,.827).slice(0,3),.019,.038,.011,4)
    if(s===-1){
      for(const q of [-1,1]){
        const end=-.42+.103*q
        panel(skirt,scarf,[
          [[-.301+.083*q,end-.049,.396],[-.218+.083*q,end,.385]],
          [[-.256+.046*q,-.259,.294],[-.181+.046*q,-.237,.28]],
          [[-.211+.013*q,-.109,.159],[-.142+.013*q,-.079,.138]],
          [[-.174,.078,-.012],[-.128,.078,-.011]]
        ])
      }
    }
  }
  for(const s of [-1,1]){
    const arm=joint(spine,s*.266,.45,0),elbow=joint(arm,0,-.294,0)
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
    gem(elbow,dark,0,-.306,-.011,.071,.096,.078)
    gem(elbow,leather,-s*.038,-.293,-.066,.038,.066,.044)
    for(let i=0;i<3;i++)gem(elbow,leather,s*.032,-.328,-.05+i*.039,.049,.052,.023,6)
  }
  // Cutlass in the right hand, hilt at the grip. The curve has a bevel on both faces.
  const sword=joint(arms[1].elbow,0,-.316,-.015)
  pipe(sword,dark,.029,[[0,0,-.16],[0,0,.136]],8)
  gem(sword,gold,0,0,.13,.037,.036,.042,6)
  gem(sword,brass,0,0,-.133,.096,.097,.036,10)
  pipe(sword,gold,.018,[[0,0,.121],[.071,-.079,.096],[.078,-.111,-.024],[.067,-.082,-.113],[0,0,-.131],[0,.095,-.162],[0,.11,-.205]],6)
  const blade=[[-.14,0,.044],[-.201,0,.05],[-.236,.004,.046],[-.619,.026,.051],[-.774,.053,.058],[-.861,.096,.048],[-.924,.162,0]]
  for(const s of [-1,1])for(const q of [-1,1]){
    panel(sword,q<0?0xf9fff3:0x94c4d2,blade.map(([z,y,w])=>[[s*.017,y-w*.28,z],[0,y+q*w,z]]))
  }
  // Sculpted jaw, bridge of the nose, cheekbones, brows and hair line.
  const jaw=female?.118:.144
  loft(head,tan,[
    [-.013,0,0,-.061],[.01,jaw*.7,.104,-.056],[.055,jaw,.137,-.031],[.112,.166,.167,-.009],[.152,.184,.174,-.008],[.211,.18,.171,-.003],
    [.253,.184,.177],[.322,.162,.169,.012],[.356,.126,.136,.013],[.398,0]
  ],16)
  loft(head,tan,[[.104,.026,.031,-.175],[.119,.05,.031,-.189],[.137,.034,.042,-.193],[.197,.02,.023,-.163],[.222,.016,.018,-.158]],7)
  const eyes=joint(head,0,.175,0)
  const patch=id===2||id===5
  pipe(head,black,.006,[[-.055,.084,-.167],[-.031,.076,-.176],[.033,.079,-.176],[.073,.099,-.158]],5)
  if(id===1||id===3||id===0)panel(head,pearl,[[[-.027,.073,-.178],[.046,.077,-.174]],[[-.043,.08,-.174],[.062,.092,-.164]]])
  if(patch)pipe(head,dark,.012,[[-.173,.095,-.057],[-.111,.182,-.159],[-.001,.239,-.176],[.166,.315,-.087]],5)
  if(id===2||id===3||id===6||id===0){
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
  for(const s of [-1,1]){
    gem(head,warm,s*.178,.144,-.006,.049,.066,.044)
    gem(head,tan,s*.179,.155,-.018,.046,.057,.032)
    if(s===1||female){
      const ps=[]
      for(let j=0;j<=10;j++)ps.push([s*(.203+.032*cos(j*TAU/10)),.068+.045*sin(j*TAU/10),-.006])
      pipe(head,gold,.009,ps,4)
      if(female)gem(head,0x3be4e6,s*.203,.013,-.009,.013,.028,.013,5)
    }
    if(s===-1&&patch){
      gem(head,dark,-.079,.176,-.165,.069,.061,.023)
      star(head,-.079,.177,-.187,.029,gold)
    }else{
      const k=female?1.17:1
      gem(eyes,dark,s*.078,.178,-.154,.06,.036*k,.023,9)
      gem(eyes,paper,s*.077,.175,-.159,.053,.029*k,.024,9)
      gem(eyes,id===1?0x27696a:dark,s*.078,.173,-.179,.027,.03*k,.013,8)
      gem(eyes,black,s*.076,.171,-.188,.017,.024,.009,7)
      gem(eyes,pearl,s*.079-.009,.187,-.196,.008,.009,.005,5)
      const browY=hostile?.201:.211
      pipe(head,locks,.013,[[s*.018,browY,-.179,.01],[s*.062,.222,-.178,.018],[s*.111,.233,-.151,.017],[s*.146,.218,-.122,.003]],6)
      pipe(head,warm,.006,[[s*.082,.116,-.162],[s*.123,.124,-.135],[s*.134,.137,-.112,0]],4)
    }
    // Pointed locks around the ears.
    pipe(head,locks,.046,[[s*.142,.297,-.085,.062],[s*.157,.224,-.084,.041],[s*.155,.146,-.071,.029],[s*.168,.082,-.055,0]],7)
    for(let i=0;i<3;i++){
      const dz=i*.056,x=.151+(i===1?.018:0)
      pipe(head,i===1?glint:locks,.061,[[s*x,.284,dz],[s*(x+.006),.139,dz+.045],[s*(x+.037),.026+dz*.4,dz+.053,.042],[s*(x+.064),-.03+dz*.3,dz+.085,0]],7)
    }
  }
  loft(head,locks,[[.065,.13,.115,.089],[.183,.186,.139,.07],[.303,.193,.18,.031],[.383,.151,.148,.014],[.411,0]],14)
  // Wind-driven ponytail and leather binding.
  const length=female?.403:.237
  for(let i=-2;i<=2;i++){
    const s=i*.047
    pipe(mane,i%2?glint:locks,.053,[[s*.6,.066,.03],[s,-.035,.059],[s*1.1,-.114,.094,.049],[s*1.09,-length*.81,.095,.037],[s*1.44,-length+.079*sin(i*2),.124,0]],7)
  }
  if(!hostile){
    stripe(mane,leather,-.027,.128,.071,.052,.059)
    stripe(mane,brass,-.004,.132,.076,.013,.06)
  }
  // Silk kerchief and loose ties.
  loft(head,scarf,[[.248,.205,.211,.005],[.259,.218,.221,.006],[.299,.212,.216,.009],[.349,.214,.214,.009],[.367,.197,.191,.013],[.417,.153,.149,.01],[.444,.059,.059,.01],[.447,0]],16)
  stripe(head,rib,.293,.221,.226,.018,.006)
  gem(head,scarf,-.141,.272,.183,.072,.062,.064)
  if(hat===1)star(head,.008,.327,-.216,.06,gold)
  const plume=joint(head,-.222,.408,.051)
  if(hat!==1){
    const brim=hat===2?shade:black
    loft(head,brim,[[.306,.228,.226,.01],[.395,.235,.234,.014],[.496,.224,.217,.024],[.523,.174,.18,.024],[.538,0]],18)
    stripe(head,scarf,.362,.241,.237,.013,.014)
    // Swept turned-up felt with an embroidered hem.
    const hatShape=(u,v)=>{
      const a=u*TAU,f=cos(a),l=sin(a)
      if(hat===2)return [l*(.254+.243*v),.325+.075*v+.136*v*f*f+.037*l,f*(.225+.116*v-.075*v*f*f),.88+.23*v]
      const peak=Math.pow(max(0,-f),8),corner=Math.pow(abs(l),5)
      return [l*(.217+.167*v+.069*v*corner),.322+v*(.048+.159*peak+.135*corner+.107*max(0,f))+.029*l, .006+f*(.226+.131*v-.058*v*v-.039*v*peak)+.078*corner*v,.91+.19*v]
    }
    grid(head,brim,40,5,hatShape,true)
    for(const [offset,color,r] of [[1,gold,.014],[.823,brass,.005]]){
      const seam=[]
      for(let k=0;k<=40;k++)seam.push(hatShape(k/40,offset).slice(0,3))
      pipe(head,color,r,seam,5)
    }
    const front=hat===2?-.274:-.259
    // Compass pin. Rear cockade remains visible in third person.
    gem(head,brass,0,.423,front,.07,.07,.023,10)
    star(head,0,.426,front-.027,.088,pearl)
    gem(head,0x33cbd1,0,.425,front-.039,.026,.026,.014,7)
    gem(head,brass,0,.392,.306,.042,.044,.017,8)
    star(head,0,.394,.326,.049,gold)
    gem(head,scarf,-.289,.424,.093,.055,.05,.054)
    // A cut vane with a curved quill, high contrast against sea and sky.
    const feather=(u,v)=>{
      const x=-.044-.258*v,y=.022+.201*sin(v*1.91),z=.038+.21*v
      const w=(2*u-1)*Math.pow(max(0,sin(v*PI)),.67)*.073
      const notch=(Math.round(v*20)%4===1?.55:1)
      return [x-w*.77*notch,y-w*notch,z-.03*Math.sin(u*PI),.9+.45*u]
    }
    grid(plume,coat===1?pearl:0xff6146,2,20,feather)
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
  let gait=id*1.67,run=0,motion=0,wet=0,onRope=0,jump=0,steer=0,first=true
  function animate(t=0,dt=.016,{speed=0,sprint=false,air=false,swim=false,climb=false,attack=0,dodge=0,hurt=0,lie=0,helm=false}={}){
    const k=first?1:ease(dt,15), slow=first?1:ease(dt,8)
    motion=mix(motion,clamp(speed),k)
    run=mix(run,Number(sprint),slow)
    jump=mix(jump,Number(air),k)
    wet=mix(wet,Number(swim),slow)
    steer=mix(steer,Number(helm),k)
    onRope=mix(onRope,Number(climb),k)
    const walk=min(1,motion/.63)*(1-wet)*(1-onRope)*(1-jump)*(1-steer)
    gait+=dt*((3.87+8.97*motion)*(1-.49*wet-.33*onRope))*min(1,.2+1.46*motion)
    const stride=sin(gait),plant=cos(gait),idle=sin(t*2.7+id),wind=sin(t*4.77+id)+.36*cos(t*11.45)
    const cut=smooth(attack/.22)*(1-smooth((attack-.59)/.41))
    const arc=smooth((attack-.21)/.47)
    const roll=sin(PI*clamp(dodge)),tuck=smooth(roll/.79)
    const lay=clamp(lie),hit=clamp(hurt),rise=sin(lay*PI)
    const twist=.121*walk*stride
    const blink=smooth(1-abs(((t+id*.657)%4.71)-3.72)*13)
    eyes.scale.y=1-.89*max(smooth((lay-.8)*5),blink,smooth(hit))
    const effort=smooth((motion-.29)/.33)
    const bob=walk*mix(-.009-.076*stride*stride,-.078-.026*run+(.108+.041*run)*stride*stride,effort)
    root.position.y=mix(hip+idle*.005+bob-.291*tuck-.067*hit-.037*steer,.257,lay)-rise*.117
    root.rotation.set(lay*PI/2-wet*mix(.55,1.08,motion)-TAU*dodge,-twist*.6,-.032*walk*stride+.04*idle*wet,'YXZ')
    spine.scale.x=W
    spine.rotation.set(-.031-idle*.014-.21*walk*run-.069*walk-.185*jump+.127*wet-.087*onRope-.731*tuck-.13*cut+.31*hit-.43*rise,
      twist*1.47+.028*idle+.266*stride*wet+(-.46+arc*1.08)*cut,
      -.035*stride*walk-.048*onRope*stride-.09*roll+.09*cut+.17*hit)
    head.rotation.set(.023+.027*idle+.142*walk*run+.67*wet+.146*onRope-.45*tuck-.23*rise-.072*steer+.08*jump-.15*hit,
      -spine.rotation.y*.7+.083*sin(1.43*t+id)-lay*.39,.04*sin(t*1.64)-.057*cut)
    mane.rotation.set(-.093+.087*wind-.478*walk-.856*wet+.28*tuck,.08*stride*walk,.133*wind+.125*walk*stride)
    plume.rotation.set(.12*wind,.09*wind,.05*wind+.108*walk*plant)
    sword.visible=max(wet,onRope,steer,tuck,lay)<.2 && (id===0||hostile||cut>.1||id===2)
    sword.rotation.set(mix(-.885+.164*walk,-1.47,cut),-.186-.22*walk,-.158*cut)
    for(const {s,thigh,shin,foot} of legs){
      const swing=s*stride
      const lift=max(0,s*plant)
      // Inverse kinematics for the planted boot, a longer flight arc at a sprint.
      const passing=sin((gait+.25)*2)
      const offGround=walk*(lift*(.129+.092*effort+.111*run)+effort*max(0,.44+s*plant)*(.083+.055*run))
      const reach=walk*((.337+.153*effort+.132*run)*swing-lift*(.087+.089*run)+.016*passing)
      const drop=hip-.15+bob-offGround
      const extension=min(.739,Math.hypot(reach,drop))
      const hinge=Math.acos((extension**2-.387**2-.353**2)/(2*.387*.353))
      let strideAngle=Math.atan2(reach,drop)+Math.atan2(.353*sin(hinge),.387+.353*cos(hinge))
      let knee=-hinge
      const ankle=-(strideAngle+knee)-lift*walk*(.31+.46*run)+swing*abs(swing)*(.244+.174*run)*walk*effort
      foot.rotation.x=mix(ankle,0,max(tuck,lay,jump,wet,onRope,steer))
      foot.rotation.z=-s*.062
      strideAngle=mix(strideAngle,(s<0?.992:.094),jump)
      knee=mix(knee,(s<0?-.92:-.821),jump)
      strideAngle=mix(strideAngle,.119+swing*(.167+motion*.33),wet)
      knee=mix(knee,-.289-.249*lift,wet)
      strideAngle=mix(strideAngle,.796+.553*swing,onRope)
      knee=mix(knee,-1.15-.62*swing,onRope)
      thigh.rotation.x=mix(strideAngle,1.45+s*.29,tuck)+.17*steer+.215*hit+rise*.56
      thigh.rotation.z=s*(.076+.124*steer+lay*.131+.04*hit)
      thigh.rotation.y=-s*(.113+.2*lay)
      shin.rotation.x=mix(knee,-1.693,tuck)-.338*steer-.454*hit-.789*rise
    }
    for(const {s,arm,elbow} of arms){
      let ax=-.125-.052*idle-s*stride*walk*(.629+.39*run)-run*walk*.226
      let ay=-s*.116,az=s*(.211+.046*idle+walk*.064),ex=.358+.066*idle+walk*(.249+.55*run)
      ax=mix(ax,-.14+s*.48,jump);az=mix(az,s*1.29,jump)
      ax=mix(ax,.49,steer);az=mix(az,.072*s,steer);ay=mix(ay,.11*s,steer)
      ex=mix(ex,1.067+.15*s*idle,steer)
      if(wet>.001){
        // Breaststroke with a slow scull while floating.
        ax=mix(ax,.416+motion*(.067+.728*plant),wet)
        az=mix(az,s*(1.231+.298*stride+motion*(.434+1.16*stride)),wet)
        ay=mix(ay,-.287*s*plant,wet)
        ex=mix(ex,.53+.4*plant,wet)
      }
      ax=mix(ax,1.86-.75*s*stride,onRope)
      az=mix(az,s*.094,onRope)
      ex=mix(ex,.81+.32*s*stride,onRope)
      if(s>0){
        ax=mix(ax,1.52-arc*.61,cut)
        ay=mix(ay,-1.166+arc*2.13,cut)
        az=mix(az,.107,cut)
        ex=mix(ex,1.057-.685*sin(PI*arc)-.254*arc,cut)
      }else{
        ax=mix(ax,.408-arc*1.136,cut)
        az=mix(az,-.78,cut)
        ex=mix(ex,.798,cut)
      }
      arm.rotation.set(mix(ax,.56,tuck)+hit*.207+lay*.046-rise*.5,ay,az+s*(.398*hit+.59*lay+.315*rise),'YXZ')
      elbow.rotation.set(mix(ex,1.602,tuck)+hit*.719,-s*lay*.442,0)
    }
    for(const {skirt,s} of tails){
      skirt.rotation.set(-.055-.067*wind-.236*walk-.119*run*walk+.111*s*stride*walk-.41*jump-.15*wet-.22*tuck,
        .12*wind+s*.051+.09*walk*stride+cut*.17,
        s*(.08+.108*walk+.231*jump+.043*wind))
    }
    first=false
  }
  animate()
  first=true
  hero.userData.animate=animate
  hero.userData.dispose=()=>hero.traverse(o=>{if(o.geometry)o.geometry.dispose()})
  return hero
}
