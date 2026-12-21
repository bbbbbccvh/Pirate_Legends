const pw=require('playwright-core'),url=require('url')
;(async()=>{
let browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1280,height:720}})
page.on("pageerror",e=>console.log("error",e))
page.on("console",m=>console.log(m.type(),m.text().slice(0,2000)))
await page.goto(url.pathToFileURL('game.local.html').href)
await page.click('[data-a=new]')
await page.waitForSelector('#film:visible',{timeout:30000})
await page.keyboard.press('Space')
await page.evaluate(()=>{
 // Reproduce the same encounters on the scripted route on every test run.
 let seed=3417
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let g=testgame,s=g.state,K=g.keys,I=g.isles
 const tick=(n=1)=>g.step(n,1/30)
 const report=tag=>console.log(tag,'time',g.data.t.toFixed(1),[s.x,s.z,s.hp,s.boat.hp,s.chapter,s.gold,s.xp].map(Math.round).join(' '),g.interaction()?.label||'-')
 const d=(p,q=s)=>Math.hypot(p.x-q.x,p.z-q.z)
 function go(p,r=1.5,fire=false){
  let count=0
  while(d(p)>r&&count++<1100&&g.mode==='play'){
   K.clear()
   let a=Math.atan2(p.x-s.x,s.z-p.z)
   if(!s.aboard){s.angle=a;K.add('KeyW');K.add('ShiftLeft')}
   else{
    let b=Math.atan2(Math.sin(a-s.boat.a),Math.cos(a-s.boat.a))
    if(Math.abs(b)>.08)K.add(b<0?'KeyA':'KeyD')
    if(Math.abs(b)<.76)K.add('KeyW')
   }
   // A disabled ship may block the return leg. Confirm the second volley
   // just as a player would, since holding F deliberately preserves a prize.
   if(fire&&s.aboard&&count%21===0&&g.actors.enemies.some(e=>e.disabled&&d(e)<14))
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}))
   if(fire)K.add('KeyF')
   tick()
  }
  K.clear();if(count>1100||g.mode!=='play'){report('stuck: '+p.x+' / '+p.z);throw Error('time limit or died '+g.mode)}
 }
 function use(msg){report(msg);let i=g.interaction();if(!i)throw Error('missing '+msg);i.run();if(g.mode==='pause')g.close();tick(6)}
 function takeBoat(){go(s.boat,9.3);use('board ship');if(!s.aboard)throw Error('not aboard')}
 function port(){go(I[1],65,true);use('port');go(g.actors.npcs[0],2.7);use('mira')}
 function loot(i){
  go(I[i],I[i].r+11,true);use('land');
  go(I[i],1.7,true);K.add('KeyF');tick(120);K.clear();use('treasure')
 }
 tick(6);go(g.quest(),2.3);use('first');takeBoat();port()
 if(s.chapter!==2)throw Error('port')
 takeBoat()
 go({x:-130,z:-146},15,true)
 loot(2);takeBoat()
 go({x:-203,z:-154},15,true)
 loot(3);takeBoat()
 go({x:-209,z:-100},15,true)
 go({x:-146,z:-303},20,true)
 let boss=g.actors.enemies.find(e=>e.boss&&!e.type)
 go(boss,65,true)
 K.add('KeyF')
 let count=0
 while(!s.won.includes(0)&&count++<600&&g.mode==='play'){
  if(s.boat.hp<70&&s.wood&&s.boat.open){
     const b=s.boat
     const prior=[...K],slot=Math.log2(b.open&-b.open),wood=s.wood
     K.clear();g.heal()
     // As with the island legs, skip the walk but perform the repair with R.
     Object.assign(g.actors.stroll,{x:(slot<3?-1:1)*1.1*b.scale,z:[-3.85,-.95,3.55][slot%3]*b.scale})
     K.add('KeyR');tick(78);K.clear()
     if(s.wood!==wood-1)throw Error('Deck repair failed')
     window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG'}))
     K.clear();prior.forEach(k=>K.add(k))
  }
  tick(2)
 }
 K.clear();report('kraken')
 if(s.chapter!==5)throw Error('kraken')
 go({x:-144,z:-111},20,true);port()
 report('end');if(s.chapter!==6)throw Error('end')
 g.save()
})
await page.reload()
await page.click('[data-a=resume]')
await page.waitForSelector('#hud:visible')
console.log(await page.evaluate(()=>[testgame.state.chapter,testgame.state.gold,testgame.state.loot,testgame.state.won,testgame.state.patrol.length]))
}finally{await browser.close()}})()
