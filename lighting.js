import * as T from 'three'
import {dist,smooth,clamp} from './world.js'
export function finish(scene,camera,renderer,isles){
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:4})
 const layer=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uni={image:{value:target.texture},depth:{value:target.depthTexture},texel:{value:new T.Vector2()},plane:{value:new T.Vector2(camera.near,camera.far)},grade:{value:1}}
 const fx=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:uni,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D image,depth;
 varying vec2 v;uniform vec2 texel,plane; uniform float grade;
 float z(vec2 p){return plane.x*plane.y/(plane.y-texture2D(depth,p).x*(plane.y-plane.x));}
 float occlusion(float d){return smoothstep(.015,.23,d)*(1.-smoothstep(.42,1.24,d));}
 void main(){
  vec3 c=texture2D(image,v).rgb;
  float mid=z(v),ink=0.,shadow=0.;
  if(mid<175.){
    vec2 stepA=texel*clamp(.0013/texel.y,.86,1.65);
    vec2 stepB=texel*clamp(.064/(mid*texel.y),2.6,13.);
    float pixel=mid*texel.y;
    for(int k=0;k<4;k++){
     vec2 d=k==0?vec2(1.,0.):k==1?vec2(0.,1.):k==2?vec2(.707,.707):vec2(.707,-.707);
     float a=z(v+stepA*d),b=z(v-stepA*d);
     float diff=max(max(a,b)-mid,0.);
     ink=max(ink,smoothstep(max(.061,pixel*4.),max(.19,pixel*12.),diff));
     float p=z(v+stepB*d),q=z(v-stepB*d);
     float concave=max(mid-p,mid-q)-max(0.,max(q-mid,p-mid))*.84;
     shadow+=occlusion(concave)+.46*occlusion(mid-min(a,b));
    }
  }
  float amount=(1.-smoothstep(14.,155.,mid))*grade;
  c*=vec3(1.)-amount*min(.42,shadow*.078)*vec3(1.,.89,.71);
  c=mix(c,vec3(.012,.009,.025),ink*amount*.46);
  vec2 p=v-.5;
  float vig=1.-.171*smoothstep(.12,.5,dot(p,p));
  c=max(c*vig,vec3(0.));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`})
 let quad=new T.Mesh(new T.PlaneGeometry(2,2),fx);quad.frustumCulled=false;layer.add(quad)
 const lampGlow=document.createElement('canvas');lampGlow.width=lampGlow.height=128
 let ctx=lampGlow.getContext('2d'),g=ctx.createRadialGradient(64,64,1,64,64,63)
 for(let [d,a] of [[0,1],[.08,.88],[.17,.43],[.37,.19],[.62,.06],[1,0]])g.addColorStop(d,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 let halo=new T.CanvasTexture(lampGlow),sources=[]
 for(let a of isles)for(let l of a.env.lamps||[]){
  let sprite=new T.Sprite(new T.SpriteMaterial({map:halo,color:l.color??0xffac4d,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
  sprite.position.set(l.x+a.x,l.y,l.z+a.z);sprite.scale.setScalar(3.35);scene.add(sprite)
  sources.push({l,sprite,x:sprite.position.x,z:sprite.position.z})
 }
 let lights=Array.from({length:3},()=>{let light=new T.PointLight(0xff9f4f,0,10,1.65);scene.add(light);return light})
 let size=new T.Vector2()
 return function draw(state,t,quality){
  let dark=smooth(.19,-.13,Math.sin((state.clock-6)*Math.PI/12))
  let near=[]
  for(let o of sources){
   let d=dist(o,state),s=o.sprite
   s.visible=d<170
   if(!s.visible)continue
   let lit=o.l.color?1:dark
   s.material.opacity=(.095+.78*lit)*(.94+.06*Math.sin(t*7+o.x))
   s.material.rotation=t*.07
   if(d<20&&lit>.01)near.push({s,d,lit})
  }
  near.sort((a,b)=>a.d-b.d)
  lights.forEach((l,i)=>{
   let a=near[i];l.intensity=a?4.6*a.lit:0
   if(a){l.position.copy(a.s.position);l.color.copy(a.s.material.color)}
  })
  renderer.getDrawingBufferSize(size)
  let samples=quality===2?4:quality===1?2:0
  if(target.samples!==samples){target.dispose();target.samples=samples}
  if(size.x!==target.width||size.y!==target.height)target.setSize(size.x,size.y)
  uni.texel.value.set(1/size.x,1/size.y);uni.grade.value=quality===0?.34:1
  renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null)
  renderer.render(layer,screenCam)
 }
}
