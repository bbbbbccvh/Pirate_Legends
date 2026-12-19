// Only skip travel to the island. Exercise the gate, guards and flag via inputs.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(35000)
  await page.goto(pathToFileURL(require('node:path').resolve(__dirname,'game.local.html')).href)
  await page.click('[data-a=new]')
  await page.waitForSelector('#film:visible')
  await page.waitForSelector('#load',{state:'hidden'})
  await page.keyboard.press('Space')
  await page.waitForSelector('#hud:visible')
  if(process.env.QA_IMAGES){
   await page.evaluate(()=>{const g=testgame,a=g.isles[12];g.tele(a.x,a.z+.37*a.r+12);g.step(4);g.render()})
   await page.screenshot({path:'fortress.jpg'})
  }
  let taken
  for(const id of [9,17,21,24,28,31,12]){
  taken=await page.evaluate(id=>{
   const g=testgame,s=g.state,K=g.keys,a=g.isles[id],z=a.z+.37*a.r
   const fort=()=>s.forts[id]
   const stage=()=>fort()?.stage||0
   const check=(v,msg)=>{
    if(!v)throw Error(msg+' '+JSON.stringify({mode:g.mode,hp:s.hp,x:s.x-a.x,z:s.z-z,stage:stage(),prompt:g.interaction()?.label}))
   }
   const step=(n=1)=>{g.step(n,1/45);check(g.mode==='play','Game exited combat')}
   g.tele(a.x,z+11,0);step(4)
   check(stage()===0,'Fresh fort already cleared')
   const stages=new Set([0])
   K.add('KeyF')
   for(let j=0;j<800&&stage()<3;j++){
    if(s.z>z+.65)K.add('KeyW');else K.delete('KeyW')
    step()
    if(!stages.has(stage())){
     for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code:'KeyB',key:'b',bubbles:true}))
    }
    if(s.hp<65)g.heal()
    stages.add(stage())
   }
   K.clear()
   check(stage()===3&&stages.size===4,'Missing guard stage or auto-capture')
   K.add('KeyW')
   for(let j=0;j<200&&s.z>z+.65;j++)step()
   K.clear();step(35)
   check(Math.hypot(s.x-a.x,s.z-z)<3.2,'Cannot reach courtyard')
   const label=g.interaction()?.label,before=s.gold
   check(!!label,'Missing flag prompt')
   for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code:'KeyE',key:'e',bubbles:true}))
   for(let j=0;j<200&&stage()<4&&g.mode==='play';j++)step()
   check(stage()===4,'E failed to capture fort')
   check(s.gold>before,'Missing capture reward')
   return {name:a.name,label,gold:s.gold}
  },id)
  console.log('PASS gate, three guards, flag and reward',taken)
  }
  await page.reload()
  await page.click('[data-a=resume]')
  await page.waitForSelector('#hud:visible')
  await page.waitForSelector('#load',{state:'hidden'})
  const restored=await page.evaluate(()=>{
   const g=testgame,s=g.state,a=g.isles[12]
   g.step(180,1/45)
   return {stage:s.forts[12].stage,gold:s.gold,guards:g.actors.foes.filter(f=>Math.hypot(f.x-a.x,f.z-a.z)<a.r).length}
  })
  assert.deepEqual(restored,{stage:4,gold:taken.gold,guards:0})
  await page.evaluate(()=>{
   const g=testgame,s=g.state
   g.step(220,1/45)
   const prev=s.gold
   g.interaction().run()
   if(s.gold<=prev||s.forts[12].stock>=1)throw Error('Income missing')
  })
  await page.keyboard.press('m')
  await page.click('#fortMap')
  assert.match(await page.textContent('#fortMap'),/7\/7/)
  console.log('PASS treasury and chart')
  assert.deepEqual(errors,[])
  console.log('PASS ownership, reward and empty garrison after reload')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
