const fs=require("fs");
let v=fs.readFileSync("islands.js","utf8");
function sub(a,b){if(!v.includes(a))throw Error("missing "+a);v=v.replace(a,()=>b)}
function between(a,b,f){let s=v.indexOf(a),e=v.indexOf(b,s);if(s<0||e<0)throw Error(a);v=v.slice(0,s)+f(v.slice(s,e))+v.slice(e)}
sub('g.setAttribute(\'color\',new T.Float32BufferAttribute(this.c,3));',`
  for(let i=0;i<this.c.length;i++)this.c[i]=Math.min(255,Math.round(this.c[i]*255));
  g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));`);
sub('g.computeVertexNormals();g.computeBoundingSphere();',`g.computeVertexNormals();g.computeBoundingSphere();
  const normals=g.attributes.normal.array,out=new Int8Array(normals.length);
  for(let i=0;i<out.length;i++)out[i]=Math.round(normals[i]*127);
  g.setAttribute('normal',new T.BufferAttribute(out,3,true));
  this.p=[];this.c=[];this.f=[];`);
sub('diffuseColor.rgb*=.79+.26*dry+.16*wash;',`float grain=texture2D(marks,paper*1.35).r;
 diffuseColor.rgb*=.625+.36*dry+.23*wash+.16*grain;`);
sub('kind=\'wild\'','kind=\'wild\',f=0,i=0');
sub('const phase=range(0,tau);',`const phase=range(0,tau),volcanic=[5,14,15].includes(i),jade=[6,9,13].includes(i),theme=i;
 const lightStone=volcanic?0xb37261:jade?0xffe6bc:0xffdb91;
 const lane=volcanic?0xb47157:jade?0xf9da91:0xe9b077;
 const frond=volcanic?0x8c8a47:jade?0x58ab4d:0x75af48;`);
sub('mix(0xb17a52,0xffdb91','mix(0xb17a52,lightStone');
sub('mix(0xd7ac72,0xf5c583,random())','mix(lane,lightStone,random()*.38)');
sub('mix(0x75af48,0xb7d464','mix(frond,volcanic?0xd19638:jade?0x8dc849:0xb7d464');
sub('const basalt=[',`const basalt=volcanic?[0x544557,0x443d52,0x534560]:jade?[0x697f6c,0x538077,0x82a088]:[`);
sub('function palm(x,z,h,bend=0,tilt=0){',`const distantTrees=new Batch;
 function palm(x,z,h,bend=0,tilt=0){`);
between('function palm(','const banners=',s=>s.replaceAll('land.skin(','fine.skin(').replaceAll('land.quad(','fine.quad('));
sub('   const colors=[[0x176d39',`   distantTrees.skin(cross(0,1.1),cross(.45,1.1),0x935333);distantTrees.skin(cross(.45,1.1),cross(1,1.08),0xb2662b);
   for(let j=0;j<10;j++){
    const p=local(...top,off+j*2.4),l=h*.35+.93,k=j<5?.19:.39;
    const c=j<5?0x278537:0x58b330;
    const a=p(-l*.15,k*l,l*.36),b=p(l*.15,k*l,l*.36);
    distantTrees.tri(p(0,0,0),a,b,c);distantTrees.tri(a,b,p(0,(k-.45)*l,l),c,tint(c,.86),tint(c,.75));
   }
   const colors=[[0x176d39`);
sub('const banners=[0xd3422a',`const banners=f===2?[0xb42329,0xa21f2c,0x53263f,0xee7921]:f===1?[0x187052,0xedc166,0x59ad49,0x106559]:[0xd3422a`);
sub('const roofs=[0xbd3c25',`const roofs=f===2?[0x6d2d3e,0x90263e,0xa13429]:f===1?[0x477d51,0x57834a,0x178479]:[0xbd3c25`);
sub('   for(let i=0;i<levels;i++){',`   for(let i=0;i<levels;i++){`);
sub('    for(const side of [-1,1]){\n     let z1=',`    for(let s of [-1,1]){
     let x1=s*(w/2+.03);
     for(let v of [-1,1]){
      const z1=v*d*.24,y1=row-1.6;
      cube(land,x1,y1,z1,.134,1.58,1.18,tar);
      lit.quad(p(x1+s*.08,y1-.59,z1-.44),p(x1+s*.08,y1+.59,z1-.44),p(x1+s*.08,y1+.59,z1+.44),p(x1+s*.08,y1-.59,z1+.44),0xf3a541,0xffe797,0xffe797,0xffaf54);
      cube(fine,x1+s*.091,y1,z1,.052,.077,1.04,tar);
      cube(fine,x1+s*.087,y1,z1,.051,1.3,.069,tar);
      cube(fine,x1+s*.09,y1-.78,z1,.31,.095,1.43,timber);
     }
    }
    for(const side of [-1,1]){
     let z1=`);
sub('cube(fine,cell,y1,z1,width+.13,h+.18,.135,timber);','cube(land,cell,y1,z1,width+.13,h+.18,.135,timber);');
sub('fine.box(x+sin(a)*d','land.box(x+sin(a)*d');
sub('land.box(x,t+2,z,2.38,6.6,2.32,shade);','land.box(x,t+2,z,1.55,7.48,1.55,shade);');
sub('for(let j=0;j<4;j++)fine.box(x-s*1.28,y+1.5+j*1.24,z,.095,.68,.71,teal,0);',`
     for(let j=0;j<4;j++)for(let side of [-1,1]){
       let width=1.255-(j+1)*.056,X=x-s*width,Y=y+1.48+j*1.1;
       fine.box(X,Y,z,.108,.79,.79,teal);
       fine.box(x,Y,z+side*width,.79,.79,.108,teal);
       for(let k=0;k<4;k++){
        let a=k*pi/2,b=(k+1)*pi/2;
        const mark=t=>[.34*cos(t),.34*sin(t)];
        const rune=(t,v)=>[x+mark(t)[0]*v,Y+mark(t)[1]*v,z+side*(width+.061)];
        const inner=(t,v)=>[X-s*.061,Y+mark(t)[1]*v,z+mark(t)[0]*v];
        lit.quad(rune(a,1),rune(b,1),rune(b,.65),rune(a,.65),0xe2bf53);
        lit.quad(inner(a,1),inner(b,1),inner(b,.65),inner(a,.65),0xe2bf53);
        if(k%2===0)lit.tri(rune(a,.48),rune(a+.93,.35),rune(a-.93,.35),0x42c7b9)
       }
     }`);
sub('  for(let i=0;i<60;i++){',`
  for(let i=0;i<76;i++){
    let x=pick([-1,1])*range(3.47,5.1),z=range(-12.4,12.4),y1=height(x,z);
    rock(fine,x,y1-.17,z,range(.27,.98),range(.23,1.13),range(.45,1.26),pick(basalt));
  }
  for(let i=0;i<60;i++){`);
sub('const side=pick([-1,1]),gaps=[];','const side=pick([-1,1]);');
sub('  const a=range(0,tau),d=range(.74,1.08)*r', '  const a=range(0,tau),d=range(.74,1.08)*r');
sub('const near=new T.Group;near.add(main,detail);',`const near=new T.Group,low=new T.Group;near.add(main,detail);low.add(coarse,distantTrees.mesh(mat,false));`);
sub('lod.addLevel(coarse,138,.12);','lod.addLevel(low,port?132:109,.13);');
sub(' // Low resolution scenery remains visible from the open sea.',`
 // Terrain colour holds contact occlusion and light leaking out of the geodes.
 let occlusion=new Float32Array(vertices.length);
 for(let c of colliders){
   let range=c.r*1.3+2.25;
   const lo=Math.max(0,Math.floor((c.x+L-range)/dx)),hi=Math.min(n,Math.ceil((c.x+L+range)/dx));
   const slo=Math.max(0,Math.floor((c.z+L-range)/dx)),shi=Math.min(n,Math.ceil((c.z+L+range)/dx));
   for(let i=lo;i<=hi;i++)for(let j=slo;j<=shi;j++){
    const u=i*(n+1)+j,pt=vertices[u],d=Math.hypot(pt[0]-c.x,pt[2]-c.z),shade=smooth(range,c.r*.69,d);
    occlusion[u]=Math.max(occlusion[u],shade*.59);
   }
 }
 const indoor=(x,z)=>smooth(16,7,Math.abs(z))*smooth(11,5,Math.abs(x));
 function tinted(x,z,c,u){
  let base=tint(c,1-occlusion[u]);
  if(cave){
    const glow=Math.exp(-((Math.abs(x)-3.11)**2)*.62);
    base=mix(base,mix(0x473a5f,0x528698,glow),indoor(x,z)*.98)
  }else if(temple)base=mix(base,0x8e7152,indoor(x,z)*.82);
  else if(port&&Math.abs(z)<r*.7)base=mix(base,0x91644c,smooth(5.1,3.8,Math.abs(x))*.8);
  return base;
 }
 for(let q=0;q<ground.p.length;q+=3){
   let x=ground.p[q],z=ground.p[q+2],u=Math.round((x+L)/dx)*(n+1)+Math.round((z+L)/dx);
   const cv=tinted(x,z,colors[u],u);
   for(let k=0;k<3;k++)ground.c[q+k]=cv[k];
 }
 if(port||temple){
  const reach=port?r*.643:13,step=port?.54:.89;
  for(let j=-Math.floor(reach/step);j<reach/step;j++){
    let z=j*step,x=-range(3.4,4.27)+(j%2)*.34;
    while(x<3.36){
     const w=range(step*1.16,step*2.2),v=z+step;
     let c=port?pick([0xd1a27f,0xc79973,0xdeac7c,0xd4a477,0xbf936e]):pick([0xae8d66,0xbb9768,0xb99667,0xad8d5b]);
     if(port)c=tint(c,1-smooth(2,4.76,Math.abs(x))*.22);
     let edge=range(.018,.049);
     const pt=(a,b)=>[a,height(a,b)+range(.023,.037),b];
     let a=pt(x+edge,z+.011),b=pt(x+w-.022,z+edge),d=pt(x+.012,v-edge),e=pt(x+w-edge,v-.023);
     if(random()>.054||Math.abs(x)<2.4){
      fine.quad(a,b,e,d,tint(c,.95),c,c,tint(c,1.11));
      fine.tri(a,d,pt(x+.078,z+.072),tint(c,1.23))
     }
     x+=w;
    }
  }
 }
 if(temple){
   const p=(a,r1,h=.078)=>[cos(a)*r1,height(cos(a)*r1,sin(a)*r1)+h,sin(a)*r1];
   for(let i=0;i<32;i++){
    const a=i*pi/16,b=a+pi/16;
    fine.quad(p(a,2.64),p(a,2.3),p(b,2.3),p(b,2.64),teal);
    lit.quad(p(a,2.55,.096),p(a,2.49,.096),p(b,2.49,.096),p(b,2.55,.096),gold);
    fine.tri(p(a,2.29),p(b,2.29),p(a+pi/32,1.49),gold)
   }
 }
 // Low resolution scenery remains visible from the open sea.`);
fs.writeFileSync("islands.js",v)
