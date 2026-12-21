// Short, repeatable encounters in the districts. All timers belong to the
// visible encounter so closing it can't trigger a delayed reward.
export function districtTrial(i,{panel,close,play,complete}){
 const options={
  1:['Die schwarze Liste','„Die echte Liste ist gestern im Regen nass geworden. Der Schreiber ist Linkshänder und benutzt blaue Tinte.“ Welches Blatt schmuggelst du hinaus?',['Glattes Papier · blauer Wachsrand','Wellige Seiten · verwischtes Blau','Welliges Blatt · scharfe schwarze Schrift'],[1],'Die Namen sind in Sicherheit. Die Marktfrau verrät euch einen Fluchtweg.'],
  4:['Pakt der Schiffer','„Veyr zählt jeden Kahn, der ausläuft. Unter Wasser liegt ein alter Tunnel. Bei Flut steht er bis zur Decke voll.“ Wie bringst du die Familien hinaus?',['Durch den Tunnel bei Ebbe','Mit allen Booten bei Sonnenaufgang','Durch den Tunnel bei Flut'],[0],'Die Schiffer bringen die erste Familie in Sicherheit.'],
  7:['Das Gegengift','„Erst die Blüte zerreiben. Die Wurzel kommt ganz am Ende. Gib den Tau niemals auf das trockene Holz.“',['Morgentau','Salzwurzel','Sternblüte'],[2,0,1],'Das Gegengift schwächt Veyrs Pulverattacken.'],
  11:['Der blinde Passagier','Ein Deserteur nennt sich Wachmann. Er behauptet, am Nordtor gestanden zu haben, mit Blick auf den Sonnenaufgang. Seine Uniform riecht nach frischem Teer. Was überprüfst du?',['Die Schiffswerft und ihre Mannschaftsliste','Die Salzstollen','Die Kornspeicher'],[0],'Der Matrose hat den Schlüssel zur Werft gestohlen. Er hilft jetzt der Hafenwache.'],
  17:['Waldzeichen','Die Spur im Moos beginnt beim Nest. Sie führt über die Quelle, unter dem Felsen hindurch und zurück zum Nest.',['Quelle','Fels','Nest'],[2,0,1,2],'Du entdeckst die Zeichen der früheren Lotsen.']
 }
 let box
 function show(title,description,html){
  panel(title,'<p>'+description+'</p><div id="trial">'+html+'</div><p id="trialHint"></p>','trial')
  box=document.getElementById('trial')
 }
 function hint(text){const e=document.getElementById('trialHint');if(e)e.textContent=text}
 function buttons(list,fn){
  list.forEach((v,n)=>{
   const el=document.createElement('button');el.className='choice';el.textContent=v
   el.onclick=()=>fn(n,el);box.appendChild(el)
  })
 }
 function solved(text){
  close();complete(i);play('bell')
  if(text)panel('Auftrag erfüllt','<p>'+text+'</p><button class="goldBtn" data-a="close">Weiter</button>','dialog','dialogue')
 }
 if(options[i]){
  const [title,desc,labels,answer,text]=options[i]
  let n=0
  show(title,desc,'')
  buttons(labels,j=>{
   if(j!==answer[n]){n=0;play('plank');return hint('Das passt nicht zusammen. Versuche es noch einmal.')}
   if(++n===answer.length)return solved(text)
   play('click');hint('Richtig · '+n+' / '+answer.length)
  })
  return true
 }
 if([2,6,14].includes(i)){
  const [title,desc,verb]=i===2?['Die letzte Esse','Schlage dreimal ins goldene Feld, um Ruans Stahl zu härten.','Hammer schlagen']:i===6?['Die Salzmine','Drei Sperrriegel halten die Arbeiter gefangen. Drehe jeden Bolzen im goldenen Bereich.','Riegel drehen']:['Nachtwache','Der Lichtkegel wandert über den Steg. Schleiche in drei Schritten im goldenen Zeitfenster vorbei.','Vorschleichen']
  let n=0,x=0,start=performance.now(),center=.62
  show(title,desc,'<div style="height:25px;margin:2em 0;position:relative;background:#06202a;border:2px solid #aa7645"><div style="position:absolute;background:#ebbb59;height:100%;width:30%;left:47%"></div><i style="position:absolute;background:#fff;height:140%;top:-20%;width:6px;box-shadow:0 0 7px cyan"></i></div>')
  const needle=box.querySelector('i'),band=box.firstElementChild.firstElementChild
  function tick(now){
   if(!box.isConnected)return
   x=.5+.485*Math.sin((now-start)*(.00235+n*.00043))
   needle.style.left=100*x+'%'
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  buttons([verb],()=>{
   if(Math.abs(x-center)>.155){play('plank');return hint('Knapp daneben · '+n+' / 3')}
   if(++n===3)return solved(i===2?'Die gehärtete Klinge durchdringt die Rüstung der Roten Flotte. In Kronhafen verursachst du 20 % mehr Schaden.':'')
   play('hammer');center=n===1?.26:.76;band.style.left=100*(center-.15)+'%';hint('Geschafft · '+n+' / 3')
  })
  return true
 }
 if([3,5,12].includes(i)){
  const title=i===3?'Das Geläut':i===5?'Die Sonnenlinse':'Die Spur im Sand'
  const labels=i===3?['Tiefe Glocke','Hafenglocke','Silberglocke']:i===5?['Mond','Sonne','Stern']:['Möwe','Krebs','Muschel']
  const order=i===3?[2,0,2,1]:i===5?[0,1,2,2,0]:[1,2,1,0]
  show(title,'Merke dir die Reihenfolge der Lichtzeichen. Wiederhole sie, sobald alle Felder frei sind.','')
  let n=0,busy=true
  buttons(labels,j=>{
   if(busy)return
   if(j!==order[n])return replay()
   play('bell')
   if(++n===order.length)return solved('')
   hint(n+' / '+order.length)
  })
  async function replay(){
   busy=true;n=0;hint('Beobachte die Zeichen …')
   for(const j of order){
    await new Promise(r=>setTimeout(r,270))
    if(!box.isConnected)return
    const el=box.children[j];play('bell');el.style.cssText='background:#ffcf6a;color:#142734;transform:scale(1.03)'
    await new Promise(r=>setTimeout(r,550));el.style.cssText=''
   }
   busy=false;hint('Du bist dran.')
  }
  replay();return true
 }
 return false
}
