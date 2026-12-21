import * as T from 'three'
import {buoy,raft} from './salvage.js'
import {pirate} from './characters.js'
import {isles,ports,nearest,dist,tide,arc,clamp} from './world.js'
export const route=[[-918,-210],[-855,-137],[-846,-48],[-906,16],[-914,117],[-863,183],[-904,262],[-985,288]]
export const survivor={x:-224,z:-833,name:'Jaros Floß'}
export const hints=[
 'Die Kiste steht am nördlichen Strand.',
 'Die Seeschwalbe ankert rechts vom Wrack. Nutze E in ihrer Nähe. Am Hafen findest du Mira auf dem südlichen Weg.',
 'Die Höhle liegt westlich von Port Azura. Die Wache greift an, sobald du dich dem Eingang näherst.',
 'Hinter den Säulen von Sonnenstufen wartet das letzte Siegel.',
 'Fahre nach Norden. Bleib beim Feuern in Bewegung und repariere mit R.',
 'Mira wartet am südlichen Eingang von Port Azura.',
 'Die Geretteten erzählen von einem zweiten Polarstern. Nur Solveig kennt die alten Seekarten des Nordens.',
 'Der Kartograf Jaro wollte die Spur der Nachtfeder verfolgen. Suche sein Floß vor Weißgrat und nimm ihn mit E an Bord.',
 'Die Leiter liegt auf der Südseite des Turms. Von oben kannst du die Inschrift im Eis lesen.',
 'Besiege die Wache und benutze den Runenstein bei der Truhe. Jaros Spruch lautet „Der Mond lockt die Welle, die Welle trägt das Schiff.“',
 'Schieß die Nachtfeder manövrierunfähig. Plündere beide Truhen nach dem Entern oder versenke sie und birg das rote Fass mit B.',
 'Enna liest die Brandschrift und kennt den Weg zwischen den Riffen.',
 'Beim ersten Tor startet die Uhr. Durchfahre alle acht leuchtenden Tore in 85 Sekunden. Nach Ablauf kannst du beim ersten Tor neu beginnen.',
 'Besiege die Wache und aktiviere den Altar. „Die Glut nährt die Flamme, die Flamme ruft die Sonne.“',
 'Die Mangroven filtern das Salz aus der Flut. Frage Taví, warum die Blätter schwarz werden.',
 'Syrra hält die Quelle der Strömungen in Bann. Ihre Dreifachsalve trifft vor allem stehende Ziele. Wechsle nach jedem Schuss den Kurs.',
 'Bezwinge die Tempelwache. „Der Wind weckt den Sand, der Sand wird zu Glas.“',
 'Asha war einst Falks Steuermann. Ihre Entscheidung kann dir eine ganze Breitseite ersparen.',
 'Falk hat die Krone an Bord. Entere sein Flaggschiff und plündere beide Truhen oder birg nach dem Untergang das rote Fass. Die Eskorte gibt erst auf, wenn du sie besiegst.',
 'Die Sternenkrone kann Wege ein für alle Mal festschreiben oder sie für alle freigeben. Deine Wahl wird gespeichert.',
 'Besuche die Häfen für Kurierfahrten. In Schwarzesse kannst du deine Bestzeit verbessern. Sämtliche Inseln bleiben frei zugänglich.'
]
const locks={
 9:{i:18,title:'Eisgedächtnis',seq:['Mond','Welle','Schiff'],text:'Die letzte Rune klingt nach Metall. Im Eis erscheint ein Bild der Nachtfeder. Ihr Kapitän trägt einen Brief, versiegelt mit einer schwarzen Sonne.'},
 13:{i:22,title:'Die Sonnenesse',seq:['Glut','Flamme','Sonne'],text:'Ein Splitter der Krone schmilzt. Statt einer Flamme steigt ein Bild aus dem Rauch. Tausend Mangroven verdorren vor Tavís Haus.'},
 16:{i:29,title:'Glas aus Wind',seq:['Wind','Sand','Glas'],text:'Du setzt die Linse vor dein Auge. Hinter dem falschen Polarstern steht eine ganze Flotte. In Rotsand wartet Asha, die Frau, die Falk das Navigieren beibrachte.'}
}
export function adventure(api){
 const {scene,S,enemies,trophies,watch,npcs,foes,spawn,play,reward,toast,save,dialogue,panel,choice,close,burst,ground}=api
 let decor=new T.Group();scene.add(decor)
 let active={},channels=[],trial=S.race??{gate:0,time:0},seal,crew=null,gateName
 S.race=trial
 const has=(n)=>S.chapter===n
 const navigator=i=>npcs.find(o=>o.port===i&&!o.role)
 const questBoat=flag=>enemies.find(e=>e.flag===flag&&!e.sealTaken)
 const battleGoal=flag=>questBoat(flag)||S.cargo.find(p=>p.story===flag)||api.wreck(flag)
 function flagship(x,z,i,flag,name,hp){
  let e=spawn(x,z,i);Object.assign(e,{name,hp,maxhp:hp,flag});return e
 }
 function refresh(){
  if(has(10)&&!battleGoal('brief')&&!S.brief)flagship(-851,-549,20,'brief','Nachtfeder · Kurierbrigg',210)
  if(has(18)&&!S.blockade){
   S.blockade=true;flagship(869,-719,23,'crown','Admiral Falk · Schwarze Sonne',430)
   flagship(785,-671,25,'escort','Garde · Nordwind',157)
   if(!S.alliance)flagship(917,-637,24,'escort','Garde · Schwefel',132)
  }
  if(has(18)&&!battleGoal('crown')&&!S.crown)flagship(869,-719,23,'crown','Admiral Falk · Schwarze Sonne',430)
  if(has(8)&&S.towers.includes(17))S.chapter=9
  if(has(15)&&S.won.includes(1))S.chapter=16
  if(has(18)&&S.crown&&!enemies.some(o=>o.flag==='escort'&&!o.cleared))S.chapter=19
 }
 function advance(n,title,text,person=''){
  S.chapter=n;refresh();reward(65,91,arc[S.chapter][0]);play('discovery');save()
  if(title)dialogue(title,text,'Weiter',person)
 }
 const pod=raft(),surv=pirate({variant:2})
 surv.position.y=.48;surv.rotation.y=Math.PI;pod.add(surv);decor.add(pod)
 const gates=route.map(([x,z],i)=>{
  let pre=route[Math.max(i-1,0)],post=route[Math.min(i+1,route.length-1)]
  let a=Math.atan2(post[0]-pre[0],pre[1]-post[1]),m=new T.Group()
  m.rotation.y=-a;m.position.set(x,0,z);decor.add(m)
  for(let s of [-1,1]){let g=buoy(s<0?0xffbe29:0x15c7b1);g.position.x=11*s;m.add(g)}
  let ring=new T.Mesh(new T.TorusGeometry(11,.16,7,48,Math.PI),new T.MeshBasicMaterial({color:0xffe791,transparent:true,opacity:.84,depthWrite:false}))
  m.add(ring)
  return {x,z,i,m,ring,name:'Tor '+(i+1)+' / 8'}
 })
 let rune=new T.Group();decor.add(rune)
 const brass=new T.MeshStandardMaterial({color:0xd9a14c,roughness:.48,metalness:.22}),stone=new T.MeshLambertMaterial({color:0x134257}),shine=new T.MeshBasicMaterial({color:0x6ffff1})
 for(let i=0;i<5;i++){
  let b=new T.Mesh(new T.CylinderGeometry([.61,.39,.33,.41,.58][i],[.73,.65,.36,.33,.55][i],[.18,.18,.72,.16,.13][i],8),i%2?brass:stone);b.position.y=[.09,.27,.72,1.14,1.26][i];b.castShadow=true;rune.add(b)
 }
 const jewel=new T.Mesh(new T.OctahedronGeometry(.39),shine);rune.add(jewel)
 let dial=new T.Mesh(new T.TorusGeometry(.61,.047,8,36),brass);dial.position.y=2;rune.add(dial)
 function stonePoint(){
  const cfg=locks[S.chapter];if(!cfg)return
  let a=isles[cfg.i];return {x:a.x+1.89,z:a.z+2.92,i:a.i,name:cfg.title}
 }
 function goal(){
  if(S.chapter<6)return
  if(locks[S.chapter])return stonePoint()
  switch(S.chapter){
   case 6:return navigator(16)
   case 7:return survivor
   case 8:return watch.find(w=>w.i===17)
   case 10:return battleGoal('brief')
   case 11:return navigator(20)
   case 12:return gates[trial.gate]
   case 14:return navigator(25)
   case 15:return enemies.find(o=>o.boss&&o.type===1)
   case 17:return navigator(30)
   case 18:return battleGoal('crown')||enemies.find(e=>e.flag==='escort'&&!e.cleared)
   case 19:return navigator(1)
   default:return nearest(trophies,S,p=>!S.loot.includes(p.i))||nearest(watch,S,p=>!S.towers.includes(p.i))
  }
 }
 function update(t,dt){
  if(has(8)&&S.towers.includes(17))advance(9,'Jaros Fernrohr','Ein Schriftband zieht sich durch den Gletscher. „Der Mond lockt die Welle, die Welle trägt das Schiff.“ Jaro zeichnet die drei Zeichen in dein Logbuch.')
  if(has(15)&&S.won.includes(1))advance(16,'Der Wind kehrt zurück','Das Wasser schießt zwischen den Wurzeln hindurch. Eine Schuppe trägt eine Botschaft. „Der Wind weckt den Sand, der Sand wird zu Glas.“')
  if(has(18)&&S.crown&&!enemies.some(e=>e.flag==='escort'&&!e.cleared))advance(19,'Mitternacht ohne Sterne','Der letzte Wimpel fällt. Die Krone leuchtet in deinen Händen. Zum ersten Mal seit dem Schiffbruch hörst du die See ganz ohne Glockenschlag.')
  pod.visible=has(7)&&dist(S,survivor)<410
  if(pod.visible){
   pod.position.set(survivor.x,tide(survivor.x,survivor.z,t),survivor.z)
   pod.rotation.z=.045*Math.sin(t*1.41);surv.userData.animate(t,dt,{})
  }
  const p=stonePoint()
  rune.visible=!!p&&dist(S,p)<110
  if(rune.visible){
   rune.position.set(p.x,ground(p),p.z);jewel.position.y=2+.085*Math.sin(2*t);jewel.rotation.y=t;dial.rotation.y=t*.66
  }
  let race=has(12)||S.training
  for(let g of gates){
   g.m.visible=!!race&&g.i>=trial.gate&&dist(g,S)<345
   if(g.m.visible){
    g.m.position.y=tide(g.x,g.z,t);g.ring.visible=trial.gate===g.i
    g.ring.material.opacity=.66+.24*Math.sin(t*3)
   }
  }
  if(race){
   if(trial.gate&&((trial.time+=dt)>85)){
    trial.gate=trial.time=0;toast('Zeit abgelaufen · Noch einmal ab Tor 1',4)
   }
   let g=gates[trial.gate]
   if(S.aboard&&g&&dist(g,S.boat)<11.5){
    trial.gate++;play('bell');burst(new T.Vector3(g.x,1,g.z),22,'gold')
    if(trial.gate>=gates.length){
     const score=trial.time.toFixed(1)
     S.record=Math.min(S.record||999,trial.time);trial.time=trial.gate=0;S.training=false
     if(has(12))advance(13,'Die Feuerstraße','Nach '+score+' Sekunden liegt die Strömung hinter dir. Ennas Schrift ist nun lesbar. „Die Glut nährt die Flamme, die Flamme ruft die Sonne.“')
     else reward(85,33,'Ziel nach '+score+' s')
    }
    save()
   }
  }
 }
 function runePane(input=[]){
  let cfg=locks[S.chapter]
  if(!cfg)return
  let keys=[cfg.seq[2],cfg.seq[0],cfg.seq[1]]
  const notes=['Der Mond lockt die Welle, die Welle trägt das Schiff.','Die Glut nährt die Flamme, die Flamme ruft die Sonne.','Der Wind weckt den Sand, der Sand wird zu Glas.']
  let r=[9,13,16].indexOf(S.chapter)
  panel(cfg.title,'<p>„'+notes[r]+'“</p><h4>'+[0,1,2].map((_,i)=>input[i]||'◇').join('　·　')+'</h4>'+keys.map((k,i)=>choice('rune'+i,k)).join('')+'<p class="small">Berühre die drei Zeichen in der Reihenfolge des Verses.</p>','rune')
  active={}
  keys.forEach((v,i)=>active['rune'+i]=()=>{
   if(cfg.seq[input.length]!==v){play('hurt');runePane();return}
   play('bell')
   if(input.length<2)runePane([...input,v])
   else advance(S.chapter+1,cfg.title,cfg.text)
  })
 }
 function use(){
  if(S.aboard&&has(7)&&dist(S.boat,survivor)<18)return {label:'Jaro vom Floß retten',run:()=>advance(8,'Eine Karte aus Eis','„Der Admiral kauft ganze Häfen mit einem Stern, den nur er bewegen kann. Bring mich nach Weißgrat. Vom Turm aus kann ich seine Spur im Eis lesen.“','Jaro · Kartograf')}
  let p=stonePoint()
  if(!S.aboard&&p&&dist(S,p)<3.15)return {label:'Runenstein untersuchen',run:()=>foes.some(f=>f.i===p.i)?toast('Besiege die Tempelwache.'):runePane()}
 }
 function talk(n){
  let id=n.port
  if(id===16&&has(6)){advance(7,'Der zweite Polarstern','„Die Karten stimmen seit drei Nächten nicht mehr. Jaro ist der Nachtfeder gefolgt. Sein Floß treibt westlich von hier. Rettet ihn, bevor der Frost ihn holt.“',n.name);return true}
  if(id===20&&has(11)){S.wood+=6;advance(12,'Ein Brief aus Asche','„Die Tinte braucht Hitze. Segle in 85 Sekunden durch die acht Tore. Lass das erste Tor südlich des Hafens hinter dir, dann beginnt die Zeit. Hier sind sechs Bretter für den Rumpf.“',n.name);return true}
  if(id===25&&has(14)){advance(15,'Der Preis eines Sterns','„Falk hat unsere Quelle gestohlen, um mit den Strömungen die Sterne zu lenken. Nur Syrra hält noch den alten Kurs. Brich ihren Bann und suche die Linse im Osten.“',n.name);return true}
  if(id===30&&has(17)){
   panel('Ashas Angebot','<p>„Ich habe Falk geholfen. Wenn du meine Leute in Sicherheit bringst, wechselt ein Begleitschiff die Seite.“</p>'+choice('treaty','Überfahrt für die Familien bezahlen','180 Gold',S.gold<180)+choice('fight','Die ganze Blockade angreifen'),'treaty')
   active={treaty:()=>{S.gold-=180;S.alliance=true;advance(18,'Ein Bündnis im Sand','Die Schwefel läuft aus der Formation. Der Admiral hat nur noch eine Eskorte. Er wartet südlich von Scherbenkap.')},fight:()=>advance(18,'Drei schwarze Segel','Die Garde schützt den Admiral südlich von Scherbenkap. Kapere seine Schiffe oder versenke sie. Die Krone darf nicht auf dem Meeresgrund bleiben.')};return true
  }
  if(id===1&&has(19)){
   panel('Der letzte Glockenschlag','<p>„Mit der Krone können wir die Strömung binden. Niemand müsste je wieder verloren gehen. Aber wer bestimmt, wohin wir segeln?“ Mira legt den Klöppel in deine Hand.</p>'+choice('free','Krone zerbrechen · Rückenwind für alle')+choice('keep','Krone im Leuchtturm bewahren · Stärkerer Rumpf'),'ending')
   function end(free){
    S.ending=free?'Freie Strömung':'Hüter des Lichts';S.chapter=20;S.gold+=500
    if(!free)S.boat.hp+=80
    play('victory');save();dialogue(S.ending,free?'Der Wind trägt die Splitter bis an den Rand der Welt. Alle Schiffe setzen Segel. Deine Crew ruft deinen Namen, und diesmal antwortet das Meer. Du segelst dauerhaft 15 % schneller.':'Mira setzt die Krone ins Feuer des Leuchtturms. Sieben Lichtstrahlen verbinden die Häfen. Kein Name geht mehr verloren. Dein Schiff erhält dauerhaft 80 Rumpfpunkte.','Weiterspielen','Ende der Kampagne · 500 Gold')
   }
   active={free:()=>end(true),keep:()=>end(false)};return true
  }
  if(id>=16){
   let race=''
   if(id===20&&S.chapter>12)race=choice('race',S.training?'Training beenden':'Feuerstraße wiederholen',S.record?S.record.toFixed(1)+' s':'85 s')
   let contract=S.contract,deliver=contract?.to===id
   let dest=ports[(ports.indexOf(id)+1+(S.routes||0)%5)%ports.length]
   let destName=isles[contract?contract.to:dest].name
   panel(n.name,'<p>'+(deliver?'„Das Siegel ist heil. Genau darauf kommt es an.“':contract?'„Dein versiegelter Brief muss nach '+destName+'.“':'„Die Post fährt nicht mehr durch die Blockade. Bring diese Nachricht nach '+destName+'.“')+'</p>'+choice('post',deliver?'Brief übergeben':contract?'Kurs nach '+destName:'Kurierfahrt nach '+destName,deliver?'155 Gold':'')+race,'post')
   active={post:()=>{
    if(deliver){S.contract=null;S.routes=(S.routes||0)+1;S.mark=null;reward(155,62,'Post zugestellt')}
    else{S.contract??={to:dest};let p=navigator(S.contract.to);S.mark={x:p.x,z:p.z}}
    close()
   },race:()=>{S.training=!S.training;trial.gate=trial.time=0;close()}}
   return true
  }
  if(S.contract?.to===id){
   S.contract=null;S.routes=(S.routes||0)+1;S.mark=null;reward(155,62,'Post zugestellt');dialogue('Kurier der Küste','„Deine Nachricht ist angekommen. Hier sind die versprochenen 155 Gold.“','Weiter',n.name);return true
  }
  return false
 }
 function got(flag){
  if(flag==='brief'&&!S.brief){S.brief=true;advance(11,'Die schwarze Depesche','„An die Werft. Die Krone verlangt die Strömung aller vier Reiche.“ Mehr steht hier nicht. In Schwarzesse kennt Enna die geheime Brandschrift.')}
  if(flag==='crown'&&!S.crown){S.crown=true;toast('Sternenkrone geborgen · Besiege die übrige Garde.',4);save()}
 }
 refresh()
 return {update,goal:()=>S.training?gates[trial.gate]:goal(),use,talk,got,click:id=>active[id]?.(),dispose:()=>decor.removeFromParent(),extras:()=>has(7)?[{...survivor,icon:'raft'}]:has(12)||S.training?gates.slice(trial.gate).map(({x,z})=>({x,z,icon:'ring'})):[]}
}
