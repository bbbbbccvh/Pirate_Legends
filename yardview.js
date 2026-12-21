import * as T from 'three'
import {yardShip} from './yardmodel.js'
import {yardRoom} from './yardroom.js'
import {paints,sails,available,tasks} from './yardbook.js'

export function yardView(root,open){
 const canvas=root.querySelector('#ywScene'),stage=root.querySelector('#ywStage'),pins=root.querySelector('#ywPins')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.15,320)
 const room=yardRoom(scene),target=new T.Vector3(),spot=new T.Vector3()
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 let model,ship,key,points=[],yaw=-.33,tilt=.20,zoom=1,angle=yaw,elevation=tilt,mag=1
 let drag,raf,time=0,last=0,inspect=false,width=0,height=0,area=0,bottom=0,pixel=1.5
 function resize(){
  width=root.clientWidth;height=root.clientHeight;area=stage.clientWidth;bottom=stage.clientHeight
  const factor=Math.min(devicePixelRatio,pixel,2160/width)
  renderer.setPixelRatio(factor);renderer.setSize(width,height,false)
  camera.setViewOffset(width,height,(width-area)/2,(height-bottom)/2,width,height)
  camera.updateProjectionMatrix()
 }
 const observer=new ResizeObserver(resize);observer.observe(stage);resize()
 function frame(ms){
  raf=requestAnimationFrame(frame)
  const dt=last?Math.min(.06,(ms-last)/1000):.02
  time+=dt;last=ms
  if(!ship||!width||!height)return
  const k=1-Math.exp(-dt*12)
  angle+=(yaw-angle)*k;elevation+=(tilt-elevation)*k;mag+=(zoom-mag)*k
  let size=ship.size,span=[10.9,14.4,18.3][size],rise=[7.9,10.6,13.2][size]
  const distance=Math.max(span*height/area,rise*height/bottom)/(.64984*mag)
  const cy=[2.92,3.98,4.87][size]
  const pt=inspect&&model.spots.find(v=>v.id===inspect)
  target.lerp(spot.set(pt?pt.x*.78:0,pt?pt.y*.80+cy*.2:cy,pt?pt.z*.7:0),k)
  camera.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)).multiplyScalar(distance).add(target)
  camera.lookAt(target)
  room.update(time);model.update(time)
  renderer.render(scene,camera)
  const taken=[]
  for(const {point,button} of points){
   spot.set(point.x,point.y,point.z).project(camera)
   const x=(spot.x+1)*width*.5
   let y=(1-spot.y)*height*.5
   button.hidden=x<20||y<87||x>area-15||y>bottom-69||spot.z>1
   if(button.hidden)continue
   for(let j=0;j<4&&taken.some(([a,b])=>Math.hypot(x-a,y-b)<39);j++)y-=39
   taken.push([x,y])
   button.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)'
  }
 }
 function show(job,working=false){
  const next=JSON.stringify([job.size,job.paint,job.sail,job.emblem,job.timber,job.build,job.missing])
  if(key!==next){
   if(model){model.group.removeFromParent();model.dispose()}
   model=yardShip({...job,paint:paints[job.paint][1],sail:sails[job.sail][1]})
   scene.add(model.group)
   if(!ship){target.y=[2.92,3.98,4.87][job.size]}
   key=next
  }
  ship=job;inspect=false
  pins.replaceChildren();points=[]
  if(working)for(const id of ship.missing){
   if(!available(ship,id))continue
   const point=model.spots.find(p=>p.id===id)
   if(!point)continue
   const button=document.createElement('button')
   button.className='ywSpot';button.title=tasks[id][1];button.dataset.spot=id
   button.setAttribute('aria-label',tasks[id][1])
   button.innerHTML='<i>'+ (points.length+1)+'</i><span>'+tasks[id][0]+'</span>'
   button.onclick=()=>open(id)
   pins.append(button);points.push({button,point})
  }
 }
 function reset(){zoom=1;tilt=.20;yaw=-.33;inspect=false}
 function focus(id){inspect=id;zoom=id?1.48:1;tilt=id?.18:.2}
 stage.onpointerdown=e=>{
  if(e.target.closest('button'))return
  stage.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,yaw,tilt}
 }
 stage.onpointermove=e=>{
  if(!drag)return
  yaw=clamp(drag.yaw+(drag.x-e.clientX)*.006,-.86,.86)
  tilt=clamp(drag.tilt+(e.clientY-drag.y)*.005,.03,.69)
 }
 stage.onpointerup=stage.onlostpointercapture=()=>drag=null
 stage.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0011),.85,1.9)}
 raf=requestAnimationFrame(frame)
 return {show,reset,focus,turn:d=>{yaw=clamp(yaw+d,-.86,.86)},dispose(){
  cancelAnimationFrame(raf);observer.disconnect()
  if(model){model.group.removeFromParent();model.dispose()}
  room.dispose();renderer.dispose();renderer.forceContextLoss()
 }}
}
