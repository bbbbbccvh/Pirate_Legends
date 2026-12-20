// Isolated profiles. Shorten travel and inject a hit through the regular
// damage handler. Boarding, repairs and replication use live input and MQTT.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=pathToFileURL(require('node:path').resolve(__dirname,'game.local.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const pages=[],errors=[]
 const both=fn=>Promise.all(pages.map(fn))
 async function start(label){
  const ctx=await browser.newContext({viewport:{width:960,height:600}})
  const p=await ctx.newPage()
  pages.push(p)
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>errors.push(label+' '+e.message))
  await p.goto(file)
  await p.click('[data-a=online]')
  await p.waitForSelector('#joinCode:visible')
  return p
 }
 try{
  const host=await start('host'),guest=await start('guest')
  await host.click('[data-a=host]')
  await host.waitForFunction(()=>/^[A-Z2-9]{8}$/.test(document.querySelector('#roomCode')?.textContent.trim()||''))
  await guest.fill('#joinCode',(await host.textContent('#roomCode')).trim())
  await guest.click('[data-a=join]')
  await both(p=>p.waitForFunction(()=>testgame.mode==='play'&&testgame.remote?.active))
  await both(p=>p.evaluate(()=>{
   const g=testgame,b=g.state.boat
   g.tele(b.x+5.4,b.z);g.step(3)
   if(!g.interaction()?.label.includes('An Bord'))throw Error('Missing boat')
   g.interaction().run();g.step(2)
   if(!g.state.aboard)throw Error('Not at helm')
  }))
  await guest.waitForFunction(()=>testgame.remote?.helm)
  await guest.evaluate(()=>{
   const g=testgame,b=g.remote.boat
   g.tele(b.x+12,b.z);g.step(2)
  })
  await guest.keyboard.press('k')
  await guest.waitForFunction(()=>testgame.actors.stroll?.ride)
  await host.waitForFunction(()=>testgame.remote?.ride)
  const wood=()=>both(p=>p.evaluate(()=>testgame.state.wood))
  const [owner,crew]=await wood()
  const hammer=()=>testgame.actors.hero.getObjectByName('Shipwright')?.visible
  for(let round=1;round<=2;round++){
   const hp=await host.evaluate(()=>{
    const g=testgame,b=g.state.boat,full=b.hp
    g.hitShip(20,-1,0)
    if(b.hp>=full||b.open!==1||(b.patched&1))throw Error('Port bow breach not opened')
    return b.hp
   })
   await guest.waitForFunction(hp=>{
    const r=testgame.remote
    return r?.dock?.open===1&&!(r.dock.patched&1)&&r.hull===hp
   },hp)
   await host.waitForFunction(()=>testgame.state.boat.flood>0)
   if(round===2){
    await host.keyboard.press('g')
    await host.waitForFunction(()=>testgame.actors.stroll&&!testgame.actors.stroll.ride)
    await guest.waitForFunction(()=>!testgame.remote?.helm&&testgame.remote?.aboard&&testgame.actors.stroll?.ride)
   }
   await guest.evaluate(()=>{
    const g=testgame
    Object.assign(g.actors.stroll,{x:-1.15,z:-3.85})
    g.step(3)
   })
   if(round===1){
    await guest.keyboard.down('r')
    try{await guest.waitForFunction(hammer,null,{timeout:5000})}
    finally{await guest.keyboard.up('r')}
    await guest.waitForFunction(()=>!testgame.actors.hero.getObjectByName('Shipwright')?.visible)
    assert.deepEqual(await wood(),[owner,crew])
    assert.equal(await host.evaluate(()=>testgame.state.boat.open),1)
    console.log('PASS release cancels hammering without spending wood')
   }
   await guest.keyboard.down('r')
   try{
    await guest.waitForFunction(hammer,null,{timeout:5000})
    await host.waitForFunction(hp=>{
     const b=testgame.state.boat
     return b.open===0&&(b.patched&1)&&b.hp>hp
    },hp,{timeout:16000})
    const repaired=await host.evaluate(()=>testgame.state.boat.hp)
    await guest.waitForFunction(({repaired,left})=>{
     const g=testgame,r=g.remote
     return g.actors.stroll?.ride&&r?.dock?.open===0&&(r.dock.patched&1)&&r.hull===repaired&&g.state.wood===left
    },{repaired,left:crew-round})
   }finally{await guest.keyboard.up('r')}
   assert.deepEqual(await wood(),[owner,crew-round])
   console.log('PASS',round===1?'guest repairs at sea':'same breach reopened, both on deck','shared HP, one wood each repair')
  }
  assert.deepEqual(errors,[])
 }catch(error){
  for(const p of pages)console.error(await p.evaluate(()=>{
   const g=window.testgame,r=g?.remote
   return {mode:g?.mode,boat:g?.state?.boat,wood:g?.state?.wood,deck:g?.actors?.stroll,
    remote:[r?.helm,r?.aboard,r?.dock,r?.hull],prompt:document.getElementById('action')?.innerText}
  }).catch(()=>null))
  if(errors.length)console.error(errors)
  throw error
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
