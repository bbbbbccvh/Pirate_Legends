import {Vector3} from 'three'
import {crown} from './crown.js'
import {dist,az,wrap,smooth} from './world.js'

// Each pirate reports only its own cumulative cannon hits. Combining those
// totals makes repeated or skipped network snapshots harmless.
export function huntAtReef(scene,shot,play,burst,toast,won){
 const boss={x:116,z:-76,name:'Korallenkrone',boss:true,maxhp:480,hp:480,damage:0,active:false,dead:false}
 let model,fire=0,seen=0,elapsed=0,round=0,flash=0,fade=0,other=0,warning=0
 function start(){
  if(boss.active)return
  boss.active=true;model=crown();scene.add(model)
  model.position.set(boss.x,-6,boss.z)
  toast('Korallenkrone · Beide Schiffe müssen treffen!',4)
 }
 function update(dt,t,state,remote,host){
  const r=remote?.hunt
  if(r?.active)start()
  if(!boss.active||fade>=1)return
  const b=state.boat,near=dist(b,boss)<96
  model.visible=dist(state,boss)<300
  if(boss.dead){
   fade=Math.min(1,fade+dt/3.3)
   model.position.y=-9*fade**2
   model.rotation.z=fade*.56
   model.userData.animate(t,0,1-fade)
   if(fade>=1)model.visible=false
   return
  }
  if(r){
   other=Math.max(other,r.damage)
   if(r.fire>seen){
    seen=r.fire
    if(model.visible&&dist(remote.boat,boss)<120){
     const muzzle=new Vector3(remote.boat.x,1.8,remote.boat.z)
     shot(muzzle,new Vector3(boss.x,2,boss.z),null,0,Math.max(.22,dist(muzzle,boss)/62),boss)
     play('cannon')
    }
   }
  }
  const hp=Math.max(boss.damage&&other?0:1,boss.maxhp-boss.damage-other)
  if(hp<boss.hp)flash=1
  boss.hp=hp
  if(hp===0){
   boss.dead=true
   burst(new Vector3(boss.x,2,boss.z),52,'gold');play('victory');won()
   return
  }
  const inReach=state.aboard&&near,partner=remote?.helm&&dist(remote.boat,boss)<96
  if(host){if(inReach||partner)elapsed+=dt*(hp<240?1.32:1)}
  else if(r)elapsed=r.elapsed
  const wave=Math.floor(elapsed/5)
  const wind=smooth(3.35,4.95,elapsed%5)
  const target=wave%2&&partner||!inReach&&partner?remote.boat:b
  model.rotation.y+=wrap(-az(boss,target)-model.rotation.y)*(1-Math.exp(-dt*3))
  model.position.y+=(-model.position.y+.18*Math.sin(t*1.6))*(1-Math.exp(-dt*4))
  flash=Math.max(0,flash-dt*3)
  model.userData.animate(t,wind,flash)
  if(wave>round){
   round=wave
   if(inReach){
    const from=new Vector3(boss.x,3.8,boss.z),a=az(boss,b)
    play('thunder')
    for(const n of hp<240?[-8,0,8]:[0]){
     shot(from.clone(),new Vector3(b.x+n*Math.cos(a),1,b.z+n*Math.sin(a)),boss,19,1.8)
    }
   }
  }
  warning=wind
 }
 return {boss,start,update,
  launch(){fire++},
  get label(){return boss.hp===1?'Beide müssen treffen':warning>.12?'Ausweichen!':boss.hp<240?'Dreifachsalve':'Korallenkrone'},
  snapshot(){return {active:boss.active,damage:boss.damage,fire,elapsed}},
  dispose(){boss.dead=true;model?.removeFromParent();model?.userData.dispose()}}
}
