const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768}})
 const errors=[]
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{errors.push(e.message);if(errors.length<4)console.error(e.message)})
 try{
  await p.goto(pathToFileURL('game.local.html').href)
  await p.click('[data-a=new]')
  await p.waitForFunction(()=>testgame.mode==='intro'&&document.getElementById('load').hidden)
  await p.keyboard.press('Space');await p.keyboard.press('m')
  await p.waitForSelector('#chart')
  await p.click('#landMap')
  assert(await p.evaluate(()=>testgame.state.mark?.coast&&testgame.state.mark.x>1600))
  await p.waitForTimeout(300)
  if(process.env.QA_IMAGES)await p.screenshot({path:'isle-world.jpg'})
  await p.keyboard.press('Escape')
  const result=await p.evaluate(()=>{
   const g=testgame,s=g.state,b=s.boat
   g.tele(b.x+5,b.z);g.step(4);g.interaction().run()
   g.tele(1440,0,Math.PI/2)
   g.keys.add('KeyW');g.step(1320);g.keys.clear()
   const action=g.interaction()
   if(!action?.label.includes('Kronhafen'))throw Error('Landfall failed '+s.x+' '+action?.label)
   const savedX=b.x
   action.run();g.step(3)
   return [s.x,b.x,savedX,g.ground(s),s.aboard,s.visit]
  })
  console.log('Landfall from the west',result)
  assert(result[0]>1700&&result[0]<1770&&!result[4]&&result[1]<1700&&result[3]>0)
  assert(result[5].includes(32))
  if(process.env.QA_IMAGES)await p.screenshot({path:'isle-coast.jpg'})
  await p.keyboard.press('m');await p.click('#landDetails');await p.waitForSelector('.khRows')
  assert.deepEqual(errors,[]);console.log('PASS same sea, same island, no ferry')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
