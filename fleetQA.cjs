// Two real online clients. Shorten travel only. Both take a turn at the helm.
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
 async function encounter(helm,gunner,i){
  const target=await helm.evaluate(i=>{
   const g=testgame,e=g.fleet().find(v=>v.i===i)
   if(!e||e.disabled||e.uid==null)throw Error('Missing patrol '+i)
   g.tele(e.x+29,e.z,-Math.PI/2);g.step(2)
   return e
  },i)
  await gunner.waitForFunction(e=>{
   const r=testgame.remote
   return r?.helm&&Math.hypot(r.boat.x-e.x-29,r.boat.z-e.z)<2
  },target)
  await gunner.evaluate(()=>{
   const g=testgame,b=g.remote.boat
   g.tele(b.x+12,b.z,-Math.PI/2);g.step(2)
  })
  await gunner.keyboard.press('k')
  await gunner.waitForFunction(()=>testgame.actors.stroll?.ride)
  await helm.waitForFunction(()=>testgame.remote?.ride)
  await both(p=>p.waitForFunction(()=>testgame.coop()))
  const uid=target.uid
  async function sameShip(){
   const [a,b]=await both(p=>p.evaluate(id=>testgame.fleet().filter(e=>e.uid===id),uid))
   assert.equal(a.length,1,'Missing or duplicate patrol on host')
   assert.equal(b.length,1,'Missing or duplicate patrol on guest')
   const gap=Math.hypot(a[0].x-b[0].x,a[0].z-b[0].z)
   assert(gap<4,'Patrol drift '+gap+'m: '+JSON.stringify([a,b]))
   assert.equal(a[0].hp,b[0].hp,'Divergent patrol HP')
   assert.equal(!!a[0].disabled,!!b[0].disabled,'Divergent boarding status')
   return a[0]
  }
  await helm.keyboard.down('w')
  try{
   await helm.waitForFunction(x=>testgame.state.boat.x<x+26,target.x)
  }finally{await helm.keyboard.up('w')}
  const before=await sameShip()
  const signal=await helm.evaluate(()=>testgame.remote.gunSignal)
  await gunner.keyboard.press('f')
  await helm.waitForFunction(n=>testgame.remote?.gunSignal>n,signal,{timeout:8500})
  const damaged=async hp=>{
   await both(p=>p.waitForFunction(({uid,hp})=>{
    const e=testgame.fleet().find(v=>v.uid===uid)
    return testgame.coop()&&e&&e.hp>0&&e.hp<hp
   },{uid,hp},{timeout:9500}))
   return sameShip()
  }
  const hit=await damaged(before.hp)
  assert(!hit.disabled,'First volley unexpectedly disabled patrol')
  await both(p=>p.waitForFunction(()=>document.querySelector('#boss .bar i')?.style.width))
  if(process.env.QA_IMAGES&&i===0)await both((p,j)=>p.screenshot({path:'fleet-'+j+'.jpg',quality:90}))
  await helm.keyboard.press('f')
  const disabled=await damaged(hit.hp)
  assert(disabled.disabled,'Second volley did not disable patrol')
  assert(Math.hypot(disabled.x-before.x,disabled.z-before.z)>.1,'Patrol never moved')
  console.log('PASS',helm===pages[0]?'host':'guest','at helm, shared patrol',uid,before.hp,hit.hp,disabled.hp,'ready for boarding')
  await gunner.keyboard.press('g')
  await gunner.waitForFunction(()=>testgame.state.aboard&&!testgame.actors.stroll)
  await helm.waitForFunction(()=>testgame.remote?.helm&&!testgame.remote.ride)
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
   if(g.state.aboard)return
   g.tele(b.x+5.4,b.z);g.step(3)
   const action=g.interaction()
   if(!action?.label.includes('An Bord'))throw Error('Cannot board: '+action?.label)
   action.run();g.step(2)
   if(!g.state.aboard)throw Error('Helm missing')
  }))
  await encounter(host,guest,0)
  await encounter(guest,host,3)
  const wreck=await guest.evaluate(()=>{
   const g=testgame,e=g.fleet().find(v=>v.i===3&&v.disabled)
   g.tele(e.x-16,e.z,Math.PI/2);g.step(2)
   return {id:e.uid,reload:g.data.t+1.7}
  })
  await guest.waitForFunction(t=>testgame.data.t>=t,wreck.reload)
  await guest.keyboard.press('f')
  await both(p=>p.waitForFunction(id=>!testgame.fleet().some(e=>e.uid===id),wreck.id))
  const ids=[0,1,2].map(n=>wreck.id*8+n)
  const verifyCargo=async expected=>{
   await both(p=>p.waitForFunction(({ids,expected})=>{
    const cargo=testgame.state.cargo.filter(b=>ids.includes(b.uid))
    return cargo.length===expected.length&&expected.every(id=>cargo.some(b=>b.uid===id))
   },{ids,expected}))
  }
  await verifyCargo(ids)
  const barrel=await guest.evaluate(()=>testgame.actors.seabed.best()?.uid)
  assert(ids.includes(barrel),'No barrel in hook range')
  await guest.keyboard.press('b')
  await verifyCargo(ids.filter(id=>id!==barrel))
  assert.equal(await guest.evaluate(()=>testgame.state.hauled),1)
  console.log('PASS guest sank patrol',wreck.id,'both saw cargo',ids,'and removal of',barrel)

  const prize=await host.evaluate(()=>{
   const g=testgame,e=g.fleet().find(v=>v.i===0&&v.disabled)
   g.tele(e.x+16,e.z,-Math.PI/2);g.step(2)
   return e
  })
  await guest.waitForFunction(e=>{
   const r=testgame.remote
   return r?.helm&&Math.hypot(r.boat.x-e.x-16,r.boat.z-e.z)<2
  },prize)
  await guest.evaluate(()=>{
   const g=testgame,b=g.remote.boat
   g.tele(b.x+12,b.z,-Math.PI/2);g.step(2)
  })
  await guest.keyboard.press('k')
  await host.waitForFunction(()=>testgame.remote?.ride)
  await host.keyboard.press('e')
  await both(p=>p.waitForFunction(id=>{
   const c=testgame.actors.challenge
   return c?.ship.uid===id&&c.enemy&&!c.ship.cleared
  },prize.uid))
  await both(p=>p.keyboard.down('f'))
  try{
   await both(p=>p.waitForFunction(id=>{
    const c=testgame.actors.challenge
    return c?.ship.uid===id&&c.ship.cleared&&!c.enemy&&testgame.state.boarded===1
   },prize.uid))
  }finally{await both(p=>p.keyboard.up('f'))}
  console.log('PASS automatic joint boarding and capture of patrol',prize.uid)
  assert.deepEqual(errors,[])
 }catch(error){
  for(const p of pages)console.error(await p.evaluate(()=>{
   const g=window.testgame
   if(!g)return 'Game unavailable'
   const s=g.state,r=g.remote
   return {mode:g.mode,x:s?.x,z:s?.z,aboard:s?.aboard,ride:g.actors.stroll?.ride,coop:g.coop?.(),
    fleet:g.fleet?.().filter(e=>e.i===0||e.i===3),remote:[r?.x,r?.z,r?.helm,r?.ride,r?.gunSignal]}
  }).catch(()=>null))
  if(errors.length)console.error(errors)
  throw error
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
