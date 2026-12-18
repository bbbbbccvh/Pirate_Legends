const pw=require('playwright-core')
;(async()=>{
let browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']})
try{
const code=require('esbuild').buildSync({entryPoints:['audio.js'],bundle:true,format:'iife',globalName:'src',write:false}).outputFiles[0].text
const page=await browser.newPage()
page.on('pageerror',console.log); page.on('console',m=>console.log(m.text()))
await page.setContent('<body style="margin:0"></body>')
await page.addScriptTag({content:code})
const data=await page.evaluate(async()=>{
  const seconds=32,rate=22050,n=seconds*rate,a=new OfflineAudioContext(2,n,rate)
  let t=0
  window.AudioContext=class{
    constructor(){return new Proxy(a,{get(obj,k){if(k==='currentTime')return t;if(k==='state')return 'running';if(typeof obj[k]==='function')return obj[k].bind(obj);return obj[k]}})}
  }
  const b=src.audio()
  b.set(.91,.67,.91);b.update(.1,{})
  b.start()
  const sounds='click coin chest discovery victory hurt sword hit cannon boom splash thunder step jump heal bell'.split(' ')
  for(let i=0;i<seconds*20;i++){
    t=i/20
    b.update(.05,{night:t>22,sea:t>6,storm:t>16&&t<24,menu:t<6,battle:t>=10&&t<19})
    if(t>=20&&i%14===0)b.play(sounds[Math.floor((t-20)/.7)])
  }
  const now=performance.now()
  const v=await a.startRendering()
  console.log('render ms',performance.now()-now)
  const L=v.getChannelData(0),R=v.getChannelData(1)
  let vals=new Int16Array(n)
  let peak=0,rms=0
  for(let i=0;i<n;i++){
    const x=(L[i]+R[i])*.5
    vals[i]=Math.round(x*32767)
    peak=Math.max(peak,Math.abs(x));rms+=x*x
    if(i%rate===rate-1){console.log(i/rate|0,'rms',Math.sqrt(rms/rate).toFixed(3),'peak',peak.toFixed(3));rms=0;peak=0}
  }
  let raw='',data=new Uint8Array(vals.buffer)
  for(let i=0;i<data.length;i+=65536)raw+=String.fromCharCode(...data.slice(i,i+65536))
  return btoa(raw)
})
const raw=Buffer.from(data,'base64')
const h=Buffer.alloc(44)
h.write('RIFF',0);h.writeUInt32LE(raw.length+36,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(22050,24);h.writeUInt32LE(44100,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(raw.length,40)
require('fs').writeFileSync('audiotest.wav',Buffer.concat([h,raw]))
}finally{await browser.close()}})()
