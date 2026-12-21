// Single-player ledger for the independent shipwright career.
export const slot='pirate-legends-shipwright-v1'
export const ships=['Fischerboot','Kutter','Fregatte']
export const sizes=['8 m','11 m','14 m']
export const paints=[['Smaragd','#10746b'],['Zinnober','#ae3930'],['Saphir','#244d7c'],['Honig','#be7828'],['Obsidian','#30283f']]
export const sails=[['Leinen','#fae2ad'],['Karmesin','#bf4344'],['Lagune','#39948d'],['Indigo','#464875']]
export const marks=['Windrose','Anker','Seeadler']
export const wood=['Kiefer','Eiche','Teak']
export const tasks={
 keel:['Kiel','Kielbalken zusägen'],frames:['Spanten','Spanten vernageln'],
 plank1:['Heck','Heckfugen kalfatern'],plank2:['Bordwand','Planke befestigen'],plank3:['Bug','Bugfugen kalfatern'],
 deck:['Oberdeck','Deck abdichten'],rudder:['Ruder','Ruderbeschläge setzen'],mast:['Mast','Mast zusägen'],
 rig:['Takelage','Wanten knüpfen'],sail:['Segel','Segeltuch vernähen'],paint:['Anstrich','Rumpf streichen'],bow:['Bugzier','Bugbeschläge setzen']
}
export const ids=Object.keys(tasks)
const requirements={frames:['keel'],plank1:['frames'],plank2:['frames'],plank3:['frames'],deck:['plank1','plank2','plank3'],rudder:['plank1'],mast:['deck'],rig:['mast'],sail:['rig'],paint:['deck','rudder'],bow:['paint']}
export function available(job,id){
 return job.missing.includes(id)&&(!job.build||!(requirements[id]||[]).some(a=>job.missing.includes(a)))
}
const customers=[
 ['Mara Flint','Fischerin','Morgenrot','Eine Böe hat mich auf die Sandbank gedrückt. Die alte Kleine schafft noch viele Winter, wenn du sie wieder dicht bekommst.','Ich fahre vor Sonnenaufgang raus. Ein leichtes Boot, das man zwischen den Riffen gut erkennt, ist mir am liebsten.'],
 ['Taro Venn','Kartenzeichner','Silberlot','Ein Riff, das in keiner Karte steht. Jetzt kenne ich seine Lage. Mein Schiff leider auch.','Auf meiner nächsten Reise will ich jede Bucht bis zum Nordlicht vermessen. Mein Zeichen soll man schon von der Küste aus sehen.'],
 ['Alva Sal','Hafenkapitänin','Eisenmöwe','Gestern hat es die Nordpier erwischt. Ich brauche das Schiff wieder für den Lotsendienst.','Wir laufen bei Sturm aus, wenn sonst alle heimkehren. Die Farben müssen mit denen des Leuchtturms übereinstimmen.'],
 ['Jona Reef','Eilbote','Sturmbrief','Wellen wie Häuser und eine Tasche voller trockener Briefe. Über das Schiff kann ich das nicht sagen.','Die Hafenpost richtet eine neue Linie ein. Ich möchte das erste Schiff persönlich überführen.'],
 ['Yara Nord','Tuchhändlerin','Seidenschwinge','Die Ballen sind gerettet. Aber ohne deine Hilfe komme ich mit meiner Ladung nie nach Port Azura.','Auf dem Hafenfest stelle ich meine feinsten Stoffe aus. Dazu gehört ein Schiff in den Farben meiner Gilde.'],
 ['Pelle Kamm','Musiker','Nachtgesang','Beim Anlegen hat der Steuermann lieber der Geige zugehört. Hilfst du uns vor dem nächsten Konzert?','Wir spielen in sieben Häfen. Wenn die Kinder unser Segel sehen, sollen sie schon die Melodie pfeifen.']
]
const damages=[['plank2','plank1','sail'],['rudder','plank3','mast','rig'],['deck','plank2','paint','bow'],['sail','rig','deck'],['plank1','plank3','rudder'],['mast','sail','bow','plank2']]
export const upgrades=[
 ['Holzlager','Eigener Vorrat. 15 % weniger Materialkosten für Neubauten.',125],
 ['Meisterwerkzeug','Feineres Eisen gibt bis zu 6 zusätzliche Qualitätspunkte pro Arbeit.',245],
 ['Handelssiegel','Direktverkauf an Handelshäuser. Gebote auf eigene Schiffe steigen um 12 %.',390]
]
export function ledger(){
 try{
  const s=JSON.parse(localStorage.getItem(slot))
  if(s?.v===1&&Array.isArray(s.store)&&Array.isArray(s.upgrades)&&Number.isFinite(s.gold))return s
 }catch{}
 return {v:1,gold:320,day:1,xp:0,serial:0,job:null,store:[],history:[],upgrades:[],sold:0,orders:0,earned:0}
}
export const rank=l=>l.xp>=600?'Meister der Werft':l.xp>=240?'Schiffbauer':l.xp>=80?'Geselle':'Lehrling'
export function cost(l,size,timber){
 return Math.round([64,118,205][size]*[1,1.3,1.7][timber]*(l.upgrades.includes(0)?.85:1))
}
export function blank(l,size=1){
 return {size,name:['Flutlicht','Windläufer','Nordstern'][size],build:true,custom:false,timber:0,paint:0,sail:0,emblem:0,steps:ids,missing:[...ids],grades:{},cost:cost(l,size,0)}
}
export function orders(l){
 const day=l.day-1
 return [0,1,2,3].map(i=>{
  const seed=day*7+i,person=customers[(day+i*2+Math.floor(i/2))%customers.length]
  const size=i===0?day%3:i===1?(day+2)%3:(day+i-1)%3
  const build=i>1,steps=build?ids:damages[seed%damages.length]
  const want={paint:(seed+1)%5,sail:(seed*3+1)%4,emblem:(seed+1)%3,timber:(day+i)%3}
  const job={...blank(l,size),build,custom:true,steps,missing:[...steps],name:person[2],client:person[0],role:person[1],story:person[build?4:3],cost:0,
   pay:build?160+size*55+want.timber*10:steps.length*19+size*18,want:build?want:null}
  if(!build)Object.assign(job,want)
  return job
 })
}
export const meets=j=>!j.want||Object.keys(j.want).every(k=>j[k]===j.want[k])
export function grade(job){
 const scores=Object.values(job.grades)
 return scores.length?Math.round(scores.reduce((a,b)=>a+b)/scores.length):0
}
export function value(j){
 return Math.round([155,268,432][j.size]*[1,1.24,1.51][j.timber]*(.61+.0052*grade(j)))
}
export function payout(j){return Math.round(j.pay*(1+Math.max(0,grade(j)-75)*.008))}
export function complete(l,id,q){
 const job=l.job
 if(!job||!available(job,id)||!Number.isFinite(q))return
 job.missing.splice(job.missing.indexOf(id),1)
 job.grades[id]=Math.min(100,Math.max(55,Math.round(q))+(l.upgrades.includes(1)?6:0))
 return job.grades[id]
}
export function enter(l,j){
 if(l.job||!meets(j)||j.cost>l.gold)return false
 if(!j.custom&&l.store.length>=6)return false
 l.gold-=j.cost;l.job={...j,number:++l.serial};return true
}
function receive(l,j,amount){
 const xp=Math.round(grade(j)*(j.build?1:.48))+(j.size*5)
 l.gold+=amount;l.xp+=xp;l.earned+=amount
 l.history.unshift({name:j.name,kind:j.custom?j.build?'Sonderbau':'Reparatur':'Verkauf',amount,cost:j.cost,q:grade(j),day:l.day,xp})
 if(l.history.length>12)l.history.pop()
 return {amount,xp}
}
export function deliver(l){
 const j=l.job
 if(!j||j.missing.length||!meets(j))return
 l.job=null
 if(j.custom){
  l.orders++
  const reward=receive(l,j,payout(j))
  l.day++
  return reward
 }
 l.store.push({...j,listed:0,ask:value(j)})
 return {stored:true}
}
export function offer(l,j){
 if(!j.listed)return null
 const age=l.day-j.listed,index=(j.number*7+l.day*5)%customers.length
 const ceiling=value(j)*(.81+.055*((index+j.size*3)%6)+Math.min(.24,.055*age)+Math.min(l.xp/6000,.10))*(l.upgrades.includes(2)?1.12:1)
 return {buyer:customers[index][0],amount:Math.min(j.ask,Math.round(ceiling))}
}
export function sell(l,j){
 const price=offer(l,j)
 if(!price||!l.store.includes(j))return
 l.sold++;l.store.splice(l.store.indexOf(j),1)
 const reward=receive(l,j,price.amount)
 l.day++
 return reward
}
