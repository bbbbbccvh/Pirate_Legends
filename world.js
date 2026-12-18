export const isles=[
['Möwenstrand',0,0,32,'start',0],
['Port Azura',-32,-191,54,'port',0],
['Flüsterklippe',-244,-274,40,'cave',1],
['Sonnenstufen',-328,-58,48,'temple',1],
['Krähenwacht',270,-335,53,'port',2],
['Königszahn',-465,215,44,'wild',1],
['Jadeatoll',150,146,34,'wild',0],
['Aschenhort',379,215,43,'cave',2],
['Schlangenkap',477,-102,56,'temple',2],
['Korallengärten',-82,356,40,'wild',0],
['Nebelwacht',-444,-459,47,'port',1],
['Die Zwillinge',66,-473,35,'wild',0],
['Haifischbucht',-190,175,38,'wild',1],
['Smaragdtor',-251,499,52,'temple',1],
['Sturmfels',472,493,38,'cave',2],
['Mondriff',404,-504,32,'wild',2]
].map(([name,x,z,r,kind,f],i)=>({name,x,z,r,kind,f,seed:117+i*139,i}))
export const factions=['Freie Küste','Dornbund','Rote Flotte']
export const beasts=[{x:-144,z:-435,name:'Orvo, der Tiefenkönig',hp:360},{x:284,z:402,name:'Syrra, die Jadewyrmin',hp:540}]
export const ports=[1,4,10], ships=['Seeschwalbe','Abendrot','Kronenbrecher']
export const ranks=['Schiffbrüchige','Freibeuter','Korsaren','Kapitäne','Seehelden','Legenden']
export const milestones=[0,80,200,370,610,920]
export const arc=[
 ['Die letzte Fracht','Öffne die Truhe am Wrack.'],
 ['Ein ferner Hafen','Geh an Bord und suche Mira in Port Azura.'],
 ['Die Stimme im Stein','Besiege die Wache in der Flüsterklippe und öffne die Truhe.'],
 ['Das Sonnenauge','Hol das zweite Siegel aus den Sonnenstufen.'],
 ['Wenn die See erwacht','Besiege Orvo bei der versunkenen Krone.'],
 ['Heimkehr','Bring die geborgene Glocke zu Mira.'],
 ['Die vergessenen Meere','Finde alle Schätze und bezwinge Syrra.']
]
export const base=()=>({version:3,x:0,z:-21,angle:0,boat:{x:10,z:-39,a:-.22,hp:130},aboard:false,hp:100,gold:20,xp:0,fruit:3,wood:4,pearls:0,chapter:0,loot:[],won:[],kills:[],crew:[],skill:[0,0,0],tier:0,sail:0,coat:0,skin:0,hair:0,hat:0,sword:0,gun:0,hull:0,sunk:0,boarded:0,visit:[0],clock:8.45,weather:0,weatherTime:140,mark:null,job:0,delivery:0,chart:0})
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), az=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{let x=clamp((v-a)/(b-a));return x*x*(3-2*x)}
export function nearest(list,p,filter=()=>true){
 let d=1e9,b;for(let a of list)if(filter(a)&&dist(p,a)<d){b=a;d=dist(p,a)}return b
}
export const tide=(x,z,t)=>.115*Math.sin(x*.49+z*.22+t*1.52)+.088*Math.sin(z*.73-t*1.19)+.047*Math.sin(x*.94+z*.41-t*1.97)

