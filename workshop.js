import {yardView} from './yardview.js'
import {workTool} from './yardtools.js'
import {slot,ledger,orders,blank,enter,complete,deliver,grade,rank,sell,offer,available,meets,tasks,wood,ships,sizes,paints,sails,marks,cost,payout,value,upgrades} from './yardbook.js'

const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const cash=n=>'<strong class="ywCash">'+n+' <i></i></strong>'
const b=(id,label,cls='',off=false)=>'<button data-yard="'+id+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>'
const row=(text,right)=>'<div class="ywRow"><span>'+text+'</span><b>'+right+'</b></div>'
const head=(tag,title,sub='')=>'<div class="ywKicker">'+tag+'</div><h2>'+esc(title)+'</h2>'+(sub?'<p>'+sub+'</p>':'')
const sum=(j)=>ships[j.size]+' · '+sizes[j.size]+' · '+wood[j.timber]
const design=(j)=>paints[j.paint][0]+' · '+sails[j.sail][0]+' · '+marks[j.emblem]
const cue=(s)=>'<div class="ywNote">'+s+'</div>'
const jobType=j=>!j.custom?'Eigenbau':j.build?'Sonderauftrag':'Reparatur'
export function openWorkshop({play,exit,toggleSound,muted,speak,stopVoice}){
 const root=document.createElement('div')
 root.id='workshop'
 root.innerHTML=`
 <canvas id="ywScene"></canvas>
 <div id="ywStage"><div id="ywPins"></div></div>
 <div id="ywTop">
  <button data-yard="exit" id="ywHome" title="Zurück zum Hauptmenü" aria-label="Hauptmenü">‹</button>
  <div class="ywLogo">${icon('anchor')}</div><div class="ywName"><small>KRONHAFEN</small><span id="ywTitle"></span></div>
  <nav id="ywNav"></nav><div id="ywStats"></div>
  <button data-yard="sound" id="ywMute" title="Ton ein / aus">${icon('sound')}</button>
 </div>
 <div id="ywCaption"></div>
 <aside id="ywPaper"></aside>
 <div id="ywMessage" role="status"></div>
 <div id="ywShade" hidden><div id="ywTable">
 <div class="ywWorkHead"><div><small id="ywType"></small><h2 id="ywAction"></h2></div>${b('cancelTool','×','ywClose')}</div>
 <canvas id="ywCanvas" width="1470" height="600"></canvas>
 <div id="ywTip"></div>
 </div></div>`
 document.body.append(root)
 const find=s=>root.querySelector('#yw'+s)
 const paper=find('Paper'),nav=find('Nav'),shade=find('Shade')
 const l=ledger()
 const own=()=>l.sold+l.orders>0
 const title=()=>l.shopName||'Die Möwenwerft'
 let view,job=l.job||orders(l)[0],page=l.job?'work':'list',selection=0,cleanup,task,timer,messageTimer,lost=false,closed=false
 const notify=t=>{find('Message').textContent=t;clearTimeout(messageTimer);messageTimer=setTimeout(()=>find('Message').textContent='',3100)}
 const persist=()=>{try{localStorage.setItem(slot,JSON.stringify(l))}catch{lost=true;notify('Speicher blockiert. Diese Sitzung bleibt nur bis zum Schließen erhalten.')}}
 function audio(name){play(({hit:'hammer',tap:'click',good:'coin',miss:'step',scrape:'plane'})[name]||name)}
 function cancel(){
  clearTimeout(timer)
  cleanup?.();cleanup=null;shade.hidden=true;task=null
  view.focus(null)
 }
 function work(id){
  if(page!=='work'||task||!l.job||!available(l.job,id))return
  task=id;view.focus(id);shade.hidden=false
  find('Type').textContent=l.job.name+'  /  '+tasks[id][0]
  find('Action').textContent=tasks[id][1]
  find('Tip').textContent=''
  cleanup=workTool(find('Canvas'),id,{paint:paints[job.paint][1],sail:sails[job.sail][1],sound:audio,hint:t=>{if(task===id)find('Tip').textContent=t},finish:q=>{
   if(task!==id||closed)return
   const score=complete(l,id,q)
   if(!score)return
   persist()
   task='done'
   play(l.job.missing.length?'bell':'discovery')
   find('Tip').textContent='Fertig  ·  Qualität '+score+' / 100'
   view.show(l.job,true)
   timer=setTimeout(()=>{cancel();draw();notify(tasks[id][0]+' fertig  ·  '+score+' % Qualität')},750)
  }})
 }
 function closeWorkshop(){
  if(closed)return
  closed=true;stopVoice?.();cancel();persist();clearTimeout(messageTimer)
  view.dispose();root.remove();exit()
 }
 function toolbar(){
  find('Title').textContent=title()
  const tabs=[['list','Aufträge'],['free','Eigenbau'],['market','Verkauf'+(l.store.length?' · '+l.store.length:'')],['book','Werftbuch']]
  if(l.job)tabs.unshift(['work','Am Schiff'])
  nav.innerHTML=tabs.map(([id,n])=>b(id,n,(id===page||id==='list'&&page==='contract'||id==='work'&&page==='discard')?'sel':'')).join('')
  find('Stats').innerHTML='<div><b>Tag '+l.day+'</b><small>'+rank(l)+' · '+l.xp+' Ruf</small></div>'+cash(l.gold)
  find('Mute').classList.toggle('muted',muted())
 }
 function caption(j){
  find('Caption').innerHTML='<div><small>'+ships[j.size]+'  ·  '+sizes[j.size]+'</small><h3>'+esc(j.name)+'</h3></div><div class="ywOrbit">'+b('left','‹')+b('reset',icon('wheel'))+b('right','›')+'<small>Ziehen zum Drehen<br> Mausrad zum Zoomen</small></div>'
 }
 function list(){
  let s=head('Hafenmeisterei  ·  Tag '+l.day,'Auftragsbrett','Wähle ein Schiff und sieh dir den Auftrag an. Die Kunden stellen das Material.')
  for(const [i,j] of orders(l).entries()){
   s+=b('order'+i,icon(j.build?'sailing':'anchor')+'<span><small>'+jobType(j)+' · '+ships[j.size]+'</small><b>'+j.name+'</b><em>'+j.client+' · '+j.steps.length+' Arbeiten</em></span>'+cash(j.pay)+'<i>›</i>','ywOrder'+(i===selection?' picked':''))
  }
  s+=l.job?b('work','Zurück zu meinem Schiff','ywPrimary'):b('next','Nächster Markttag  ›','ywLink')
  return s
 }
 function spec(j){
  let s=''
  for(const [key,name,labels] of [['timber','Holz',wood],['paint','Rumpf',paints],['sail','Segel',sails],['emblem','Zeichen',marks]]){
   const swatch=Array.isArray(labels[0])
   s+='<div class="ywSpec"><small>'+name+(swatch?' · '+labels[j[key]][0]:'')+'</small><div class="ywChoices">'+labels.map((v,i)=>b(key+i,swatch?'<i style="background:'+v[1]+'" title="'+v[0]+'"><span>'+v[0]+'</span></i>':v,(j[key]===i?'sel ':'')+(swatch?'ywSwatch':''))).join('')+'</div></div>'
  }
  return s
 }
 function accept(j){
  if(l.job)return cue('Deine Helling ist belegt.')+b('work','Arbeit fortsetzen','ywPrimary')
  if(!j.custom&&l.store.length>=6)return b('market','Liegeplatz freimachen','ywPrimary')
  if(j.cost>l.gold)return cue('Dir fehlen '+(j.cost-l.gold)+' Gold für das Material. Mit Reparaturen verdienst du Gold ohne Vorschuss.')+b('list','Aufträge ansehen','ywPrimary')
  return b('start',!meets(j)?'Kundenwünsche beachten':j.custom?'Auftrag annehmen':'Bau beginnen','ywPrimary',!meets(j))
 }
 function contract(j){
  let s=b('list','‹  Alle Aufträge','ywBack')+head(jobType(j)+' · '+ships[j.size],j.name)+
   '<div class="ywLetter">„'+j.story+'“<br><b>'+j.client+' · '+j.role+'</b></div>'
  if(j.want){
   s+=cue('<b>Gewünscht</b>  '+wood[j.want.timber]+' · '+design(j.want))+
    b('match','Nach Wunsch einrichten','ywLink')+spec(j)
  }else s+='<h4>Schadensliste</h4>'+j.steps.map(id=>'<div class="ywDamage">◆ &nbsp;'+tasks[id][1]+'</div>').join('')
  return s+row('Lohn plus Qualitätsbonus',cash(j.pay))+accept(j)
 }
 function free(j){
  return head('Dein eigener Entwurf','Neubau')+
   '<label class="ywLabel">Schiffsname<input id="ywShipname" maxlength="24" autocomplete="off" value="'+esc(j.name)+'"></label>'+
   '<div class="ywChoices ywHulls">'+ships.map((n,i)=>b('size'+i,n+'<small>'+sizes[i]+'</small>',i===j.size?'sel':'')).join('')+'</div>'+
   spec(j)+row('Materialkosten',cash(j.cost))+row('Schätzwert bei 100 %',cash(value({...j,grades:{sample:100}})))+accept(j)
 }
 function worklist(j){
  const done=j.steps.length-j.missing.length
  let s=head(jobType(j)+'  ·  '+ships[j.size],j.name)
  if(j.missing.length){
   s+='<div class="ywProgress"><i style="width:'+100*done/j.steps.length+'%"></i></div>'+row(done+' von '+j.steps.length+' Arbeiten',done?grade(j)+' % Qualität':'')+
    '<p>Wähle eine Markierung am Schiff oder eine Arbeit in der Liste.</p>'
   let n=0
   s+=j.steps.filter(id=>!j.grades[id]).map(id=>{
    const ready=available(j,id)
    return b('do-'+id,'<i>'+(ready?++n:'·')+'</i><span>'+tasks[id][1]+'</span>'+(ready?'›':''),'ywTask',!ready)
   }).join('')
   if(done)s+='<h4>Abgeschlossen</h4>'+j.steps.filter(id=>j.grades[id]).map(id=>row('✓ '+tasks[id][0],j.grades[id]+' %')).join('')
   s+=b('discard','Arbeit abbrechen','ywLink')
  }else{
   s+=cue(j.custom?'Dein Schiff ist fertig. '+j.client+' wartet bereits am Kai.':'Dein Schiff ist fertig. Bringe es an den Verkaufskai und lege deinen Preis fest.')+
   row('Ausführung',grade(j)+' %')+row('Arbeiten',done+' / '+done)+
   row(j.custom?'Mit Qualitätsbonus':'Schätzwert',cash(j.custom?payout(j):value(j)))+
   b('finish',j.custom?'Schiff übergeben':'Zum Verkaufskai','ywPrimary')
  }
  return s
 }
 function market(){
  let s=head('Liegeplätze  ·  '+l.store.length+' / 6','Verkaufskai')
  if(!l.store.length)return s+cue('Hier kannst du deine eigenen Schiffe anbieten. Lege den Preis fest und entscheide, welches Gebot du annimmst.')+b('free','Eigenes Schiff entwerfen','ywPrimary')
  const j=job
  s+='<div class="ywChoices ywTabs">'+l.store.map((p,i)=>b('stock'+i,esc(p.name),p===j?'sel':'')).join('')+'</div>'
  s+='<h3>'+esc(j.name)+'</h3><p>'+sum(j)+'<br>'+design(j)+'</p>'+row('Qualität',grade(j)+' %')+row('Material',cash(j.cost))+row('Schätzwert',cash(value(j)))+
   '<div class="ywPrice">'+b('cheaper','−','',j.ask<=j.cost+5)+'<b>Preis &nbsp; '+cash(j.ask)+'</b>'+b('dearer','+','',j.ask>=value(j)*1.6)+'</div>'
  const bid=offer(l,j)
  if(!bid)return s+b('listForSale','Zum Verkauf stellen','ywPrimary')
  return s+cue(bid.buyer+' bietet '+cash(bid.amount)+'<br>Gewinn nach Material  ·  '+(bid.amount-j.cost)+' Gold')+
   b('sell','Gebot annehmen','ywPrimary')+b('next','Auf den nächsten Tag warten','ywLink')+b('unlist','Angebot zurückziehen','ywLink')
 }
 function book(){
  return head('Kronhafen  ·  Tag '+l.day,'Werftbuch',lost?'Speichern ist blockiert.':'Dein eigener Werftspielstand wird automatisch gespeichert.')+
   row(rank(l),l.xp+' Ruf')+row('Aufträge erledigt',l.orders)+row('Eigene Schiffe verkauft',l.sold)+row('Umsatz',cash(l.earned))+
   (own()?'<h4>Eigentumsurkunde</h4><label class="ywLabel">Name deiner Werft<input id="ywBusiness" maxlength="20" value="'+esc(title())+'"></label>'+b('rename','Firmenschild anbringen','ywLink'):cue('Nach deinem ersten Abschluss erhältst du die Urkunde für die Werft und kannst sie umbenennen.'))+
   '<h4>Werkstatt ausbauen</h4>'+upgrades.map(([name,desc,price],i)=>b('upgrade'+i,'<span><b>'+name+'</b><em>'+desc+'</em></span>'+(l.upgrades.includes(i)?'✓':cash(price)),'ywOrder ywUpgrade',l.upgrades.includes(i)||price>l.gold)).join('')+
   (l.history.length?'<h4>Letzte Abschlüsse</h4>'+l.history.map(e=>row(esc(e.name)+' · '+e.kind,cash(e.amount))).join(''):'')
 }
 function draw(keep=false){
  const scroll=paper.scrollTop
  toolbar()
  if(page==='work'||page==='discard')job=l.job
  if(page==='list')job=orders(l)[selection]
  if(page==='market'&&!l.store.includes(job))job=l.store[0]||l.job||orders(l)[0]
  if(page==='free')job.cost=cost(l,job.size,job.timber)
  if(page==='book')job=l.job||l.store[0]||orders(l)[0]
  paper.innerHTML=({list,contract,free,work:worklist,market,book,discard:()=>head('Helling','Arbeit abbrechen?','Der Fortschritt geht verloren.'+(job.custom?'':' Du erhältst '+Math.floor(job.cost*.8)+' Gold für das Restholz.'))+b('work','Weiterarbeiten','ywPrimary')+b('reject','Ja, abbrechen','ywLink')})[page](job)
  paper.scrollTop=keep?scroll:0
  caption(job)
  const preview=job.build&&['list','free','contract'].includes(page)
  view.show(preview?{...job,missing:[]}:job,page==='work')
 }
 function go(p){
  stopVoice?.()
  page=p;view.reset();draw()
  if(p==='contract')speak?.(job.client,job.story)
 }
 function click(a){
  if(a==='cancelTool'){if(task!=='done')cancel();return}
  if(task)return
  play('click')
  if(a==='exit')return closeWorkshop()
  if(a==='rename'&&own()){
   const name=find('Business').value.trim()
   if(!name)return notify('Gib deiner Werft einen Namen.')
   l.shopName=name;persist();draw(true);play('hammer');notify('Dein neues Werftschild hängt.');return
  }
  if(a==='sound'){toggleSound();toolbar();return}
  if(a==='left'||a==='right')return view.turn(a==='left'?-.31:.31)
  if(a==='reset')return view.reset()
  if(a==='list'||a==='work'||a==='book'||a==='market'||a==='discard')return go(a)
  if(a==='free'){if(page!=='free')job=blank(l);return go(a)}
  if(a.startsWith('order')){selection=+a.slice(5);job=orders(l)[selection];return go('contract')}
  if(a==='match'){Object.assign(job,job.want);return draw(true)}
  if(a==='next'){l.day++;persist();selection=0;draw();return}
  if(a==='start'){
   job.name=job.name.trim()||blank(l,job.size).name
   if(enter(l,job)){persist();play('bell');go('work')}
   return
  }
  if(a.startsWith('do-'))return work(a.slice(3))
  if(a==='reject'){
   l.gold+=Math.floor(l.job.cost*.8);l.job=null;persist();go('list');return
  }
  if(a==='finish'){
   const result=deliver(l);if(!result)return
   persist();play('victory');selection=0
   if(result.stored){job=l.store.at(-1);go('market');notify('Dein Schiff liegt am Verkaufskai.')}
   else{go('list');notify('Übergeben  ·  +'+result.amount+' Gold  ·  +'+result.xp+' Ruf'+(l.orders+l.sold===1?'  ·  Urkunde im Werftbuch':''))}
   return
  }
  if(a.startsWith('stock')){job=l.store[+a.slice(5)];return draw(true)}
  if(a==='sell'){
   const result=sell(l,job);if(!result)return
   persist();play('chest');go('market');notify('Verkauft  ·  +'+result.amount+' Gold  ·  +'+result.xp+' Ruf'+(l.orders+l.sold===1?'  ·  Urkunde im Werftbuch':''))
   return
  }
  if(a==='dearer'||a==='cheaper'||a==='listForSale'||a==='unlist'){
   if(a==='listForSale')job.listed=l.day
   else if(a==='unlist')job.listed=0
   else job.ask=Math.max(job.cost+5,Math.min(Math.ceil(value(job)*1.6),job.ask+(a==='dearer'?10:-10)))
   persist();draw(true);return
  }
  if(a.startsWith('upgrade')){
   const i=+a.slice(7),price=upgrades[i][2]
   if(l.gold>=price&&!l.upgrades.includes(i)){l.gold-=price;l.upgrades.push(i);persist();play('coin');draw(true)}
   return
  }
  const m=/^(size|paint|timber|sail|emblem)(\d)$/.exec(a)
  if(m){
   if(m[1]==='size'&&job.name===blank(l,job.size).name)job.name=blank(l,+m[2]).name
   job[m[1]]=+m[2];draw(true)
  }
 }
 root.addEventListener('click',e=>{const el=e.target.closest('button[data-yard]');if(el&&!el.disabled)click(el.dataset.yard)})
 root.addEventListener('input',e=>{if(e.target.id==='ywShipname'){job.name=e.target.value;caption(job)}})
 try{view=yardView(root,work);draw()}catch(error){view?.dispose();root.remove();throw error}
 function admin(action){
  if(task)return null
  let message=''
  if(action==='gold'){l.gold+=1000;message='1.000 Gold in die Werftkasse gelegt.'}
  if(action==='fame'){l.xp+=100;message='Dein Werftruf ist um 100 gestiegen.'}
  if(action==='stock'){l.upgrades=[0,1,2];message='Alle drei Ausbauten sind aktiv.'}
  if(action==='day'){l.day++;selection=0;message='Ein neuer Markttag beginnt.'}
  if(message){
   persist()
   if(action==='day'&&page==='contract')go('list')
   else draw(true)
  }
  return {location:'Eigene Werft',stats:l.gold+' Gold　·　'+l.xp+' Ruf　·　Tag '+l.day,message}
 }
 return {admin,back(){if(task)click('cancelTool');else if(page==='contract')go('list');else if(page==='discard')go('work');else closeWorkshop()}}
}
