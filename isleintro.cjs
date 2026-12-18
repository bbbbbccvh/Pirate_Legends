const fs=require('fs');let v=fs.readFileSync('isleview.js','utf8');
v=v.replace('PCFShadowMap','PCFSoftShadowMap').replace('54,16','56,16').replace('-10,.24,-26','-11,.06,-27.5').replace('rotation.y=.7;','rotation.y=-.83;');
v=v.replace('let [k,x,y,z',`let eye=terrain[0].height(0,-21)
 let [k,x,y,z`).replace(' ][i]',` ,[0,-21,13,-7,-6,1.7,-26],
 [0,-17.25,11.25,-9.25,-4.75,1.7,-25],
 [0,-13.5,9.5,-11.5,-3.5,1.7,-24],
 [0,-9.75,7.75,-13.75,-2.25,1.7,-23],
 [0,-6,6,-16,-1,1.7,-22],
 [0,2.2,eye+2.7,-19.2,-4,2.6,-50],
 [0,1.1,eye+3.45,-17.2,-2,2.73,-35],
 [0,0,eye+3.32,-15.2,0,eye+1.53,-21]
 ][i]`);
fs.writeFileSync('isleview.js',v);
