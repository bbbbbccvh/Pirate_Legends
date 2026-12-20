// Two isolated profiles, two real rooms. Skip travel and inject the outcomes
// of the battles, but use the actual chest, quest, network and save paths.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=pathToFileURL('game.local.html').href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const pages=[],errors=[],saved=[]
 const both=fn=>Promise.all(pages.map(fn))
 const readSave=p=>p.evaluate(()=>localStorage.getItem('pirate-legends-v3'))
 function openChest(){
  const g=testgame,o=g.actors.trophies.find(t=>t.i===0)
  g.tele(o.x,o.z)
  const action=g.interaction()
  if(!action?.label.includes('Truhe'))throw Error('Missing wreck chest: '+action?.label)
  action.run()
 }
 async function profile(i){
  const ctx=await browser.newContext({viewport:{width:960,height:600}})
  const p=await ctx.newPage()
  pages.push(p)
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>errors.push(i+' '+e.message))
  await p.goto(file)
  await p.click('[data-a=new]')
  await p.waitForFunction(()=>testgame.mode==='intro'&&document.getElementById('load').hidden)
  await p.evaluate(()=>testgame.handle('skip'))
  await p.evaluate(openChest)
  await p.evaluate(i=>{
   const g=testgame
   g.close()
   g.state.gold=723+i
   g.handle('main')
  },i)
  saved[i]=await readSave(p)
  assert.equal(JSON.parse(saved[i]).chapter,1)
  assert.equal(JSON.parse(saved[i]).gold,723+i)
  return p
 }
 async function room(host,guest){
  await both(p=>p.click('[data-a=online]'))
  await host.click('[data-a=host]')
  await host.waitForFunction(()=>/^[A-Z2-9]{8}$/.test(document.querySelector('#roomCode')?.textContent.trim()||''))
  await guest.fill('#joinCode',(await host.textContent('#roomCode')).trim())
  await guest.click('[data-a=join]')
  await both(p=>p.waitForFunction(()=>testgame.mode==='play'&&testgame.remote?.active))
  for(const p of pages){
   assert.deepEqual(await p.evaluate(()=>{
    const g=testgame,s=g.state
    return [g.coop(),g.actors.storySet.pack(),s.chapter,s.gold,s.loot,g.quest()?.i,!!s.crownWon]
   }),[true,0,0,20,[],0,false])
  }
 }
 async function checkChapter(mask){
  await both(p=>p.waitForFunction(n=>testgame.actors.storySet.pack()===n,mask))
 }
 async function leave(){
  await both(p=>p.evaluate(()=>{testgame.save();testgame.handle('main')}))
  await both(p=>p.waitForSelector('[data-a=resume]:visible'))
  const current=await both(readSave)
  for(let i=0;i<pages.length;i++)assert(current[i]===saved[i],'Coop changed solo slot '+i)
 }
 try{
  const a=await profile(0),b=await profile(1)
  await room(a,b)
  await b.evaluate(openChest)
  await checkChapter(1)
  for(const p of pages)assert(await p.evaluate(()=>testgame.state.loot.includes(0)&&testgame.quest()?.uid>0))
  console.log('PASS guest opened a common wreck chest, shared ship objective')
  await a.evaluate(()=>{testgame.state.boarded++})
  await checkChapter(3)
  await b.evaluate(()=>{testgame.actors.storySet.merge(4)})
  await checkChapter(7)
  await a.evaluate(()=>{testgame.state.crownWon=true})
  await checkChapter(15)
  await b.evaluate(()=>{
   const g=testgame,n=g.quest()
   if(n?.name!=='Mira Venn')throw Error('Missing Mira objective')
   g.tele(n.x,n.z)
   g.interaction().run()
   g.close()
  })
  await checkChapter(31)
  for(const p of pages)assert(await p.evaluate(()=>!testgame.quest()&&testgame.actors.storySet.journal().includes('Konvoi gerettet')))
  await leave()
  console.log('PASS shared five-chapter completion, both solo saves unchanged')
  await room(b,a)
  await leave()
  console.log('PASS fresh campaign when creating or joining a second room')
  await both(p=>p.click('[data-a=resume]'))
  await both(p=>p.waitForFunction(()=>testgame.mode==='play'))
  for(const [i,p] of pages.entries()){
   assert.deepEqual(await p.evaluate(()=>{
    const g=testgame,s=g.state
    return [g.coop(),s.chapter,s.gold,s.loot,g.quest()?.name]
   }),[false,1,723+i,[0],'Mira Venn'])
  }
  assert.deepEqual(errors,[])
  console.log('PASS both solo stories resumed at their own saved progress')
 }catch(error){
  for(const p of pages)console.error(await p.evaluate(()=>{
   const g=window.testgame
   return {mode:g?.mode,chapter:g?.state?.chapter,cooperation:g?.actors?.storySet?.pack?.(),connected:!!g?.remote,status:document.querySelector('#netStatus')?.textContent}
  }).catch(()=>null))
  if(errors.length)console.error(errors)
  throw error
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
