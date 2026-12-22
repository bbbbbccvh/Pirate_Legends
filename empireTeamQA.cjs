// Isolated Chrome profiles. Keep them through a disconnect and a full reload
// to verify that the invitation changes but the crew's island does not.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(process.argv[2]||'game.local.html').href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const pages=[],errors=[]
 const both=fn=>Promise.all(pages.map(fn))
 async function open(label){
  const c=await browser.newContext({viewport:{width:1080,height:705}})
  const p=await c.newPage()
  pages.push(p)
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>{errors.push(label+' '+e.message);console.error(label,e.message)})
  await p.goto(url)
  return p
 }
 const press=(p,key)=>p.keyboard.press(key)
 const button=(p,name)=>p.click('[data-a="'+name+'"]')
 const estate=(p,name)=>p.click('[data-estate="'+name+'"]')
 async function connect(resume=false){
  const [host,guest]=pages
  await both(p=>button(p,'online'))
  await button(host,resume?'resumeCrew':'host')
  await host.waitForFunction(()=>/^[A-Z2-9]{8}$/.test(document.querySelector('#roomCode')?.textContent.trim()||''))
  const code=(await host.textContent('#roomCode')).trim()
  await guest.fill('#joinCode',code)
  await button(guest,'join')
  await both(p=>p.waitForFunction(()=>testgame.mode==='play'&&testgame.remote?.active))
  assert.deepEqual(errors,[])
  return code
 }
 async function disconnect(){
  await both(async p=>{
   await press(p,'Escape')
   await button(p,'main')
   await p.waitForSelector('#title:visible')
  })
 }
 const record=p=>p.evaluate(()=>{
  const g=testgame,e=g.estate
  return {voyage:g.state.voyage,personal:g.state.gold,shared:e.gold,flag:e.flag,buildings:e.buildings,
   fleet:g.fleet().map(v=>[v.uid,v.i]).sort((a,b)=>a[0]-b[0]),solo:localStorage.getItem('pirate-legends-v3')}
 })
 async function build(p,kind,x,z){
  await estate(p,'plan-'+kind)
  const map=p.locator('.ewMap'),box=await map.boundingBox()
  const unit=v=>(512+v*5.83*1.6)/1024
  await map.click({position:{x:box.width*unit(x),y:box.height*unit(z)}})
  await estate(p,'place')
  await both(q=>q.waitForFunction(([kind,x,z])=>testgame.estate.buildings.some(o=>o.kind===kind&&o.x===x&&o.z===z),[kind,x,z],{timeout:8000}))
 }
 try{
  const host=await open('host'),guest=await open('guest')
  const room=await connect()
  await press(host,'y')
  await estate(host,'go')
  await host.waitForFunction(()=>testgame.mode==='play'&&testgame.interaction()?.label.includes('beanspruchen'))
  await press(host,'e')
  await both(p=>p.waitForFunction(()=>testgame.estate.claimed))
  await build(host,'house',-14,6)
  console.log('PASS host claim and construction visible to guest')
  await press(guest,'y')
  await build(guest,'tower',12,-9)
  await estate(guest,'tab-3')
  await estate(guest,'dye-3')
  await estate(guest,'symbol-2')
  await estate(guest,'apply')
  await both(p=>p.waitForFunction(()=>testgame.estate.flag.color===3&&testgame.estate.flag.icon===2))
  const start=await both(record)
  await estate(guest,'tab-1')
  await estate(guest,'cash')
  await guest.waitForFunction(gold=>testgame.state.gold===gold+50,start[1].personal)
  await both(p=>p.waitForFunction(gold=>testgame.estate.gold===gold-50,start[0].shared))
  await both(p=>estate(p,'close'))
  await both(p=>p.waitForFunction(()=>testgame.mode==='play'&&testgame.remote?.active))
  const saved=await both(record)
  assert.equal(saved[0].personal,start[0].personal)
  assert.equal(saved[1].personal,start[1].personal+50)
  assert.equal(saved[1].shared,195-20-35-50)
  assert.equal(saved[0].voyage,saved[1].voyage)
  assert.deepEqual(saved[0].buildings,saved[1].buildings)
  assert.deepEqual(saved[0].fleet,saved[1].fleet)
  console.log('PASS guest build, flag, exactly one guest payout and identical fleets')
  await disconnect()
  await both(p=>p.reload())
  const next=await connect(true)
  assert.notEqual(next,room)
  await both(p=>p.waitForFunction(()=>testgame.estate?.buildings.length===2))
  const restored=await both(record)
  assert.deepEqual(restored,saved)
  await press(guest,'y')
  await build(guest,'wall',-13,-15)
  await estate(guest,'close')
  await disconnect()
  await both(async p=>assert.equal(await p.evaluate(()=>localStorage.getItem('pirate-legends-v3')),null))
  assert.deepEqual(errors,[])
  console.log('PASS new room, saved island, personal purses, continued crew building, no solo autosave')
 }catch(error){
  console.error(await both(p=>p.evaluate(()=>({
   mode:window.testgame?.mode,estate:window.testgame?.estate?.buildings.length,
   active:window.testgame?.remote?.active,claimed:window.testgame?.estate?.claimed,
   note:document.querySelector('.ewStatus')?.innerText,status:document.querySelector('#netStatus')?.innerText
  })).catch(()=>null)))
  throw error
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
