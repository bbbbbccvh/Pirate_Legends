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
    m.userData.animate(opts.t||.55,opts.t||.1,opts)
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

for(let [poses,elev] of [1,.63,.3].map(q=>[0,.25,.5,.75,1,1.25,1.5,1.75].map((k,i)=>[0,-1.57,(i%4-1.5)*1.5,{speed:q,sprint:q>.7,t:k*Math.PI/(3.87+q*8.97)/Math.min(1,.2+1.46*q)||.001}])).flatMap(L=>[[L.slice(0,4),.15],[L.slice(4),.15]])){
await page.evaluate(([poses,elev])=>window.draw(poses,elev),[poses,elev])
await page.screenshot({path:'char'+(100+(++j))+'.png'})
}
}finally{await browser.close()}})()
