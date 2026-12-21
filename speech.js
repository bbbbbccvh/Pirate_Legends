import {speech,takes} from './voicebank.js'

// Each speaker has an opening, an answer, a warning and a rising question.
// Keep short words together, leaving room for breath between clauses.
const phrases=[
 [[0,1,6],[4,5,0],[2,1,3],[5,4,1],[1,5,6],[3,0]],
 [[0,1,3,5],[2,4,7],[6,1,5,2],[3,0,6],[1,4,5],[2,7,3]],
 [[4,5,6,8],[1,3,4,7],[2,4,0,6],[7,2,3,8],[0,7,5,3],[5,1,8,4]],
 [[0,1,3,5],[4,1,2],[5,3,0],[1,2,3],[0,3,4],[2,0,1]]
]
export const samples=['Käpt’n Fen','Basko','Jaro','Mira Venn']
const cast=new Map([
 ['Käpt’n Fen',[0,.97]],['Basko',[1,.95]],['Jaro',[2,.98]],['Mira Venn',[3,.94]],
 ['Nela Rotfink',[1,1.08]],['Inés Dorn',[3,.87]],['Solveig',[2,.91]],['Enna Glut',[0,1.1]],
 ['Taví',[3,1.04]],['Asha',[0,1.05]],['Lina',[1,1.03]],['Sela',[3,1]],
 ['Mara Flint',[3,.96]],['Alva Sal',[0,1.04]],['Pelle Kamm',[2,1.04]],
 ['Taro Venn',[1,.98]],['Jona Reef',[2,1.08]],['Yara Nord',[1,1.1]]
])
export function speaker(name,who=''){
 const label=who.split(' · ')[0]
 if(cast.has(label))return label
 if(cast.has(name))return name
 if(name==='Das Lied der Morgenrot'||name==='Der zweite Polarstern')return 'Mira Venn'
 return ''
}

export function createVoices(ctx,output,bed){
 // One embedded, gap-padded track also works when opening the HTML offline.
 const bytes=Uint8Array.from(atob(speech),ch=>ch.charCodeAt(0))
 const decoded=ctx.decodeAudioData(bytes.buffer).catch(()=>null)
 let current=null
 function stop(){
  if(!current)return
  const t=ctx.currentTime,old=current
  current=null
  bed.gain.cancelScheduledValues(t)
  bed.gain.setTargetAtTime(1,t,.15)
  if(!old.bus)return
  old.bus.gain.setTargetAtTime(0,t,.006)
  for(const node of old.nodes)node.stop(t+.035)
 }
 function say(name,text=''){
  stop()
  const actor=cast.get(name)
  if(!actor)return
  const line=current={nodes:new Set()}
  decoded.then(buffer=>{
   if(!buffer||current!==line)return
   const [id,rate]=actor,words=phrases[id]
   let hash=0
   for(const c of text)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0
   const first=!text?0:text.includes('?')?3:text.includes('!')?2:hash%words.length
   const clauses=[first]
   if(text.length>78)clauses.push((first+1+hash%5)%words.length)
   if(text.length>180)clauses.push((first+3)%words.length)
   const bus=line.bus=ctx.createGain()
   bus.connect(output)
   let t=ctx.currentTime+.035
   bed.gain.cancelScheduledValues(ctx.currentTime)
   bed.gain.setTargetAtTime(.47,ctx.currentTime,.065)
   for(const index of clauses){
    const seq=words[index]
    for(const [j,key] of seq.entries()){
     const [offset,length]=takes[id][key]
     const node=ctx.createBufferSource(),last=j===seq.length-1
     node.buffer=buffer
     node.playbackRate.value=rate*(last?(index===3?1.07:.959):j===0?1.028:1)
     node.connect(bus)
     line.nodes.add(node)
     node.onended=()=>{
      node.disconnect()
      line.nodes.delete(node)
      if(!line.nodes.size){
       bus.disconnect()
       if(current===line)current=null
      }
     }
     node.start(t,offset,length)
     t+=length/node.playbackRate.value+(last?.21:j===0?.054:0)
    }
   }
   bed.gain.setTargetAtTime(1,t-.21,.19)
  })
 }
 return {say,stop}
}
