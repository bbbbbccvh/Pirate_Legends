const fs=require('fs');let v=fs.readFileSync('islands.js','utf8');
function sub(a,b){if(!v.includes(a))throw Error("missing "+a);v=v.replace(a,()=>b)}
sub('  watchtower(-10,-r*.735,22,3.98,true);',`
  watchtower(f===2?10:-10,-r*.735,f===2?18:22,3.98,true);
  // Distinct harbours on the two faction frontiers.
  if(f===2){
   const z=.66*r,y=height(0,z),brick=0xa3634d,red=0x9f252c;
   for(let s of [-1,1]){
    let x=s*8.46;
    land.box(x,y+3.06,z,5.08,8.2,3.79,brick);
    for(let n=0;n<3;n++)collide(s*(7+n*1.57),z,1.94,8.16);
    for(let i=0;i<5;i++)land.box(x,y+.38+i*1.47,z,5.15,.22,3.96,0xca8660);
    for(let a of [-1,1]){
      const zz=z+a*2.08;
      land.box(x,y+5.73,zz,.27,2.7,.22,tar);
      land.box(x,y+4.77,zz+.16*a,2.42,3.36,.12,red);
      land.tri([x-1.21,y+3.1,zz+.16*a],[x+1.21,y+3.1,zz+.16*a],[x,y+2.1,zz+.18*a],red);
      const p=(u,v)=>[x+u,y+4.87+v,zz+.26*a];
      for(let j=0;j<8;j++){
       let t=j*pi/4;
       land.tri(p(0,0),p(cos(t)*.49,sin(t)*.49),p(cos(t+.38)*.87,sin(t+.38)*.87),sun)
      }
    }
   }
   land.box(0,y+7.13,z,23,1.79,3.81,brick);
   land.box(0,y+7.94,z,23.1,.38,4,0xe29d64);
   for(let a=-9;a<=9;a++)land.box(a*1.14,y+8.38,z+1.5,.65,.79,.78,brick);
   for(let a=-7;a<=7;a++){
    land.pole(a*.74,y+6.32,z,.134,-(.6+Math.abs(a)*.09),.01,tar,5)
   }
   flag(0,y+8.04,z,2.45,red);
   for(let v of [-1,1])watchtower(v*30,-r*.295,16,2.28)
  }
  if(f===1){
   const z=r*.665,y=height(0,z);
   for(let s of [-1,1]){
    let x=s*14;
    const h=12.72;
    land.pole(x,y+7,z,2.77,h-7,1.7,0xd19c69,8);
    land.pole(x,y+h-1,z,3.8,5.56,.04,0x236e4c,8);
    land.pole(x,y+h-1.22,z,3.86,.24,3.81,gold,8);
    flag(x,y+h+4.11,z,1.81,0x30936f);
    palm(s*6.92,z+1.39,7.23,-s*1.52,1.36);
   }
   ropeLine(-13,y+10.72,z,13,y+10.72,z,5.6);
   ropeLine(-13,y+11.79,z+.23,13,y+11.79,z+.23,4.27);
  }`);
sub('    for(let j=0;j<4;j++)collide(s*9.5,-5.7+j*3.86,2.4,6);',`
    for(let j=0;j<4;j++){
     let z=-5.7+j*3.86;
     collide(s*9.5,z,2.4,6);
     collide(s*12.69,z,2.08,Math.max(1.93,y+3-height(s*12.69,z)));
    }`);
sub('  land.pole(0,y+11,0,2.51,3.11,.26,teal,7);',`
  if(theme===8||theme===13){
   for(let s of [-1,1]){
    const x=s*7.45,z=16,y=height(x,z),C=theme===8?0xb97453:0x678867;
    let h=theme===8?8.2:10.4;
    land.box(x,y+.38,z,3.21,1.73,3.16,stone);
    land.box(x,y+1.44,z,2.43,.44,2.46,teal);
    land.pole(x,y+1.64,z,1.51,h,1.03,C,4);
    land.pole(x,y+1.64+h,z,1.46,.4,1.4,gold,4);
    land.pole(x,y+2+h,z,1.44,2,.04,C,4);
    collide(x,z,1.54,h+4);
    if(theme===8){
      jewel(x,y+3.74+h,z,2.86,0xffcb29);
      for(let i=0;i<4;i++)land.pole(x,y+2.29+i*2,z,1.6-.13*i,.28,1.58-.13*i,teal,4)
    }else{
      for(let i=0;i<3;i++)land.pole(x,y+2.74+i*2.5,z,1.68-.14*i,.31,1.69-.14*i,teal,4)
    }
   }
   if(theme===13){
    land.box(0,y+10.11,16,14.74,2.24,2.1,0x739674);
    land.box(0,y+9.16,16,15.28,.58,2.58,0x527556);
    land.box(0,y+11.62,16,16.12,.96,2.38,0x407651);
    for(let j=0;j<14;j++)bush(range(-7,7),y+12.07,16,range(.82,1.64),true)
   }
  }
  land.pole(0,y+11,0,2.51,3.11,.26,teal,7);`);
fs.writeFileSync('islands.js',v);
