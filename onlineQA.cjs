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
  console.log('PASS room connection, initial positions received')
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
