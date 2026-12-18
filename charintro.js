import * as T from "three"
import {island,chest} from './islands.js'
import {isles} from './world.js'
import {pirate} from './characters.js'
import {ship,wreck} from './ships.js'
import {createSea} from './sea.js'
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.appendChild(r.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,16/9,.06,2000)
r.setSize(1280,720)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
const sea=createSea(scene,r,camera)
const terrain=isles.slice(0,4).map((a,i)=>{
 let terr=island(a)
 terr.group.position.set(a.x,0,a.z)
 scene.add(terr.group)
 if(i===0){
 let c=chest();c.position.set(1,terr.height(1,-26),-26);terr.group.add(c);
 let s=ship();s.position.set(10,0,-39);s.rotation.y=.27;terr.group.add(s);
 let w=wreck();w.position.set(-11,.06,-27.5);w.rotation.y=-.83;terr.group.add(w);
 let p=window.p=pirate();p.position.set(0,terr.height(0,-21),-21);p.userData.animate(.5,.2,{});terr.group.add(p)
 }
 return terr;
})

import {smooth} from "./world.js"
window.draw=i=>{
 let u=i/10,y=window.p.position.y,k=smooth(4.4,10,u)
 window.p.userData.animate(u,.016,{lie:1-smooth(5.4,9.5,u)})
 camera.position.set(1.7+k*1.5,y+1.23+k*1.45,-23.3+k*3)
 const aim=new T.Vector3(0,y+.34+k*1.01,-20.4-k*.6)
 camera.lookAt(aim)
 sea(3,.016,{weather:0,clock:8.45},aim,1,()=>{});r.render(scene,camera)
}