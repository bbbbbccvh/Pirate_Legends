// Two independent browser profiles. Only synthetic aliases and chat text are used.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=pathToFileURL('game.local.html').href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 async function profile(label,width,height){
  const context=await browser.newContext({viewport:{width,height}})
  const page=await context.newPage()
  page.setDefaultTimeout(35000)
  page.on('pageerror',e=>errors.push(label+' '+e.message))
  return page
 }
 async function photo(p,name){
  if(process.env.QA_IMAGES)await p.screenshot({path:'social-'+name+'.jpg',quality:92})
 }
 const pos=p=>p.evaluate(()=>[testgame.state.x,testgame.state.z])
 async function typeMessage(p,message){
  await p.keyboard.press('Enter')
  const box=p.locator('#chatText')
  await box.waitFor({state:'visible'})
  assert(await box.evaluate(e=>document.activeElement===e),'Chat input needs keyboard focus')
  await box.fill(message)
 }
 async function checkLine(p,message,own=false){
  const item=p.locator('#messages .said'+(own?'.mine':':not(.mine)')).filter({hasText:message})
  await item.first().waitFor({state:'attached'})
  assert.equal(await item.count(),1,'Duplicate chat line')
  assert.equal(await item.locator('b').count(),1,'Only the sender name should be bold')
  if(own)await item.locator('small').filter({hasText:'✓'}).waitFor({state:'attached'})
 }
 try{
  const host=await profile('host',1366,768),guest=await profile('guest',960,600)
  const nick='Jona Wind'
  await host.goto(file)
  await host.click('[data-a=studio]')
  await host.click('[data-style="1"]')
  await host.fill('#pirateName',nick)
  await photo(host,'studio')
  await host.click('#savePirate')
  await host.waitForSelector('#pirateName',{state:'hidden'})
  await host.reload()
  await host.click('[data-a=studio]')
  assert.equal(await host.inputValue('#pirateName'),nick)
  await host.click('#cancelPirate')
  console.log('PASS profile saved and restored')

  await host.click('[data-a=online]')
  await host.click('[data-a=host]')
  await host.waitForFunction(()=>/^[A-Z2-9]{8}$/.test(document.querySelector('#roomCode')?.textContent.trim()||''))
  const room=(await host.textContent('#roomCode')).trim()
  assert.match(room,/^[A-Z2-9]{8}$/)
  await guest.goto(file+'#crew='+room)
  await guest.waitForSelector('[data-a=join]:visible')
  assert.equal(await guest.inputValue('#joinCode'),room)
  await guest.click('[data-a=join]')
  await Promise.all([host,guest].map(async p=>{
   await p.waitForSelector('#crewLink:visible')
   await p.waitForFunction(()=>{
    const r=testgame.remote,s=testgame.state
    const d=r&&Math.hypot(s.x-r.x,s.z-r.z)
    return testgame.mode==='play'&&r?.active&&d>.45&&d<12
   })
  }))
  await guest.waitForFunction(n=>testgame.remote.nick===n&&document.querySelector('#partner').textContent===n,nick)
  console.log('PASS invite link, independent nearby spawns and remote alias')

  const text='Ahoi! wasd <b>Ahoy</b>',response='Kurs auf Port Azura!'
  const before=await pos(host)
  await typeMessage(host,'')
  // Hold a real movement key while typing to test keyboard isolation.
  await host.keyboard.down('w')
  try{await host.waitForTimeout(300)}finally{await host.keyboard.up('w')}
  await host.fill('#chatText',text)
  await host.keyboard.press('Enter')
  await checkLine(guest,text)
  await checkLine(host,text,true)
  const after=await pos(host)
  assert(Math.hypot(before[0]-after[0],before[1]-after[1])<.03,'Chat moved the player')
  await typeMessage(guest,response)
  await photo(guest,'chat')
  await guest.keyboard.press('Enter')
  await checkLine(host,response)
  await checkLine(guest,response,true)
  console.log('PASS two-way plain-text chat, receipts and keyboard isolation')

  await typeMessage(host,'Abbrechen')
  await host.keyboard.press('Escape')
  await host.waitForSelector('#chatText',{state:'hidden'})
  assert.equal(await host.evaluate(()=>testgame.mode),'play')
  await host.waitForTimeout(500)
  await host.keyboard.press('Enter')
  await host.locator('#phrases button').filter({hasText:'Zu mir!'}).click()
  await guest.waitForFunction(()=>document.querySelector('#together').textContent.includes('Ruf der Crew'))
  await checkLine(guest,'Zu mir!')
  await checkLine(guest,text)
  assert.equal(await guest.locator('#messages .said').filter({hasText:'Abbrechen'}).count(),0)
  await photo(guest,'beacon')
  assert.deepEqual(errors,[])
  console.log('PASS Escape, no unsent messages and position beacon')
 }catch(err){
  if(errors.length)console.error(errors)
  throw err
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
