// Offline playthrough. Skip the long walks but use E and the actual chat form.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1180,height:740}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.setDefaultTimeout(25000)
  await page.goto(pathToFileURL('game.local.html').href)
  await page.click('[data-a=city]')
  await page.waitForFunction(()=>document.querySelector('#action').innerText.includes('Lotsin'))
  await page.keyboard.press('e')
  await page.waitForSelector('.dialogue')
  await page.keyboard.press('Escape')
  const visits=[[3300,1350],[2820,850],[3820,830],[2270,270],[3300,360],[4310,180],[2530,-480],[4090,-500]]
  const ask=async question=>{
   const replies=page.locator('.st-in p'),count=await replies.count()
   await page.fill('#askResident',question)
   await page.press('#askResident','Enter')
   await replies.nth(count).waitFor()
   return replies.nth(count).innerText()
  }
  async function visit(i){
   const person=await page.evaluate(([i,[x,z]])=>{
    const g=testgame
    g.tele(x,z+3);g.step(4)
    const residents=g.realm.crowd.active.filter(w=>w.p.district===i)
    if(residents.length<8)throw Error('Missing townsfolk in district '+i)
    const w=residents.find(w=>w.p.id===16*i+2)
    g.tele(w.x,w.z+2.2);g.step(3)
    if(g.realm.crowd.nearest()?.p.id!==w.p.id)throw Error('Wrong nearest resident')
    window.residentProbe={model:w.model,parent:w.model.parent}
    return w.p
   },[i,visits[i]])
   await page.keyboard.press('e')
   await page.waitForSelector('#askResident')
   assert.equal(await page.innerText('.street h2'),person.name)
   assert.equal(await page.locator('.st-face canvas').count(),1)
   assert.equal(await page.evaluate(()=>testgame.state.realm.pass.stamps),(1<<(i+1))-1)
   return person
  }
  async function restored(){
   await page.waitForFunction(()=>testgame.mode==='play'&&!document.querySelector('#askResident'))
   assert(await page.evaluate(()=>{
    const {parent,model}=window.residentProbe
    return model.visible&&model.parent===parent&&Math.hypot(model.position.x-testgame.state.x,model.position.z-testgame.state.z)<4
   }),'Portrait model not restored to street')
  }
  const first=await visit(0)
  const name=await ask('Wie heißt du?')
  assert(name.includes(first.name)&&name.includes(first.role),name)
  assert.match(await ask('Hast du Arbeit für mich?'),/Gold/)
  const odd='<strong data-probe="literal">qxzzqq</strong>'
  assert((await ask(odd)).trim())
  assert.equal(await page.locator('.st-out p').last().textContent(),odd)
  assert.equal(await page.locator('.st-log [data-probe]').count(),0)
  await page.keyboard.press('Escape')
  await restored()
  const coins=await page.evaluate(()=>testgame.state.gold)
  await page.keyboard.press('e')
  await page.waitForSelector('#askResident')
  assert.match(await page.innerText('.st-in p'),/wieder/)
  assert.equal(await page.evaluate(()=>testgame.state.gold),coins,'Duplicate guild payment')
  assert.match(await ask('Wo ist Veyr?'),/Veyr.*Lager/)
  const goal=await page.evaluate(()=>{const {x,z}=testgame.realm.jobs.list()[9];return {x,z}})
  await page.locator('.st-in button').last().click()
  await restored()
  assert.deepEqual(await page.evaluate(()=>testgame.state.mark),goal)
  console.log('PASS local dialogue, name, job, markup as text, repeat visit and Veyr waypoint')
  for(let i=1;i<visits.length;i++){
   await visit(i)
   await page.keyboard.press('Escape')
   await restored()
  }
  assert(await page.evaluate(()=>testgame.state.realm.pass.rewarded))
  await page.reload()
  await page.click('[data-a=resume]')
  await page.waitForFunction(()=>testgame.mode==='play')
  const book=await page.evaluate(()=>testgame.state.realm.pass)
  assert.equal(book.stamps,255)
  assert.equal(book.met[first.id],2)
  assert.equal(book.rewarded,true)
  assert(!JSON.stringify(book).includes(odd),'Saved raw conversation')
  assert.deepEqual(errors,[])
  console.log('PASS residents in all eight districts, portrait restoration and saved guild seals')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
