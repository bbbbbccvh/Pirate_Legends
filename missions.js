import {districtTrial} from './citytasks.js'
import * as T from 'three'
import {dist,nearest} from './world.js'
export function missions({S,R,panel,close,guard,districts,depots,arena,toast,reward,ground,save,dialogue,play}){
 const D=districts,P=(x,z)=>({x:x+3300,z})
 const quests=[
 ['Der verschwundene Rat',D[0],'Erfahre, warum Veyr den Hafen sperrt.','Sprich mit der Lotsin am Kai.'],
 ['Die schwarze Liste',D[1],'Bringe die Namen der Gefangenen zur Marktfrau.','Übergib das Register.'],
 ['Glut unter Asche',D[2],'Schmied Ruan versteckt Waffen für den Widerstand.','Hole die Klingen ab.'],
 ['Kurier der Küste',D[4],'Die Glocken schweigen seit dem Putsch.','Warne den Glöckner.'],
 ['Fluchtweg',D[3],'Die Schmuggler kennen eine geheime Passage.','Vereinbare die Flucht.'],
 ['Das Sonnenauge',D[5],'Im Steinkreis liegt der Schlüssel zum Archiv.','Untersuche das Siegel.'],
 ['Salz und Eisen',D[6],'Befreie die Arbeiter der Salzmine.','Öffne das Schloss.'],
 ['Das Gegengift',D[7],'Die Heilerin kennt ein Mittel gegen Veyrs Gift.','Hole die Kräuter.'],
 ['Die erste Bresche',P(0,-530),'Kämpfe gegen die Besatzung.','Besiege fünf Wachen.'],
 ['Vier Feuer',depots[0],'Sabotiere die vier Versorgungsposten mit E oder besiege 50 Wachen.','Sabotiere die Stützpunkte.'],
 ['Der rote Marschall',arena,'Besiege Veyr. Weiche seinem roten Kreis mit Q aus.','Besiege Veyr in drei Phasen.'],
 ['Blinder Passagier',P(120,1150),'Im Gebüsch wartet ein Deserteur.','Versteck durchsuchen.'],
 ['Der verlorene Ring',P(-260,630),'Suche den Ring der Marktfrau.','Ring bergen.'],
 ['Hoch über dem Hafen',P(330,1090),'Springe durch das goldene Zeichen.','Springen und E drücken.'],
 ['Keine Spuren',P(-920,570),'Ein Scheinwerfer sucht den Steg ab.','Schleiche am Licht vorbei.'],
 ['Der letzte Funke',P(780,560),'Überbringe die Glut vom Eisenviertel.','Feuer entzünden.'],
 ['Ein hoher Preis',P(-710,-120),'Versorge die Flüchtlinge mit zwei Mangos.','2 Mangos spenden.'],
 ['Waldzeichen',P(700,-145),'Finde den alten Grenzstein.','Inschrift lesen.'],
 ['Die Nordstraße',P(0,-350),'Kundschafte den Zugang zur Zitadelle aus.','Beobachtungsposten einrichten.'],
 ['Schiffbruch',P(1210,-110),'Die Fischer brauchen zwei Bretter.','2 Holz abgeben.']
 ]
 let light
 const done=i=>R.done.includes(i)
 function complete(i){
  if(done(i))return
  R.done.push(i);S.fruit+=2;reward(65+i*5,50,quests[i][0]+' geschafft')
  if(R.active===i)R.active=quests.findIndex((q,j)=>!done(j))
 }
 function goal(i=R.active){
  if(i===9||i===10&&!guard.ready())return nearest(depots,S,p=>!(R.depots&1<<depots.indexOf(p)))||arena
  return quests[i]?.[1]
 }
 function track(i){R.active=i;S.mark=null;save()}
 function use(){
  const p=nearest(depots,S,p=>!(R.depots&1<<depots.indexOf(p)))
  if(p&&dist(S,p)<5)return {label:p.name+' sabotieren',run(){R.depots|=1<<depots.indexOf(p);play('boom');toast(p.name+' zerstört');save()}}
  const i=quests.findIndex((q,j)=>!done(j)&&![8,9,10].includes(j)&&dist(S,q[1])<5)
  if(i<0)return
  return {label:quests[i][3],run(){
   if(districtTrial(i,{panel,close,play,complete}))return
   if(i===13&&S.jumpTest!==true)return toast('Springe und drücke E in der Luft.')
   if(i===16&&S.fruit<2||i===19&&S.wood<2)return toast('Vorräte fehlen')
   if(i===16)S.fruit-=2
   if(i===19)S.wood-=2
   complete(i)
   if(i===0)dialogue('Das rote Banner','„Marschall Veyr hält unseren Rat unter dem Palast gefangen. Du kannst seine vier Lager zerstören oder seine Legion direkt angreifen. Die Stadt hilft dir. Öffne mit M die Karte und wähle deinen Weg.“','Nach Kronhafen','Lina · Hafenlotsin')
  }}
 }
 return {track,goal,use,pack:()=>0,merge:w=>w.q.forEach(complete),init(group){
  light=new T.Mesh(new T.TorusGeometry(.8,.09,7,30),new T.MeshBasicMaterial({color:0xffdd52}));group.add(light)
 },update(t){
  if(R.losses>=5||R.captured)complete(8)
  if(guard.ready())complete(9)
  if(R.captured)complete(10)
  const p=goal();light.visible=!!p
  if(p){light.position.set(p.x,ground(p)+3.6+Math.sin(t*3)*.2,p.z);light.rotation.y=t*1.6}
 },objective:()=>[quests[R.active]?.[0]||'Kronhafen befreit',(quests[R.active]?.[3]||'Alle Aufgaben erfüllt')+' · J Aufträge · '+R.losses+'/240'],
 list:()=>quests.map(([name,p,description,task],i)=>({...goal(i),name,description,task,done:done(i),locked:false,prize:65+i*5})),dispose(){light?.geometry.dispose();light?.material.dispose()}}
}
