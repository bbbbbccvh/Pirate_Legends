// Run from the repository root with node lootQA.cjs after building game.local.html with --dev.
// Fresh Chrome context, no access to the user's saves. Only travel legs are
// shortened. No damage, drop, equipment, AI or save-state values are injected.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('url')
const path=require('path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
  const file=pathToFileURL(path.resolve(__dirname,'game.local.html')).href
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,1200))})
  const boot=async fresh=>{
   await page.goto(file)
   await page.waitForFunction(()=>window.testgame,{},{timeout:10000})
   await page.click('[data-a='+(fresh?'new':'resume')+']')
   if(fresh){
    await page.waitForSelector('#film:visible',{timeout:30000})
    await page.waitForSelector('#load',{state:'hidden'})
    await page.keyboard.press('Space')
   }
   await page.waitForSelector('#hud:visible',{timeout:30000})
   await page.waitForSelector('#load',{state:'hidden'})
   await page.evaluate(()=>{
    const g=window.testgame,K=g.keys,s=g.state
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
    const assert=(v,msg)=>{if(!v)throw Error(msg+' '+JSON.stringify({t:g.data.t,x:s.x,z:s.z,hp:s.hp,hull:s.boat.hp,mode:g.mode,prompt:g.interaction()?.label}))}
    const step=(n=1)=>{
     g.step(n,1/45)
     assert(g.mode==='play','unexpected pause, death or dialogue')
    }
    const until=(fn,n=500,msg='timeout')=>{for(let i=0;i<n&&!fn();i++)step();assert(fn(),msg)}
    const key=(letter,down=true)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'Key'+letter,key:letter.toLowerCase(),bubbles:true}))
    const tap=letter=>{key(letter);key(letter,false)}
    const use=(msg)=>{assert(msg.test(g.interaction()?.label),'wanted '+msg);tap('E');step()}
    const tele=(x,z,a=0)=>{K.clear();g.tele(x,z,a);step(2)}
    const ship=()=>g.actors.enemies.filter(e=>!e.boss&&!e.dead&&!e.flag&&!e.disabled&&e.i%3===0)
     .sort((a,b)=>dist(s,a)-dist(s,b))
     .find(e=>g.isles.every(a=>dist(a,e)>a.r+36)&&g.actors.enemies.every(v=>v===e||dist(v,e)>92))
    const disarm=e=>{
     assert(e,'need an isolated patrol')
     tele(e.x+16.9,e.z,-Math.PI/2)
     key('F')
     until(()=>e.disabled,380,'no disabling volley')
     const hp=e.hp
     step(94)
     key('F',false)
     assert(!e.dead&&hp>0&&e.hp===hp,'held fire auto-sank disabled ship')
     tele(e.x+14.2,e.z,-Math.PI/2)
     assert(dist(s,e)<20,'boarding range')
     console.log('PASS disabled',e.i,'hp',e.hp,'/',e.maxhp)
    }
    const bodies=()=>{let names=[];g.actors.hero.parent.traverse(o=>{if(/^Corsair [56]$/.test(o.name)&&o.visible)names.push(o)});return names}
    window.Q={g,K,s,dist,assert,step,until,key,tap,use,tele,ship,disarm,bodies}
   })
  }
  await boot(true)
  const voyage=await page.evaluate(()=>{
   const {g,s,dist,assert,step,until,key,tap,use,tele,ship,disarm,bodies}=Q
   tele(s.boat.x+5.4,s.boat.z)
   use(/An Bord/)
   let a=g.isles[2]
   tele(a.x,a.z+a.r+11)
   use(/Anlegen/)
   assert(!s.aboard&&g.ground(s)>0,'shore arrival')
   const guard=g.actors.foes.find(v=>v.i===a.i)
   key('W')
   until(()=>dist(guard,s)<2.78,450,'walk to cave guard')
   key('W',false)
   until(()=>guard.wind>.2&&guard.wind<.37,180,'guard windup')
   const hp=s.hp
   key('X');step(10);key('X',false)
   assert(s.hp===hp&&guard.stun>.55,'perfect parry failed')
   key('F')
   until(()=>s.kills.includes(a.i),270,'land foe survived')
   key('F',false)
   const f=s.fallen.find(v=>v.i===a.i)
   assert(f&&bodies().includes(guard.model),'land enemy disappeared')
   const before=guard.model.children[0].position.y
   step(90)
   assert(guard.model.children[0].position.y<before-.18&&guard.model.visible,'missing defeat animation')
   const gold=s.gold
   tap('B');tap('B');step(2)
   assert(f.looted&&s.gold===gold+35,'land loot missing or duplicated')
   console.log('PASS landfall, parry, duel, body and single pickup')
   tele(s.boat.x+5.3,s.boat.z)
   use(/An Bord/)
   const e=ship()
   disarm(e)
   use(/Schiff entern/)
   let p=g.actors.challenge
   assert(p&&p.ship===e&&e.left===1,'missing captain')
   const rival=p.rival
   key('F')
   until(()=>e.cleared,500,'captain survived')
   key('F',false)
   step(86)
   assert(e.model.children.includes(rival)&&e.defeated.length===1&&rival.visible,'deck body disappeared')
   assert(!e.dead&&!e.lootMask&&g.data.challenge,'auto-looted or despawned prize')
   let startGold=s.gold,wood=s.wood,fruit=s.fruit,pearls=s.pearls
   use(/Vorr.te/)
   assert(e.lootMask===1&&s.gold===startGold+53&&s.wood===wood+5&&s.fruit===fruit+3,'first chest')
   tap('G');step(3)
   assert(!g.data.challenge&&s.aboard&&!e.dead,'left deck')
   g.save()
   console.log('PASS boarding, deck body, untouched prize and partial looting')
   return {id:e.i,land:a.i,startGold,pearls,boarded:s.boarded}
  })
  await boot(false)
  const wreck=await page.evaluate(v=>{
   const {g,s,assert,step,until,key,tap,use,tele}=Q
   const e=g.actors.enemies.find(f=>f.i===v.id&&!f.boss)
   assert(e&&e.cleared&&e.lootMask===1&&e.defeated.length===1,'cleared ship reset after load')
   assert(e.model.children.some(c=>/^Corsair [56]$/.test(c.name)),'restored deck body missing')
   assert(s.fallen.some(f=>f.i===v.land&&f.looted)&&!g.actors.foes.some(f=>f.i===v.land),'land foe respawned')
   tele(e.x+14,e.z,-Math.PI/2)
   use(/Prise durchsuchen/)
   assert(!g.actors.challenge.rival&&s.boarded===v.boarded,'crew respawned')
   key('W')
   until(()=>/Kapit.nstruhe/.test(g.interaction()?.label),140,'walk across deck to second chest')
   key('W',false)
   use(/Kapit.nstruhe/)
   assert(e.lootMask===3&&s.gold===v.startGold+170&&s.pearls===v.pearls+3&&s.plundered===1,'second chest')
   console.log('PASS saved bodies, prize, walking to second chest')
   const n=s.cargo.length
   use(/versenken/)
   assert(g.actors.seabed.sinking.some(f=>f.e===e)&&e.model.parent&&e.dead&&!g.data.challenge,'missing ship sinking')
   step(95)
   assert(e.model.parent&&e.model.position.y<-.15&&Math.abs(e.model.rotation.z)>.02,'no gradual list or sink')
   step(130)
   assert(s.cargo.length===n+1&&s.spars.length===1&&e.model.parent,'first floating barrel')
   step(263)
   assert(!e.model.parent&&s.cargo.length===n+1,'hull failed to finish sinking')
   g.save()
   console.log('PASS scuttling, gradual sink and persistent barrel')
   return {id:v.id,land:v.land,x:e.x,z:e.z}
  },voyage)
  const pending=async(p)=>{
   const {g,s,assert,step,until,key,tap,tele,ship,disarm,dist,bodies}=Q
   assert(!g.actors.enemies.some(e=>e.i===p.id&&!e.boss),'scuttled ship respawned')
   assert(s.cargo.some(o=>dist(o,p)<9)&&s.spars.length===1,'barrel or wreckage lost on load')
   tele(p.x+14,p.z)
   let n=s.cargo.length,haul=s.hauled||0,gold=s.gold
   tap('B');step(15);tap('B')
   assert(g.actors.seabed.haul&&s.cargo.length===n,'missing animated cast')
   step(69)
   assert(!g.actors.seabed.haul&&s.cargo.length===n-1&&s.hauled===haul+1&&s.gold>gold,'double-hook or missing loot')
   console.log('PASS reload cargo, cast, pull, rewards and repeat prevention')
   const e=ship()
   disarm(e)
   n=s.cargo.length
   key('F')
   until(()=>e.dead,220,'finish damaged ship')
   key('F',false)
   step(15)
   assert(e.model.parent&&g.actors.seabed.pending().length===1,'pending ship missing')
   g.save()
   return {id:e.i,x:e.x,z:e.z,amount:3+e.i%3,before:n,land:p.land}
  }
  await boot(false)
  const second=await page.evaluate(pending,wreck)
  await boot(false)
  await page.evaluate(v=>{
   const {s,g,assert,step,dist,tap,tele,bodies}=Q
   assert(s.cargo.length===v.before+v.amount&&s.spars.length===2,'sinking reload failed to release whole cargo')
   assert(s.cargo.filter(p=>dist(p,v)<11).length===v.amount,'incorrect cannon cargo')
   assert(!s.unsalvaged?.length,'pending cargo duplicated')
   console.log('PASS cannon sink and mid-sink reload',v.amount,'barrels')
   tele(v.x+11,v.z)
   for(let j=0;j<v.amount;j++){tap('B');step(84)}
   assert(s.hauled===1+v.amount,'multiple floating barrels')
   const island=g.isles[v.land]
   tele(island.x,island.z+island.r+11)
   Q.use(/Anlegen/)
   const f=s.fallen.find(f=>f.i===v.land)
   tele(f.x,f.z+2)
   assert(bodies().some(b=>dist(b.position,f)<.1),'restored land body missing')
   const gold=s.gold
   tap('B');step(1)
   assert(s.gold===gold,'duplicated bag upon reloading')
   console.log('PASS multiple hooks and restored land body with empty bag')
  },second)
  if(errors.length)throw Error(errors.join('\n'))
  console.log('loot QA complete')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
