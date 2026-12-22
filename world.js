import {oceanHeight} from './weather.js'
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
['Mondriff',404,-504,32,'wild',2],
['Nordlicht',-52,-799,62,'port',0],
['Weißgrat',-390,-876,52,'wild',1],
['Frostgewölbe',-756,-928,57,'cave',1],
['Eisrufer',-931,-646,60,'temple',1],
['Schwarzesse',-935,-313,66,'port',1],
['Aschenzahn',-790,56,48,'wild',1],
['Glutherz',-989,383,66,'temple',1],
['Brandloch',-799,747,59,'cave',1],
['Grünwasser',-423,945,55,'wild',0],
['Wurzelhafen',42,891,67,'port',0],
['Seidenbucht',409,813,57,'cave',0],
['Schilfkrone',788,943,54,'temple',0],
['Goldrücken',958,529,63,'wild',2],
['Windaltar',838,80,68,'temple',2],
['Rotsand',950,-401,60,'port',2],
['Scherbenkap',746,-851,53,'wild',2],
['Freiwind',649,206,77,'haven',0]
].map(([name,x,z,r,kind,f],i)=>({name,x,z,r,kind,f,seed:117+i*139,i,visitId:kind==='haven'?33:i}))
export const fortIds=[9,12,17,21,24,28,31]
export const factions=['Freie Küste','Dornbund','Rote Flotte']
export const beasts=[{x:-144,z:-435,name:'Orvo, der Tiefenkönig',hp:360},{x:284,z:402,name:'Syrra, die Jadewyrmin',hp:540}]
export const ports=[1,4,10,16,20,25,30], ships=['Seeschwalbe','Abendrot','Kronenbrecher']
export const ranks=['Schiffbrüchige','Freibeuter','Korsaren','Kapitäne','Seehelden','Legenden']
export const milestones=[0,80,200,370,610,920,1490,2140,2890,3650]
export const arc=[
 ['Die letzte Fracht','Öffne die Truhe am Wrack.'],
 ['Ein ferner Hafen','Geh an Bord und suche Mira in Port Azura.'],
 ['Die Stimme im Stein','Besiege die Wache in der Flüsterklippe und öffne die Truhe.'],
 ['Das Sonnenauge','Hol das zweite Siegel aus den Sonnenstufen.'],
 ['Wenn die See erwacht','Besiege Orvo bei der versunkenen Krone.'],
 ['Heimkehr','Bring die geborgene Glocke zu Mira.'],
 ['Ein falscher Stern','Sprich mit Solveig im Hafen Nordlicht.'],
 ['Mann über Bord','Rette Jaro vom Floß westlich von Nordlicht.'],
 ['Über den Wolken','Erklimme den Aussichtsturm auf Weißgrat.'],
 ['Die Stimme des Eises','Öffne das Runenschloss im Frostgewölbe.'],
 ['Der schwarze Kurier','Erbeute die Depesche der Nachtfeder.'],
 ['Die Schmiedin','Bring die Depesche zu Enna in Schwarzesse.'],
 ['Die Feuerstraße','Durchsegle die acht Tore der Feuerstraße.'],
 ['Herz der Caldera','Entzünde die Esse von Glutherz.'],
 ['Schuld der Mangroven','Suche Taví in Wurzelhafen.'],
 ['Der grüne Schwur','Befreie die Strömung von Syrra.'],
 ['Das Auge im Sand','Berge die Linse am Windaltar.'],
 ['Wer den Wind kauft','Stelle Asha in Rotsand zur Rede.'],
 ['Die letzte Blockade','Besiege die Flotte und sichere die Sternenkrone.'],
 ['Was uns gehört','Kehre zu Mira zurück. Entscheide über die Krone.'],
 ['Die vergessenen Meere','Entdecke alle Inseln, Schätze und Aussichtstürme.']
]
export const base=()=>({version:3,x:0,z:-21,angle:0,boat:{x:10,z:-39,a:-.22,hp:130},aboard:false,hp:100,gold:20,xp:0,fruit:3,wood:4,pearls:0,chapter:0,loot:[],won:[],kills:[],crew:[],skill:[0,0,0],tier:0,sail:0,coat:0,skin:0,hair:0,hat:0,sword:0,gun:0,hull:0,sunk:0,boarded:0,visit:[0],clock:8.45,weather:0,oceanTime:0,mark:null,job:0,delivery:0,chart:0})
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), az=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{let x=clamp((v-a)/(b-a));return x*x*(3-2*x)}
export function nearest(list,p,filter=()=>true){
 let d=1e9,b;for(let a of list)if(filter(a)&&dist(p,a)<d){b=a;d=dist(p,a)}return b
}
export const tide=(x,z,t)=>oceanHeight(x,z,t,isles)
