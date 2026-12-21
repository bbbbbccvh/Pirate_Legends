const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({viewport:{width:1024,height:660},offline:true}),errors=[]
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>{if(errors.length<3)console.error(e.message);errors.push(e.message)})
 async function click(id){await p.click('[data-a='+id+']')}
 try{
  const release=process.argv[2]
  await p.goto(pathToFileURL(release||'game.local.html').href)
  await click('city')
  await p.waitForFunction(()=>document.querySelector('#action').innerText.includes('Lotsin'))
  await p.keyboard.press('e')
  await p.waitForSelector('.dialogue')
  await p.keyboard.press('Escape')
  await p.keyboard.press('m')
  await p.waitForSelector('#chart')
  await p.click('#landDetails')
  await p.waitForSelector('.khRows')
  const n=await p.locator('.khRows button').count()
  assert(n>=19,'mission list too short')
  console.log('PASS city landing and first quest, map entries',n)
  await p.keyboard.press('Escape')
  if(!release){
   await p.evaluate(()=>{
    const g=testgame,units=g.realm.guard.units
    if(units.length!==241)throw Error('Missing units')
    for(const [x,z] of [[3185,-650],[3415,-650],[3185,-850],[3415,-850]]){
     g.tele(x,z+2);g.step(4)
     const a=g.interaction()
     if(!a?.label.includes('sabotieren'))throw Error('Cannot sabotage '+a?.label)
     a.run()
    }
    const f=units[240];g.tele(f.x,f.z+1.6);g.step(5)
    if(!g.actors.foes.includes(f)||f.hp!==1850)throw Error('boss locked')
    g.keys.add('KeyF');g.step(24);g.keys.clear()
    if(f.hp<=0||f.hp>=1850)throw Error('first volley '+f.hp)
    console.log('boss',f.hp)
    g.save()
   })
   console.log('PASS 240 defenders, all four depots and live boss damage')
   await p.reload();await click('resume')
   await p.waitForFunction(()=>testgame.mode==='play'&&testgame.state.realm.depots===15)
   assert(await p.evaluate(()=>testgame.realm.guard.units[240].hp<1850))
   console.log('PASS persistent garrison')
  }
  await p.keyboard.press('l')
  await p.waitForFunction(()=>document.querySelector('#goal').innerText.includes('Truhe'))
  assert.deepEqual(errors,[]); console.log('PASS return to the archipelago')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
