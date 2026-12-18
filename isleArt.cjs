const fs=require("fs");
let v=fs.readFileSync("isleold.js","utf8");
function sub(a,b){if(!v.includes(a))throw Error("missing "+a);v=v.replace(a,()=>b)}
function between(a,b,f){let s=v.indexOf(a),e=v.indexOf(b,s);if(s<0||e<0)throw Error(a);v=v.slice(0,s)+f(v.slice(s,e))+v.slice(e)}
between('function paint(){','class Batch{',()=>fs.readFileSync('isletiles.txt','utf8')+'\n');
sub('constructor(){this.p=[];this.c=[];this.f=[]}', 'constructor(style=0){this.p=[];this.c=[];this.f=[];this.s=[];this.style=style}')
sub('this.f.push(a[3]||0);','this.f.push(a[3]||0);this.s.push(this.style);');
sub('g.computeVertexNormals();g.computeBoundingSphere();',`g.setAttribute('surface',new T.Uint8BufferAttribute(this.s,1));g.computeVertexNormals();g.computeBoundingSphere();`);
sub('this.f=[];\n  let o=', 'this.f=[];this.s=[];\n  let o=');
sub('o.receiveShadow=m===mat;', 'o.receiveShadow=m!==glow;');
sub('box(x,y,z,w,h,d,c,rot=0){','box(x,y,z,w,h,d,c,rot=0,style=this.style||1){\n  let prev=this.style;this.style=style;');
sub('this.quad(a,b,e,f,shade)','this.quad(a,b,e,f,shade);this.style=prev;')
sub('let shade=tint(c,.83)','let shade=tint(c,style===4?.64:.79)');
sub('const group=new T.Group,colliders=[],random=rng(seed);','const group=new T.Group,colliders=[],lamps=[],random=rng(seed),detailSeed=rng(seed+3434),rand=(min,max)=>min+(max-min)*detailSeed();');
sub('const ground=new Batch,land=new Batch,fine=new Batch,lit=new Batch;','const ground=new Batch(6),land=new Batch,fine=new Batch,lit=new Batch;');
sub(' const vertices=[],colors=[];',`
 // A contact map painted into the sand. The falloff is broader for bushes
 // and crevices than for shells, pots and the feet of the jetty.
 const extent=2*L,px=start?640:port?448:320,mapData=new Uint8Array(px*px*4),k=px/extent;
 const fillGround=(x,z,rx,rz,amount,channel=0)=>{
   const u=(x+L)*k-.5,v=(z+L)*k-.5;
   rx=Math.max(.92,rx*k);rz=Math.max(.92,rz*k);
   const left=Math.max(0,Math.floor(u-rx)),right=Math.min(px-1,Math.ceil(u+rx));
   const first=Math.max(0,Math.floor(v-rz)),last=Math.min(px-1,Math.ceil(v+rz));
   for(let j=first;j<=last;j++)for(let i=left;i<=right;i++){
     let d=((u-i)/rx)**2+((v-j)/rz)**2;
     if(d<1){const off=4*(i+px*j)+channel;
      mapData[off]=Math.min(255,Math.max(mapData[off],Math.round(255*amount*(1-d)**2)));
     }
   }
 };
 const groundTex=canvasTexture(mapData,px,false);
 const vertices=[],colors=[];`);
sub('const frond=volcanic?0x8c8a47:jade?0x58ab4d:0x75af48;','const frond=volcanic?0x8c8a47:jade?0x30994f:0x59a650;');
sub('const landscape=land.mesh(),main=ground.mesh(mat,false)',`
 for(const c of colliders){
   fillGround(c.x,c.z,c.r*1.29+.88,c.r*1.29+.8,.65);
 }
 if(!port){
   const x=start?1:0,z=start?-26:0;
   fillGround(x,z,1.48,1.06,.54);fillGround(x,z,.98,.69,.76)
 }
 const landscape=land.mesh(),main=ground.mesh(surfaceMaterial(groundTex,extent),false)`);
sub('const pavement=new Batch;', 'const pavement=new Batch(7);');
sub('shade*.59','shade*.39');
sub('return {group,height:walkHeight,colliders,tower,animate(t)','return {group,height:walkHeight,colliders,tower,lamps,animate(t)');
sub('lit.pole(x,y+h,z,w*.61,3.21,w*.61,0xffca4e,12);','lit.pole(x,y+h,z,w*.61,3.21,w*.61,0xffca4e,12);lamps.push({x,y:y+h+1.6,z});');
sub('lit.box(x,y+3,z,.41,.61,.41,0xffac27);','lit.box(x,y+3,z,.41,.61,.41,0xffbd4b);lamps.push({x,y:y+3,z});');
sub('lit.pole(x+lampX,top-1.51,z+.2,.161,.44,.155,0xffcb53,6);','lit.pole(x+lampX,top-1.51,z+.2,.161,.44,.155,0xffcb53,6);lamps.push({x:x+lampX,y:top-1.3,z:z+.2});');
sub('function jewel(x,y,z,h,c){','function jewel(x,y,z,h,c){\n  if(h>1.3&&lamps.length<10)lamps.push({x,y:y+h*.68,z});');
sub('const cube=(B,a,b,c,W,H,D,C)=>B.box(...p(a,b,c),W,H,D,C,rot);','const cube=(B,a,b,c,W,H,D,C)=>B.box(...p(a,b,c),W,H,D,C,rot,C===wall?4:1);');
sub('let rot=random(),n=6,b=ring','const oldStyle=B.style; B.style=3;\n  let rot=random(),n=6,b=ring');
sub('  B.skin(b,m,tint(c,.42),tint(c,.87));B.skin(m,u,tint(c,.8),c);','  B.skin(b,m,tint(c,.27),tint(c,.81));B.skin(m,u,tint(c,.77),c);')
sub('tint(c,1.16))\n }','tint(c,1.16)); B.style=oldStyle;\n  if(y<height(x,z)+.13)fillGround(x,z,.084+w*1.88,.073+d*1.94,.76);\n }');
sub('   const cross=(t,r1)=>','   fine.style=10;fillGround(x,z,1.53,1.45,.64);\n   const cross=(t,r1)=>');
sub('   const top=center(1),off=random()*tau;','   fine.style=2;const top=center(1),off=random()*tau;');
sub('   bush(x,y+.12,z,1.3,random()>.5);','   fine.style=0;bush(x,y+.12,z,1.3,random()>.5);');
sub('const r=.42*s;','const r=.42*s; if(y<height(x,z)+.07)fillGround(x,z,r*1.88,r*1.71,.78);');
sub('const plane=(t,a,off=0)=>','fine.style=9;land.style=9;const plane=(t,a,off=0)=>');
sub('cube(land,s*(w*.5+.5),H-.16,0,.16,.29,d+1.42,timber);','fine.style=land.style=0;cube(land,s*(w*.5+.5),H-.16,0,.16,.29,d+1.42,timber);');
sub('land.pole(x,y-2,z,w*1.23,h+2,w*.78,0xffd598,12);','land.style=5;land.pole(x,y-2,z,w*1.23,h+2,w*.78,0xffd598,12);');
sub('land.pole(x,y+h-1,z,w*.84,.84,w*1.06,0x844133,12);','land.style=0;land.pole(x,y+h-1,z,w*.84,.84,w*1.06,0x844133,12);');
sub(' if(temple){\n  const y=height(0,0),stone',' if(temple){\n  land.style=5;const y=height(0,0),stone');
sub(' if(cave){\n  const y=height(0,0);',' land.style=0;\n if(cave){\n  const y=height(0,0);');
sub('const group=new T.Group,a=new Batch,b=new Batch;', 'const group=new T.Group,a=new Batch(1),b=new Batch(1);');
sub('   const palette=pick(', '   fillGround(x,z,h*1.16,h*.96,.67);fillGround(x,z,h*1.54,h*1.58,.65,1);const palette=pick(');
fs.writeFileSync('islands.js',v);
