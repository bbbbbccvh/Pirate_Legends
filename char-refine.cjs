const fs=require('fs');let s=fs.readFileSync('char-original.txt','utf8').replace(/\r/g,'')
const replace=(a,b)=>{if(!s.includes(a))throw Error(a);s=s.replace(a,b)}
const insert=(a,b)=>replace(a,b+'\n'+a)
s=s.slice(0,s.indexOf('  const mix=(x,y,k)'))
insert('const shades=new Map()',`// Fine strokes stay attached to each articulated part. Fading them in the
// distance avoids crawl. Metal catches a much smaller glint than fabric.
mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vPaint; attribute float metal; varying float vMetal;\\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\\nvPaint=position;vMetal=metal;')
  shader.fragmentShader='varying vec3 vPaint; varying float vMetal;\\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',[
      'vec3 vEye=normalize(vViewPosition);',
      'float edge=max(dot(normal,vEye),0.);',
      'float side=smoothstep(.22,.62,edge);',
      'float detail=1.-smoothstep(3.,10.,length(vViewPosition));',
      'vec3 st=vPaint*vec3(127.,183.,119.);',
      'float stroke=sin(st.x+st.y*.26+st.z*.9+sin(st.y*.17)*1.6);',
      'float fleck=sin(st.x*.25+st.y+st.z*.4);',
      'outgoingLight*=1.+detail*(stroke*.034+fleck*.021);',
      'float glint=dot(normal,normalize(vEye+vec3(-.57,.79,.07)));',
      'vec3 sheen=mix(vec3(.44,.67,1.),vec3(1.,.94,.72),smoothstep(-.4,.65,normal.y));',
      'float rim=(1.-side)*smoothstep(.06,.32,edge)*smoothstep(-.2,.65,normal.y);',
      'outgoingLight+=sheen*(rim*(.061+.19*vMetal)+vMetal*(.48*smoothstep(.96,.995,glint)+.1*smoothstep(.72,.93,glint)));',
      'outgoingLight=mix(outgoingLight*.37+vec3(.008,.003,.009),outgoingLight,smoothstep(.035,.23,edge));',
      '#include <opaque_fragment>'
    ].join('\\n'))
}
const metals=new Set([0xffc64a,0xcd7b31,0x33cbd1,0x22bdb5,0xf9fff3,0x94c4d2,0xa5eef0])`)
replace("g.data={p:[],c:[],i:[]}","g.data={p:[],c:[],i:[],m:[]}")
replace("  const {r,g:green,b}=shades.get(color),{p,c,i}=g.data","  const {r,g:green,b}=shades.get(color),{p,c,i,m}=g.data,polish=metals.has(color)?1:0")
replace('p.push(x,y,z); c.push','m.push(polish); p.push(x,y,z); c.push')
insert("  geo.setIndex(data.i)",`  geo.setAttribute('metal',new T.Float32BufferAttribute(data.m,1))
  if(g.drape){
    // Linear combinations of two precomputed bend shapes. The seams,
    // gold trim and stitches travel with the cloth instead of separating.
    const tip=new Float32Array(data.p.length), wave=new Float32Array(tip.length)
    const {size,amount,phase}=g.drape
    for(let i=0;i<tip.length;i+=3){
      const x=data.p[i],y=data.p[i+1],z=data.p[i+2]
      const f=min(1,max(0,-y/size)),k=f*f*amount
      tip[i]=k*sin(f*3.1+phase)
      tip[i+1]=k*(.37+z)
      tip[i+2]=k*cos(f*3.1+phase)
      wave[i]=k*cos(f*3.1+phase)
      wave[i+1]=k*(.33+.46*sin(x*9))
      wave[i+2]=-k*sin(f*3.1+phase)
    }
    geo.morphTargetsRelative=true
    geo.morphAttributes.position=[new T.BufferAttribute(tip,3),new T.BufferAttribute(wave,3)]
  }`)
insert("  mesh.castShadow",`  if(g.drape)g.drape.weights=mesh.morphTargetInfluences
  if(g.name==='Aurum')g.steelMesh=mesh`)
replace("  const tails=[],arms=[],legs=[]",`  mane.drape={size:.33,amount:.041,phase:.42}
  const tails=[],arms=[],legs=[]`)
replace("    legs.push({thigh,shin,foot,s})",`    thigh.name='Thigh '+s;shin.name='Shin '+s;foot.name='Boot '+s
    legs.push({thigh,shin,foot,s})`)
replace("    arms.push({s,arm,elbow})",`    arm.name='Shoulder '+s;elbow.name='Forearm '+s
    arms.push({s,arm,elbow})`)
replace("    tails.push({skirt,s})",`    skirt.drape={size:.56,amount:.062,phase:s*.68}
    tails.push({skirt,s})`)
replace("const x=sin(u*2.35),z=cos(u*2.35)","const x=sin(u*2.35),z=cos(u*2.35),pleat=.015*cos(19*u+.61*v)*v")
replace(".251+.116*v",".251+.119*v+pleat")
replace(".034*v+.106*v*(1-u)",".032*v+.065*v*(1-u)")
replace("(.122+.119*v)*z+.17*v*v,.84+.1*cos(18*u)+.29*v","(.131+.115*v+pleat)*z+.124*v*v,.67+.26*cos(19*u)+.41*v")
replace("grid(skirt,sea,14,6,cut)","grid(skirt,sea,24,8,cut)")
replace("grid(skirt,brass,14,1","grid(skirt,brass,24,1")
insert('    if(s===-1){',`    grid(skirt,trim,24,1,(u,v)=>{let [x,y,z]=cut(u,.855+.014*v);return [x+.006*s,y,z+.004]})
    for(let n=0;n<5;n++){
      const u=.063+n*.148
      let [x,y,z]=cut(u,.91)
      gem(skirt,brass,x+s*.004,y,z+.007,.012,.02,.009,4)
    }
    const edge=Array.from({length:7},(_,i)=>cut(.035+.045*sin(i*.57),i/7).slice(0,3))
    pipe(skirt,trim,.006,edge.map(([x,y,z])=>[x,y,z+.006]),4)`)
replace("const skirt=joint(root,s*.098,.022,.049)","const skirt=joint(root,s*.098,.022,.049)")
replace(".396],["," .354],[")
replace("end,.385","end,.362")
replace("-.259,.294","-.259,.251")
replace("-.237,.28","-.237,.24")
replace("    gem(shin,gold,s*.082,-.293,-.032,.014,.026,.025,4)",`    gem(shin,gold,s*.082,-.293,-.032,.014,.026,.025,4)
    stripe(shin,brass,-.043,.114,.117,.013)
    pipe(shin,leather,.007,[[s*.069,-.322,.045],[s*.079,-.235,.059],[s*.086,-.175,.055]],4)
    for(let j=0;j<3;j++){
      const y=-.336+j*.034
      pipe(shin,copper,.007,[[-.033,y,-.086],[.033,y+.026,-.086]],4)
      pipe(shin,leather,.007,[[.033,y,-.089],[-.033,y+.026,-.089]],4)
    }
    stripe(foot,copper,-.106,.097,.171,.012,-.068)
    pipe(foot,copper,.006,[[-.07,-.066,-.166],[-.051,-.04,-.168],[0,-.024,-.168],[.051,-.04,-.168],[.07,-.066,-.166]],4)`)
replace('  star(spine,0,.39,.166,.11,gold)',`  // Embroidered eight-point rose and a brass compass on the back of the coat.
  const hoop=(g,c,x,y,z,r,wire)=>{
    pipe(g,c,wire,Array.from({length:21},(_,i)=>[x+r*cos(i*PI*.1),y+r*sin(i*PI*.1),z]),4)
  }
  hoop(spine,brass,-.073,.393,.156,.085,.007)
  star(spine,-.073,.393,.163,.119,gold)
  gem(spine,0x33cbd1,-.073,.393,.182,.026,.026,.013)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const y=.188+j*.037
      pipe(spine,trim,.006,[[s*.153,y,.109],[s*.183,y+.011,.091],[s*.205,y+.029,.062]],4)
    }
  }`)
replace('    if(s===1)gem(spine,brass,.077,.366,.18,.035,.038,.016,5)',`    for(let j=0;j<6;j++){
      const x=-.076+j*.042,y=.217+j*.043,z=(.167+.019*sin(j*.64))*(s<0?-1:1)
      pipe(spine,brass,.0035,[[x,y,z],[x+.014,y+.014,z]],4)
    }
    if(s===1){
      gem(spine,brass,.077,.366,.18,.035,.038,.016,5)
      gem(spine,gold,.077,.366,.191,.021,.022,.009,5)
    }`)
replace("    gem(elbow,dark,0,-.306,-.011,.071,.096,.078)",`    for(let j=0;j<3;j++)gem(elbow,brass,s*.092,-.139,(j-1)*.032,.009,.009,.009,5)
    gem(elbow,dark,0,-.306,-.011,.071,.096,.078)`)
replace('  const sword=joint(arms[1].elbow,0,-.316,-.015)',`  const sword=joint(root)
  sword.name='Aurum'`)
insert('  // Sculpted jaw',`  const inlay=sword.data.p.length/3
  for(const s of [-1,1]){
    const x=s*.019
    pipe(sword,brass,.005,[[x,.007,-.17],[x,.009,-.275],[x,.014,-.461],[x,.022,-.579,.002]],4)
    for(let j=0;j<3;j++){
      const y=.012+.003*j,z=-.224-.094*j
      panel(sword,gold,[[[x,y,z-.033],[x,y,z-.033]],[[x,y-.017,z],[x,y+.017,z]],[[x,y,z+.033],[x,y,z+.033]]])
    }
  }
  gem(sword,0x22bdb5,.085,.003,-.132,.023,.034,.023)
  gem(sword,0x22bdb5,-.085,.003,-.132,.023,.034,.023)
  stripe(spine,shade,-.031,.235,.145,.024)`)
replace('  for(const s of [-1,1])for(const q of [-1,1]){','  const bladeStart=sword.data.p.length/3\n  for(const s of [-1,1])for(const q of [-1,1]){')
replace('const browY=hostile?.201:.211','const browY=hostile?.201:.215')
replace('      gem(eyes,id===1?0x27696a:dark,s*.078,.173,-.179,.027,.03*k,.013,8)',`      gem(eyes,id===1?0x27696a:id===0?0x307478:dark,s*.078,.173,-.179,.026,.029*k,.013,9)`)
replace('      gem(eyes,black,s*.076,.171,-.188,.017,.024,.009,7)','      gem(eyes,black,s*.076,.174,-.188,.016,.02,.009,8)')
replace('      gem(eyes,pearl,s*.079-.009,.187,-.196,.008,.009,.005,5)',`      gem(eyes,pearl,s*.079-.009,.187,-.196,.008,.009,.005,5)
      gem(eyes,paper,s*.077+.01,.165,-.195,.003,.004,.004,4)
      pipe(eyes,dark,.004,[[s*.041,.193,-.166],[s*.083,.206,-.164],[s*.123,.194,-.139],[s*.136,.195,-.128,0]],4)
      if(!female){
        for(let i=0;i<4;i++){
          const x=.091+.012*i,y=.086+.007*sin(i*1.9)
          gem(head,warm,s*x,y,.41*x-.198,.005,.006,.003,4)
        }
      }`)
replace('  const length=female?.403:.237','  const length=female?.398:.214')
replace('s*1.44,-length+.079*sin(i*2),.124,0','s*1.44,-length+.048*sin(i*2),.124,0')
insert('  if(!hostile){',`  for(let i=-1;i<=1;i++){
    const x=i*.071
    pipe(mane,glint,.012,[[x*.8,-.012,.12],[x*.75,-.088,.137],[x*.84,-length*.71,.144,.009],[x*1.29,-length-.014,.118,0]],5)
  }`)
replace('    stripe(mane,brass,-.004,.132,.076,.013,.06)',`    stripe(mane,brass,-.004,.132,.076,.013,.06)
    gem(mane,gold,0,-.026,.129,.026,.021,.012,6)`)
replace('const brim=hat===2?shade:black','const brim=hat===2?shade:0x272235')
replace('    const front=hat===2?-.274:-.259',`    const front=hat===2?-.274:-.259
    for(const s of [-1,1]){
      const r=hat===2?.33:.31
      const verts=Array.from({length:6},(_,i)=>{let k=i*.027+.128;let [x,y,z]=hatShape(s*k,.64);return [x*1.02,y+.006*sin(i*PI*.4),z*1.045]})
      pipe(head,brass,.005,verts,4)
      for(let j=0;j<4;j++){
        let [x,y,z]=hatShape(s*(.055+j*.048),.652)
        gem(head,gold,x*1.018,y,z*1.036,.01,.012,.01,4)
      }
    }`)
replace("    gem(head,brass,0,.392,.306,.042,.044,.017,8)","    gem(head,brass,0,.392,.306,.054,.052,.017,8)")
replace("    star(head,0,.394,.326,.049,gold)","    star(head,0,.394,.326,.065,gold)\n    gem(head,0x33cbd1,0,.393,.341,.017,.017,.013,8)")
replace('    grid(plume,coat===1?pearl:0xff6146,2,20,feather)',`    grid(plume,coat===1?pearl:0xff6146,2,20,feather)
    grid(plume,coat===1?gold:0xffb53a,2,20,(u,v)=>{let [x,y,z]=feather(.23+u*.36,v);return [x,y,z-.003]})
    for(let k=0;k<6;k++){
      const start=.14+k*.119
      const from=feather(.5,start),to=feather(.025,start+.085)
      pipe(plume,coat===1?brass:0xffa745,.003,[[from[0],from[1],from[2]-.005],[to[0],to[1],to[2]-.004,.001]],4)
    }`)
fs.writeFileSync('char-head.txt',s)
