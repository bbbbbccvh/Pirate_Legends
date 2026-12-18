const pw=require('playwright-core')
;(async()=>{
let browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const code=require('esbuild').buildSync({stdin:{contents:`
import * as T from "three"
import {pirate} from "./characters.js"
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.appendChild(r.domElement)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,1.3,-1.3,.01,100)
r.setSize(1380,598)
scene.background=new T.Color(0x9bd5ed)
let hemi=new T.HemisphereLight(0xfffaff,0xffbc8d,2.05),light=new T.DirectionalLight(0xfff1d2,2.4)
light.position.set(-5,8,2)
scene.add(hemi,light)
let roster=[]
window.draw=(list,elev)=>{
  for(let m of roster)scene.remove(m)
  roster=[]
  list.forEach(([variant,yaw,x,opts={},hat])=>{
    let m=pirate({variant,hat})
    if(opts.lie)m.position.y=.35
    m.position.x=x
    m.rotation.y=yaw
    m.userData.animate(.55,.1,opts)
    scene.add(m)
    roster.push(m)
  })
  camera.position.set(0,1.07+elev,7);camera.lookAt(0,1.07,0);r.render(scene,camera)
}`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false}).outputFiles[0].text
const page=await browser.newPage({viewport:{width:1380,height:598}})
page.on('pageerror',console.log); page.on('console',m=>console.log(m.text()))
await page.setContent('<body style="margin:0"></body>')
await page.addScriptTag({content:code})
let j=0
for(let [poses,elev] of [
  [[[0,Math.PI,-2],[0,-1.32,-.4],[0,0,1.69]],1.3],
  [[[1,3.8,-2.14],[2,2.77,-.7],[3,3.14,.66],[5,3.91,2.12]],1],
  [[[0,Math.PI,-2,{attack:.47}],[0,-1.24,0,{sprint:true,speed:1}],[0,0,2,{swim:true,speed:1}]],1.8],
  [[[0,1.7,-1.67,{lie:1}],[0,-1.57,.82,{lie:1}]],3.14],
]){
await page.evaluate(([poses,elev])=>window.draw(poses,elev),[poses,elev])
await page.screenshot({path:'char'+(++j)+'.png'})
}
}finally{await browser.close()}})()
