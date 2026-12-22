// Offline solo campaign. Only the walks between gathering spots are shortened.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({offline:true,viewport:{width:1060,height:680}}),errors=[]
 p.setDefaultTimeout(22000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const button=k=>p.locator('[data-estate="'+k+'"]')
 const click=k=>button(k).click()
 const world=()=>p.evaluate(()=>testgame.estate)
 const map=p.locator('.ewMap')
 async function pick(x,z){
  const area=await map.boundingBox()
  // Choosing a building automatically zooms the 1024 px plan to 160%.
  const at=v=>(512+v*5.83*1.6)/1024
  await map.click({position:{x:area.width*at(x),y:area.height*at(z)}})
 }
 async function home(){
  await p.keyboard.press('y')
  await p.waitForSelector('.panel.empireUI')
 }
 try{
  await p.goto(pathToFileURL(process.argv[2]||'game.local.html').href)
  await p.click('[data-a=city]')
  await p.waitForFunction(()=>window.testgame?.mode==='play'&&testgame.state.x>1460)
  await p.waitForSelector('#load',{state:'hidden'})
  await home()
  assert(!(await world()).claimed)
  await click('go')
  await p.waitForFunction(()=>testgame.mode==='play'&&testgame.state.x<1460)
  await p.keyboard.press('e')
  await p.waitForSelector('.panel.empireUI')
  assert((await world()).claimed)
  await click('close')
  console.log('PASS city to Freiwind, claiming the island at the mast')

  const spots=[[-9,33,'wood',4],[10,31,'stone',3],[15,20,'iron',2]]
  for(const [i,[x,z,item,units]] of spots.entries()){
   const before=await p.evaluate(([x,z])=>{
    const g=testgame,a=g.isles.find(q=>q.name==='Freiwind')
    g.tele(a.x+x,a.z+z+2.55);g.step(4)
    if(!g.interaction())throw Error('Missing resource at '+x+' / '+z)
    return g.estate
   },[x,z])
   await p.keyboard.press('e')
   const after=await world()
   assert.equal(after[item],before[item]+units,'gathered '+item)
   assert.equal(after.gold,before.gold+2)
   assert(after.nodes[i]>0,'cooldown missing')
   await p.keyboard.press('e')
   assert.equal((await world())[item],after[item],'cooldown allowed a second harvest')
  }
  console.log('PASS gathering wood, stone and iron, gold and cooldowns')

  await home()
  const stock=await world()
  await click('plan-house');await pick(-14,6);await click('rotate');await click('place')
  const s=await world(),house=s.buildings.find(o=>o.kind==='house')
  assert(house,'house missing')
  assert.deepEqual([house.x,house.z,house.r],[-14,6,1])
  assert.deepEqual([s.gold,s.wood,s.stone],[stock.gold-20,stock.wood-5,stock.stone-2])
  await click('plan-market');await pick(-14,6)
  assert(await button('place').isDisabled(),'overlap allowed')
  await pick(10,-12);await click('place')
  assert((await world()).buildings.some(o=>o.kind==='market'&&o.x===10&&o.z===-12))
  console.log('PASS free placement, rotation, debits and collision check')

  await click('tab-1');await click('workers');await click('guards')
  const staff=await world()
  assert.deepEqual([staff.workers,staff.guards],[1,1])
  await click('tab-2');await click('trader')
  const trader=(await world()).ships.find(v=>v.kind==='trader')
  assert(trader,'trader missing')
  await click('ship-'+trader.id);await click('route-0')
  await click('tab-3');await click('dye-3');await click('symbol-2');await click('apply')
  const check=e=>{
   assert(e.claimed)
   assert.equal(e.buildings.length,2)
   assert(e.buildings.some(v=>v.kind==='house'&&v.x===-14&&v.z===6&&v.r===1))
   assert.deepEqual([e.workers,e.guards,e.flag.color,e.flag.icon],[1,1,3,2])
   assert(e.ships.some(v=>v.kind==='trader'&&v.id===trader.id&&v.route===0&&v.left>0))
  }
  check(await world())
  console.log('PASS hiring, buying a trader, choosing a route and raising a flag')
  await click('close')
  await p.reload();await p.click('[data-a=resume]')
  await p.waitForFunction(()=>testgame.mode==='play'&&testgame.estate?.claimed)
  await p.waitForSelector('#load',{state:'hidden'})
  await home()
  check(await world())
  assert.deepEqual(errors,[])
  console.log('PASS saved solo island, crew, active trade route and flag after reload')
 }catch(e){
  console.error(await p.evaluate(()=>({mode:window.testgame?.mode,action:document.querySelector('#action')?.innerText,status:document.querySelector('.ewStatus')?.innerText,warning:document.querySelector('.ewPos')?.innerText,estate:window.testgame?.estate})).catch(()=>null))
  throw e
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
