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
 async function guardHealthBelow(limit){
  await both(p=>p.waitForFunction(n=>{
   const guard=testgame.actors.foes.find(f=>f.i===2)
   return guard&&guard.hp>0&&guard.hp<n
  },limit,{timeout:8500}))
  const hp=await both(p=>p.evaluate(()=>testgame.actors.foes.find(f=>f.i===2).hp))
  assert(Math.abs(hp[0]-hp[1])<.1,'Divergent health '+hp.join('/'))
  return hp[0]
 }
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
   g.tele(130,-36,Math.PI/2);g.step(2)
  })
  await guest.waitForFunction(()=>testgame.remote.helm&&Math.abs(testgame.remote.boat.x-130)<1)
  const anchor=await guest.evaluate(()=>{
   const g=testgame,b=g.state.boat
   g.tele(132,-30);g.step(4)
   return {x:b.x,z:b.z}
  })
  await guest.waitForFunction(()=>testgame.data.swimming&&!testgame.data.air)
  await guest.keyboard.press('k')
  await guest.waitForFunction(()=>testgame.actors.stroll?.ride&&Math.abs(testgame.state.x-130)<7)
  await host.waitForFunction(()=>testgame.remote?.ride)
  const gun=await host.evaluate(()=>testgame.remote.gunSignal)
  const initial=await guest.evaluate(()=>({x:testgame.state.x,z:testgame.actors.stroll.z}))
  await both(p=>p.keyboard.down('w'))
  try{
   await guest.waitForFunction(z=>testgame.actors.stroll?.z<z-.65,initial.z)
   await guest.keyboard.press('f')
   await host.waitForFunction(n=>testgame.remote.gunSignal>n&&testgame.remote.ride,gun)
   await host.waitForFunction(()=>testgame.state.boat.x>143)
   await guest.waitForFunction(x=>{
    const g=testgame,b=g.remote.boat,s=g.state
    return g.actors.stroll?.ride&&s.x>x+10&&Math.hypot(s.x-b.x,s.z-b.z)<9
   },initial.x)
  }finally{await both(p=>p.keyboard.up('w'))}
  await guest.keyboard.press('g')
  await guest.waitForFunction(anchor=>{
   const g=testgame,s=g.state
   return s.aboard&&!g.actors.stroll&&Math.hypot(s.x-anchor.x,s.z-anchor.z)<1
  },anchor)
  await host.waitForFunction(()=>testgame.remote?.helm&&!testgame.remote.ride)
  assert.deepEqual(errors,[])
  console.log('PASS joint sailing, walking on moving deck, firing signal and return to anchor')

  await both((p,i)=>p.evaluate(i=>{
   const g=testgame,a=g.isles[2]
   g.tele(a.x,a.z+a.r+11)
   const action=g.interaction()
   if(!action?.label.includes('Anlegen'))throw Error('Landing failed: '+action?.label)
   action.run();g.step(2)
   if(g.state.aboard)throw Error('Still aboard after landing')
   g.tele(a.x+(i?.6:-.6),a.z+6.6,0);g.step(2)
  },i))
  await both(p=>p.waitForFunction(()=>{
   const g=testgame,s=g.state,r=g.remote
   return r?.active&&!r.aboard&&Math.hypot(s.x-r.x,s.z-r.z)<3
  }))
  const full=await host.evaluate(()=>testgame.actors.foes.find(f=>f.i===2).hp)
  await guest.keyboard.press('f')
  const one=await guardHealthBelow(full)
  await both(p=>p.waitForFunction(()=>testgame.blood>0,null,{timeout:3500}))
  console.log('PASS sword impact visible on both clients')
  await host.keyboard.press('f')
  const two=await guardHealthBelow(one)
  console.log('PASS both players damage the same guard',full,one,two)
  await both(p=>p.keyboard.down('f'))
  try{
   await both(p=>p.waitForFunction(()=>testgame.state.kills.includes(2),null,{timeout:9500}))
  }finally{await both(p=>p.keyboard.up('f'))}
  for(const p of pages){
   assert(await p.evaluate(()=>testgame.state.kills.filter(i=>i===2).length===1&&!testgame.actors.foes.some(f=>f.i===2)))
  }
  assert.deepEqual(errors,[])
  console.log('PASS shared land guard defeat once on both clients')
 }catch(error){
  for(const p of pages)console.error(await p.evaluate(()=>{
   const g=window.testgame
   if(!g)return 'Game unavailable'
   const s=g.state,r=g.remote
   return {mode:g.mode,x:s?.x,z:s?.z,aboard:s?.aboard,ride:g.actors.stroll?.ride,swim:g.data.swimming,
    guard:g.actors.foes.find(f=>f.i===2)?.hp,remote:[r?.x,r?.z,r?.helm,r?.ride,r?.gunSignal]}
  }).catch(()=>null))
  if(errors.length)console.error(errors)
  throw error
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
