// Offline UI playthrough. Gesture coordinates are local to the 735 × 300 tool surface.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
 page.setDefaultTimeout(15000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text().slice(-800))})
 const button=name=>page.locator('button[data-yard="'+name+'"]')
 const click=name=>button(name).click()
 const ledger=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pirate-legends-shipwright-v1')))
 const open=async()=>{
  await page.click('[data-a=workshop]')
  await page.waitForSelector('#ywScene')
  assert.equal(await page.locator('#ywScene').evaluate(c=>c.width>1&&c.height>1),true)
 }
 const image=async tag=>{if(process.env.QA_IMAGES)await page.screenshot({path:'workshop-'+tag+'.jpg',quality:90})}
 async function work(id){
  await click('do-'+id)
  await page.waitForSelector('#ywCanvas:visible')
  // Wait for CSS entrance effects before projecting the gestures.
  await page.waitForTimeout(300)
  const {x,y,width,height}=await page.locator('#ywCanvas').boundingBox()
  const at=(u,v)=>[x+width*u/735,y+height*v/300]
  const swipe=async(a,b,u,v)=>{
   await page.mouse.move(...at(a,b))
   await page.mouse.down()
   await page.mouse.move(...at(u,v),{steps:3})
   await page.mouse.up()
  }
  if(['keel','mast'].includes(id)){
   for(let i=0;i<5;i++)await swipe(i%2?560:175,150,i%2?175:560,150)
  }else if(['frames','plank2'].includes(id)){
   for(let i=0;i<4;i++){
    await page.mouse.click(...at(367,227))
    if(i<3)await page.waitForTimeout(435)
   }
  }else if(['plank1','plank3','deck'].includes(id)){
   for(const v of [84,150,216])await swipe(95,v,640,v)
  }else if(['rudder','bow'].includes(id)){
   for(const u of [175,368,561])await swipe(u,225,u,95)
  }else if(['sail','rig'].includes(id)){
   for(let i=0;i<8;i++)await page.mouse.click(...at(100+76*i,i%2?193:107))
  }else if(id==='paint'){
   for(const v of [65,110,155,200,245])await swipe(95,v,640,v)
  }else throw new Error('Unrecognised job '+id)
  await page.waitForSelector('#ywShade',{state:'hidden',timeout:6500})
  const {job}=await ledger()
  assert(!job.missing.includes(id)&&job.grades[id]>=55&&job.grades[id]<=100,id+' must be completed and saved')
 }
 try{
  await page.goto(pathToFileURL(process.argv[2]||'game.local.html').href)
  await open();await image('entry')
  await click('order0');await click('start')
  const first=await ledger()
  assert(first.job.custom&&!first.job.build&&first.job.missing.length)
  const [one,...rest]=first.job.missing
  await click('do-'+one);await page.keyboard.press('Escape')
  await page.waitForSelector('#ywShade',{state:'hidden'})
  assert.deepEqual((await ledger()).job,first.job,'Escape must cancel just the active tool')
  await work(one)
  const partial=await ledger()
  await page.reload();await open()
  assert.deepEqual((await ledger()).job,partial.job)
  for(const id of rest)await work(id)
  await click('finish')
  const paid=await ledger()
  assert(!paid.job&&paid.orders===1&&paid.gold>=first.gold+first.job.pay&&paid.xp>0)
  console.log('PASS repair, cancellation, auto-resume, payment and reputation')
  await click('order2')
  assert(await button('start').isDisabled())
  await click('match');assert(await button('start').isEnabled())
  await click('free')
  await click('size2');await click('timber1');await click('paint1');await click('sail3');await click('emblem2')
  await page.fill('#ywShipname','Möwenwind')
  await click('start')
  const started=await ledger(),j=started.job
  assert(j.build&&!j.custom&&j.name==='Möwenwind'&&j.size===2&&j.paint===1&&j.sail===3&&j.emblem===2&&j.timber===1)
  assert(j.cost>0&&started.gold===paid.gold-j.cost)
  assert(await button('do-sail').isDisabled())
  assert.equal(j.missing.length,12)
  for(const id of j.steps)await work(id)
  await image('ready')
  await click('finish')
  const stock=await ledger()
  assert(!stock.job&&stock.store.length===1&&stock.sold===0&&!stock.store[0].listed)
  assert.equal(stock.store[0].name,j.name)
  await click('dearer');await click('listForSale')
  const listed=await ledger()
  assert(listed.store[0].listed>0&&listed.store[0].ask>stock.store[0].ask)
  await click('next');await click('sell')
  const sold=await ledger()
  assert.equal(sold.gold,stock.gold+sold.history[0].amount)
  assert(sold.store.length===0&&sold.sold===1&&sold.gold>paid.gold&&sold.history[0].name===j.name)
  await click('book');await image('ledger')
  await page.fill('#ywBusiness','Kupfer & Kiel')
  await click('rename')
  assert.equal(await page.textContent('#ywTitle'),'Kupfer & Kiel')
  await click('upgrade0')
  const improved=await ledger()
  assert.equal(improved.gold,sold.gold-125)
  assert.deepEqual(improved.upgrades,[0])
  await page.keyboard.press('Escape')
  await page.waitForSelector('#workshop',{state:'detached'})
  await page.waitForSelector('[data-a=workshop]:visible')
  await page.reload();await open()
  assert.deepEqual(await ledger(),improved)
  assert.equal(await page.evaluate(()=>localStorage.getItem('pirate-legends-v3')),null)
  await click('exit')
  assert.deepEqual(errors,[])
  console.log('PASS special-order requirements, free build, 12 parts, 6 tools, listing, sale and separate ledger')
 }catch(e){
  console.error('Tool',await page.locator('#ywAction').textContent({timeout:500}).catch(()=>null),'errors',errors.slice(0,4))
  await image('error')
  throw e
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
