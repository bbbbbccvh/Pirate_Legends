const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768}})
 const errors=[]
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>{errors.push(e.message);if(errors.length<4)console.error(e.message)})
 p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text().slice(-800))})
 try{
  await p.goto(pathToFileURL('game.local.html').href)
  await p.click('[data-a=new]')
  await p.waitForFunction(()=>testgame.mode==='intro'&&document.getElementById('load').hidden)
  await p.keyboard.press('Space')
  const result=await p.evaluate(()=>{
   const g=testgame,s=g.state,b=s.boat
   g.tele(b.x+5,b.z);g.step(4);g.interaction().run()
   if(!s.aboard)throw Error('Missing boat')
   const run=(x,reefed)=>{
    s.oceanTime=0;g.tele(x,0,0)
    g.keys.add('KeyW');if(reefed)g.keys.add('Space')
    let min=100,max=-100,angle=0,tilt=0,error=0
    for(let i=0;i<70;i++){
     g.step(4)
     const ship=g.actors.vessel
     min=Math.min(min,ship.position.y);max=Math.max(max,ship.position.y)
     tilt=Math.max(tilt,Math.abs(ship.rotation.z),Math.abs(ship.rotation.x))
     angle=Math.max(angle,Math.abs(b.a))
     error=Math.max(error,Math.abs(ship.position.y-g.tide(b.x,b.z)))
    }
    g.keys.clear()
    return {travel:-b.z,side:b.x-x,angle,range:max-min,tilt,error}
   }
   const calm=run(-1100,false),storm=run(1240,false),reefed=run(1240,true)
   const weather=(x,z,t)=>g.weatherAt(x,z,t)
   return {calm,storm,reefed,initial:weather(1240,0,0),later:weather(1240,0,375),spawn:weather(0,0,0),fog:weather(-665,240,0)}
  })
  console.log(result)
  const {calm,storm,reefed,initial,later,spawn,fog}=result
  assert(initial.storm>.95&&later.storm<.1&&spawn.storm===0&&fog.mist>.9)
  assert(storm.travel<calm.travel&&storm.travel>10&&reefed.travel>10)
  assert(storm.angle>.1&&reefed.angle<storm.angle*.6&&Math.abs(reefed.side)<Math.abs(storm.side))
  assert(storm.range>4&&calm.range<.4&&storm.tilt>.1&&storm.error<.65)
  if(process.env.QA_IMAGES){
   for(const [name,x,z,a,clock] of [['gale',1240,0,-.8,10.6],['edge',1220,605,0,17],['fog',-665,240,0,14]]){
    await p.evaluate(([x,z,a,clock])=>{
     const g=testgame;g.state.oceanTime=0;g.state.clock=clock;g.tele(x,z,a);g.step(5);g.render()
    },[x,z,a,clock])
    await p.waitForTimeout(800)
    await p.screenshot({path:'weather-'+name+'.jpg',quality:90})
   }
   await p.keyboard.press('m');await p.waitForSelector('#chart');await p.waitForTimeout(500)
   await p.screenshot({path:'weather-chart.jpg',quality:90})
  }
  assert.deepEqual(errors,[])
  console.log('PASS regional weather, moving fronts, ship heave and reduced leeway under reefed sail')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
