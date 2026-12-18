const pw=require('playwright-core')
;(async()=>{
let browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const code=require('esbuild').buildSync({entryPoints:['charintro.js'],bundle:true,format:'iife',write:false}).outputFiles[0].text
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',console.log); page.on('console',m=>console.log(m.text()))
await page.setContent('<body style="margin:0"></body>')
await page.addScriptTag({content:code})
for(let j of process.argv.slice(2).map(Number)){
await page.evaluate(i=>window.draw(i),j)
await page.screenshot({path:'char'+j+'.png'})
}
}finally{await browser.close()}})()
