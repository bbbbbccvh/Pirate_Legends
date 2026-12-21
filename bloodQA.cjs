// Real combat and settings, offline. Only skip travel and the guard's wind-up.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1080,height:690}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.setDefaultTimeout(30000)
  await page.goto(pathToFileURL('game.local.html').href)
  await page.click('[data-a=new]')
  await page.waitForSelector('#film:visible')
  await page.waitForSelector('#load',{state:'hidden'})
  await page.keyboard.press('Space')
  await page.waitForSelector('#hud:visible')
  const fade=()=>page.waitForFunction(()=>testgame.blood===0)
  const duel=await page.evaluate(()=>{
   const g=testgame,s=g.state,f=g.actors.foes.find(f=>f.name==='Dornklinge')
   const hp=s.hp
   g.strike();g.step(56)
   const miss=g.blood
   f.wait=600
   g.tele(f.x,f.z+1.6);g.step(7)
   g.keys.add('KeyX');g.step(12)
   f.wind=.207;g.step(1)
   const chip=hp-s.hp,block=g.blood
   // A successful block starts a fresh cooldown. Hold the guard between strikes.
   f.wait=600
   g.keys.clear();g.step(56)
   f.wind=.207;g.step(1)
   return {miss,chip,block,damage:hp-chip-s.hp,hit:g.blood}
  })
  assert.equal(duel.miss,0)
  assert.equal(duel.chip,3)
  assert.equal(duel.block,0)
  assert.ok(duel.damage>duel.chip&&duel.hit>0)
  await fade()
  console.log('PASS missed swing, guarded hit, incoming damage and fade')
  const strike=()=>page.evaluate(()=>{
   const g=testgame,f=g.actors.foes.find(f=>f.name==='Dornklinge'),hp=f.hp
   g.step(60);g.strike()
   for(let i=0;i<42&&f.hp===hp;i++)g.step(1)
   return {damage:hp-f.hp,count:g.blood}
  })
  const hit=await strike()
  assert.ok(hit.damage>0&&hit.count>0)
  await fade()
  console.log('PASS sword contact and fade')
  for(const level of ['2','0']){
   await page.evaluate(()=>testgame.handle('settings'))
   await page.selectOption('#blood',level)
   await page.evaluate(()=>testgame.close())
   const other=await strike()
   assert.ok(other.damage>0)
   if(level==='2')assert.ok(other.count>0)
   else assert.equal(other.count,0)
   await fade()
  }
  await page.reload()
  await page.click('[data-a=settings]')
  assert.equal(await page.inputValue('#blood'),'0')
  console.log('PASS enhanced and off settings, damage retained and preference persisted')
  await page.selectOption('#blood','2')
  await page.keyboard.press('Escape')
  await page.click('[data-a=new]')
  if(await page.locator('[data-a=fresh]').isVisible())await page.click('[data-a=fresh]')
  await page.waitForSelector('#film:visible')
  await page.waitForSelector('#load',{state:'hidden'})
  await page.keyboard.press('Space')
  await page.waitForSelector('#hud:visible')
  const deck=await page.evaluate(()=>{
   const g=testgame,e=g.actors.enemies.find(v=>!v.boss)
   g.state.aboard=e.disabled=true
   g.board(e)
   const duel=g.actors.challenge,f=duel.enemy,hp=g.state.hp
   const press=code=>{
    window.dispatchEvent(new KeyboardEvent('keydown',{code}))
    window.dispatchEvent(new KeyboardEvent('keyup',{code}))
   }
   function ready(){
    duel.x=f.x;duel.z=f.z+1.63;f.wait=600
    g.step(9);f.wind=.207
   }
   ready();press('KeyX');g.step(1)
   const parry=g.blood
   f.wait=600;g.step(91)
   ready();press('KeyQ');g.step(1)
   const dodge=g.blood
   f.wait=600;g.step(70)
   duel.x=f.x;duel.z=f.z+1.63;g.step(16)
   const health=f.hp
   g.strike();g.step(24)
   const count=g.blood
   g.step(45)
   const marks=g.blood
   g.step(180)
   return {parry,dodge,loss:hp-g.state.hp,dealt:health-f.hp,count,marks,after:g.blood}
  })
  assert.equal(deck.parry+deck.dodge+deck.loss+deck.after,0,JSON.stringify(deck))
  assert.ok(deck.dealt>0&&deck.count>0&&deck.marks>0,JSON.stringify(deck))
  assert.deepEqual(errors,[])
  console.log('PASS boarding, parry, dodge, marks on deck and cleanup')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
