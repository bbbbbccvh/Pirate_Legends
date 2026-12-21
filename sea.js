import * as T from "three"
import {isles,smooth,lerp} from "./world.js"
import {fronts,weatherAt,waveGLSL} from "./weather.js"
const V=T.Vector3, rgb=(r,g,b)=>new V(r,g,b)
function noise(){
 let s=512,a=new Uint8Array(s*s*4)
 for(let n=4;n<=256;n*=2){
  let b=Float32Array.from({length:n*n},()=>Math.random()), f=(i,j)=>b[i%n+j%n*n]
  for(let i=0;i<s*s;i++){
   let x=i%s*n/s,z=(i/s|0)*n/s,u=x|0,v=z|0,j=smooth(0,1,x-u),k=smooth(0,1,z-v)
   let r=lerp(lerp(f(u,v),f(u+1,v),j),lerp(f(u,v+1),f(u+1,v+1),j),k)
   a[i*4]+=r*(n===4?86:n===8?62:n===16?42:n===32?28:n===64?19:n===128?11:7)
   if(n===32)a[i*4+1]=r*255
   a[i*4+2]=Math.random()*255;a[i*4+3]=255
  }
 }
 let tex=new T.DataTexture(a,s,s);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.needsUpdate=true;return tex
}
const shared=`uniform sampler2D noiseMap;
uniform vec3 sun, zenith, horizon;
uniform vec3 cells[3];
uniform float time, day, storm, mist, glow;
varying vec3 world;`
// Each front strikes in turn. Use the same event number on every client.
function lightning(scene,camera,flare){
 const geo=new T.BufferGeometry(),pts=new Float32Array(6*64)
 geo.setAttribute('position',new T.BufferAttribute(pts,3))
 const bolt=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,opacity:0,color:0xe9f7ff,depthWrite:false,fog:false,blending:T.AdditiveBlending}))
 bolt.frustumCulled=bolt.visible=false;scene.add(bolt)
 let event=-1,delay=0,heard=true,x=0,z=0,top=0
 function strike(id){
  event=id
  let seed=id+452
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  const c=fronts(id*3.6)[id%3]
  x=c.x+rand()*c.r*.72;z=c.z+rand()*c.r*.72;top=c.r*.24
  let i=0
  function branch(X,Y,Z,n,stride,dx,dz){
   for(let j=0;j<n;j++){
    pts[i++]=X;pts[i++]=Y;pts[i++]=Z
    X+=(dx+rand()*2.4)*stride;Y-=stride;Z+=(dz+rand()*2.4)*stride
    pts[i++]=X;pts[i++]=Y;pts[i++]=Z
    if(n===28&&j%7===2)branch(X,Y,Z,9,stride*.6,rand()*3,rand()*3)
   }
  }
  branch(x,top,z,28,top/28,rand()*.45,rand()*.45)
  geo.attributes.position.needsUpdate=true
  const range=Math.hypot(camera.position.x-x,camera.position.z-z)
  delay=Math.max(.2,range/343);heard=range>775
 }
 return (time,sound)=>{
  const id=Math.floor(time/3.6),age=time-id*3.6
  if(event!==id)strike(id)
  if(!heard&&age>=delay){heard=true;if(age-delay<.2)sound('thunder')}
  const range=Math.hypot(camera.position.x-x,camera.position.z-z)
  const flash=(1-smooth(.027,.49,age))*(1-smooth(500,1200,range))
  flare.set(x,top*.84,z,flash)
  bolt.material.opacity=flash
  bolt.visible=flash>.01
  return flash*(1-smooth(55,480,range))
 }
}
export function createSea(scene,renderer,camera){
 let hemi=new T.HemisphereLight(0xfffeff,0xd5977a,1.8),light=new T.DirectionalLight(0xffe6ad,2.4)
 light.castShadow=true;light.shadow.bias=-.00018;light.shadow.normalBias=.019
 light.shadow.mapSize.set(2048,2048)
 Object.assign(light.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:170})
 scene.add(hemi,light,light.target)
 scene.fog=new T.FogExp2(0xffebce,.003)
 let target=new T.WebGLRenderTarget(512,288,{depthBuffer:true}),mirror=new T.PerspectiveCamera()
 let uni={time:0,cells:[new V(),new V(),new V()],flare:new T.Vector4(0,0,0,0),sun:new V(),noiseMap:noise(),day:1,glow:0,storm:0,mist:0,zenith:new V(),horizon:new V(),places:isles.map(a=>new V(a.x,a.z,a.r)),reflections:target.texture,reflectOn:0,screen:new T.Vector2()}
 for(let k in uni)uni[k]={value:uni[k]}
 const sky=new T.Mesh(new T.SphereGeometry(1020,48,30),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:uni,vertexShader:shared+`
 void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:shared+`
 uniform vec4 flare;
 // Project the thunderhead, its spreading cap and the rain shaft in world space.
 float bank(vec3 p,vec3 ray,float y,float stretch) {
   p.y=(p.y-y)*stretch;
   ray.y*=stretch;
   return length(p-ray*min(0.,dot(p,ray)/dot(ray,ray)));
 }
 vec3 frontSky(vec3 color,vec3 d,float billows,float lightSide) {
   float cloud=0.,shaft=0.,height=0.;
   float streak=texture2D(noiseMap,vec2(dot(d.xz,vec2(.71,-.86))*1.6+d.y*.26-time*.009,d.y*.021)).g;
   for(int i=0;i<3;i++){
     vec3 cell=cells[i];
     vec3 p=(cameraPosition-vec3(cell.x,0.,cell.y))/cell.z;
     float fade=1.-smoothstep(1.05,3.8,length(p.xz));
     if(fade<.001) continue;
     float cap=bank(p,d,.48,6.)-.93;
     float tower=bank(p,d,.33,2.95)-.65;
     float base=bank(p,d,.17,10.)-.8;
     float shape=min(cap,min(tower,base))+(billows-.5)*.81;
     float cover=(1.-smoothstep(-.04,.04,shape))*fade;
     height=max(height,cover*smoothstep(-.21,.09,min(tower,base)-cap));
     cloud=max(cloud,cover);
     float veil=bank(p,d,.018,4.1)+(streak-.5)*.14;
     shaft=max(shaft,fade*(1.-smoothstep(.35,.91,veil)));
   }
   vec3 tint=mix(vec3(.052,.073,.15),vec3(.18,.24,.34),day);
   vec3 lit=mix(vec3(.26,.31,.52),vec3(.55,.65,.79),day);
   lit=mix(lit,vec3(.94,.56,.52),glow*.52);
   vec3 bankColor=mix(tint,lit,(height*.65+.26)*smoothstep(.21,.62,lightSide));
   vec3 outColor=mix(color,bankColor,cloud*.94);
   outColor=mix(outColor,tint,shaft*(.59+.25*streak));
   vec3 strike=normalize(flare.xyz-cameraPosition);
   outColor+=vec3(.56,.73,1.)*flare.w*pow(max(0.,dot(d,strike)),26.);
   return mix(color,outColor,smoothstep(-.01,.047,d.y));
 }
 void main(){
  vec3 d=normalize(world);
  float h=max(.0,d.y),s=max(dot(d,sun),0.);
  vec3 color=mix(horizon,zenith,pow(smoothstep(-.05,.72,h),.55));
  vec3 warm=mix(vec3(1.,.98,.83),vec3(1.,.62,.26),glow);
  color+=warm*(.36*pow(s,7.)+.64*pow(s,80.)+.6*pow(s,420.))*(1.-mist)*day;
  color=mix(color,vec3(1.,1.,.87),smoothstep(.9983,.99865,s)*day);
  float moon=max(dot(d,-sun),0.);
  color+=vec3(.69,.86,1.)*(smoothstep(.9987,.9988,moon)+pow(moon,78.)*.45)*(1.-day);
  vec2 q=d.xz/(h+.09)*.087;
  float stars=smoothstep(.87,.98,texture2D(noiseMap,d.xy*.57+d.z*.32).b)*smoothstep(.63,.75,texture2D(noiseMap,d.xz*.6).r);
  color+=vec3(stars*(1.-day)*smoothstep(0.,.2,h));
  vec2 u=q+vec2(time*.00125,time*.0009);
  float n=texture2D(noiseMap,u).r*.86+texture2D(noiseMap,u*3.2-time*.0011).r*.14+.16*storm;
  float edge=smoothstep(.507,.517,n);
  float rim=smoothstep(.486,.511,n)*.65+edge*.35;
  float l=texture2D(noiseMap,u+vec2(.002,-.009)).r;
  vec3 cloud=mix(mix(vec3(.16,.19,.34),vec3(.64,.83,.94),day),vec3(1.,.52,.38),glow*.92);
  cloud=mix(cloud,vec3(.2,.25,.37),storm);
  cloud=mix(cloud,warm,(.4+.58*smoothstep(.43,.58,l))*day*(1.-storm)*(.6+.4*smoothstep(.53,.56,n)));
  cloud+=vec3(.25,.2,.11)*(1.-smoothstep(.51,.54,n))*day*(1.-storm);
  color=mix(color,cloud,rim*smoothstep(.01,.14,h)*(1.-mist*.82));
  vec2 detail=d.xz/(h+.65)*.3+time*.001;
  float billows=texture2D(noiseMap,detail).r*.77+texture2D(noiseMap,detail*4.).g*.23;
  color=frontSky(color,d,billows,texture2D(noiseMap,detail+vec2(.006,-.013)).r);
  gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
 }`}))
 sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky)
 let grid=new T.PlaneGeometry(2,2,195,195)
 grid.rotateX(-Math.PI/2)
 let p=grid.attributes.position
 for(let i=0;i<p.count;i++){
  const extend=x=>x*(34+Math.pow(x,6)*780)
  p.setXYZ(i,extend(p.getX(i)),0,extend(p.getZ(i)))
 }
 const sea=new T.Mesh(grid,new T.ShaderMaterial({uniforms:uni,vertexShader:shared+waveGLSL+`
 varying vec2 slope;
 void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 vec2 p=world.xz;
 world.y=waveY(p,time);
 slope=(vec2(waveY(p+vec2(.16,0.),time),waveY(p+vec2(0.,.16),time))-world.y)*6.25;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,fragmentShader:shared+waveGLSL+`
 varying vec2 slope;
 uniform sampler2D reflections;
 uniform float reflectOn;
 uniform vec2 screen;
 void main(){
 vec2 x=world.xz;
 float gale=squall(x);
 float coast=length(x-vec2(3300.,0.))-1595.;
 for(int i=0;i<${isles.length};i++){vec3 p=places[i];coast=min(coast,length(p.xy-x)-p.z);}
 vec2 u=x*.025;
 vec4 a=texture2D(noiseMap,u+vec2(.0,time*.011));
 vec4 b=texture2D(noiseMap,u*1.6+vec2(time*.009,-time*.013));
 vec4 c=texture2D(noiseMap,u*.26+time*.002);
 vec3 dir=cameraPosition-world;
 float depth=length(dir);
 dir/=depth;
 vec3 normal=normalize(vec3(-slope.x+(a.g-.5)*.11,1.,-slope.y+(b.g-.5)*.12));
 float facing=max(0.,dot(normal,dir));
 float f=pow(1.-facing,3.);
 float glint=max(dot(reflect(-sun,normal),dir),0.);
 float l=(a.r+b.r)*.5;
 float nearShore=1.-smoothstep(-2.,26.,coast+(c.r-.5)*15.);
 vec3 col=mix(vec3(.015,.27,.54),vec3(.01,.65,.76),c.r+.055);
 col=mix(col,vec3(.10,.9,.82),nearShore*.84);
 col+=vec3(.07,.12,.1)*(smoothstep(.47,.49,l)+smoothstep(.55,.565,l))-.065;
 col=mix(col,vec3(.44,.94,.83),smoothstep(.87,1.,nearShore)*.28);
 col*=mix(vec3(.15,.23,.38),vec3(1.,1.,1.),day)*(1.-.34*gale-.15*storm);
 col+=gale*(smoothstep(-.6,2.,world.y)-.45)*vec3(.04,.25,.27);
 col=mix(col,horizon,.36*f+.09);
 if(reflectOn>.5){
   vec2 uv=gl_FragCoord.xy/screen;
   uv.y=1.-uv.y;
   vec3 refl=texture2D(reflections,uv+normal.xz*vec2(.055,.20)).rgb;
   col=mix(col,pow(refl,vec3(.4545)),.13+.36*f);
 }
 col+=mix(vec3(1.,.97,.78),vec3(1.,.57,.23),glow)*(pow(glint,28.)*.45+pow(glint,215.)*.73+smoothstep(.992,.996,glint)*.7)*day*(1.-storm);
 float band=coast+.94*sin(time*1.52+x.x*.25+x.y*.1)+(l-.5)*8.;
 float lace=abs(fract(band*.28-time*.18)-.45);
 float foam=(1.-smoothstep(0.,5.,band))*(1.-smoothstep(.04,.17,lace))+.86*(1.-smoothstep(-2.,1.4,band))*smoothstep(.34,.61,a.g);
 foam=max(foam,smoothstep(.620,.648,l)*smoothstep(.29,.55,b.g));
 float whitewater=world.y*.34+length(slope)*.51+1.23*(l-.47)+.4*(c.g-.5);
 float crest=smoothstep(.60,.88,whitewater);
 float spray=texture2D(noiseMap,u*2.7+vec2(-.076,-.049)*time).g;
 foam=max(foam,gale*crest*(.36+.56*smoothstep(.24,.62,a.g))*(.48+.52*smoothstep(.21,.60,spray)));
 col=mix(col,mix(vec3(.34,.57,.65),vec3(.94,1.,.98),day),clamp(foam,0.,1.));
 col=mix(col,horizon,1.-exp(-pow(depth*(.003+mist*.013),2.)));
 gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
 }`}))
 sea.frustumCulled=false;scene.add(sea)
 let rainGeo=new T.BufferGeometry(),pts=new Float32Array(820*6)
 const seeds=Float32Array.from({length:820*3},(_,i)=>(Math.sin(i*68.47)*45627%1+1)*24)
 rainGeo.setAttribute('position',new T.BufferAttribute(pts,3))
 let rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({transparent:true,opacity:.32,color:0xb6e5f7,depthWrite:false}))
 rain.frustumCulled=false;scene.add(rain)
 let birds=[]
 let wings=new T.BufferGeometry();wings.setAttribute('position',new T.Float32BufferAttribute([-.52,.03,-.05,-.21,.12,.09,0,0,-.06,-.21,.12,.09,0,0,.1,0,0,-.06,0,0,-.06,.21,.12,.09,.52,.03,-.05,0,0,.1,.21,.12,.09,0,0,-.06],3))
 let gull=new T.MeshBasicMaterial({color:0xfffaeb,side:T.DoubleSide})
 for(let i=0;i<16;i++){let g=new T.Mesh(wings,gull);birds.push(g);scene.add(g)}
 const strike=lightning(scene,camera,uni.flare.value)
 let frame=0,lastUpdate=-20
 function update(t,dt,state,focal,quality,sound){
  const {clock}=state
  const time=state.oceanTime??t
  const weather=weatherAt(camera.position.x,camera.position.z,time)
  fronts(time).forEach(({x,z,r},i)=>uni.cells.value[i].set(x,z,r))
  let ang=(clock-6)*Math.PI/12,s=Math.sin(ang)
  let day=smooth(-.23,.16,s), glow=(1-smooth(.03,.46,Math.abs(s)))*day
  const mist=uni.mist.value=weather.mist
  const storm=uni.storm.value=weather.storm
  const flash=strike(time,sound)
  uni.time.value=time;uni.day.value=day;uni.glow.value=glow
  let sun=uni.sun.value.set(.82*Math.cos(ang),s*.81,-.58).normalize()
  let horizon=uni.horizon.value.copy(rgb(.105,.18,.33)).lerp(rgb(.73,.928,.99),day).lerp(rgb(1.,.56,.31),glow).lerp(rgb(.42,.52,.65),storm).lerp(rgb(.72,.79,.82),mist*.68).addScalar(flash*.5)
  uni.zenith.value.copy(rgb(.018,.04,.135)).lerp(rgb(.035,.48,.86),day).lerp(rgb(.25,.21,.51),glow).lerp(rgb(.13,.19,.29),storm).lerp(horizon,mist*.6)
  scene.fog.color.setRGB(horizon.x,horizon.y,horizon.z,T.SRGBColorSpace);scene.fog.density=.003+mist*.013
  hemi.intensity=.93+day*.91-storm*.46+flash*2;hemi.color.set(0xa6c8ff).lerp(new T.Color(0xe0f3ff),day)
  hemi.groundColor.set(0x6878bd).lerp(new T.Color(0xffad74),day)
  light.position.copy(sun).multiplyScalar(s<0?-61:61).add(focal)
  light.position.y=focal.y+Math.max(22,Math.abs(sun.y)*61)
  light.target.position.copy(focal);light.color.set(s<0?0xc1d4ff:0xffebc9).lerp(new T.Color(0xff9d5a),glow)
  light.intensity=(1.16+day*1.62)*(1.-storm*.83)+flash*4
  sky.position.copy(camera.position)
  sea.position.set(Math.round(camera.position.x),0,Math.round(camera.position.z))
  rain.visible=storm>.12
  if(rain.visible){
   rain.position.copy(camera.position);rain.material.opacity=smooth(.12,.86,storm)*.4
   const drops=Math.floor((quality?820:470)*storm),speed=8+storm*8
   rainGeo.setDrawRange(0,drops*2)
   for(let i=0;i<drops*6;i+=6){
    const fall=(seeds[i/2]+time*24)%24
    const dx=weather.windX*speed,dz=weather.windZ*speed
    pts[i]=(seeds[i/2+1]+fall*dx/24+24)%24-12;pts[i+1]=12-fall;pts[i+2]=(seeds[i/2+2]+fall*dz/24+24)%24-12
    pts[i+3]=pts[i]-.028*dx;pts[i+4]=pts[i+1]+.67;pts[i+5]=pts[i+2]-.028*dz
   }
   rainGeo.attributes.position.needsUpdate=true
  }
  birds.forEach((g,i)=>{
    g.visible=storm<.64
    let a=t*.22+i*33,r=15+11*Math.sin(i*397)
    g.position.set(Math.sin(a)*r+focal.x,15+i*.65+Math.cos(a*2),Math.cos(a)*r+focal.z-16)
    g.rotation.set(.16,a-Math.PI/2,.27+Math.sin(a*3)*.17)
    g.scale.set(1.6,2.3*Math.sin(t*5+i)+.4,1.7)
  })
  let refl=quality>0
  uni.reflectOn.value=+refl
  if(refl&&(frame++%(quality===2?2:3)===0||t-lastUpdate>.1)){
   lastUpdate=t
   renderer.getDrawingBufferSize(uni.screen.value)
   mirror.copy(camera);mirror.position.y*=-1
   let d=camera.getWorldDirection(new V());d.y*=-1
   mirror.lookAt(d.add(mirror.position))
   sky.position.copy(mirror.position);sea.visible=rain.visible=false
   renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
   sky.position.copy(camera.position);sea.visible=true;rain.visible=storm>.12
   renderer.shadowMap.autoUpdate=true
  }
 }
 return update
}
