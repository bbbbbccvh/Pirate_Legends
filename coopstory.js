import {nearest,isles} from './world.js'

// Each bit records a deed by either pirate. Chapters pay out once, in order,
// even when a crew takes the fort early or a later packet arrives first.
const chapters=[
 ['Zwei Überlebende','Öffnet die Truhe am Wrack mit E.',
  'Zwei Feuer wiesen uns den Weg nach Port Azura. Eines davon lockte uns aufs Riff. In der Truhe liegt das Logbuch der Lotsin.'],
 ['Ein falsches Licht','Entert oder versenkt ein feindliches Schiff.',
  'Die Lotsin hat eine Patrouille beim Aussetzen falscher Leuchtbojen beobachtet. Holt euch den Befehl für die nächste Nacht. Einer kann steuern, der andere mit K zusteigen und mit F feuern.'],
 ['Das Signal der Flotte','Erobert ein Fort und hisst im Hof eure Flagge.',
  'Heute Nacht soll ein ganzer Konvoi auflaufen. Die Flotte sendet ihre Befehle von den Festungen aus. Nehmt eine davon ein und warnt die Schiffe. Der Eingang liegt im Süden.'],
 ['Die Korallenkrone','Startet die Jagd mit P. Trefft beide das Seeungeheuer.',
  'Der Konvoi hat gewendet, doch im Fahrwasser lauert die Korallenkrone. Wählt sie im Crewmenü aus und feuert mit F, bis ihr beide ihren Panzer durchbrochen habt.'],
 ['Vor Tagesanbruch','Bringt die Befehle zu Mira in Port Azura.',
  'Der Weg ist frei. Mira braucht die Liste der falschen Leuchtfeuer für ihre neue Seekarte. Ihr findet sie an der südlichen Hafenstraße.']
]
const prizes=[[45,25],[80,50],[100,65],[135,80],[250,140]]
const ending='In der Hafeneinfahrt leuchten jetzt zwei Laternen übereinander. Die obere für das Fahrwasser, die untere für die beiden, die den Konvoi gerettet haben.'

export function coopStory({S,enemies,trophies,npcs,forts,dialogue,reward,play,crew,raid:getRaid}){
 let bits=0,stage=0
 const wreck=trophies.find(o=>o.i===0),mira=npcs.find(n=>n.port===1&&n.role===0)
 const fort=nearest(forts.forts,isles[0])
 function merge(value){
  if(!Number.isInteger(value)||value<0||value>31)return
  bits|=value
  if((bits&1)&&!S.loot.includes(0))S.loot.push(0)
  while(stage<chapters.length&&(bits&(1<<stage))){
   const i=stage++
   reward(...prizes[i],stage===chapters.length?'Konvoi gerettet!':'Crew · '+chapters[i][0]+' geschafft')
   if(stage===chapters.length)play('victory')
  }
 }
 function update(){
  const deeds=(S.loot.includes(0)?1:0)|(S.boarded||S.sunk?2:0)|
   (forts.forts.some(f=>f.state.stage===4)?4:0)|(S.crownWon?8:0)
  if(deeds&~bits)merge(deeds)
 }
 function goal(){
  switch(stage){
   case 0:return wreck
   case 1:return nearest(enemies,isles[0],e=>!e.boss&&!e.cleared&&!e.dead)
   case 2:return fort
   case 3:return getRaid()?.boss
   case 4:return mira
  }
 }
 function objective(){
  if(stage===chapters.length)return ['Konvoi gerettet','Port Azura ist sicher. Erkundet die Meere zusammen.']
  const [name,task]=chapters[stage]
  return ['Koop '+(stage+1)+'/5 · '+name,stage===3&&getRaid()?.boss.active?'Trefft die Korallenkrone beide mit F.':task]
 }
 function talk(n){
  if(n.port===4||n.port===10)return false
  if(n===mira&&stage===4)merge(16)
  const text=stage===chapters.length?ending:chapters[stage][2]
  dialogue(n.name,'„'+text+'“','Zurück zur Crew','Koop · Die falschen Feuer')
  return true
 }
 function journal(){
  const story=chapters.slice(0,stage+1).map(([name,task,text],i)=>
   '<h3>'+(i<stage?'✓ ':'')+name+'</h3><p>'+text+(i===stage?'<br><b>'+task+'</b>':'')+'</p>').join('')
  return '<h3>Koop · Die falschen Feuer</h3><p>Ihr teilt euch die Aufgaben. Beide erhalten die Kapitelbelohnungen. Eine neue Sitzung beginnt wieder am Wrack.</p>'+
   story+(stage===chapters.length?'<h3>Konvoi gerettet</h3><p>'+ending+'</p>':'')+
   '<h3>Nebenreise · Drei Küsten · '+crew.leg+'/3</h3><p>Besucht zusammen Port Azura, die Flüsterklippe und die Sonnenstufen.</p>'
 }
 return {goal,update,talk,objective,journal,pack:()=>bits,merge,use(){},extras:()=>[],dispose(){},got(){}}
}
