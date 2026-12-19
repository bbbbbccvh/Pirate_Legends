const pw=require('playwright-core'),url=require('url')
;(async()=>{
let browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1280,height:720}})
page.on("pageerror",e=>console.log("error",e))
page.on("console",m=>console.log(m.type(),m.text().slice(0,2000)))
await page.goto(url.pathToFileURL('game.local.html').href)
await page.click('[data-a=new]')
await page.waitForSelector('#film:visible',{timeout:30000})
await page.keyboard.press('Space')
await page.evaluate(()=>{
 let g=testgame,s=g.state,K=g.keys,b=s.boat,min=100,tests=0
 const tick=(n=1)=>g.step(n,1/45)
 b.x=130;b.z=-65;b.a=.78
 for(let tier=0;tier<3;tier++){
  s.tier=tier;b.scale=1+tier*.1
  for(let i=0;i<16;i++){
   let a=b.a+i*Math.PI/8
   g.tele(b.x-11*Math.sin(a),b.z+11*Math.cos(a),a)
   K.add('KeyW');K.add('ShiftLeft')
   for(let j=0;j<175;j++){
    s.angle=Math.atan2(b.x-s.x,s.z-b.z)
    tick()
    let h=g.hullClearance(s,b)
    min=Math.min(min,h)
    if(!(h>=.838))throw Error('swim '+h)
   }
   K.clear();tick(4);tests++
   if(!g.interaction()?.label.includes('Bord'))throw Error('Interaction missing')
  }
 }
 console.log('outside hull',tests,'min clearance',min)
 g.interaction().run();g.independentDeck()
 for(let dir of ['KeyW','KeyS','KeyA','KeyD','KeyW','KeyD']){
  K.add(dir);tick(70);K.clear()
  if(!g.data.stroll||Math.abs(g.actors.stroll.z)>6.35||Math.abs(g.actors.stroll.x)>2.1)throw Error('deck')
 }
 console.log('deck ok')
 g.independentDeck()
 g.tele(130,-65)
 g.interaction().run()
 tick(10);if(!g.data.swimming)throw Error('exit')
 console.log('swimming ok')
 g.tele(0,-21);tick(40)
})
await page.keyboard.press('Space')
await page.waitForTimeout(170)
console.log('air',await page.evaluate(()=>testgame.data.air))
await page.waitForTimeout(880)
console.log('land',await page.evaluate(()=>[testgame.data.air,testgame.data.grounded]))
}finally{await browser.close()}})()
