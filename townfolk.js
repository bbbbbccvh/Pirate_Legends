// German dialogue retrieval. Character trigrams tolerate misspellings, while
// complete words carry more weight. Only topic ids and visit counts are saved.
const fold=s=>s.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()
const examples={
 self:['Wer bist du','wie heißt du','dein Name','stell dich vor','erzähl mir von dir','was machst du beruflich','dein Beruf','was arbeitest du'],
 veyr:['Wer ist Veyr','Marschall','Boss besiegen','wie kämpfe ich gegen den Boss','Schwachstelle','Feind','roter Kreis','Gegner'],
 fort:['Festung','Wo ist die Zitadelle','Stützpunkte sabotieren','Wachen und Soldaten','wo sind die vier Lager','Wie komme ich in den Palast','Legion','Hauptquartier'],
 job:['Auftrag','gib mir eine Quest','hast du Arbeit für mich','was soll ich tun','Mission','was muss ich machen','Kann ich dir helfen','Jobs','brauchst du Hilfe'],
 news:['Gerücht','Gibt es etwas Neues','Was hast du gehört','Neuigkeiten','erzähle mir eine Geschichte','Geheimnis','was ist passiert','Tipp','was ist hier los'],
 treasure:['Schatz','wo ist der Schatz','Truhe','wo kann ich Gold finden','Geld verdienen','versteckte Beute','verlorener Ring','wie werde ich reich'],
 city:['Kronhafen','Wo sind wir','wo bin ich','hier in der Stadt','Hauptinsel','erzähl mir vom Viertel','Insel','Stadt'],
 sailing:['Schiff','wo ist mein Boot','Segeln','Kapitän','Seeschlacht','zurück aufs Meer','Kanonen','Entern','Werft','reparieren'],
 food:['Hunger','Essen','Mango','Verpflegung','heilen','Lebenspunkte','verletzt','Nahrung','Obst'],
 clock:['Wie spät ist es','Zeit','Uhrzeit','Tag oder Nacht','wann','wie viel Uhr'],
 weather:['Wetter','regnet es','Gewitter','Wind','Sturm','Sonne'],
 hello:['Hallo','Moin','Hey','hi','Ahoi','Guten Tag','wie geht es dir','wie gehts','Grüße'],
 goodbye:['Danke','tschüss','bis bald','auf wiedersehen','danke schön','ciao'],
 clue:['erzähl mehr','warum','und dann','mehr','Ja','wo genau','und wie','wieso','weiter','markieren','zeige mir den Weg'],
 seal:['Siegel','Reisepass','Stempel','Gildenpass','Stadtsiegel','Belohnung','Abzeichen'],
 empire:['Imperium','eigene Insel','Freiwind','Flotte bauen','Handelsschiffe','mein Reich'],
 jokes:['witz','witzig','lustig','scherz','lachen'],
 pirate:['Piraten','Pirat','Seeräuber','Crew','Freund','Multiplayer','kooperativ','zusammen spielen'],
 history:['woher kommst du','Kindheit','Familie','Herkunft','was magst du','dein Leben','wie alt bist du']
}
const stop=new Set('mir die das der und wie ist ich es in wir im du dir am mich ein eine an bitte dem den kann gibt er habe hast was von zu zum wo wer so muss auf'.split(' '))
function features(text){
 const f=new Map()
 for(const w of fold(text).split(' ')){
  if(stop.has(w)||w.length<2)continue
  f.set(w,2.4)
  const padded='^'+w+'$'
  for(let i=0;i<padded.length-2;i++)f.set('#'+padded.slice(i,i+3),1)
 }
 return f
}
const samples=Object.entries(examples).flatMap(([topic,lines])=>lines.map(s=>({topic,exact:fold(s),f:features(s)})))
const norm=f=>Math.sqrt([...f.values()].reduce((s,v)=>s+v*v,0))
for(const row of samples)row.length=norm(row.f)
export function intent(text){
 const q=fold(text),f=features(q),len=norm(f)
 if(!q)return 'other'
 if(/\b(veyr|marschall)\b/.test(q))return 'veyr'
 if(/\b(wer bist du|wie heisst du|dein name)\b/.test(q))return 'self'
 if(/\b(arbeit fur mich|auftrag|auftrage|mission|quest|quests|job|aufgabe)\b/.test(q))return 'job'
 let best=.31,result='other'
 for(const row of samples){
  if(q===row.exact)return row.topic
  if(!row.length||!len)continue
  let dot=0
  for(const [w,v] of f)dot+=v*(row.f.get(w)||0)
  const score=dot/(len*row.length)
  if(score>best){result=row.topic;best=score}
 }
 return result
}
const names=[
 'Mara Timo Yuna Jaro Fina Per Luce Malik Alma Len Zora Benno Selma Enno Cara Hugo',
 'Alea Ivo Rosa Theo Pia Elio Roya Joris Yara Samu Lotte Kai Romy Aris Iris Nico',
 'Ida Piet Nuria Aron Elva Enrik Freya Emil Liva Noé Leni Corvin Kaya Kilian Ylva Silva',
 'Rika Hanno Dora Marten Bea Isak Cora Mick Lia Paco Finja Jules Nova Linus Elin Vito',
 'Elya Luca Flora Milo Clara Arlo Runa Malte Juna Pepe Linn Oskar Ada Roman Lilja Bjarne',
 'Liv Ilias Mona Juan Nora Silas Luisa Cem Noa Mika Edda Tom Janne Levin Esma Taro',
 'Thea Veit Britta Lutz Eva Otis Hilda Jonne Pia Tjark Fenna Nils Lisa Gero Mina Claas',
 'Tala Remi Ava Iven Isla Noel Stella Finn Elli Mio Kira Ole Svea Erik Asta Luan'
]
const guilds=[
 ['Hafenlotsin','Seiler','Fischerin','Segelmacher','Die Fischer malen einen blauen Strich auf die Boote, die nachts den Rat versorgen.','Ich kenne die Strömung unter jedem Steg hier.'],
 ['Gewürzhändlerin','Bäcker','Tuchweberin','Korbflechter','Zwischen den Zimtsäcken lag heute ein Brief mit dem Siegel des Rates.','Hier erkenne ich die Schiffe schon am Duft ihrer Ladung.'],
 ['Schmiedin','Gießer','Kesselflickerin','Schlosser','Ruan hat seine besten Klingen in hohlen Ankerketten versteckt.','Wenn die Esse verstummt, klingt mir der Hammer noch im Ohr.'],
 ['Schmugglerin','Taucher','Kartenzeichnerin','Fährmann','Der Suchscheinwerfer am alten Steg braucht einen Moment zum Wenden. Dann lauf los.','Ich finde bei Neumond jede Felskante in der Bucht.'],
 ['Schreiberin','Glöckner','Buchbinderin','Steinmetz','Drei stumme Glocken heißen Gefahr. Läutet auch nur eine, ist der Weg frei.','Ich habe die Namen aller verschwundenen Ratsleute im Kopf.'],
 ['Forscherin','Vermesser','Restauratorin','Archivar','Das Sonnenauge ist ein Schlüssel. Sein Schloss liegt unter dem Archiv.','Bei Sonnenuntergang kann man die Inschriften am besten lesen.'],
 ['Bergfrau','Salzsieder','Steinschleiferin','Grubenmeister','Unsere Leute ritzen Pfeile in die Salzwände. So finden wir auch ohne Laterne hinaus.','Salz frisst Eisen. An einem Schloss ist das manchmal ganz nützlich.'],
 ['Heilerin','Kräutersammler','Gärtnerin','Förster','Ein Blatt aus dem inneren Hain hält länger frisch, wenn du es in feuchtes Segeltuch wickelst.','Die Blüten hier schließen sich bei den ersten Tropfen Regen.']
]
const family=['Lot','Strand','Wiek','Salz','Kamm','Flint','Dorn','Kiesel','Treu','Wind','Lind','Ried','Stern','Falk','Roth','Moor']
export const people=names.flatMap((line,d)=>line.split(' ').map((name,j)=>({id:16*d+j,name:name+' '+family[(d*5+j)%16],role:guilds[d][j%4],district:d})))
export const principals=['Lina','Nadi','Ruan','Käpt’n Lio','Gerrit','Ira','Oren','Ena'].map((name,d)=>({id:128+d,name,role:['Hafenlotsin','Marktfrau','Schmied','Küstenlotse','Glöckner','Hüterin','Vorarbeiter','Kräuterkundige'][d],district:d}))
const nick=['Seewolf','Käpt’n','Freibeuter','Landratte']
const tales=['Mein erstes Schiff war ein umgedrehtes Regenfass. Die Fahrt dauerte drei Atemzüge.','Meine Schwester fährt nachts Post. Ich zähle ihre Laternen, bis sie wieder am Kai ist.','Aufgewachsen bin ich an den Klippen von Azura. Die Möwen dort können deinen Namen lernen.','Ich schlafe nur bei offenem Fenster. Ohne das Rauschen der Brandung träume ich vom Sturm.','Als Kind wollte ich zum Leuchtturm. Jetzt leuchtet er mir jeden Abend den Heimweg.','Ich spare für eine eigene Schaluppe. Eines Tages segle ich bis ans Nordlicht.','Mein Großvater hat mir zwei Dinge vererbt. Eine stumpfe Klinge und einen unfehlbaren Kompass.','Mein schönster Fund? Eine Flaschenpost, die ich selbst vor zehn Jahren losgeschickt hatte.']
const jokes=['Wie nennt man einen Piraten ohne Schiff? Einen Spaziergänger.','Mein Papagei kann „Land in Sicht“ sagen. Seitdem darf er nicht mehr mit in den Nebel.','Was macht ein Pirat am Computer? Er drückt die Enter-Taste.']
const directions=['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten']
export function conversation({S,R,p,jobs,districts,reward,save,weather}){
 const book=R.pass??={stamps:0,met:{},rewarded:false}
 const earlier=book.met[p.id]||0
 book.met[p.id]=Math.min(999,earlier+1)
 const d=p.district,home=districts[d],g=guilds[d],old=book.stamps
 const seals=()=>districts.slice(0,8).filter(a=>book.stamps&(1<<a.i)).length
 const todo=()=>districts.find(a=>a.i<8&&!(book.stamps&(1<<a.i)))
 let topic='',lastGoal,step=0
 const point=(target,phrase)=>{
  if(!target)return {text:phrase}
  const dx=target.x-S.x,dz=target.z-S.z,dir=directions[(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8],length=Math.round(Math.hypot(dx,dz))
  lastGoal=target
  return {text:phrase+(length<6?' Du stehst schon am Ziel.':' Von hier sind es '+length+' m Richtung '+dir+'.'),target}
 }
 const activeJob=()=>{
  const list=jobs.list(),match=list.find((q,i)=>!q.done&&i===[0,1,2,4,3,5,6,7][d])||list[S.realm.active]
  return match&&!match.done?point(match,match.name+' · '+match.description+' '+match.task+' Dafür bekommst du '+match.prize+' Gold.'):{text:'Alle Aufträge sind erledigt. Hast du schon die acht Gildensiegel?'}
 }
 function answer(question){
  const q=fold(question),area=districts.find(a=>q.includes(fold(a.name)))||
   (q.includes('hafen')&&!q.includes('kronhafen')?districts[0]:q.includes('markt')?districts[1]:q.includes('schmied')?districts[2]:null)
  let kind=intent(q)
  if(area&&(!['job','veyr','self','news'].includes(kind))&&!/\b(veyr|lager|wachen)\b/.test(q))return point(area,'Dein Ziel ist '+area.name+'.')
  if(kind==='clue'){
   if(lastGoal)return point(lastGoal,'Ich zeichne dir die Stelle ein. Folge dem Wegpunkt.')
   kind=topic==='self'?'history':topic==='veyr'?'fort':topic==='news'?'job':topic==='seal'?'seal':'news'
  }
  if(kind!=='other'){topic=kind;lastGoal=null}
  step++
  const say=text=>({text})
  switch(kind){
   case 'self':return say('Ich bin '+p.name+', '+p.role+' aus dem Bezirk '+home.name+'. '+g[5])
   case 'history':return say(tales[(p.id+3*d)%tales.length])
   case 'hello':return say((S.clock<6||S.clock>=19?'Noch unterwegs?':'Ahoi, '+nick[p.id%4]+'!')+' '+(R.captured?'Seit Veyr fort ist, atme ich wieder durch.':g[5]))
   case 'news':return say(R.captured?'Der Rat ist frei. Heute hängen wieder die alten Wimpel an den Fenstern.':step%2?g[4]:g[5]+' '+g[4])
   case 'job':return activeJob()
   case 'fort':case 'veyr':{
    if(R.captured)return say('Du hast den roten Marschall besiegt. Die freie Stadt vergisst dir das nicht.')
    let ready=R.depots===15||R.losses>=50
    const list=jobs.list()
    return point(list[ready?10:9],ready?'Veyr steht im Hof der Zitadelle. Sobald der Boden rot aufleuchtet, raus aus dem Kreis mit Q!':'Veyr sitzt im Norden. Zerstöre die vier Lager mit E oder schlage 50 Wachen. Bisher habt ihr '+R.losses+' besiegt. Ich kenne den Weg zum nächsten Lager.')
   }
   case 'treasure':{
    const quest=jobs.list()[12]
    return quest.done?activeJob():point(quest,'Die Marktfrau hat ihren Ring verloren. Bring ihn zurück, das ist ihr '+quest.prize+' Gold wert.')
   }
   case 'city':return say('Wir sind in Kronhafen. Ich komme aus dem Bezirk '+home.name+'. Mit J öffnest du die Stadtkarte. Frag mich nach einem Viertel, dann zeige ich dir den Weg.')
   case 'clock':return say('Die Hafenuhr zeigt '+String(Math.floor(S.clock)).padStart(2,'0')+':'+String(Math.floor(S.clock%1*60)).padStart(2,'0')+' Uhr. '+(S.clock>=19||S.clock<6?'Schon Nachtwache.':'Noch ist es hell.'))
   case 'weather':return say(weather()>.45?'Der Wind pfeift durch die Gassen. Lass dein Schiff vorerst im Hafen.':'Der Wind lässt uns gerade in Ruhe. Draußen auf See kann es ganz anders aussehen.')
   case 'sailing':return say('Mit L kommst du von hier zum Möwenstrand. Ruf im Pausenmenü dein Schiff. An Bord feuerst du mit F, ein beschädigtes Schiff enterst du aus der Nähe mit E.')
   case 'food':return say('Du hast noch '+S.fruit+' Mangos. '+(S.fruit?'Drücke an Land R zum Essen.':'Für erledigte Stadtaufträge bekommst du Mangos.'))
   case 'pirate':return say('Für eine Fahrt zu zweit öffnest du mit P die Crew. Am Schiff deines Freundes steigst du mit K zu.')
   case 'empire':return say('Freiwind liegt auf der Seekarte im Osten. Mit Y planst du deine Siedlung und kannst direkt zum Mast reisen.')
   case 'goodbye':return say('Guten Wind, '+nick[p.id%4]+'. Pass auf dich auf.')
   case 'jokes':return say(jokes[(step+p.id)%3])
   case 'seal':{
    if(!todo())return say('Alle acht Gilden stehen hinter dir. Dein Pass ist vollständig.')
    return point(todo(),'Dir fehlen noch '+(8-seals())+' Siegel. Sprich in jedem Viertel mit jemandem von dort.')
   }
   default:return say(['Das sagt mir hier wenig. Frag mich nach einem Viertel, nach Veyr oder nach Arbeit.','Damit kenne ich mich kaum aus. Soll ich dir lieber ein Geheimnis aus '+home.name+' erzählen?','Da muss ich passen. Ich könnte dir aber den Weg zum Gewürzmarkt zeigen.'][(p.id+step)%3])
  }
 }
 // Collect seals where the guild actually lives, not from passing travelers.
 if(Math.hypot(S.x-home.x,S.z-home.z)<95)book.stamps|=1<<d
 let credit=''
 if(book.stamps!==old){
  const complete=seals()===8&&!book.rewarded
  if(complete)book.rewarded=true
  credit='Siegel · '+home.name+'   +'+(complete?215:15)+' Gold'
  reward(complete?215:15,complete?120:10,'Gildensiegel')
 }
 save()
 const greeting=(earlier?'Du bist wieder da! ':'Ahoi! ')+(R.captured?'Heute wehen die freien Fahnen über Kronhafen.':earlier?g[5]:g[4])
 return {greeting,credit,answer,seals:seals(),earlier}
}
