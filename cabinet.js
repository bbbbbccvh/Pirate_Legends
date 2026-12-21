// Private shortcut in the client. Never dispatch commands from crew messages.
export function cabinet({start,finish,inspect,run}){
 let modal,context
 const isOpen=()=>!!modal
 function hide(){
  if(!modal)return
  modal.close();modal.remove();modal=null
  finish(context)
 }
 function refresh(note=''){
  const s=inspect(context)
  if(!s){hide();return}
  const action=(id,label,hint='')=>'<button type="button" data-admin="'+id+'" '+(id==='god'?'aria-pressed="'+!!s.god+'"':'')+'>'+label+(hint?'<small>'+hint+'</small>':'')+'</button>'
  const row=(name,body)=>'<h3>'+name+'</h3><div class="admGrid">'+body+'</div>'
  const title=context==='title',yard=context==='yard'
  const focus=document.activeElement?.dataset.admin
  let body=''
  if(title)body=row('Bereich wählen',action('solo',s.resume?'Solo fortsetzen':'Solo starten','Zur eigenen Reise')+action('yard','Eigene Werft','Zum Werftbuch'))
  else if(yard)body=row('Werkstatt',action('gold','+ 1.000 Gold','Werftkasse')+action('fame','+ 100 Ruf','Handelsrang')+action('stock','Alle Ausbauten','Lager, Werkzeug und Siegel')+action('day','Neuer Markttag','Neue Aufträge und Gebote'))
  else{
   body=row('Kapitän & Schiff',action('heal','Alles reparieren','Volle Leben und alle Lecks zu')+action('god','Unverwundbar · '+(s.god?'An':'Aus'),'Du und dein Schiff · nur diese Reise')+action('gold','+ 1.000 Gold','Eigener Geldbeutel')+action('supply','Vorräte auffüllen','20 Holz, 10 Mangos, 5 Perlen')+action('fame','+ 250 Ruhm','Piratenrang')+action('guns','Kanonen nachladen','Sofort feuerbereit'))
   body+=row('Welt'+(context==='host'?' · für die Crew':''),action('noon','Mittag','12 Uhr')+action('dusk','Abendrot','18 Uhr')+action('night','Mitternacht','0 Uhr')+action('weather','Wetter vorziehen','Fronten um 2 Minuten bewegen'))
   body+=row('Schnellreise',action('city','Kronhafen','Zum Freihafen')+action('home','Möwenstrand','Zur Startinsel'))
  }
  modal.innerHTML='<header><svg><use href="#wheel"/></svg><div><small>'+s.location+'</small><h2 id="admLabel">Admin-Menü</h2></div><button type="button" aria-label="Schließen" data-admin="exit">×</button></header>'+
   (s.stats?'<div class="admStats">'+s.stats+'</div>':'')+body+
   '<footer role="status">'+(note||(title?'Wähle einen Spielstand, um ihn zu verwalten.':context==='host'?'Die Koop-Welt läuft währenddessen weiter.':'Änderungen werden im aktuellen Spielstand gespeichert.'))+'</footer>'
  modal.querySelector('[data-admin="'+(focus||'exit')+'"]')?.focus({preventScroll:true})
 }
 function open(){
  context=start()
  if(!context)return
  modal=document.createElement('dialog');modal.id='captainAdmin'
  modal.setAttribute('aria-labelledby','admLabel')
  modal.oncancel=e=>{e.preventDefault();hide()}
  modal.onclick=async e=>{
   const id=e.target.closest('button[data-admin]')?.dataset.admin
   if(!id)return
   if(id==='exit')return hide()
   if(!inspect(context))return hide()
   if(context==='title'){
    hide()
    if(await run(id,'title'))open()
   }else if(id==='city'||id==='home'){
    const c=context
    hide();run(id,c)
   }else refresh(run(id,context))
  }
  document.body.append(modal)
  refresh()
  modal?.showModal()
 }
 function key(e){
  const chord=e.ctrlKey&&e.shiftKey&&!e.altKey&&!e.metaKey&&e.code==='F8'
  if(!modal&&(!chord||e.target.closest?.('input,textarea,select,[contenteditable="true"]')))return false
  if(chord||modal&&e.code==='Escape'){
   e.preventDefault()
   if(!e.repeat){if(modal)hide();else open()}
  }
  return true
 }
 return {key,hide,isOpen}
}
