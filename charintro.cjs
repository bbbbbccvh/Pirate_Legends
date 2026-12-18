const fs=require('fs');let s=fs.readFileSync('isleview.js','utf8').replace('let p=pirate()', 'let p=window.p=pirate()')
s=s.split('window.draw=')[0]+`
import {smooth} from "./world.js"
window.draw=i=>{
 let u=i/10,y=window.p.position.y,k=smooth(4.4,10,u)
 window.p.userData.animate(u,.016,{lie:1-smooth(5.4,9.5,u)})
 camera.position.set(1.7+k*1.5,y+1.23+k*1.45,-23.3+k*3)
 const aim=new T.Vector3(0,y+.34+k*1.01,-20.4-k*.6)
 camera.lookAt(aim)
 sea(3,.016,{weather:0,clock:8.45},aim,1,()=>{});r.render(scene,camera)
}`
fs.writeFileSync('charintro.js',s)
fs.writeFileSync('charget.cjs',fs.readFileSync('isleview.cjs','utf8').replace('isleview','charintro').replace("'il'","'char'"))
