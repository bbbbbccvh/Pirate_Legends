import {clamp,lerp,dist} from './world.js'
const {abs,sin,cos,hypot,min,max}=Math
// All coordinates are in the unscaled ship frame, +Z aft. Last station
// includes the submerged rudder. Padding uses world metres.
const frames=[[-7.27,.09,.76],[-6.58,.65,.49],[-5.81,1.27,.24],[-4.7,1.72,.09],[-3.4,1.99,0],[-1.85,2.14,0],[0,2.2,0],[1.8,2.17,0],[3.3,2.12,.08],[4.3,2.07,.42],[5.3,1.97,.46],[6.1,1.79,.52],[6.84,.46,.52]]
const stations=frames.map(([z,x])=>[x,z]).concat(frames.map(([z,x])=>[-x,z]).reverse())
const edges=stations.map(([x,z],i)=>{
 const [u,v]=stations[(i+1)%stations.length],d=hypot(u-x,v-z)
 return {x,z,nx:(v-z)/d,nz:(x-u)/d}
})
export function boatPoint(b,x,z){
 return {x:b.x+x*cos(b.a)-z*sin(b.a),z:b.z+x*sin(b.a)+z*cos(b.a)}
}
export function localPoint(b,p){
 const dx=p.x-b.x,dz=p.z-b.z
 return {x:dx*cos(b.a)+dz*sin(b.a),z:-dx*sin(b.a)+dz*cos(b.a)}
}
export function scaleOf(b){return b.scale||b.model?.scale.x||1}
export function hullClearance(p,b,resolve=0){
 const s=scaleOf(b),q=localPoint(b,p)
 let side,d=-1e4
 for(let e of edges){
  let depth=(q.x-e.x*s)*e.nx+(q.z-e.z*s)*e.nz
  if(depth>d){side=e;d=depth}
 }
 if(resolve&&d<resolve){
  let off=resolve-d+.001
  p.x+=(side.nx*cos(b.a)-side.nz*sin(b.a))*off
  p.z+=(side.nx*sin(b.a)+side.nz*cos(b.a))*off
 }
 return d
}
// Clip camera's boom against the same expanded hull, including its top.
export function boomLimit(from,to,b,margin=.31){
 let s=scaleOf(b),lo=0,hi=1,p=localPoint(b,from),q=localPoint(b,to)
 for(let e of edges){
  let a=(p.x-e.x*s)*e.nx+(p.z-e.z*s)*e.nz-margin
  let c=(q.x-e.x*s)*e.nx+(q.z-e.z*s)*e.nz-margin
  if(a>0&&c>0)return 1
  if(a>0)lo=max(lo,a/(a-c))
  if(c>0)hi=min(hi,a/(a-c))
  if(hi<lo)return 1
 }
 let h=3.28*s+margin
 if(from.y>h&&to.y>h)return 1
 if(from.y>h)lo=max(lo,(from.y-h)/(from.y-to.y))
 if(to.y>h)hi=min(hi,(from.y-h)/(from.y-to.y))
 return hi>=lo?lo:1
}
// Separating-axis solver. Participating boats can be anchored, e.g. while
// boarding. Padding protects the rail and leaves a passage for swimmers.
export function separate(a,b,share=.5){
 if(dist(a,b)>21)return false
 let depth=1e5,nx=0,nz=0
 for(let i=0;i<2;i++){
  const u=i?b:a,v=i?a:b,p=localPoint(u,v)
  let su=scaleOf(u),sv=scaleOf(v),k=cos(v.a-u.a),l=sin(v.a-u.a)
  for(let e of edges){
   let dx=k*e.nx+l*e.nz,dz=-l*e.nx+k*e.nz,far=1e5
   for(let [x,z] of stations)far=min(far,dx*x+dz*z)
   let overlap=1.48-((p.x-su*e.x)*e.nx+(p.z-su*e.z)*e.nz+far*sv)
   if(overlap<=0)return false
   if(overlap<depth){
    depth=overlap
    nx=(i?-1:1)*(e.nx*cos(u.a)-e.nz*sin(u.a))
    nz=(i?-1:1)*(e.nx*sin(u.a)+e.nz*cos(u.a))
   }
  }
 }
 a.x-=nx*depth*share;a.z-=nz*depth*share
 b.x+=nx*depth*(1-share);b.z+=nz*depth*(1-share)
 return true
}
function hullShape(z,k){
 for(let i=1;i<frames.length;i++){
  let a=frames[i-1],b=frames[i]
  if(z<=b[0])return lerp(a[k],b[k],clamp((z-a[0])/(b[0]-a[0])))
 }
 return frames.at(-1)[k]
}
export function deckHeight(p,s){return (1.65+hullShape(p.z/s,2))*s}
export function repel(p,x,z,r){
 let dx=p.x-x,dz=p.z-z,d=hypot(dx,dz)
 if(d>=r)return false
 if(d<1e-6){dx=1;dz=0;d=1}
 p.x=x+dx*r/d;p.z=z+dz*r/d;return true
}
export function deckClamp(p,s,crew=[]){
 let mast=s>1?.63:-.75
 for(let j=0;j<3;j++){
  p.z=clamp(p.z,-5.02*s,5.23*s)
  let width=(hullShape(p.z/s,1)-.53)*s
  p.x=clamp(p.x,-width,width)
  repel(p,0,mast*s,.3*s+.30)
  if(s>1)repel(p,0,-3.42*s,.52)
  repel(p,0,3.96*s,.52*s+.19)
  for(let side of [-1,1]) {
   let x=side*1.41*s,z=clamp(p.z,-1.96*s,-.8*s)
   if(abs(p.z-z)<.6&&abs(p.x-x)<.59&&abs(p.x)>abs(x)&&p.z===z)p.x=x
   if(abs(p.z-z)<.58&&abs(p.x-x)<.57&&p.z===z)p.x=x-side*.61
   else repel(p,x,z,.59)
  }
  for(let g of crew)repel(p,g.position.x,g.position.z,.68)
 }
 const w=(hullShape(p.z/s,1)-.49)*s
 p.x=clamp(p.x,-w,w)
}

