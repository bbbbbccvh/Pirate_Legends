// Cut-paper colours and ink contours. No SVG ids, so several copies can share a page.
const ink='#281a29',dark='#583038',umber='#8d442f',copper='#bb6331',ochre='#da8428',
gold='#ffc63d',lemon='#ffe88a',light='#fffadc',cream='#ffda8b',brown='#cb8644',
aqua='#65ecda',sea='#1989a1',blue='#265371',steel='#5b839c',ice='#aee0ee',
red='#d72641',coral='#ff6947',wine='#871b40',leaf='#8edd35',jade='#139867'
const p=(fill,d,stroke='none',w=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const shape=(fill,d,w=2.7)=>p(fill,d,ink,w)
const pen=(c,d,w=1.8)=>p('none',d,c,w)
const ellipse=(x,y,r,h,fill,stroke='none',w=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const dot=(x,y,r,c,s='none',w=1)=>ellipse(x,y,r,r,c,s,w)
const g=(t,body)=>'<g transform="'+t+'">'+body+'</g>'
const spark=(x,y,s=1,c=light)=>g('translate('+x+' '+y+') scale('+s+')',p(c,'M0 -7L1.7 -1.6 6 0 1.6 1.4 0 7 -1.5 1.4 -6 0 -1.7 -1.6Z'))
const shine=(x,y)=>spark(x,y,1.22,gold)+spark(x,y,.88,'#fff')
const coin=(x,y,a)=>g('translate('+x+' '+y+') rotate('+a+')',
  shape(ochre,'M-15 0V6C-13 13 13 13 15 6V0Z',2.4)+
  p(gold,'M-12 1V7L-6 9V2M-3 3V9H3V3')+
  pen(umber,'M6 4V8M10 3V7M-9 4V7',1.45)+
  ellipse(0,0,15,5.7,gold,ink,2.4)+
  ellipse(0,0,10,3,ochre)+ellipse(1,.5,8,2,lemon)+
  pen(light,'M-12 -1Q-8 -4 1 -4',2.3))
const logs=(x,y,a)=>g('translate('+x+' '+y+') rotate('+a+')',
  shape(copper,'M-9 0L-8 -30C-8 -39 7 -39 9 -30L10 -1Z')+
  p(umber,'M1 0L4 -16 2 -12 4 -32 7 -29 9 -1Z')+
  p('#e89b4b','M-6 -4L-6 -30Q-4 -34 0 -34L-3 -18 -3 -28Z')+
  pen(dark,'M-4 -11L-3 -17M0 -30L1 -24 -2 -19M6 -16V-8',1.5)+
  ellipse(0,0,9.5,8,cream,ink,2.5)+
  pen(copper,'M-5 3C-9 -6 5 -7 5 -1S-3 4 -2 0L0 -1',1.5)+pen(umber,'M6 4L3 2M-8 -3L-6 -2',1.5))
const nacre=(x,y,r)=>g('translate('+x+' '+y+') scale('+r/10+')',
  dot(0,0,10,'#8fcbdc',ink,2.25)+
  p('#9984c9','M-7 5Q2 8 8 -2C8 8 -3 12 -7 5')+
  ellipse(-1.6,-2.4,6.6,6.1,'#ffeeeb')+ellipse(-3,-4.5,3.8,2.6,'#fff')+
  pen('#bcf7f0','M2 7Q6 6 7 2',1.4))
const items={
 gold:
  coin(19.5,42,-5)+coin(21,34,-1)+coin(19.5,26,4)+coin(21.3,18,-5)+
  g('rotate(21 43 40)',
   ellipse(43,41,17,18,ochre,ink,2.9)+
   ellipse(43,39,16.9,17.1,gold,ink,1.9)+
   dot(43,39,13,ochre,lemon,2.4)+dot(43,40,11.4,gold)+
   p(brown,'M31 38L37 30 55 42 46 51Z')+
   p(lemon,'M43 27L46 36 54 39 46 42 43 51 40 42 32 39 40 36Z',umber,1.4)+
   p(light,'M43 28V39H34L40 36Z')+
   pen(light,'M29 36Q30 29 38 25',2.6))+
  shine(11,14)+spark(47,12,.84,lemon)+spark(53,21,.42,light),
 fruit:
  shape(coral,'M35 14C47 13 57 21 55 33S46 54 30 57Q14 61 6 50C19 47 7 21 29 16Z')+
  p('#ff9c21','M32 17C48 17 51 28 44 38Q33 49 17 52L9 50C18 44 12 22 32 17')+
  p('#e52c34','M50 24Q51 38 36 45L40 45Q28 54 12 51C23 62 54 52 54 32Z')+
  p(wine,'M47 45Q40 51 29 55Q42 55 47 45')+
  p(gold,'M31 19Q20 21 17 37L15 46Q23 46 30 39L23 43Q35 35 35 26Z')+
  pen(light,'M20 33Q21 27 26 24',3.3)+dot(19,38,1.7,lemon)+
  pen(ink,'M34 22Q29 11 22 7',5.7)+pen(brown,'M33 18L24 7',2.45)+
  shape(jade,'M30 14C37 1 50 4 60 8Q55 9 51 15Q43 23 30 14Z',2.4)+
  p(leaf,'M32 13Q41 2 56 8Q45 9 32 13')+
  pen('#275336','M32 14L47 10M41 12L45 16',1.5)+
  shape(jade,'M28 13C19 5 7 10 5 25C10 22 22 25 28 13Z',2.4)+
  p(leaf,'M7 22Q11 10 25 13Q15 14 7 22')+spark(39,29,.46,light),
 wood:
  shape(umber,'M15 42L30 53 53 25 37 18Z')+
  logs(16,39,44)+logs(32,51,43)+logs(24,31,44)+
  shape(ochre,'M22 17L26 13Q30 11 37 15L46 24Q50 29 49 34L44 39Q44 32 37 25L31 20Q27 17 22 17Z',2.35)+
  pen(cream,'M25 15Q34 15 40 24L45 31',2.3)+
  pen(umber,'M29 18L32 14M34 21L37 17M39 26L42 22M42 31L46 28M44 36L48 33',1.6),
 pearls:
  shape('#db7aa3','M13 44Q4 38 6 30Q3 23 12 20Q10 10 21 11Q26 2 34 8Q44 5 47 14Q57 14 55 24Q63 30 55 39L48 45Z')+
  p('#ffd7c7','M16 42L7 28Q7 23 11 23L24 40 14 18Q15 12 21 13L28 36 24 11Q29 6 33 11L33 39 36 10Q43 8 45 14L38 39 47 16Q53 16 53 24L43 41 55 26Q59 30 55 35L47 43Z')+
  p(wine,'M8 36Q29 21 56 35L46 48 16 48Z')+
  shape('#975585','M4 40Q29 32 60 40Q56 54 46 54Q40 62 30 58Q18 61 15 54Q7 53 4 40Z')+
  ellipse(32,40,26,6.7,blue,ink,2.1)+
  nacre(18,37,8.5)+nacre(46,37,9.1)+nacre(32,33,13)+
  p('#f3b4ba','M7 44Q31 54 57 44L54 49Q30 59 10 49Z')+
  pen(dark,'M14 48L17 54M24 50L26 56M36 50L35 56M48 48L45 53')+
  spark(25,24,1.19,'#fff')+shine(49,15),
 chart:
  g('rotate(-13 32 32)',
   shape(brown,'M7 17Q5 7 15 7H49Q57 7 57 18Z')+
   shape(cream,'M11 45C13 34 19 24 14 15L49 10Q54 11 54 26L51 31 54 30Q55 40 48 51L14 56Z')+
   p('#fff2bc','M19 18L50 15Q53 26 47 41L18 44 15 40Q17 35 17 31L20 26Z')+
   p(brown,'M14 51L41 49Q50 47 52 34L50 49Z')+
   p('#5eb59a','M17 37L23 32 32 35 32 41 17 43ZM36 44L35 38 43 30 51 31 48 43Z')+
   pen(umber,'M16 18L51 16M19 27L18 30')+
   pen(umber,'M22 37Q19 35 21 33M25 31L28 30M32 29Q35 28 32 25M32 22Q34 20 37 21',2.2)+
   pen(red,'M40 20L47 28M47 20L39 28',3.3)+
   shape(cream,'M15 7Q25 6 21 18H10Q5 8 15 7Z')+
   pen(copper,'M12 16Q10 10 15 11Q19 11 17 16',2.25)+
   shape(gold,'M5 46Q7 42 15 42H44Q54 42 50 52Q48 56 43 56H12Q3 55 5 46Z')+
   p('#ffe4a0','M13 43H42Q38 48 42 54H14Q18 49 13 43')+
   pen(umber,'M10 45Q15 48 11 54M43 54Q39 47 44 47Q47 47 46 50',2)+
   pen(light,'M17 45H37',2)),
 sword:
  shape(steel,'M15 38C36 27 47 18 55 4C61 23 47 39 25 47Z',2.9)+
  p(ice,'M20 38C37 30 48 19 54 9L55 15C46 33 29 39 24 41Z')+
  p('#efffff','M26 44C44 35 53 24 55 14C54 27 45 36 26 46Z')+
  pen(blue,'M26 38Q41 30 48 21',1.7)+
  shape(umber,'M19 38L26 45 12 60 4 53Z')+
  pen(copper,'M8 51L14 56M11 47L18 52M15 43L21 48',2.1)+
  shape(ochre,'M8 57Q28 59 26 47L30 45Q36 61 10 62Z',2.2)+
  shape(gold,'M10 31Q13 27 17 30L34 47Q36 52 30 53L8 36Z')+
  p(lemon,'M10 34L14 30 32 48 27 47Z')+
  dot(21,41,6,gold,ink,2.25)+dot(21,41,3.7,red,umber,1.2)+dot(20,40,1.5,light)+
  dot(8,56,5.2,gold,ink,2.4)+dot(7,55,2,lemon)+spark(43,23,.91,'#fff')+spark(33,14,.62,gold),
 heart:
  shape(ochre,'M32 59Q2 38 4 24C5 8 21 3 32 16C44 3 60 9 60 25Q60 39 32 59Z',3.1)+
  p(gold,'M6 23C9 6 26 12 32 19L35 16Q48 4 57 22L55 30 32 54 10 34Z')+
  p(red,'M32 52L12 33Q4 20 16 15Q24 12 32 23Q44 7 54 20Q59 28 46 40Z',wine,1.8)+
  p('#fa4550','M32 48L16 32 25 23 32 27 41 24 47 33Z')+
  p(wine,'M32 50L49 29 55 22 52 32 43 41Z')+
  p(coral,'M11 26Q9 15 21 15L30 22 20 22 17 33Z')+
  pen('#ffdfa8','M13 24Q13 18 19 18',3.25)+pen(light,'M35 17Q44 8 51 13',2.35)+
  spark(43,23,.84,'#fff')+dot(16,29,1.6,light),
 cannon:
  dot(16,44,11,umber,ink,2.7)+dot(16,44,6,copper,dark,2)+dot(16,44,2,gold)+
  shape(blue,'M9 34Q7 24 16 21L44 11Q52 10 54 25L26 42Q11 48 9 34Z',3.2)+
  p(steel,'M11 30Q13 23 19 23L45 13 48 18Z')+
  pen(ice,'M17 25L43 16',2.55)+
  pen(ink,'M16 21Q24 21 29 39M33 15Q40 17 42 32',3.3)+
  pen(gold,'M16 21Q22 23 26 35M34 16Q40 19 40 31',2.1)+
  g('rotate(-27 50 18)',ellipse(50,18,8.8,13.3,steel,ink,2.8)+ellipse(51,18,5,9,ink)+pen(ice,'M44 15Q45 9 51 7',2.5))+
  shape(copper,'M5 38L41 31 51 40 6 48Z')+
  pen(cream,'M8 40L28 36',2)+
  dot(36,45,15,umber,ink,2.9)+dot(36,45,11.8,copper,ochre,1.9)+
  pen(dark,'M36 34V56M25 45H47M28 37L44 53M44 37L28 53',2.85)+
  dot(36,45,5.5,gold,ink,2.6)+dot(35,44,2,lemon)+pen(cream,'M22 42Q25 32 35 31',2.3)+
  dot(54,52,7,blue,ink,2.55)+dot(52,50,2.8,ice),
 hull:
  pen(ink,'M34 5L31 48M17 16L15 45M51 18L47 43',4.4)+
  pen(copper,'M34 5L31 42M17 16L15 41M51 18L47 42',1.8)+
  shape(red,'M34 5Q42 1 50 6L46 8 49 12Q40 9 34 13Z',2.15)+
  shape(cream,'M37 17Q48 21 49 39L36 42Q42 31 37 17Z',2.1)+
  shape(cream,'M15 20Q11 31 16 38L4 36Q5 29 15 20Z',2.1)+
  shape('#fff2ce','M34 14Q12 23 19 39L36 39Q27 29 34 14Z',2.55)+
  p('#e9b26c','M30 18Q24 27 32 37L20 36Q30 34 26 31L22 30Z')+
  p(light,'M39 21Q43 30 39 36L46 34Z')+
  pen(ink,'M5 37L14 44 44 47 60 34',3.5)+
  shape(umber,'M4 39Q24 47 56 39L46 53Q22 60 11 51Z')+
  pen(gold,'M9 43Q29 49 51 43',2.8)+
  pen(copper,'M15 51Q32 55 45 50',2)+
  dot(19,48,1.7,ink)+dot(29,49,1.7,ink)+dot(39,48,1.7,ink)+
  p(sea,'M4 54Q12 59 20 53Q27 58 34 54Q41 58 49 52L61 54Q53 59 43 58Q19 65 4 54Z',blue,1.75)+
  pen(aqua,'M5 54Q13 57 20 53Q27 58 34 54Q41 58 50 52L59 54',2.25),
 anchor:
  g('rotate(20 32 32)',
   shape(steel,'M28 16H36L35 48Q43 47 48 40L43 39 57 30 59 46 54 43Q48 54 36 57L32 62 28 57Q14 54 10 43L5 46 7 30 21 39 15 40Q19 47 29 48Z',2.95)+
   p(ice,'M30 16L32 17V56L30 53ZM8 33L15 38 11 37Q13 48 25 52Q14 50 10 40L7 42ZM48 38L56 33 51 40Q48 49 38 50Q47 47 50 38Z')+
   p(blue,'M33 58V50Q52 47 54 39L56 42 54 41Q49 52 35 55Z')+
   dot(32,11,8.8,gold,ink,2.6)+dot(32,11,4,ink)+pen(cream,'M26 10Q27 5 31 5',2.8)+
   shape(gold,'M13 21H51V27H13Z')+pen(light,'M17 23H47')+
   dot(13,24,4.2,ochre,ink,2.1)+dot(51,24,4.2,ochre,ink,2.1)+
   pen(ink,'M27 27Q17 28 23 33L38 39Q41 41 36 44',7)+
   pen(ochre,'M27 27Q17 28 23 33L38 39Q41 41 36 44',4)+
   pen(lemon,'M24 28L26 33M30 33L28 36M34 35L32 38M38 37L36 40',1.7))+
   spark(46,8,.7,light),
 boot:
  shape(dark,'M22 14L51 11 44 36 47 49 44 57H31L30 53Q20 60 5 55Q1 47 7 44L17 39Z',2.8)+
  p(umber,'M24 17L46 14 42 37 44 46 33 45Q23 54 6 51Q3 45 16 42L23 38 18 39 23 31Z')+
  p(copper,'M28 15L40 19 31 36 37 33 32 39 20 39Z')+
  pen(cream,'M10 46Q13 43 18 43M24 33L27 25',2.55)+
  pen(ink,'M6 52Q19 57 30 50L44 51M22 30L34 31M41 25L37 33')+
  g('rotate(11 31 36)',shape(dark,'M19 33L44 31 45 39 18 40Z',2.3)+shape(gold,'M27 30H38V41H27Z',2.2)+p(umber,'M30 33H35V38H30Z')+pen(lemon,'M28 32H36',1.55))+
  shape(copper,'M18 7Q36 12 57 5L51 20 38 24 32 20 29 24 19 21Z')+
  p(umber,'M20 14Q34 19 54 11L50 19 39 22 32 18 28 22 21 20Z')+
  pen(cream,'M22 11Q37 14 52 9',2.35)+dot(45,16,2.15,gold)+
  shape(gold,'M44 45L51 42 54 35 56 41 62 43 57 46 58 52 53 49 48 53 49 47Z',2.1)+dot(54,44,1.95,light),
 bell:
  g('translate(-1 0) rotate(-17 32 32)',
   dot(32,51,7.7,ochre,ink,2.7)+dot(30,53,3.8,lemon)+
   dot(32,11,8.7,gold,ink,2.8)+dot(32,11,4.4,ink)+
   shape(ochre,'M6 45C18 40 13 24 21 18Q32 8 43 18C51 24 46 40 58 45L57 50H7Z',2.8)+
   p(gold,'M13 45C21 32 15 22 28 16Q34 13 40 19Q37 33 43 45Z')+
   p(umber,'M44 23Q44 32 47 39L42 39 44 43 53 45Q47 40 44 23Z')+
   p(lemon,'M28 17Q21 23 20 37L25 36 30 22 36 17Z')+
   pen(light,'M23 27Q24 22 28 20',3.1)+dot(22,32,1.6,light)+
   pen(umber,'M17 38Q30 41 47 38M21 21Q32 18 43 21',2.3)+
   shape(gold,'M7 43Q30 46 57 43Q61 46 58 50Q32 53 6 50Q3 47 7 43Z',2.5)+
   pen(lemon,'M9 46Q19 48 33 47',2.4)+
   p(cream,'M33 25L35 30 39 32 35 33 33 38 31 33 27 32 31 30Z',umber,1.6))+
   spark(48,13,.83,lemon)+spark(55,20,.43,light)
}
export function item(name){
 return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">'+(Object.hasOwn(items,name)?items[name]:'')+'</svg>'
}
