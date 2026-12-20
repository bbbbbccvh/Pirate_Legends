// Offline simulated second act. Travel between islands is skipped, except the
// eight-gate trial. No runtime, item, damage or flag modifications after entry.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('url')
const path=require('path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const errors=[]
  const page=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,600))})
  const file=pathToFileURL(path.resolve(__dirname,'game.local.html')).href
  async function boot(fresh=false){
   await page.goto(file)
   await page.click('[data-a='+(fresh?'new':'resume')+']',{timeout:12000})
   if(fresh){
    await page.waitForSelector('#film:visible',{timeout:30000})
    await page.waitForSelector('#load',{state:'hidden'})
    await page.keyboard.press('Space')
   }
   await page.waitForSelector('#hud:visible',{timeout:30000})
   await page.waitForSelector('#load',{state:'hidden'})
   await page.evaluate(()=>{
    const g=testgame,s=g.state,K=g.keys,I=g.isles,b=s.boat
    const info=()=>JSON.stringify({chapter:s.chapter,mode:g.mode,gold:s.gold,hp:s.hp,hull:b.hp,x:s.x,z:s.z,goal:g.quest()?.name,prompt:g.interaction()?.label,modal:document.querySelector('.panel h2')?.textContent})
    const check=(v,why)=>{if(!v)throw Error(why+' '+info())}
    const tick=(n=1)=>g.step(n,1/30)
    const key=(ch,d=true)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:'Key'+ch,key:ch.toLowerCase(),bubbles:true}))
    const tap=ch=>{key(ch);key(ch,false)}
    const tele=(x,z,a=0)=>{K.clear();g.tele(x,z,a);tick(3)}
    const use=(pattern)=>{check(pattern.test(g.interaction()?.label||''),'expected '+pattern);tap('E')}
    const act=(id)=>{
     let el=document.querySelector('[data-a="'+id+'"]')
     check(el&&!el.disabled,'button '+id+' missing or disabled')
     el.click()
    }
    const next=(n)=>{
     check(s.chapter===n,'expected chapter '+n)
     if(g.mode==='pause')g.close()
     tick(3)
     if(n<20)check(g.quest(),'missing next destination')
     console.log('PASS chapter',n-1,'→',n,'target',g.quest()?.name||g.quest()?.i||'-')
    }
    function board(){
     if(s.aboard)return
     tele(b.x+5.25,b.z)
     use(/An Bord/);tick()
     check(s.aboard,'not aboard')
    }
    function land(i){
     board()
     const a=I[i]
     tele(a.x,a.z+a.r+10)
     use(/Anlegen/);tick()
     check(!s.aboard,'not ashore')
    }
    function talk(i,role=0){
     const n=g.actors.npcs.find(n=>n.port===i&&n.role===role)
     check(n,'missing NPC on island '+i)
     tele(n.x,n.z+1.6)
     use(/sprechen/)
     check(g.mode==='pause','no dialogue')
    }
    function repair(){
     if(s.aboard){
      if(b.hp<95&&s.wood&&b.open&&!g.actors.challenge){
       const prior=[...K],slot=Math.log2(b.open&-b.open),wood=s.wood
       K.clear();g.heal()
       // As with the island legs, skip the walk but perform the repair with R.
       Object.assign(g.actors.stroll,{x:(slot<3?-1:1)*1.1*b.scale,z:[-3.85,-.95,3.55][slot%3]*b.scale})
       K.add('KeyR');tick(78);K.clear()
       if(s.wood!==wood-1)throw Error('Deck repair failed')
       window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG'}))
       K.clear();prior.forEach(k=>K.add(k))
      }
     }else if(s.hp<65&&s.fruit)tap('R')
    }
    function lock(i,n){
     land(i)
     let p=g.quest()
     check(p.i===i,'wrong altar')
     tele(p.x,p.z)
     use(/Runen/)
     check(g.mode==='play','guard should block runes')
     key('F')
     for(let j=0;j<200&&!s.kills.includes(i)&&g.mode==='play';j++){repair();tick()}
     key('F',false)
     check(s.kills.includes(i),'guard undefeated')
     use(/Runen/)
     act('rune0')
     check(s.chapter===n,'wrong code bypassed lock')
     act('rune1');act('rune2');act('rune0')
     next(n+1)
    }
    function sink(t){
     board()
     check(t&&!t.dead,'missing target ship')
     const other=g.actors.enemies.filter(e=>e!==t)
     let spot
     for(let a=0;a<6.28;a+=.25){
      let x=t.x+Math.sin(a)*23,z=t.z+Math.cos(a)*23
      if(I.every(i=>Math.hypot(i.x-x,i.z-z)>i.r+18)&&other.every(e=>Math.hypot(e.x-x,e.z-z)>26)){spot={x,z};break}
     }
     tele(spot?.x??t.x+17,spot?.z??t.z)
     let disabled=false
     key('F')
     for(let j=0;j<1200&&!t.dead&&g.mode==='play';j++){
      if(t.disabled&&!disabled){
       check(t.hp>0,'unrecoverable disabled ship')
       key('F',false);tick(4);key('F');disabled=true
      }
      repair();tick()
     }
     key('F',false)
     check(t.dead,'unable to sink '+t.name)
     if(!t.boss)check(disabled,'no chance to board '+t.name)
    }
    function claim(flag){
     let t=g.actors.enemies.find(v=>v.flag===flag)
     sink(t)
     for(let i=0;i<130;i++){repair();tick()}
     let barrel=s.cargo.find(v=>v.story===flag)
     check(barrel&&barrel.kind===3,'quest barrel missing '+flag)
     check(g.quest()===barrel,'quest marker did not follow floating barrel')
     tele(barrel.x,barrel.z)
     tap('B')
     for(let i=0;i<62;i++){repair();tick()}
     check(s[flag]&&!s.cargo.some(o=>o.story===flag),'quest barrel not retrieved')
     console.log('PASS Wurfhaken',flag)
    }
    function race(){
     board()
     const gate=g.quest()
     tele(gate.x,gate.z-32,Math.PI)
     let count=0
     while(s.chapter===12&&count++<2400&&g.mode==='play'){
      const p=g.quest(),a=Math.atan2(p.x-b.x,b.z-p.z)-b.a
      const yaw=Math.atan2(Math.sin(a),Math.cos(a))
      K.clear()
      if(Math.abs(yaw)>.085)K.add(yaw<0?'KeyA':'KeyD')
      if(Math.abs(yaw)<.85)K.add('KeyW')
      repair();tick()
     }
     K.clear()
     check(s.record>0&&s.record<=85,'gate sequence failed '+JSON.stringify(s.race))
     console.log('PASS gate race',s.record.toFixed(2)+'s')
    }
    window.voyage={g,s,K,I,b,info,check,tick,key,tap,tele,use,act,next,board,land,talk,repair,lock,sink,claim,race}
   })
  }
  await boot(true)
  await page.evaluate(()=>{
   const {s,g,land,talk,next,board,tele,use,tick,check,lock,claim,race,act,sink}=voyage
   s.chapter=6
   land(16);talk(16);next(7)
   board();let p=g.quest()
   tele(p.x+12,p.z);use(/Jaro/);next(8)
   land(17);p=g.quest()
   tele(p.x,p.z+.9);use(/Wachturm/);tick(110)
   check(s.towers.includes(17),'tower not climbed');next(9)
   lock(18,9)
   claim('brief');next(11)
   land(20);talk(20);next(12)
   race();next(13)
   lock(22,13)
   land(25);talk(25);next(15)
   talk(25,2);act('gun');g.close()
   sink(g.quest());next(16)
   lock(29,16)
   land(30);g.save()
  })
  let branch=await page.evaluate(()=>localStorage.getItem('pirate-legends-v3'))
  for(let second of [false,true]){
   if(second){
    await page.goto('about:blank')
    await page.goto(file)
    await page.evaluate(data=>localStorage.setItem('pirate-legends-v3',data),branch)
   }
   await boot()
   await page.evaluate(second=>{
    const {g,s,b,land,talk,next,check,act,sink,claim,tick,tele,use,key,tap,repair}=voyage
    check(s.chapter===17&&s.brief&&s.towers.includes(17)&&s.record,'campaign save not restored')
    talk(30);act(second?'fight':'treaty');next(18)
    const guards=g.actors.enemies.filter(e=>e.flag==='escort')
    check(guards.length===(second?2:1),'alliance did not change fleet')
    for(let e of guards)sink(e)
    if(!second)claim('crown')
    else{
     const target=g.actors.enemies.find(v=>v.flag==='crown')
     check(target,'flagship missing')
     tele(target.x+16,target.z)
     key('F')
     for(let i=0;i<650&&!target.disabled&&g.mode==='play';i++){repair();tick()}
     key('F',false)
     check(target.disabled&&!target.dead,'flagship boarding opportunity')
     tele(target.x+14,target.z)
     use(/Schiff entern/)
     check(target.left===3,'flagship defenders')
     key('F')
     for(let i=0;i<650&&!target.cleared&&g.mode==='play';i++){repair();tick()}
     key('F',false)
     check(target.defeated?.length===3&&target.cleared,'duel against flagship crew')
     use(/Vorr.te/)
     check(!s.crown&&target.lootMask===1,'must loot second chest')
     key('A');tick(13);key('A',false)
     key('W')
     for(let i=0;i<120&&!/Kapit.nstruhe/.test(g.interaction()?.label);i++)tick()
     key('W',false)
     use(/Kapit.nstruhe/)
     check(s.crown&&target.sealTaken&&target.lootMask===3,'boarding objective')
     tick()
     console.log('PASS boarded flagship, all three defenders and both chests')
    }
    next(19)
    if(second){tap('G');tick();check(!g.actors.challenge,'leave captured flagship')}
    land(1);talk(1)
    let hp=b.hp
    act(second?'keep':'free');next(20)
    check(s.ending===(second?'Hüter des Lichts':'Freie Strömung'),'ending not recorded')
    if(second)check(b.hp===hp+80,'hull bonus missing')
    g.save()
    console.log('PASS ending',s.ending)
   },second)
   await boot()
   await page.evaluate(()=>{let {s,check}=voyage;check(s.chapter===20&&s.crown&&s.ending,'final save lost')})
  }
  if(errors.length)throw Error(errors.join('\n'))
  console.log('PASS both final choices and saved endpoints')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
