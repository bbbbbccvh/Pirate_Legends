const fs=require('fs');let v=fs.readFileSync('islands.js','utf8');
v=v.replace(' if(port||temple){\n  const reach=',' const pavement=new Batch;\n if(port||temple){\n  const reach=').replace('fine.quad(a,d,e,b,tint(c,.95)','pavement.quad(a,d,e,b,tint(c,.95)').replace('fine.tri(a,d,pt(x+.078,z+.072),tint(c,1.23))','pavement.tri(a,d,pt(x+.078,z+.072),tint(c,1.23))').replace('near.add(main,detail);low.add','near.add(main,detail);if(pavement.p.length)near.add(pavement.mesh(mat,false));low.add');
fs.writeFileSync('islands.js',v);
let z=fs.readFileSync('isleview.js','utf8');
z=z.replace('isles.slice(0,4)','isles').replace(' ][i]',' ][i]||[i-18,0,19,isles[i-18].r*1.72,0,5,0]');
fs.writeFileSync('isleview.js',z);
