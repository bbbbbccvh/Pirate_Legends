// Accelerations in metres per second. Fixed steps keep a fast dive from
// skipping a thin landing surface, even on a slower phone.
const {hypot,min,max,sin,cos,atan2,PI,abs}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
const approach=(a,b,n)=>a+max(-n,min(n,b-a))
const over=(p,b,r=0)=>abs(p.x-b.x)<=b.w*.5+r&&abs(p.z-b.z)<=b.d*.5+r
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const spirits=['Springkrabbe','Windrochen','Donnerkäfer']
export function skyMoves(park,mode,fx){
 const {start,platforms,terrain}=park
 const p={...start,a:0,vx:0,vy:0,vz:0,ground:true,mode:'idle',hearts:3,pet:-1}
 const pets=park.targets.map((a,i)=>({...a,base:{...a},kind:i%3,sleep:0}))
 const hat={on:false},keys=new Set(),pressed=new Set(),gems=new Set(),coins=new Set(),friends=new Set()
 const run={p,hat,pets,gems,coins,friends,keys,pressed,time:0,done:false,expired:false,checkpoint:{...start},bounces:0}
 let dive=0,roll=0,stomp=0,throwing=0,wall=0,nx=0,nz=0,coyote=0,queue=0,chain=0,hop=0
 let recoil=0,stun=0,flip=0,spin=0,kick=0,block=null,pole=null,ignorePole=0,blink=0,skid=0
 let canDive=true,bounced=false,hadWater=false,inertia=0,wallLock=0,threwAir=false
 const hold=(...codes)=>codes.some(k=>keys.has(k))
 const tap=(...codes)=>codes.some(k=>pressed.has(k))
 const own=()=>pets[p.pet]?.kind
 function floor(at,roof=at.y+.1){
  let y=terrain?max(0,terrain(at)):0
  for(const b of platforms)if(over(at,b)&&b.y<=roof&&b.y>y)y=b.y
  return y
 }
 function release(){
  if(p.pet<0)return
  pets[p.pet].sleep=1.6;p.pet=-1
  impulse(11);fx('discovery',p,'Zurück an Deck')
 }
 function respawn(home=false){
  if(home)run.checkpoint={...start}
  Object.assign(p,run.checkpoint,{a:0,vy:0,vx:0,vz:0,pet:-1,ground:true,hearts:3,mode:'idle',phase:0,blink:0})
  hat.on=false;pole=block=null
  dive=roll=flip=spin=stomp=throwing=skid=stun=queue=wall=kick=0
  chain=hop=coyote=inertia=wallLock=ignorePole=recoil=0
  canDive=true;hadWater=threwAir=bounced=false;blink=1;run.reset=true
 }
 function impulse(v,vel=0,turn=p.a){
  block=pole=null;coyote=queue=dive=roll=stomp=0
  p.vy=v;p.ground=false
  if(vel){p.vx=sin(turn)*vel;p.vz=-cos(turn)*vel;p.a=turn;inertia=.36}
 }
 function launch(aim){
  if(p.pet>=0)return
  if(hat.on){hat.back=true;return}
  Object.assign(hat,{on:true,back:false,age:0,a:p.a,x:p.x,y:p.y+1.6,z:p.z,ox:p.x,oy:p.y+1.6,oz:p.z,aim,range:5.4+(p.ground?min(3.2,hypot(p.vx,p.vz)*.287):0)})
  throwing=.26
  if(!p.ground&&!threwAir){p.vy=max(p.vy,2.4);threwAir=true}
  if(aim==='spin')spin=.45
  fx('sword',hat)
 }
 function fly(dt){
  if(!hat.on)return
  const h=hat
  h.age+=dt
  const hover=hold('KeyF','Mouse','KeyX','KeyI','KeyK')
  if(!h.back&&h.age>(hover?2.45:h.aim==='spin'?.72:1.04))h.back=true
  if(h.back){
   const dx=p.x-h.x,dy=p.y+1.6-h.y,dz=p.z-h.z,d=hypot(dx,dy,dz)
   const f=min(1,dt*30/max(.01,d))
   h.x+=dx*f;h.y+=dy*f;h.z+=dz*f
   if(d<.32||f===1)h.on=false
   return
  }
  const u=min(1,h.age/.26),k=1-(1-u)**2
  if(h.aim==='spin'){
   const a=h.a+h.age*PI*3.65
   h.x=p.x+sin(a)*3.25*k;h.z=p.z-cos(a)*3.25*k;h.y=p.y+1+.3*cos(a)
  }else{
   const d=h.aim==='forward'?h.range:1.34
   h.x=h.ox+sin(h.a)*k*d;h.z=h.oz-cos(h.a)*k*d
   h.y=h.oy+(h.aim==='up'?5.5:h.aim==='down'?-5.25:-.68)*k+.19*sin(PI*u)+.045*sin(h.age*9)
  }
  for(const b of platforms)if(over(h,b)&&h.y<b.y&&h.y>(b.bottom??-2)){
   if(h.aim==='down')h.y=b.y+.05
   else h.back=true
  }
  if(terrain){
   const y=terrain(h)
   if(h.aim==='down'&&h.y<y+.06)h.y=y+.06
   else if(h.aim==='forward'&&h.y>=y-.55)h.y=max(h.y,y+.22)
   else if(h.y<y)h.back=true
  }
  if(h.y<.03)h.back=true
 }
 function collect(){
  const near=(o,r)=>hypot(o.x-p.x,o.z-p.z,o.y-p.y-.86)<r||hat.on&&hypot(o.x-hat.x,o.y-hat.y,o.z-hat.z)<1.07
  park.coins.forEach((v,i)=>{
   if(!coins.has(i)&&near(v,1.14)){
    coins.add(i);fx('coin',v)
    if(coins.size%10===0)p.hearts=min(3,p.hearts+1)
   }
  })
  park.stars.forEach((v,i)=>{
   if(!gems.has(i)&&near(v,1.28)){
    gems.add(i);fx('chest',v,'Himmelsstein · '+gems.size+' / '+park.stars.length)
    const b=platforms.find(b=>over(v,b)&&!b.moving&&abs(b.y-v.y)<2.5)
    if(b)run.checkpoint={x:v.x,y:b.y,z:v.z}
    else if(terrain&&terrain(v)>=0)run.checkpoint={x:v.x,y:terrain(v),z:v.z}
   }
  })
  if(park.free)return
  const met=mode===0?gems.size>=5:mode===1?coins.size>=25:friends.size>=3
  run.unlocked=met
  if(dist(p,park.goal)<2.15&&abs(p.y-park.goal.y)<2.55&&recoil<=0){
   if(met){run.done=true;fx('victory',p,'Ziel erreicht!')}
   else{recoil=2;fx('bell',park.goal,'Sammle zuerst die fehlenden Ziele.')}
  }
 }
 function creatures(dt,prev){
  for(const [i,v] of pets.entries()){
   if(p.pet===i)continue
   v.sleep=max(0,v.sleep-dt)
   const a=i+run.time*.88
   v.x=v.base.x+sin(a)*.95;v.z=v.base.z+sin(a*2)*.44;v.a=atan2(cos(a),-cos(a*2))
   if(v.sleep>0)continue
   if(terrain&&dist(p,v)<70)v.y=floor(v,v.base.y+.55)
   if(hat.on&&!hat.back&&dist(v,hat)<1.26&&abs(v.y+.74-hat.y)<1.4){
    p.pet=i;friends.add(v.kind);hat.on=false
    Object.assign(p,{x:v.x,y:v.y+.05,z:v.z,ground:false,vx:0,vy:0,vz:0})
    p.hearts=3;dive=roll=stomp=flip=spin=throwing=inertia=wall=wallLock=stun=queue=0
    canDive=true;bounced=threwAir=false;blink=1.2;block=pole=null
    fx('discovery',p,spirits[v.kind]+' übernommen · E zurück');break
   }
   if(dist(p,v)>1.16||abs(p.y-v.y)>.99||p.pet>=0)continue
   if((prev>v.y+.68&&p.vy<=0)||roll||dive||spin){
    v.sleep=4;impulse(14.8);canDive=true;fx('hit',v,'Sprungtreffer')
   }else if(!blink){
    blink=1.5;stun=.26;p.hearts--;fx('hurt',p)
    const a=atan2(p.x-v.x,v.z-p.z)
    impulse(7.5,8,a)
    if(!p.hearts)respawn()
   }
  }
 }
 function step(dt,yaw){
  if(run.done||run.expired)return
  run.time+=dt
  if(!park.free&&mode===1&&run.time>=95){run.expired=true;return}
  const bx=block?.x,by=block?.y,bz=block?.z
  park.update(run.time,dt)
  if(block&&p.ground){p.x+=block.x-bx;p.y+=block.y-by;p.z+=block.z-bz}
  const dec=x=>max(0,x-dt)
  blink=dec(blink);stun=dec(stun);dive=dec(dive);roll=dec(roll);flip=dec(flip);spin=dec(spin)
  kick=dec(kick);throwing=dec(throwing);inertia=dec(inertia);wallLock=dec(wallLock)
  chain=dec(chain);recoil=dec(recoil);ignorePole=dec(ignorePole);skid=dec(skid)
  queue=tap('Space')?.16:dec(queue);coyote=p.ground?.115:dec(coyote)
  const water=!p.ground&&p.vy<=0&&(terrain?(hadWater||p.y<-.46)&&terrain(p)<(hadWater?-.58:-.75):p.y<.09)
  const crouch=hold('ControlLeft','ControlRight','KeyC','KeyZ')
  const dx=Number(hold('KeyD'))-Number(hold('KeyA')),dz=Number(hold('KeyW'))-Number(hold('KeyS'))
  const move=!!(dx||dz),angle=yaw+atan2(dx,dz)
  let speed=hypot(p.vx,p.vz)
  if(move&&!dive&&!wallLock&&!stun&&!roll){
   if(p.ground&&speed>5&&cos(angle-p.a)<-.58)skid=.22
   p.a=angle
  }
  if(tap('KeyR')){respawn(hold('ShiftLeft','ShiftRight'));pressed.clear();return}
  if(tap('KeyE')&&p.pet>=0)release()
  if(!pole&&!ignorePole&&p.pet<0&&move&&!dive)for(const v of park.climbs||[]){
   if(dist(p,v)<.87&&p.y>v.y-.4&&p.y<v.y+v.h-.17){pole=v;break}
  }
  if(pole){
   p.y=clamp(p.y+dz*dt*5.4,pole.y,pole.y+pole.h)
   p.x=pole.x-.45*sin(yaw);p.z=pole.z+.45*cos(yaw)
   p.a=yaw;p.vx=p.vy=p.vz=0;p.ground=false;block=null
   if(queue||tap('KeyQ')||p.y>=pole.y+pole.h){
    ignorePole=.54;impulse(14.6,6,move?angle:yaw);fx('jump',p)
   }else{fly(dt);p.mode='climb';p.phase=run.time%1;pressed.clear();return}
  }
  const fire=tap('KeyF','Mouse')
  const rush=tap('KeyQ')||crouch&&fire
  if(!stun){
   if(own()===2&&fire){roll=.68;inertia=.5;fx('thrust',p,'Panzerstoß')}
   else if(fire&&!crouch)launch('forward')
   else if(tap('KeyI'))launch('up')
   else if(tap('KeyK'))launch('down')
   else if(tap('KeyX'))launch('spin')
   if(rush){
    if(p.ground||water){roll=.64;fx('sword',p)}
    else if(canDive){
     canDive=false;stomp=flip=spin=0;dive=.62
     if(hat.on&&!hat.back&&hat.aim==='forward'&&dist(p,hat)<7.2){
      // Aim at the landing point, even when both inputs arrive in one frame.
      const dx=hat.ox+sin(hat.a)*hat.range-p.x,dz=hat.oz-cos(hat.a)*hat.range-p.z
      if(hypot(dx,dz)>.25)p.a=atan2(dx,-dz)
     }
     p.vy=1.55;fx('thrust',p,'Hechtsprung')
    }
   }else if(!p.ground&&!water&&tap('ControlLeft','ControlRight','KeyC','KeyZ')&&!dive&&!stomp){
    stomp=.001;roll=0;p.vx=p.vz=p.vy=0
   }
   if(queue&&!stomp){
    if(water){
     impulse(12.4);fx('splash',p)
    }else if(coyote){
     let power=12.8,v=0,a=p.a,label=''
     if(own()===0){power=21;label='Federsprung'}
     else if(kick){power=18.6;label='Stampfsprung'}
     else if(skid){power=16.5;v=6;flip=.78;label='Seitwärtssalto'}
     else if((roll||crouch)&&move){power=10.6;v=16.3;label='Weitsprung'}
     else if(crouch){power=16.8;v=5;a+=PI;flip=.81;label='Rückwärtssalto'}
     else if(spin){power=16;label='Wirbelsprung'}
     else{
      hop=chain&&move?(hop+1)%3:0
      power=[12.8,14.4,17.1][hop];label=['','Doppelsprung','Dreifachsprung'][hop]
      if(hop===2)flip=.79
     }
     chain=kick=0;impulse(power,v,a);fx('jump',p,label)
    }else if(wall){
     wall=0;wallLock=.22;canDive=true
     impulse(14.5,9,atan2(nx,-nz));fx('jump',p,'Wandsprung')
    }
   }
  }
  if(stomp){stomp+=dt;p.vy=stomp>.17?-29:0}
  const glide=!p.ground&&p.vy<0&&hold('Space')&&own()===1&&!stomp
  const runSpeed=mode===1?13.5:hold('ShiftLeft','ShiftRight')?11.2:9.6
  const target=stomp?0:dive?15.6:roll?own()===2?21:15:water?6:crouch&&p.ground?3:glide?12:runSpeed
  if(roll&&move)p.a+=atan2(sin(angle-p.a),cos(angle-p.a))*dt*5
  if(roll||dive){p.vx=sin(p.a)*target;p.vz=-cos(p.a)*target}
  else if(!inertia&&!stun){
   const k=dt*(p.ground?62:water?35:move?28:12)
   p.vx=approach(p.vx,move?sin(angle)*target:0,k)
   p.vz=approach(p.vz,move?-cos(angle)*target:0,k)
  }
  if(water&&!hadWater){fx('splash',p);canDive=true;stomp=dive=roll=flip=inertia=0;bounced=threwAir=false}
  if(water&&p.vy<=0){p.vy=0;p.y=(park.surface?.(p)??0)-.67+.07*sin(run.time*4)}
  else if(!stomp)p.vy=glide?max(-2.2,p.vy-5*dt):max(-35,p.vy-dt*(dive?18:27))
  hadWater=water&&p.vy<=0
  const prev=p.y,was=p.ground,oldX=p.x,oldZ=p.z
  wall=dec(wall);p.ground=false;block=null
  const body=roll||dive||crouch&&was?1.03:1.87
  for(const key of ['x','z']){
   const v=key==='x'?'vx':'vz',wide=key==='x'?'w':'d'
   p[key]+=p[v]*dt
   for(const b of platforms){
    if(prev>=b.y-.05||prev+body<=(b.bottom??-3)+.02||!over(p,b,.34))continue
    const side=p[key]>=b[key]?1:-1
    if(p[v]*side>=0||abs(p[key]-b[key])<b[wide]/2-.35)continue
    p[key]=b[key]+side*(b[wide]/2+.34);p[v]=0
    nx=key==='x'?side:0;nz=key==='z'?side:0;wall=.14;dive=roll=0
   }
  }
  let land=-Infinity
  if(terrain){
   let hit=park.resolve?.(p,prev,body)
   land=terrain(p)
   // A steep height discontinuity is a wall, not a free teleport onto a cliff.
   if(land>prev+1.5){
    const dx=oldX-p.x,dz=oldZ-p.z,d=hypot(dx,dz)
    if(d>.0001)hit={nx:dx/d,nz:dz/d}
    p.x=oldX;p.z=oldZ;land=terrain(p)
   }
   if(hit){
    nx=hit.nx;nz=hit.nz
    const into=min(0,p.vx*nx+p.vz*nz)
    p.vx-=into*nx;p.vz-=into*nz;wall=.14;dive=roll=0
   }
  }
  if(wall&&move&&p.vy<0&&!stomp&&!water)p.vy=max(p.vy,-4.5)
  p.y+=p.vy*dt
  for(const b of platforms)if(over(p,b,.23)){
   if(prev>=b.y-.05&&p.y<=b.y&&p.vy<=0&&(!block||block.y<b.y)){
    p.y=b.y;p.ground=true;block=b
   }else if(b.bottom!=null&&prev+body<=b.bottom&&p.y+body>b.bottom&&p.vy>0){
    p.y=b.bottom-body;p.vy=0
   }
  }
  // Follow downhill slopes without alternating between jumping and landing.
  // Leave the seabed free so swimmers can surface and climb back onto shore.
  if(land>=(water?-.58:-.75)&&(!block||land>block.y)){
   const reach=was?min(.38,.04+hypot(p.x-oldX,p.z-oldZ)*1.6):0
   if(p.y<=land+reach){
    p.y=land;block=null;p.ground=p.vy<=0
   }
  }
  fly(dt)
  if(hat.on&&!hat.back&&hat.age>.1&&!bounced&&hat.aim!=='spin'&&dist(p,hat)<1.27&&
     ((p.vy<=.2&&prev>=hat.y-.14&&p.y<hat.y+.25)||dive&&abs(p.y-hat.y)<1.47)){
   p.y=hat.y+.16;bounced=true;run.bounces++;hat.back=true;canDive=true
   impulse(17.2,move?9.5:0);flip=.74;fx('discovery',p,'Hut-Boost!')
  }
  if(p.ground){
   if(!was){
    if(stomp){kick=.28;fx('heavy',p,'Stampfer · jetzt springen!')}
    else if(dive&&crouch)roll=.45
    else if(p.vy<-6)fx('land',p)
    chain=.29
   }
   p.vy=stomp=dive=flip=inertia=0
   canDive=true;bounced=threwAir=false
  }
  creatures(dt,prev);collect()
  p.mode=stun?'stun':stomp?'pound':dive?'dive':roll?'roll':flip?'flip':spin?'spin':throwing?'throw':glide?'glide':hadWater&&!p.ground?'swim':wall&&!p.ground&&p.vy<0?'wall':!p.ground?'jump':crouch?'crouch':move?'run':'idle'
  p.phase=clamp(1-(dive?dive/.62:roll?roll/.64:flip?flip/.79:spin?spin/.45:throwing?throwing/.26:0),0,1)
  p.blink=blink
  if((!terrain&&hypot(p.x,p.z)>195)||p.y< -6||!Number.isFinite(p.x+p.y+p.z))respawn()
  pressed.clear()
 }
 return Object.assign(run,{floor,respawn,step})
}
