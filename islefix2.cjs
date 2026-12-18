const fs=require("fs");
let v=fs.readFileSync("islands.js","utf8");
function sub(a,b){if(!v.includes(a))throw Error("missing "+a);v=v.replace(a,()=>b)}
sub('fine.quad(a,b,e,d,tint(c,.95),c,c,tint(c,1.11));','fine.quad(a,d,e,b,tint(c,.95),tint(c,1.11),c,c);');
sub('fine.tri(a,d,pt(x+.078,z+.072),tint(c,1.23))','fine.tri(a,d,pt(x+.078,z+.072),tint(c,1.23))');
sub('palm(5.04,-22.1,7.1,-1.47,-1.92)','palm(5.74,-21.6,6.51,-.82,-1.57)');
sub('palm(-8.1,-17.35,5.41,-2.61,.14)','palm(-8.96,-18.54,4.32,-2.14,-.91)');
sub('if(start&&z<-8||Math.abs(x)<size+4','if(start&&z<-8||Math.abs(x)<size+4');
sub('||(start&&z<-15))continue;', '||(start&&(z<-15||(x<0&&z<-8))))continue;');
sub('if(j%47===0&&d>r*.76){','if(start&&Math.hypot(x,z+21)<.73)continue;\n   if(j%47===0&&d>r*.76){');
sub('const y=height(0,0),stone=0xaf8667,shade=0x5a4b53,lichen=0x789641,teal=0x066264;',`const y=height(0,0),stone=jade?0x9ca67c:0xaf8667,shade=0x5a4b53,lichen=0x789641,teal=jade?0x394977:theme===8?0x852d32:0x066264;`);
sub('pick([stone,0xb38a5d,0xc4905d,0xb9844d])','pick(jade?[stone,0xa0a579,0x80916a]:[stone,0xb38a5d,0xc4905d,0xb9844d])');
sub('       let width=1.255-',`
       if((j+1+i)%2!==0)continue;
       let width=1.255-`);
sub('   const p=(a,r1,of)=>',`   for(let j=0;j<18;j++){
     let x=range(-7.3,7.3);
     if(Math.abs(x)<3.46)continue;
     let v=z+s*1.899,h=y+8.16,len=range(1.06,5.26);
     fine.tri([x-.135,h,v],[x+.4,h,v],[x-.4,h-len,v,.08],0x277446,0x698939,0x50852f);
     for(let k=0;k<8;k++){
      let m=h-k*len*.114,u=x-.04*k;
      fine.tri([u-.088,m,v+.012],[u+.21,m+.198,v+.015],[u+(k%2?-.31:.39),m-.54,v+.204,.08],0x5c9650,0x73a44e,0x4c883e)
     }
   }
   const p=(a,r1,of)=>`);
sub('pick([0x21f4db,0x0ccbf6,0xc267ff])','pick(theme===7?[0xff6224,0xffac20,0xff5038]:theme===14?[0xbee8ff,0xa361ff,0x6974ff]:[0x21f4db,0x0ccbf6,0xc267ff])');
sub('mix(0x473a5f,0x528698,glow)','mix(0x473a5f,theme===7?0xc76536:theme===14?0x6f6bb0:0x528698,glow)');
sub(' // Crags break the silhouette',`
 // The uninhabited islands have distinctive silhouettes for navigation without a map.
 if(kind==='wild'){
  if(theme===5||theme===11){
    function formation(x,z,h,w){
      const y=height(x,z)-.61;
      rock(land,x,y,z,w,h*.46,w,pick(basalt),false);collide(x,z,w,h);
      const points=[[0,1.03],[.33,.81],[.42,.64],[.58,.57],[.71,.47],[.88,.41],[.97,.28],[1,.17]];
      let last=null;
      for(let j=0;j<points.length;j++){
        const [t,v]=points[j],q=ring(x+t*1.94,y+h*t,z,w*v,w*v*.86,8,.28*t);
        for(let pt of q)pt[1]+=range(-.041,.041)*h;
        if(last)land.skin(last,q,pick(basalt),j===7?(theme===5?0xf4753d:0xB0cf55):pick(basalt));last=q
      }
      if(theme===5)for(let k=0;k<8;k++)lit.tri(last[k],last[(k+1)%8],[x+1.94,y+h-.17,z],0xf94a1e,0xffb316,0xfe7833);
      else for(let k=0;k<8;k++)land.tri(last[k],last[(k+1)%8],[x+1.94,y+h+.28,z],0x6f972e);
    }
    if(theme===11){formation(-11.6,-2.27,23,6.48);formation(11.6,2.27,23,6.48)}
    else{formation(-17.51,-3.3,27,9.1);formation(-13.3,6.8,14,4.9);formation(-13.6,-11.6,16,5.61)}
  }
  if(theme===6||theme===15){
    for(let i=0;i<16;i++){
      const a=i*pi/8, x=10.14*sin(a),z=10.14*cos(a),y=height(x,z);
      if(Math.abs(x)<4.4)continue;
      let h=theme===6?range(2.12,6.4):range(5.5,9.4);
      collide(x,z,1.1,h);
      if(theme===6){
        for(let j=0;j<h/1.49;j++)land.box(x,y+j*1.45+.56,z,1.58,1.39,1.42,pick([0x7d8267,0x85916c,0x869878]),a);
        for(let j=0;j<4;j++)bush(x+range(-.8,.8),y+1.49*Math.ceil(h/1.49)-.22,z+range(-.4,.4),range(.81,1.47));
        jewel(x,y+.89,z-.86,.83,0x1dfa87)
      }else{
         let a=ring(x,y-.33,z,1.2,1.2,6),b=ring(x,y+h*.68,z,.92,.92,6),c=ring(x+.21,y+h,z,.061,.061,6);
         land.skin(a,b,0x453b69,0x6358a6);land.skin(b,c,0x9086ed,0xe9f9ff);
         jewel(x+.21,y+h*.93,z,1.15,0xaaaaef)
      }
    }
  }
  if(theme===9){
   for(let j=0;j<52;j++){
    const a=range(0,tau),rad=range(.89,1.044)*r,x=cos(a)*rad,z=sin(a)*rad,y=height(x,z);
    if(Math.abs(x)<5.22||y<-.6)continue;
    const c=pick([0xcd345b,0xff7350,0xde443f,0xff914a,0xd64684]),size=range(.51,1.54);
    for(let i=0;i<10;i++){
     let p=local(x,y,z,i*2.39),d=range(.22,.88)*size,w=range(.44,.8)*size;
     const a=ring(x,y-.1,z,.1,.1,5),b=ring(...p(0,.41*w,d),.092,.092,5),t=ring(...p(.04,w*1.57,d*1.04),.054,.054,5);
     fine.skin(a,b,tint(c,.66),c);fine.skin(b,t,c,mix(c,0xffce98,.4));
    }
   }
  }
  if(theme===12){
    const y=height(0,0),ivory=0xffe6b5;
    for(let s of [-1,1]){
      const arc=t=>[s*(6.9*cos(t*pi/2)),y+7.86*sin(t*pi/2),-4.11];
      collide(s*6.9,-4.11,.7,7);
      const cross=t=>{
        let [x,u,z]=arc(t),out=[];
        for(let j=0;j<6;j++){
          let a=j*pi/3;out.push([x+.69*cos(a)*cos(t*pi/2),u+.69*cos(a)*s*sin(t*pi/2),z+.78*sin(a)])
        }
        return out
      };
      for(let j=0;j<13;j++){
        let t=j/13,u=(j+1)/13,[x,v,z]=arc(t),[x1,v1]=arc(u);
        land.skin(cross(t),cross(u),0xddb380,ivory);
        const point=[(x+x1)*.5-s*cos(t*pi/2)*1.84,(v+v1)*.5-1.94*sin(t*pi/2),z];
        land.tri([x,v,z+.42],[x1,v1,z+.4],point,ivory);
        land.tri([x,v,z-.4],[x1,v1,z-.4],point,0xedc389)
      }
    }
  }
 }
 // Crags break the silhouette`);
fs.writeFileSync('islands.js',v)
