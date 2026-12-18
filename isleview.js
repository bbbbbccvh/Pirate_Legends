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
const terrain=isles.map((a,i)=>{
 let terr=island(a)
 terr.group.position.set(a.x,0,a.z)
 scene.add(terr.group)
 if(i===0){
 let c=chest();c.position.set(1,terr.height(1,-26),-26);terr.group.add(c);
 let s=ship();s.position.set(10,0,-39);s.rotation.y=.27;terr.group.add(s);
 let w=wreck();w.position.set(-11,.06,-27.5);w.rotation.y=-.83;terr.group.add(w);
 let p=pirate();p.position.set(0,terr.height(0,-21),-21);p.userData.animate(.5,.2,{});terr.group.add(p)
 }
 return terr;
})
window.draw=(i)=>{
 let eye=terrain[0].height(0,-21)
 let [k,x,y,z,u,v,w]=[
 [0,0,4.2,-16,0,2.4,-21],
 [1,0,10,82,0,7,0],
 [1,0,5,21,0,4,0],
 [2,0,5,24,0,6,0],
 [3,0,5,24,0,6,0],
 [0,-15,12,-46,0,1.3,0],
 [0,0,3,-23,1,1.4,-26],
 [2,0,5,4,0,4,-3],
 [3,0,5,3,0,4,-3],
 [0,0,4.2,-16,0,2.4,-21]
 ,[0,-21,13,-7,-6,1.7,-26],
 [0,-17.25,11.25,-9.25,-4.75,1.7,-25],
 [0,-13.5,9.5,-11.5,-3.5,1.7,-24],
 [0,-9.75,7.75,-13.75,-2.25,1.7,-23],
 [0,-6,6,-16,-1,1.7,-22],
 [0,2.2,eye+2.7,-19.2,-4,2.6,-50],
 [0,1.1,eye+3.45,-17.2,-2,2.73,-35],
 [0,0,eye+3.32,-15.2,0,eye+1.53,-21]
 ][i]||[i-18,0,19,isles[i-18].r*1.72,0,5,0]
 let a=isles[k],off=new T.Vector3(a.x,0,a.z),target=new T.Vector3(u,v,w).add(off)
 camera.position.set(x,y,z).add(off);camera.lookAt(target)
 sea(3,.016,{weather:0,clock:i==9?17.1:8.45},target,1,()=>{});r.render(scene,camera)
}
