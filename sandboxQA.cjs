const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({offline:true,viewport:{width:1250,height:752}})
 p.setDefaultTimeout(22000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
 p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text().slice(-230))})
 try{
 const arg=process.argv[2]||'game.local.html',privateMode=process.argv.includes('--local')
 await p.goto(pathToFileURL(arg).href)
 const click=name=>p.click('[data-sky='+name+']')
 const snap=async n=>{await p.waitForTimeout(360);if(process.argv.includes('--pics'))await p.screenshot({path:'proof-'+n+'.jpg',quality:94})}
 const old=await p.evaluate(()=>localStorage.getItem('pirate-legends-v3'))
 if(!privateMode){await snap('title');await p.click('[data-a=sandbox]')}
 await p.waitForSelector('[data-sky=start]:enabled')
 if(!privateMode){
  await snap('picker')
  if(process.env.PERSONAL_SKIN){
   await p.setInputFiles('#skyZip',process.env.PERSONAL_SKIN)
   await p.waitForSelector('[data-sky=switch]')
  }
 }
 if(privateMode||process.env.PERSONAL_SKIN){
  assert.match(await p.innerText('.skyOutfit b'),/Mario/)
  await snap('mario')
  await click('switch');assert.match(await p.innerText('.skyOutfit b'),/Sturmfeder/)
  await click('switch')
 }
 await click('start')
 await snap('world')
 await p.keyboard.down('f')
 await p.waitForTimeout(150)
 await p.keyboard.press('Space');await p.keyboard.down('w')
 await p.waitForTimeout(120)
 await p.keyboard.press('q');await snap('jump')
 await p.keyboard.up('f');await p.keyboard.up('w')
 await p.keyboard.press('Escape')
 await click('guide');await p.waitForSelector('.skyGuide')
 await click('back');await click('menu')
 for(const i of [1,2]){
  await click('pack'+i);await click('start')
  await snap('view'+i);await p.keyboard.press('Escape');await click('menu')
 }
 await click('exit')
 await p.waitForSelector('#title:visible')
 assert.equal(await p.evaluate(()=>localStorage.getItem('pirate-legends-v3')),old)
 assert.deepEqual(errors,[])
 console.log('PASS sandbox · menu, actor, inputs, all three packs, no overwriting solo slot')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
