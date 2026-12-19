import {Euler, Matrix4, Quaternion, Vector3} from 'three'

const {PI, sin, cos, sqrt, min, max, acos, floor}=Math, TAU=2*PI
const mix=(a,b,t)=>a+(b-a)*t
function ease(x){
  x=min(1,max(0,x))
  return x*x*(3-2*x)
}

// One front crawl stroke, in the unrolled swimmer frame. The first three
// coordinates trace the palm through entry, catch, push and recovery.
// The remaining three steer the elbow, leading the hand out of the water.
const stroke=[
  [.371,.880,-.954, .91,.68,.01],
  [.339,.796,-1.01, .94,.53,.03],
  [.376,.584,-.926, .97,.45,-.08],
  [.325,.454,-.668, .95,.31,-.23],
  [.274,.462,-.353, .98,.25,-.31],
  [.317,.576,-.080, .94,.48,-.08],
  [.365,.747, .105, .78,.78,.28],
  [.462,.926, .064, .41,.98,.46],
  [.574,1.04,-.138, .14,.98,.67],
  [.677,1.14,-.378, .14,.95,.75],
  [.631,1.17,-.654, .39,.91,.60],
  [.482,1.05,-.854, .58,.84,.29]
]
// Periodic Catmull-Rom interpolation preserves hand velocity at the wrap.
function sample(u,j){
  const n=stroke.length, i=floor(u), v=u-i
  const a=stroke[(i+n-1)%n][j], b=stroke[i%n][j], c=stroke[(i+1)%n][j], d=stroke[(i+2)%n][j]
  return b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)))
}

export function swimPose(){
  const E=new Euler(), Q=new Quaternion(), back=new Quaternion()
  const base=new Vector3(), wrist=new Vector3(), pole=new Vector3(), upper=new Vector3(), lower=new Vector3()
  const x=new Vector3(), y=new Vector3(), z=new Vector3(), frame=new Matrix4()
  const pose=(bone,rx,ry,rz,w)=>bone.quaternion.slerp(Q.setFromEuler(E.set(rx,ry,rz,'XYZ')),w)
  let phase=0, wet=0, effort=0, surge=0, bank=0, inhale=0, bob=0, kick=0
  return {
    get phase(){return phase%TAU},
    update(dt,weight,motion,run,lean,t){
      wet=weight<.001?0:ease(weight)
      if(!wet){effort=0;return}
      const desired=ease((motion-.08)/.59)*ease((wet-.15)/.55)
      effort=mix(effort,desired,1-Math.exp(-dt*9.5))
      surge=effort*run
      bank=lean*effort
      phase=(phase+dt*TAU*(.41+.36*effort+.16*motion+.20*surge))%(3*TAU)
      // Bilateral breathing every third arm pull, on the recovering side.
      const breath=cos((phase-.647*TAU)/3)
      inhale=effort*(ease((breath-.903)/.097)-ease((-breath-.903)/.097))
      bob=mix(.029*sin(t*2.7)+.012*sin(2*phase),.016*sin(2*phase-.6),effort)
      kick=3*phase+.54
    },
    body(root,spine,head){
      if(!wet)return
      const lift=Math.abs(inhale)
      const twist=effort*(.39*cos(phase-.92)+.085*bank)-.086*inhale
      const pitch=-.324-.89*effort-.064*surge+.068*lift+.022*sin(2*phase)
      const arch=effort*(.145-.031*surge)+.022
      // Keep shoulders at the surface while the hips rise into a glide.
      // Solve limbs in the full swim pose, then blend joints individually.
      // Using a half-upright spine for IK would yank the arms on shore.
      base.set(-.021*twist+.042*bank,.909-.45*cos(pitch)+bob+.024*lift,.022*effort)
      root.position.lerp(base,wet)
      back.setFromEuler(E.set(pitch-arch,.4*twist,-.052*bank,'XYZ'))
      Q.setFromEuler(E.set(arch,.6*twist+.05*(1-effort)*sin(phase),.054*effort*sin(phase-.43),'XYZ'))
      root.quaternion.slerp(back,wet)
      spine.quaternion.slerp(Q,wet)
      back.multiply(Q).invert()
      // Stabilize the gaze independently of shoulder roll.
      E.set(-.062-.28*effort+.224*lift,-.695*inhale-.253*bank+.073*(1-effort)*sin(phase),-.21*twist,'YXZ')
      head.quaternion.slerp(Q.setFromEuler(E).premultiply(back),wet)
    },
    leg({s,thigh,shin,foot}){
      if(!wet)return
      const beat=s*sin(kick), flex=max(0,s*cos(kick+.34))
      const scull=s*sin(phase), fan=s*cos(phase)
      pose(thigh,mix(.45+.31*scull,.072+(.203+.049*surge)*beat,effort),
        s*mix(.24-.145*fan,.027,effort),s*mix(.333+.175*fan,.061+.019*beat,effort),wet)
      pose(shin,mix(-.92-.43*fan,-.084-(.35+.073*surge)*flex,effort),0,0,wet)
      pose(foot,mix(-.175+.31*scull,-.59+.097*beat,effort),-.12*s,.13*s*fan*(1-effort),wet)
    },
    arm({s,arm,elbow}){
      if(!wet)return
      const a=phase+(s<0?PI:0), u=a*stroke.length/TAU
      const scull=sin(2*phase+s*.29)
      wrist.set(s*mix(.525+.117*scull,sample(u,0),effort),
        mix(.757+.062*cos(2*phase),sample(u,1),effort),
        mix(-.413+.143*scull,sample(u,2),effort))
      pole.set(s*mix(.66,sample(u,3),effort),mix(-.46,sample(u,4),effort),mix(.88,sample(u,5),effort))
      // Transform the hand target into chest space before solving the
      // two links. Orient the sleeve around the bend plane as well, so
      // the pauldrons do not flip when a hand passes above the head.
      wrist.sub(base).applyQuaternion(back).sub(arm.position)
      pole.applyQuaternion(back)
      const d=max(.043,min(.605,wrist.length()))
      wrist.normalize()
      pole.addScaledVector(wrist,-pole.dot(wrist)).normalize()
      const joint=(d*d+.294**2-.315**2)/(2*d)
      upper.copy(wrist).multiplyScalar(joint).addScaledVector(pole,sqrt(max(0,.294**2-joint**2)))
      lower.copy(wrist).multiplyScalar(d).sub(upper).normalize()
      upper.normalize()
      x.crossVectors(upper,lower).normalize()
      y.copy(upper).negate()
      z.crossVectors(x,y)
      arm.quaternion.slerp(Q.setFromRotationMatrix(frame.makeBasis(x,y,z)),wet)
      pose(elbow,acos(min(1,max(-1,upper.dot(lower)))),0,0,wet)
    }
  }
}
