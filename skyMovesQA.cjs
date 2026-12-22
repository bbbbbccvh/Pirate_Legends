// Run from the game source folder with node skyMovesQA.cjs.
// Script the same input sets used by the game. A fixed clock keeps key timings reproducible.
const es=require('esbuild')
const assert=require('node:assert/strict')
const code=es.buildSync({entryPoints:['skymoves.js'],bundle:true,format:'cjs',write:false}).outputFiles[0].text
const shim={exports:{}}
new Function('module','exports',code)(shim,shim.exports)
const {skyMoves}=shim.exports,dt=1/120
function fresh(options={},mode=0){
 const park={start:{x:0,y:1,z:0},goal:{x:0,y:1,z:-95},platforms:[{x:0,z:0,y:1,w:60,d:230}],climbs:[],coins:[],stars:[],targets:[],update(){},...options}
 const log=[],run=skyMoves(park,mode,(kind,at,msg)=>log.push(msg||kind)),{p}=run
 const tick=(n=1)=>{for(let i=0;i<n;i++)run.step(dt,0)}
 const press=key=>run.pressed.add(key)
 const set=(...keys)=>{run.keys.clear();for(const key of keys)run.keys.add(key)}
 const wait=(ok,steps=400)=>{while(!ok()&&steps-->0)tick();assert.ok(ok(),'state timeout '+JSON.stringify({p,log}))}
 return {run,p,tick,press,set,wait,log}
}

{
 const {set,press,tick,wait,p,log}=fresh()
 set('KeyW')
 const heights=[]
 for(let i=0;i<4;i++){
  press('Space');tick()
  assert(!p.ground&&p.vy>0)
  wait(()=>p.vy<=0)
  heights.push(p.y-1)
  wait(()=>p.ground)
 }
 assert(heights[0]>2.8&&heights[0]<3.2)
 assert(heights[1]>heights[0]&&heights[2]>heights[1])
 assert.equal(heights[3],heights[0])
 assert(log.includes('Doppelsprung')&&log.includes('Dreifachsprung'))
 console.log('PASS progressive jump chain and reset',heights.map(v=>v.toFixed(2)))
}
{
 const back=fresh(),side=fresh(),far=fresh(),roll=fresh()
 back.set('KeyC');back.press('Space');back.tick()
 assert(back.p.mode==='flip'&&back.p.vz>4&&back.p.vy>16)
 side.set('KeyW');side.tick(30);side.set('KeyS');side.press('Space');side.tick()
 assert(side.p.mode==='flip'&&side.p.vz>4&&side.p.vy>16)
 far.set('KeyW','KeyC');far.press('Space');far.tick()
 assert(far.p.vz<-15&&far.p.vy>8)
 roll.set('KeyW');roll.press('KeyQ');roll.tick()
 assert(roll.p.mode==='roll'&&roll.p.vz<-12)
 console.log('PASS backflip, side flip, long jump, forward roll')
}
{
 for(const [key,aim] of [['KeyI','up'],['KeyK','down'],['KeyX','spin']]){
  const {run,press,tick,wait}=fresh()
  press(key);tick(18)
  assert(run.hat.on&&run.hat.aim===aim)
  wait(()=>!run.hat.on)
 }
 const {run,press,set,tick}=fresh({coins:[{x:0,y:2,z:-5}]})
 set('KeyF');press('KeyF');tick(145)
 assert(run.hat.on&&!run.hat.back&&run.coins.size===1)
 press('KeyF');tick(35)
 assert(!run.hat.on)
 console.log('PASS vertical and spin throws, hovering pickup and recall')
}
for(const warm of [0,30]){
 const {run,set,press,tick,wait,p}=fresh()
 set('KeyW');tick(warm);press('Space')
 if(warm)tick(12) // 100 ms delay between a running jump and a throw
 press('KeyF');tick()
 assert(run.hat.on)
 wait(()=>run.bounces>0)
 assert(p.vy>16)
 wait(()=>p.vy<=0)
 assert(p.y>6)
 wait(()=>p.ground)
 assert(!run.hat.on&&run.bounces===1)
}
console.log('PASS forward throw, cap boost and return from idle and a run')
{
 const {run,set,press,tick,wait,p}=fresh()
 set('KeyW');tick(30);press('Space');tick(32)
 press('KeyF');tick(18);press('KeyQ');tick()
 assert.equal(p.mode,'dive')
 wait(()=>run.bounces===1)
 assert(p.vy>16)
 tick(10);press('KeyQ');tick()
 assert.equal(p.mode,'dive','bounce must refresh dive')
 wait(()=>p.ground)
 assert.equal(run.bounces,1)
 console.log('PASS dive, cap bounce and second dive before landing')
}
{
 const {set,press,tick,wait,p,log}=fresh()
 set('KeyW');press('Space');tick(44)
 set('KeyC');press('KeyC');tick()
 assert.equal(p.mode,'pound')
 tick(21)
 assert(p.vy<-25)
 wait(()=>p.ground)
 set();press('Space');tick()
 assert(p.vy>18&&log.includes('Stampfsprung'))
 console.log('PASS ground pound and immediate boosted jump')
}
{
 const {p,press,tick,set,wait}=fresh({platforms:[{x:0,z:0,y:1,w:60,d:230},{x:0,z:-5,y:10,w:6,d:2}]})
 set('KeyW');press('Space');tick()
 wait(()=>p.mode==='wall')
 assert(p.z>-4&&p.vy>=-4.5)
 press('Space');tick()
 assert(p.vz>7&&p.vy>13)
 console.log('PASS wall collision, slide and kick away')
}
{
 const {set,tick,p,press,wait}=fresh({platforms:[{x:0,y:1,z:0,w:8,d:5}]})
 set('KeyW');tick(120)
 assert.equal(p.mode,'swim')
 const z=p.z
 tick(60)
 assert(p.z<z-2&&p.y<0&&p.y>-1)
 press('Space');tick()
 wait(()=>p.y>0)
 assert(p.vy>0&&!p.ground)
 console.log('PASS swimming and jumping out of the water')
}
{
 const {set,press,tick,p,wait}=fresh({climbs:[{x:0,y:1,z:-2,h:5}]})
 set('KeyW');wait(()=>p.mode==='climb')
 tick(60);assert(p.y>3)
 press('Space');tick()
 assert(p.vy>13&&p.vz<0)
 console.log('PASS pole climb and launch')
}
{
 const jewels=Array.from({length:5},(_,i)=>({x:0,y:2,z:-3*i-2}))
 const {run,set,tick,p,wait}=fresh({stars:jewels,goal:{x:0,y:1,z:-19}})
 set('KeyW');wait(()=>run.unlocked)
 assert.equal(run.gems.size,5)
 assert.equal(run.checkpoint.z,-14)
 wait(()=>run.done)
 const t=run.time
 tick(30);assert.equal(run.time,t)
 assert(p.z<-16)
 console.log('PASS jewel goal, checkpoint and finish lock')
}
{
 const cash=Array.from({length:25},(_,i)=>({x:0,y:2,z:-i-1}))
 const {run,set,wait}=fresh({coins:cash,goal:{x:0,y:1,z:-30}},1)
 set('KeyW');wait(()=>run.done)
 assert.equal(run.coins.size,25)
 const slow=fresh({goal:{x:0,y:1,z:0}},1)
 slow.tick(96*120)
 assert(slow.run.expired&&!slow.run.done)
 console.log('PASS coin goal, locked exit and timeout')
}
{
 const targets=[-4,-8,-12].map(z=>({x:0,y:1,z}))
 const {run,p,set,press,tick,wait}=fresh({targets,goal:{x:0,y:1,z:-18}},2)
 tick()
 for(const [i,pet] of run.pets.entries()){
  p.a=Math.atan2(pet.x-p.x,p.z-pet.z)
  press('KeyF');tick();wait(()=>p.pet===i)
  assert(!run.hat.on&&run.friends.has(i))
  press('KeyE');tick()
  assert.equal(p.pet,-1)
  assert(pet.sleep>0&&p.vy>0)
  wait(()=>p.ground)
 }
 assert.equal(run.friends.size,3)
 set('KeyW');wait(()=>run.done)
 console.log('PASS capture and release all three creatures and reach goal')
}
