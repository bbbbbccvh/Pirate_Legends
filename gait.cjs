const {chromium}=require('playwright-core')
const {pathToFileURL}=require('url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1080,height:690}})
  p.on('pageerror',err=>{console.error(err);process.exitCode=1})
  p.on('console',m=>{if(m.type()==='log')console.log(m.text())})
  await p.goto(pathToFileURL('game.local.html').href)
  await p.click('[data-a=new]')
  await p.waitForSelector('#film:visible',{timeout:30000})
  await p.waitForSelector('#load',{state:'hidden'})
  await p.keyboard.press('Space')
  const result=await p.evaluate(()=>{
   const g=testgame,h=g.actors.hero,s=g.state,K=g.keys,tick=n=>g.step(n),assert=(v,m)=>{if(!v)throw Error(m)}
   const jump=hold=>{
    const base=g.data.grounded
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
    let max=0
    for(let i=0;i<78;i++){
     if(i===hold)K.delete('Space')
     tick(1);max=Math.max(max,g.data.grounded-base)
    }
    assert(!g.data.air,'land')
    return max
   }
   tick(12)
   const tap=jump(1),high=jump(49)
   console.log('jump',tap,high)
   assert(high>tap+.29&&tap>.7,'jump heights')
   const combos=new Set()
   K.add('KeyF');for(let i=0;i<184;i++){tick(1);combos.add(g.data.combo)}K.clear();tick(38)
   assert(combos.size===6,'cuts')
   g.tele(0,-18,Math.PI);tick(12);K.add('KeyW');tick(22)
   const pace=g.data.metres
   K.add('ShiftLeft');tick(22);const run=g.data.metres
   console.log('walk and sprint',pace,run)
   assert(pace>4&&run>7,'movement')
   K.clear();tick(22);let z=s.z;tick(18);assert(Math.abs(s.z-z)<.001,'drift')
   let sample=0,error=0
   for(let z=-20;z<-9;z+=.5){
    g.tele(0,z,.86);tick(18)
    for(const side of [-1,1]){
     const foot=h.getObjectByName('Boot '+side)
     const world=foot.localToWorld(foot.position.clone().set(0,-.146,-.06))
     const diff=world.y-g.ground(world)
     error=Math.max(error,Math.abs(diff));sample++
    }
   }
   console.log('feet',sample,'max height error',error)
   assert(error<.05,'feet height')
   g.tele(121,-62);tick(40);K.add('KeyW');tick(59)
   const swim=g.data.metres
   K.add('ShiftLeft');tick(56)
   console.log('swim',swim,g.data.metres)
   assert(g.data.swimming&&g.data.metres>swim+.9,'fast crawl')
   K.clear()
   return g.actors.hero.userData.motion.phase
  })
  console.log('OK',result)
 }finally{await b.close()}
})()
