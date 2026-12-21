// Real room and two Chrome contexts. Shorten travel only. Boarding, riding,
// firing, landing and damage all go through normal game controls or actions.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=pathToFileURL('game.local.html').href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const pages=[],errors=[]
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
 const both=fn=>Promise.all(pages.map(fn))
 try{
  const host=await start('host'),guest=await start('guest')
  await host.click('[data-a=host]')
  await host.waitForFunction(()=>/^[A-Z2-9]{8}$/.test(document.querySelector('#roomCode')?.textContent.trim()||''))
  const room=(await host.textContent('#roomCode')).trim()
  await guest.fill('#joinCode',room)
  await guest.click('[data-a=join]')
  await both(p=>p.waitForFunction(()=>testgame.mode==='play'&&testgame.remote?.active))
  await host.evaluate(()=>{
   const g=testgame,b=g.state.boat
   g.tele(b.x+5.4,b.z);g.step(3)
   const action=g.interaction()
   if(!action?.label.includes('An Bord'))throw Error('Host cannot board: '+action?.label)
   action.run();g.step(2)
   if(!g.state.aboard)throw Error('Helm missing')
   g.tele(1240,0);g.step(4)
  })
  await host.keyboard.down('Space')
  await guest.waitForFunction(()=>testgame.remote.reefed&&testgame.remote.weather===2)
  assert.equal(await guest.evaluate(()=>testgame.state.weather),0)
  await guest.evaluate(()=>{
   const g=testgame,b=g.state.boat
   g.tele(b.x+5.4,b.z);g.step(3)
   g.interaction().run();g.step(2)
   g.tele(1252,0);g.step(2)
  })
  await both(p=>p.waitForFunction(()=>testgame.remote.weather===2&&testgame.state.weather===2))
  await host.keyboard.up('Space')
  await guest.waitForFunction(()=>!testgame.remote.reefed)
  const diffs=await both(p=>p.evaluate(()=>Math.abs(testgame.remote.oceanTime-testgame.state.oceanTime)))
  assert(diffs.every(d=>d<1),'clock offset '+diffs)
  assert.deepEqual(errors,[])
  console.log('PASS distinct local weather, shared storm, reefing and clock offsets',diffs)
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
