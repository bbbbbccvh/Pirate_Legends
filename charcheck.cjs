const fs=require('fs');let s=fs.readFileSync('charview.cjs','utf8').replace('m.userData.animate(.55,.1,opts)','m.userData.animate(opts.t||.55,opts.t||.1,opts)')
s=s.slice(0,s.indexOf('for(let [poses'))+`
for(let [poses,elev] of [1,.63,.3].map(q=>[0,.25,.5,.75,1,1.25,1.5,1.75].map((k,i)=>[0,-1.57,(i%4-1.5)*1.5,{speed:q,sprint:q>.7,t:k*Math.PI/(3.87+q*8.97)/Math.min(1,.2+1.46*q)||.001}])).flatMap(L=>[[L.slice(0,4),.15],[L.slice(4),.15]])){
`+s.slice(s.indexOf('await page.evaluate(('));fs.writeFileSync('charrun.cjs',s.replace("'char'+(++j)","'char'+(100+(++j))"))
