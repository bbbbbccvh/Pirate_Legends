const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')

// node voiceQA.cjs [path/to/index.html] [--record]
const file=process.argv.slice(2).find(a=>a!=='--record')||'game.local.html'
const record=process.argv.includes('--record')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1152,height:800}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(15000)
  await p.addInitScript(record=>{
   const probe=window.voiceProbe={slices:[],chunks:[]}
   const compressor=AudioContext.prototype.createDynamicsCompressor
   AudioContext.prototype.createDynamicsCompressor=function(){
    const limiter=compressor.call(this)
    if(!probe.ctx){
     probe.ctx=this
     probe.meter=this.createAnalyser()
     limiter.connect(probe.meter)
     probe.peak=()=>{
      const samples=new Float32Array(probe.meter.fftSize)
      probe.meter.getFloatTimeDomainData(samples)
      return Math.max(...samples.map(Math.abs))
     }
     if(record){
      const dest=this.createMediaStreamDestination()
      limiter.connect(dest)
      probe.rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus'})
      probe.rec.ondataavailable=e=>probe.chunks.push(e.data)
     }
    }
    return limiter
   }
   const original=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    original.apply(this,args)
    if(args.length<3||this.buffer?.numberOfChannels!==1||this.buffer.duration<=12)return
    const [when,offset,duration]=args
    const start=Math.max(this.context.currentTime,when)
    const slice={offset,start,end:start+duration/this.playbackRate.value,ended:false}
    probe.slices.push(slice)
    this.addEventListener('ended',()=>{slice.ended=true},{once:true})
   }
  },record)
  await p.goto(pathToFileURL(file).href)
  const click=a=>p.click('[data-a="'+a+'"]')
  await click('settings')
  await p.waitForFunction(()=>voiceProbe.ctx?.state==='running')
  if(record)await p.evaluate(()=>voiceProbe.rec.start())
  let prev=-1
  for(let i=0;i<4;i++){
   const n=await p.evaluate(()=>voiceProbe.slices.length)
   await click('voice'+i)
   await p.waitForFunction(n=>voiceProbe.slices.length>n,n)
   await p.waitForFunction(n=>{
    const {ctx,slices}=voiceProbe
    return slices.slice(n).every(s=>s.ended&&ctx.currentTime>s.end+.15)
   },n)
   const clips=await p.evaluate(n=>voiceProbe.slices.slice(n),n)
   const length=Math.max(...clips.map(s=>s.end))-clips[0].start
   assert(length>1&&length<6,'unexpected preview length '+length)
   // The bank is encoded in speaker order. The words can play in any order.
   assert(clips.every(s=>s.offset>prev),'preview reused the previous voice')
   prev=Math.max(...clips.map(s=>s.offset))
   console.log('PASS voice',i+1,clips.length,'clips',length.toFixed(2)+'s')
  }
  if(record){
   const url=await p.evaluate(()=>new Promise((resolve,reject)=>{
    const {rec,chunks}=voiceProbe
    rec.onstop=()=>{
     const reader=new FileReader()
     reader.onload=()=>resolve(reader.result)
     reader.onerror=()=>reject(reader.error)
     reader.readAsDataURL(new Blob(chunks,{type:rec.mimeType}))
    }
    rec.stop()
   }))
   fs.writeFileSync('voices.webm',Buffer.from(url.split(',')[1],'base64'))
  }
  await p.waitForFunction(()=>voiceProbe.peak()>.0001)
  await p.click('#modal [data-a="mute"]')
  await p.waitForFunction(()=>voiceProbe.peak()<.0001)
  await p.click('#modal [data-a="mute"]')
  await p.waitForFunction(()=>voiceProbe.peak()>.0001)
  const count=await p.evaluate(()=>voiceProbe.slices.length)
  const setVolume=v=>p.locator('#voices').evaluate((el,n)=>{
   el.value=n
   el.dispatchEvent(new Event('input',{bubbles:true}))
  },v)
  await setVolume(0)
  await click('voice3')
  assert.equal(await p.evaluate(()=>voiceProbe.slices.length),count)
  await setVolume(.85)
  await click('voice0')
  await p.waitForFunction(n=>voiceProbe.slices.length>n,count)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>document.querySelector('#modal').hidden)
  await p.waitForFunction(()=>voiceProbe.slices.every(s=>s.ended),null,{timeout:850})
  assert.deepEqual(errors,[])
  console.log('PASS master mute, voice slider, unmute and closing during speech')
  const heard=async action=>{
   const n=await p.evaluate(()=>voiceProbe.slices.length)
   await action()
   await p.waitForFunction(n=>voiceProbe.slices.length>n,n)
   return p.evaluate(n=>voiceProbe.slices.slice(n).map(s=>s.offset),n)
  }
  await click('workshop')
  for(let i=0;i<4;i++){
   await heard(()=>p.click('[data-yard="order'+i+'"]'))
   await p.click('[data-yard="list"]')
  }
  await p.click('[data-yard="exit"]')
  await click('city')
  await p.waitForFunction(()=>document.querySelector('#action').innerText.includes('Lotsin'))
  const first=await heard(()=>p.keyboard.press('e'))
  assert.deepEqual(await heard(()=>click('repeatVoice')),first)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>voiceProbe.slices.every(s=>s.ended))
  console.log('PASS four shipyard contracts, Lina and replay')
  assert.deepEqual(errors,[])
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
