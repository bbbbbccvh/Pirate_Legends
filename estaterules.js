export const plans={
 house:{name:'Mannschaftshaus',r:3.3,cost:[20,5,2,0],hp:90,desc:'Platz für vier Arbeiter oder Wachen.'},
 mill:{name:'Sägewerk',r:3.8,cost:[30,6,3,1],hp:110,desc:'Verdoppelt die Holzernte der Arbeiter.'},
 market:{name:'Kontor',r:4,cost:[40,8,4,2],hp:130,desc:'Eröffnet Flottenhandel. Ab jetzt drohen Überfälle.'},
 tower:{name:'Wachturm',r:3,cost:[35,5,6,1],hp:140,desc:'Schützen feuern automatisch auf Angreifer.'},
 gun:{name:'Küstenkanone',r:2.2,cost:[45,4,4,4],hp:110,desc:'Feuert schwere Salven gegen Landungstrupps.'},
 wall:{name:'Palisade',r:2.6,cost:[5,2,1,0],hp:190,desc:'Fängt die ersten Treffer eines Überfalls ab.'}
}
export const nodes=[
 [-9,33,'wood'],[10,31,'stone'],[15,20,'iron'],[-23,13,'stone'],[35,6,'wood'],[-19,-24,'wood'],
 [8,-34,'stone'],[-36,0,'iron'],[29,-21,'iron'],[0,-13,'wood'],[-5,12,'iron'],[22,-6,'stone']
].map(([x,z,kind])=>({x,z,kind}))
export const routes=[
 {name:'Port Azura',time:55,pay:26,risk:0},
 {name:'Krähenwacht',time:85,pay:60,risk:1},
 {name:'Nordlicht',time:120,pay:106,risk:2}
]
