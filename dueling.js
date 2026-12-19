import {clamp,smooth,lerp} from './world.js'

// Wrist x/y/z, blade pitch/yaw/bank, shoulders and forward lean.
// A wind-up, contact pose and follow-through for each cut.
export const cuts=[
 {duration:.44,beat:.44,reach:2.08,power:1,poses:[
  [.73,1.51,-.09,.61,-1.62,-.51,-.51,.02],
  [.24,1.31,-.68,.04,-.09,-.25,.25,.16],
  [-.29,.99,-.35,-.54,1.48,-.35,.86,.12]]},
 {duration:.425,beat:.43,reach:2.04,power:1.04,poses:[
  [-.24,1.31,-.26,.31,1.64,.72,.84,.09],
  [.16,1.13,-.7,.1,.03,.35,.17,.13],
  [.82,1.42,-.19,.38,-1.58,.44,-.64,.04]]},
 {duration:.62,beat:.52,reach:2.21,power:1.4,poses:[
  [.34,1.93,.11,2.14,-.38,-.1,-.41,-.16],
  [.17,1.35,-.79,.02,.02,-.02,.37,.31],
  [.05,.69,-.55,-.84,.19,-.12,.52,.45]]},
 {duration:.405,beat:.4,reach:2.35,power:1.09,poses:[
  [.46,1.12,.09,.08,-.28,1.01,-.43,.04],
  [.09,1.24,-.91,.03,.09,1.26,.61,.29],
  [.22,1.14,-.53,.1,.26,.88,.34,.12]]},
 {duration:.495,beat:.448,reach:2.13,power:1.06,poses:[
  [.52,.75,-.08,-.94,-1.09,.45,-.58,.18],
  [.24,1.08,-.71,.12,-.05,-.42,.25,.14],
  [-.12,1.79,-.26,1.06,1.34,-.81,.69,-.1]]},
 {duration:.58,beat:.49,reach:2.24,power:1.41,poses:[
  [-.18,1.73,-.22,.95,1.79,.46,1.01,-.06],
  [.13,1.21,-.78,-.11,.07,.07,.22,.21],
  [.73,.91,-.07,-.63,-1.74,-.54,-.74,.34]]}
]
export function poseAt(output,index,progress,enemy){
 const {poses,beat}=cuts[index]
 // A longer tell on an enemy swing leaves time to parry.
 const hit=enemy?.72:beat
 const start=hit-(enemy?.2:.215),end=hit+(enemy?.155:.238)
 const a=clamp((progress-start)/(hit-start)),b=clamp((progress-hit)/(end-hit))
 for(let i=0;i<output.length;i++){
  const [wind,impact,recover]=poses
  // Hermite curve with a common tangent at impact for an unbroken arc.
  const v=(recover[i]-wind[i])*.66
  output[i]=progress<hit?
   lerp(wind[i],impact[i],a*a*(3-2*a))+a*a*(a-1)*v:
   lerp(impact[i],recover[i],b*b*(3-2*b))+b*(1-b)*(1-b)*v
 }
 return smooth(0,start,progress)*(1-smooth(end-.015,1,progress))
}
