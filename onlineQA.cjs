// Two isolated Chrome profiles using the public signalling service.
// Run manually with node onlineQA.cjs after a development build.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const errors=[],pages=[]
 const file=pathToFileURL('game.local.html').href
 const timeout=35000
 async function start(label){
  const ctx=await browser.newContext({viewport:{width:960,height:600}})
  const p=await ctx.newPage()
  pages.push(p)
  p.setDefaultTimeout(timeout)
  p.on('pageerror',e=>errors.push(label+' '+e.message))
  p.on('console',m=>{if(m.type()==='error')console.warn(label,m.text().slice(0,200))})
  await p.goto(file)
  await p.click('[data-a=new]')
  await p.waitForSelector('#film:visible')
  await p.waitForSelector('#load',{state:'hidden'})
  await p.keyboard.press('Space')
  await p.waitForSelector('#hud:visible')
  await p.keyboard.press('p')
  await p.waitForSelector('[data-a=host]:visible')
  return p
 }
 try{
  const host=await start('host'),guest=await start('guest')
  await host.click('[data-a=host]')
  await host.waitForFunction(()=>/^[A-Z0-9]{8}$/i.test(document.querySelector('#roomCode')?.textContent.trim()||''))
  const room=(await host.textContent('#roomCode')).trim()
  await guest.fill('#joinCode',room)
  await guest.click('[data-a=join]')
  await Promise.all(pages.map(async p=>{
   await p.locator('#crewLink').filter({hasText:/Verbunden/i}).waitFor({state:'visible'})
   await p.waitForFunction(()=>Number.isFinite(window.testgame.remote?.x)&&Number.isFinite(window.testgame.remote?.z))
  }))
  await host.waitForFunction(()=>testgame.remote.coat!==testgame.state.coat&&testgame.remote.hat!==testgame.state.hat)
  console.log('PASS room connection, distinct hats and coats')
  for(const [sender,peer,key] of [[host,guest,'d'],[guest,host,'a']]){
   const before=await peer.evaluate(()=>{const {x,z}=testgame.remote;return {x,z}})
   await sender.keyboard.down(key)
   try{
    await sender.waitForFunction(p=>Math.hypot(testgame.state.x-p.x,testgame.state.z-p.z)>.85,before)
   }finally{await sender.keyboard.up(key)}
   await peer.waitForFunction(p=>{
    const r=testgame.remote
    return r&&Math.hypot(r.x-p.x,r.z-p.z)>.6&&Math.sign(r.x-p.x)===p.sign
   },{...before,sign:key==='d'?1:-1})
   const end=await sender.evaluate(()=>({x:testgame.state.x,z:testgame.state.z}))
   await peer.waitForFunction(p=>{
    const r=testgame.remote
    return r&&Math.hypot(r.x-p.x,r.z-p.z)<.5
   },end)
  }
  assert.deepEqual(errors,[])
  console.log('PASS movement synchronised in both directions')
  const full=await guest.evaluate(()=>{
   const {remote:r,state:s}=testgame
   testgame.tele(r.x+1.6,r.z)
   const initial=s.hp
   s.hp-=32
   return initial
  })
  await host.waitForFunction(hp=>{
   const {remote:r,state:s}=testgame
   return r?.hp===hp-32&&Math.hypot(r.x-s.x,r.z-s.z)<3
  },full)
  await host.keyboard.press('v')
  await guest.waitForFunction(hp=>testgame.state.hp===hp,full)
  await guest.evaluate(()=>{testgame.state.hp-=4})
  await host.waitForFunction(hp=>testgame.remote?.hp===hp-4,full)
  await host.keyboard.press('m')
  const chart=host.locator('#chart')
  await chart.waitFor({state:'visible'})
  const bounds=await chart.boundingBox()
  await chart.click({position:{x:bounds.width*.56,y:bounds.height*.46}})
  await guest.waitForFunction(()=>{
   const pin=testgame.remote?.mark
   return Number.isFinite(pin?.x)&&Number.isFinite(pin?.z)
  })
  const pin=await host.evaluate(()=>testgame.state.mark)
  assert.deepEqual(await guest.evaluate(()=>testgame.remote.mark),pin)
  await host.keyboard.press('Escape')
  await host.waitForFunction(()=>testgame.mode==='play')
  assert.equal(await guest.evaluate(()=>testgame.state.hp),full-4)
  console.log('PASS nearby healing once and shared chart waypoint')
  for(const id of [1,2,3]){
   await Promise.all(pages.map((p,i)=>p.evaluate(([id,i])=>{
    const a=testgame.isles[id]
    testgame.tele(a.x+i*2,a.z+a.r*.72)
   },[id,i])))
   await Promise.all(pages.map(p=>p.waitForFunction(id=>id===3?testgame.state.onlineRoute:document.querySelector('#crewLink').innerText.includes((id+1)+'/3'),id)))
  }
  for(const p of pages)assert((await p.evaluate(()=>testgame.state.gold))>=170)
  assert.deepEqual(errors,[])
  console.log('PASS three shared destinations and rewards')
  await host.keyboard.press('p')
  await host.click('[data-a=hunt]')
  await Promise.all(pages.map(p=>p.waitForFunction(()=>testgame.hunt?.active&&testgame.mode==='play')))
  const beforeHunt=await Promise.all(pages.map((p,i)=>p.evaluate(i=>{
   const g=testgame,s=g.state,b=s.boat,target=g.hunt
   g.tele(b.x+5.4,b.z);g.step(3)
   const action=g.interaction()
   if(!action?.label.includes('An Bord'))throw Error('Boarding failed: '+action?.label)
   action.run();g.step(2)
   if(!s.aboard)throw Error('Not at helm')
   const dx=i?19:-19
   g.tele(target.x+dx,target.z+24,Math.atan2(-dx,24));g.step(3)
   return {gold:s.gold,pearls:s.pearls}
  },i)))
  await host.waitForFunction(()=>testgame.remote?.helm&&testgame.remote.sail!==testgame.state.sail)
  await Promise.all(pages.map(p=>p.keyboard.down('f')))
  try{
   await Promise.all(pages.map(p=>p.waitForFunction(()=>{
    const g=testgame
    return g.hunt.damage>0&&g.remote?.hunt?.damage>0&&g.hunt.hp<g.hunt.maxhp
   })))
   await Promise.all(pages.map(p=>p.waitForFunction(()=>testgame.state.crownWon===true)))
  }finally{await Promise.all(pages.map(p=>p.keyboard.up('f')))}
  for(const [i,p] of pages.entries()){
   const after=await p.evaluate(()=>({gold:testgame.state.gold,pearls:testgame.state.pearls}))
   assert(after.gold-beforeHunt[i].gold>=200&&after.pearls-beforeHunt[i].pearls>=2,'missing shared boss reward')
  }
  assert.deepEqual(errors,[])
  console.log('PASS distinct sails, shared damage and both crown rewards')
  await Promise.all(pages.map((p,i)=>p.evaluate(i=>{
   const g=testgame,a=g.isles[12]
   g.tele(a.x,a.z+a.r+10);g.step(2)
   g.interaction().run();g.step(3)
   g.tele(a.x+(i?3:0),a.z+.37*a.r+(i?0:10));g.step(4)
  },i)))
  await host.evaluate(()=>{
   const g=testgame,s=g.state,K=g.keys,a=g.isles[12]
   K.add('KeyF')
   for(let j=0;j<800&&s.forts[12].stage<3;j++){
    if(s.z>a.z+.37*a.r+.72)K.add('KeyW');else K.delete('KeyW')
    g.step(1,1/45)
   }
   K.clear();g.step(16)
   if(s.forts[12].stage!==3)throw Error('Guards survived')
   g.interaction().run()
  })
  await Promise.all(pages.map(p=>p.waitForFunction(()=>testgame.state.forts[12].stage===4)))
  console.log('PASS co-op fort conquest')
  assert.deepEqual(errors,[])
 }catch(error){
  for(const page of pages)console.error(await page.evaluate(()=>({
   mode:window.testgame?.mode,
   status:document.querySelector('#crewLink')?.innerText,
   panel:document.querySelector('#modal')?.innerText.slice(-280)
  })).catch(()=>null))
  if(errors.length)console.error(errors)
  throw error
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
