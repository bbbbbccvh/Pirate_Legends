import * as T from 'three'

// Each articulated piece shares one painted surface, regardless of how
// many shell plates, coral branches and metal inlays it carries.
export function crown(){
 const {sin,cos,PI}=Math,root=new T.Group(),parts=[],limbs=[],eyes=[]
 const shell=new T.MeshToonMaterial({vertexColors:true})
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 const ink=0x191733,blue=0x393785,edge=0x6965bd,grape=0x7d2858,
  red=0xe53e50,orange=0xff8050,ivory=0xffebae,gold=0xf5ae36,aqua=0x61ffed
 const up=new T.Vector3(0,1,0),q=new T.Quaternion(),rgb=new T.Color()
 const vec=v=>new T.Vector3(...v)
 function part(parent,x=0,y=0,z=0,material=shell){
  const o=new T.Mesh(new T.BufferGeometry(),material)
  o.position.set(x,y,z);parent.add(o);o.castShadow=material===shell
  o.userData={v:[],n:[],c:[]};parts.push(o);return o
 }
 function paint(o,g,tint){
  const a=g.index?g.toNonIndexed():g,{position:p,normal:n}=a.attributes
  const data=o.userData
  rgb.setHex(tint)
  for(let i=0;i<p.count;i++){
   const k=.935+.052*sin(5.62*Math.floor(i/3))+.09*n.getY(i)
   data.v.push(p.getX(i),p.getY(i),p.getZ(i))
   data.n.push(n.getX(i),n.getY(i),n.getZ(i))
   data.c.push(rgb.r*k,rgb.g*k,rgb.b*k)
  }
  if(a!==g)a.dispose()
  g.dispose()
 }
 function plate(o,tint,x,y,z,w,h,d,angle=0,detail=1){
  paint(o,new T.IcosahedronGeometry(1,detail).scale(w,h,d).rotateZ(angle).translate(x,y,z),tint)
 }
 function horn(o,tint,a,b,r,R=0){
  const p=vec(a),t=vec(b),delta=t.clone().sub(p)
  const mid=p.lerp(t,.5)
  q.setFromUnitVectors(up,delta.clone().normalize())
  paint(o,new T.CylinderGeometry(R,r,delta.length(),8).applyQuaternion(q).translate(mid.x,mid.y,mid.z),tint)
 }
 function branch(o,color,points){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i]
   horn(o,color,a,b,a[3],b[3])
   if(b[3]>.04)plate(o,color,b[0],b[1],b[2],b[3],b[3],b[3],0,0)
  }
 }
 root.name='Korallenkrone'
 const body=part(root,0,1.53,0),lit=part(body,0,0,0,glow)
 plate(body,ink,0,-.55,0,4.35,1.7,3.55,0,2)
 plate(body,gold,0,.03,.1,4.58,1.14,3.64,0,2)
 plate(body,blue,0,.41,.13,4.52,1.8,3.56,0,3)
 plate(body,edge,0,.81,.11,3.68,1.49,3.13,0,2)
 plate(body,blue,0,1.12,.07,3.35,1.27,2.81,0,2)
 // Inlaid crown and a luminous pearl in the central mouth.
 plate(body,gold,0,-.05,-3.4,1.02,1.04,.45,0,1)
 plate(body,ink,0,-.06,-3.58,.85,.85,.46,0,1)
 const core=part(body,0,-.07,-3.92,glow)
 plate(core,aqua,0,0,0,.59,.63,.36)
 plate(core,ivory,-.1,.14,-.27,.23,.27,.15)
 for(let i=-2;i<=2;i++){
  const x=i*.99,z=.19+i*i*.14,y=2.19-i*i*.12,h=2.17-.26*Math.abs(i),s=i<0?-1:1
  plate(body,gold,x,y,z,.58,.41,.61)
  const base=[x,y,z,.43],fork=[x+.21*i,y+h*.54,z-.12,.27]
  branch(body,red,[base,fork,[x+.41*i,y+h*.76,z-.24,.2]])
  branch(body,orange,[[x+.41*i,y+h*.76,z-.24,.21],[x+.43*i,y+h,z-.13,.12]])
  branch(body,red,[fork,[fork[0]+s*.49,fork[1]+.17,z+.03,.17],[fork[0]+s*.58,fork[1]+.57,z,.1]])
  plate(lit,ivory,x+.43*i,y+h,z-.13,.14,.18,.14)
 }
 for(const s of [-1,1]){
  for(let j=0;j<5;j++){
   const a=.43+j*.55,x=s*3.93*sin(a),z=-3.05*cos(a)
   plate(body,grape,x,.52,z,.71,.62,.65)
   horn(body,j%2?orange:red,[x,.74,z],[x*1.35,1.52+.22*j,z*1.32],.47)
   plate(body,gold,x*.83,1.24,z*.83,.24,.21,.23,0,0)
  }
  const eye=part(body,s*1.55,1.04,-2.62)
  eyes.push(eye)
  plate(eye,ink,0,0,0,1,.86,.75)
  plate(eye,gold,0,.11,-.18,.88,.71,.64,s*.31)
  plate(eye,ink,0,.03,-.39,.81,.52,.57,s*.31)
  const iris=part(eye,0,0,0,glow)
  plate(iris,aqua,0,0,-.69,.67,.29,.34,s*.32)
  plate(iris,ink,-s*.08,0,-1,.082,.23,.033)
  plate(eye,edge,0,.6,-.46,1.21,.23,.68,s*.35)
  horn(body,ivory,[s*.76,-.88,-3.08],[s*.55,-.13,-4.01],.26)
  // Three knee joints on each side step through the wash in sequence.
  for(let j=0;j<3;j++){
   const leg=part(body,s*3,-.48,j*1.58-.18)
   const knee=[s*(3.46-.31*j),1.31-.23*j,.42+j*.66,.44]
   branch(leg,blue,[[0,0,0,.65],[s*1.82,.33,.31,.49],knee])
   plate(leg,gold,knee[0],knee[1],knee[2],.54,.56,.58)
   horn(leg,orange,knee,[knee[0]+s*.42,knee[1]+.92,knee[2]+.12],.33)
   branch(leg,grape,[knee,[s*(4.42-.3*j),-.29,knee[2]+.39,.33],[s*(4.76-.38*j),-2.65,knee[2]+.57,0]])
   limbs.push({s,j,leg})
  }
  const arm=part(body,s*3.58,-.34,-1.47)
  branch(arm,grape,[[0,0,0,.78],[s*2.39,.08,.23,.79],[s*2.88,.8,-1.68,.78]])
  horn(arm,gold,[s*2.67,.51,-1],[s*2.78,.65,-1.36],.94,.97)
  const hand=part(arm,s*2.99,1,-2.34)
  plate(hand,grape,0,0,0,1.91,1.51,1.66,s*.25,2)
  plate(hand,red,s*.08,.22,-.18,1.88,1.34,1.55,s*.25,2)
  plate(hand,orange,s*.49,.67,-.39,1.42,.84,.99,s*.23,1)
  for(let j=0;j<3;j++)horn(hand,ivory,[s*(.12+j*.55),1.21,0],[s*(.33+j*.68),2.04-j*.22,.19],.25)
  for(const d of [-1,1]){
   const claw=part(hand,-s*.81,d*.39,-.68)
   const elbow=[-s*1.46,d*.52,-.72,.44]
   branch(claw,d===1?red:grape,[[0,0,0,.84],elbow])
   horn(claw,ivory,elbow,[-s*2.43,d*.09,-1.16],.45)
   horn(claw,ivory,[-s*.95,d*.29,-.48],[-s*1.11,-d*.36,-.57],.24)
   limbs.push({s,d,claw})
  }
  limbs.push({s,arm,hand})
 }
 for(const piece of parts){
  const {v,n,c}=piece.userData,g=piece.geometry
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  piece.userData={}
 }
 root.userData.animate=(t,wind=0,hit=0)=>{
  body.position.y=1.53+.19*sin(t*1.94)+wind*.56-hit*.31
  body.rotation.set(.053*sin(t*1.62)+hit*.24-wind*.16,.083*sin(t*1.12),.046*sin(t*1.67)+hit*.08*sin(t*42))
  shell.emissive.setRGB(hit*.69+.13*wind,.07*hit,.105*hit)
  glow.color.setRGB(1+wind*3,1-.48*wind,1-.73*wind)
  core.scale.setScalar(.87+.09*sin(t*5)+wind*.47)
  for(const eye of eyes)eye.scale.y=1+.1*wind-.24*hit
  for(const {s,j,d,leg,claw,arm,hand} of limbs){
   if(leg){
    leg.rotation.z=s*.158*sin(t*3.3+j*2.094+s)
    leg.rotation.y=.12*cos(t*3.3+j*2.094+s)
   }else if(claw)claw.rotation.z=-s*d*(.1+.095*sin(t*3.1+s)+wind*.47)
   else{
    arm.rotation.z=s*(.098*sin(t*2.05+s)+.29*wind-.17*hit)
    arm.rotation.y=s*(.08*sin(t*1.46+s)-.178*wind)
    hand.rotation.x=.15*sin(t*2.28+s)+.27*wind
   }
  }
 }
 root.userData.dispose=()=>{for(const piece of parts)piece.geometry.dispose();shell.dispose();glow.dispose()}
 return root
}
