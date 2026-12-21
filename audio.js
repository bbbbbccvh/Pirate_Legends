import {createVoices} from './speech.js'

// "The Drowned Bell" • a jig in D minor for the Forgotten Seas.
// Chords spell out the bass and three inner voices. Each bar has six eighths.
// Empty slots sustain the last attack. Zero is a rest.
const chords={
  d:[38,57,62,65], b:[34,58,62,65], f:[41,57,60,65], c:[36,55,60,64],
  g:[31,55,58,62], a:[33,57,61,64], m:[33,57,60,64], e:[40,55,60,64]
}
const score=[
  ['d',69,,74,74,,72], ['b',70,,69,65,,62], ['f',69,,72,77,,76], ['c',76,,74,72,,67],
  ['d',69,,74,74,,72], ['g',70,,69,67,,65], ['b',62,65,67,70,,74], ['a',73,,,0,64,67],
  ['d',69,,74,77,,76], ['b',74,,72,70,,69], ['f',69,72,77,81,,79], ['c',76,,74,72,,67],
  ['g',70,,74,79,,77], ['b',77,,76,74,,70], ['a',69,70,69,67,,64], ['d',62,,,0,,69],
  ['f',72,,77,77,,76], ['c',79,,,76,,72], ['d',74,,72,69,,65], ['m',64,65,67,69,,72],
  ['b',77,,74,70,,69], ['f',69,,72,77,,79], ['g',79,,77,74,,70], ['a',73,,,69,,67],
  ['d',65,,64,62,,69], ['b',70,,74,77,,76], ['g',74,,79,79,,77], ['c',76,,,72,,76],
  ['b',77,,74,70,,65], ['g',67,69,70,74,,70], ['a',69,,67,64,,61], ['d',62,,,0,,]
]
const {random,sin,PI,min,max}=Math
const pitch=n=>440*2**((n-69)/12)
const jitter=a=>(random()*2-1)*a
const vol=(x,d)=>Number.isFinite(x)?min(1,max(0,x)):d
export function audio(){
  let voices,voiceBus
  let ctx,main,music,fx,amb,white,surf,wind,windFilter,foam,rain,whistle,strings,brass,reed,flute,lute,bass
  let next=0,step=0,gull=8,airTime=-1,battle=false,storm=false,sea=false,night=false,menu=true,accent=0
  let prefs=[.84,.61,.8,.85]
  const gain=(to,v=1)=>{
    const g=ctx.createGain();g.gain.value=v;g.connect(to);return g
  }
  const tone=(to,type,hz,q=.7)=>{
    const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(to);return f
  }
  const pan=(to,x)=>{
    if(!x||!ctx.createStereoPanner)return to
    const p=ctx.createStereoPanner();p.pan.value=min(1,max(-1,x));p.connect(to);return p
  }
  const target=(node,val,sec=.045)=>node.gain.setTargetAtTime(val,ctx.currentTime,sec)
  function set(master,score,products,spoken){
    prefs=[vol(master,prefs[0]),vol(score,prefs[1]),vol(products,prefs[2]),vol(spoken,prefs[3])]
    if(!ctx)return
    target(main,prefs[0]);target(music,prefs[1]);target(fx,prefs[2]);target(amb,prefs[2]);target(voiceBus,prefs[3])
    if(!prefs[0]||!prefs[3])voices.stop()
  }
  function noise(seconds,channels=1,decay=0){
    const len=Math.floor(ctx.sampleRate*seconds),buf=ctx.createBuffer(channels,len,ctx.sampleRate)
    for(let i=0;i<channels;i++){
      const channel=buf.getChannelData(i)
      for(let j=0;j<len;j++)channel[j]=jitter(1)*(decay?Math.exp(-decay*j/len):1)
    }
    return buf
  }
  function running(to,mode,hz,q,offset,stereo=0){
    const bus=gain(pan(to,stereo),0),f=tone(bus,mode,hz,q),s=ctx.createBufferSource()
    s.buffer=white;s.loop=true;s.connect(f);s.start(0,offset)
    return {bus,f}
  }
  function start(){
    if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
    const AC=window.AudioContext||window.webkitAudioContext
    if(!AC)return
    try{ctx=new AC({latencyHint:'interactive'})}catch{return}
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=5
    limiter.attack.value=.004;limiter.release.value=.22
    limiter.connect(ctx.destination)
    main=gain(limiter,0)
    const bed=gain(main)
    music=gain(bed,0);fx=gain(main,0);amb=gain(bed,0)
    voiceBus=gain(main,0)
    voices=createVoices(ctx,voiceBus,bed)
    // A stereo early-reflection field with gently rolled-off highs.
    const reverb=ctx.createConvolver()
    reverb.buffer=noise(1.86,2,6)
    reverb.connect(tone(main,'lowpass',5500))
    music.connect(gain(reverb,.34));fx.connect(gain(reverb,.22));voiceBus.connect(gain(reverb,.045))
    const wave=arr=>ctx.createPeriodicWave(new Float32Array(arr.length+1),new Float32Array([0,...arr]))
    strings=wave([1,.72,.44,.49,.19,.27,.15,.22,.11,.08,.105,.05,.058,.02,.05,.029,.035,.01,.028,.012,.02,.014])
    brass=wave([1,.9,.72,.58,.41,.17,.12,.08,.053,.041,.032,.02,.01])
    reed=wave([1,.35,.76,.14,.33,.13,.14,.1,.049,.025])
    flute=wave([1,.19,.075,.028,.025,.013,.012])
    lute=wave([1,.54,.31,.16,.29,.19,.06,.048,.12,.04,.05,.02])
    bass=wave([1,.76,.46,.39,.2,.11,.15,.16,.07,.07,.044,.032])
    white=noise(4.79)
    surf=running(amb,'lowpass',310,.82,0,-.18).bus
    foam=running(amb,'bandpass',1530,.58,1.31,.27).bus
    const hiss=running(amb,'bandpass',480,1.38,1.8,-.4)
    wind=hiss.bus;windFilter=hiss.f
    rain=running(amb,'highpass',1850,.35,2.77,.12).bus
    whistle=running(amb,'bandpass',730,13,.3,.45).bus
    set(...prefs)
    next=ctx.currentTime+.06
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  function envelope(bus,time,amp,rise,hold,tail,sustain=.78){
    const e=bus.gain
    e.setValueAtTime(.000001,time)
    e.linearRampToValueAtTime(max(.00001,amp),time+rise)
    e.exponentialRampToValueAtTime(max(.00001,amp*sustain),time+rise+hold)
    e.exponentialRampToValueAtTime(.000001,time+rise+hold+tail)
  }
  // Instrument definitions. All oscillators belonging to a note share its filter and envelope.
  function note(t,midi,dur,kind,v,x=0,bus=music){
    if(v<.0005||!midi)return
    const short=dur<.29
    let shape=flute,rise=.038,tail=.21,sustain=.71,spread=0,port=4,freq=4100,vib=8
    if(kind==='fiddle'){
      shape=strings;rise=short?.024:.093;tail=.294;spread=6.9;port=11;freq=short?2870:3920;vib=11
    }else if(kind==='horn'){
      shape=brass;rise=short?.042:.083;tail=.272;spread=4.8;freq=2350;port=26
    }else if(kind==='cello'){
      shape=bass;rise=.021;spread=5;tail=.276;sustain=.53;freq=1240;port=8;vib=0
    }else if(kind==='pluck'){
      shape=lute;rise=.003;tail=.544;sustain=.026;freq=5200;port=0;vib=0
    }else if(kind==='reed'){
      shape=reed;rise=.043;tail=.18;freq=3010
    }else if(kind==='chime'){
      shape=flute;rise=.003;tail=.71;freq=5200;port=0;vib=0;sustain=.08
    }
    const hz=pitch(midi+jitter(.019)),hold=max(.02,dur-rise)
    const out=gain(pan(bus,x),0)
    envelope(out,t,v*(spread?.71:1),rise,hold,tail,sustain)
    const filter=tone(out,'lowpass',freq,.63)
    filter.frequency.setValueAtTime(freq*(kind==='pluck'?1.31:.56),t)
    filter.frequency.exponentialRampToValueAtTime(freq,t+rise)
    filter.frequency.exponentialRampToValueAtTime(freq*(kind==='pluck'?.14:.74),t+dur+.06)
    const end=t+hold+rise+tail+.01
    let vibrato
    if(vib&&dur>.32){
      const o=ctx.createOscillator()
      o.frequency.value=5.1+jitter(.37)
      vibrato=ctx.createGain()
      vibrato.gain.setValueAtTime(.1,t);vibrato.gain.linearRampToValueAtTime(vib,t+.26)
      o.connect(vibrato);o.start(t);o.stop(end)
    }
    for(let i=0;i<(spread?2:1);i++){
      const o=ctx.createOscillator(), det=(i*2-1)*spread
      o.setPeriodicWave(shape)
      o.frequency.value=hz
      o.detune.setValueAtTime(det-port,t)
      o.detune.linearRampToValueAtTime(det,t+rise+.017)
      if(vibrato)vibrato.connect(o.detune)
      o.connect(filter);o.start(t);o.stop(end)
    }
  }
  function thrum(t,f,g,d,v,type='sine',bus=fx,x=0,r=.004){
    const o=ctx.createOscillator(),out=gain(pan(bus,x),0)
    if(typeof type==='string')o.type=type;else o.setPeriodicWave(type)
    o.frequency.setValueAtTime(f,t)
    o.frequency.exponentialRampToValueAtTime(g,t+d)
    envelope(out,t,v,r,d*.82,.18,.018)
    o.connect(out);o.start(t);o.stop(t+r+d+.2)
  }
  function rush(t,f,g,d,v,q=.8,bus=fx,x=0,r=.003,type='bandpass'){
    const s=ctx.createBufferSource(),out=gain(pan(bus,x),0)
    s.buffer=white
    const filter=tone(out,type,f,q)
    filter.frequency.setValueAtTime(f,t)
    filter.frequency.exponentialRampToValueAtTime(g,t+r+d)
    envelope(out,t,v,r,d*.78,.21,.03)
    s.connect(filter);s.start(t,random());s.stop(t+r+d+.23)
  }
  function drum(t,f,v){
    thrum(t,f*1.72,f,.321,v,'sine',music)
    thrum(t,f*2.35,f*1.61,.251,v*.29,'triangle',music)
    rush(t,4800,790,.107,v*.51,.6,music)
  }
  const crash=(t,v)=>rush(t,8360,4360,1.315,v,.73,music,-.27,.022,'highpass')
  function snare(t,v){
    thrum(t,252,174,.147,v*.54,'triangle',music,.21)
    rush(t,3910,1990,.224,v,.48,music,.18)
  }
  function beat(t,index,dt){
    const bar=Math.floor(index/6),i=index%6
    const stanza=bar%score.length
    const line=score[stanza],ch=chords[line[0]],root=ch[0]
    const danger=battle||storm, quiet=night&&!danger&&!menu
    const open=menu||danger, swell=stanza>=8&&stanza<16||stanza>=24||open
    const interlude=!open&&bar%64>=32
    const drums=battle||(!quiet&&(!interlude||sea))
    const volume=quiet?.68:1
    const down=i===0||i===3, accent=i===0?1:i===3?.89:.59
    const human=()=>t+.013+jitter(.012)
    const noteLen=()=>{
      let end=i+2
      while(end<7&&line[end]===undefined)end++
      return (end-1-i)*dt
    }
    // A solo voice trades phrases with the low horns. The response is
    // replaced by the mandolin and a slow viola line in the second cycle.
    if(!interlude&&line[i+1]){
      const lead=line[i+1],len=noteLen(),v=volume*(.84+accent*.16)
      const choice=quiet?'flute':battle?'fiddle':(stanza%8<4?(swell?'horn':'flute'):(sea?'reed':'fiddle'))
      note(human(),lead-(choice==='horn'?12:0),len*.93,choice,(choice==='flute'?.076:.117)*v,-.08)
      if(swell&&!quiet){
        if(choice==='horn')note(human(),lead,len*.87,'fiddle',.062,.31)
        else note(human(),lead-12,len*.91,'horn',battle?.113:.078,.19)
      }
    }
    if(!i){
      // Three-part sustained strings with alternating inversions.
      ch.slice(1).forEach((m,j)=>note(human(),m,dt*5.92,'fiddle',volume*(open?.051:.038),-.49+j*.49))
      if(interlude&&stanza%2===0)note(human(),ch[2]+12,dt*8.15,'flute',.047,-.36)
      if(stanza%8===0&&drums)crash(t,open?.045:.023)
    }
    if(down||battle||sea&&i===5){
      const p=down?root+(i===3&&stanza%2===0?7:0):root+(i===1||i===4?12:7)
      note(t,p,dt*(battle?.81:down?1.87:.79),'cello',(down?.167:.092)*volume,.058)
    }
    if(!battle&&(interlude||i!==0)){
      const m=ch[[1,2,3,2,1,2][i]]+(interlude?12:0)
      note(human(),m,dt*2.27,'pluck',(interlude?.093:.072)*volume,i%2?.41:-.43)
    }
    if(battle||storm||menu){
      note(human(),ch[[1,3,2,1,2,3][i]],dt*.731,'fiddle',accent*.081,.45)
      if(down)note(human(),ch[2]-12,dt*1.57,'horn',.074,-.39)
    }
    if(drums){
      const pulse=open?1:sea?.61:.39
      if(i===0||i===3||i===5&&bar%2===1)drum(t,i===0?65:94,pulse*(i===0?.178:.106))
      if(i===3||i===5&&open)snare(t,pulse*(i===3?.111:.057))
      if(open&&stanza%4===3&&i>=4)snare(t+dt*.49,.067)
      if(sea||open)rush(t,7960,4360,.093,.024*accent,.67,music,.28)
    }
  }
  function ring(t,f,v,d=.92){
    // Inharmonic metal overtones for a cast ship bell.
    for(const [ratio,k,decay] of [[.5,.29,1.05],[1,.81,1],[1.198,.33,.79],[1.998,.48,.96],[2.733,.26,.38],[3.031,.15,.41],[4.197,.088,.45]]){
      const p=ratio*f
      thrum(t,p,p*.998,d*decay,v*k)
    }
  }
  function seabird(t){
    const x=jitter(.82),base=921+jitter(112)
    const yelp=(start,scale)=>{
      const o=ctx.createOscillator(),out=gain(pan(amb,x),0)
      o.setPeriodicWave(reed)
      o.frequency.setValueAtTime(base*.65,start)
      o.frequency.exponentialRampToValueAtTime(base*1.39,start+.094*scale)
      o.frequency.exponentialRampToValueAtTime(base*1.323,start+.172*scale)
      o.frequency.exponentialRampToValueAtTime(base*.82,start+.389*scale)
      envelope(out,start,.024,.079,.157*scale,.341,.67)
      o.connect(out);o.start(start);o.stop(start+.8)
      rush(start,base*1.51,base*.86,.336,.043,5,amb,x,.079)
    }
    yelp(t,1)
    if(random()<.63)yelp(t+.498,.754)
  }
  function update(dt,state={}){
    const was=battle
    ;({battle=false,storm=false,sea=false,night=false,menu=false}=state)
    if(!ctx||ctx.state!=='running')return
    const t=ctx.currentTime
    if(battle&&!was){drum(t,64,.212);crash(t,.048)}
    if(next<t-.06)next=t+.019
    const tick=battle?.153:storm?.181:menu?.211:night?.278:sea?.207:.243
    while(next<t+.209){
      if(prefs[1]>.0001&&prefs[0]>.0001)beat(max(next,t+.011),step,tick)
      next+=tick;step++
    }
    if(t-airTime>.095){
      airTime=t
      const surge=.47+.31*sin(.913*t)+.18*sin(1.37*t),gust=.56+.28*sin(.64*t)+.15*sin(1.71*t)
      const ocean=menu?.85:sea?1.12:.72
      const rainPower=state.rainPower??(storm?1:0)
      target(surf,(.311+.683*surge)*ocean*(1+.75*rainPower),.124)
      target(foam,(.037+.121*surge*surge)*ocean,.186)
      target(wind,((sea?.211:.096)+.37*rainPower)*gust,.268)
      target(whistle,(.018+.25*rainPower)*gust,.349)
      windFilter.frequency.setTargetAtTime(217+345*gust,t,.172)
      target(rain,.087*rainPower,.51)
      if(t>gull){
        if(!night&&!storm&&!battle)seabird(t+.08)
        if(night&&!sea&&!storm&&!battle){
          const side=jitter(.86)
          for(let k=0;k<8;k++)thrum(t+.091*k,3867,3422,.058,.006,'sine',amb,side,.014)
        }
        gull=t+6+random()*14
      }
      if(accent&&accent<t){target(music,prefs[1],.68);accent=0}
    }
  }
  function play(name){
    if(!ctx||ctx.state==='closed')return
    const t=ctx.currentTime+.006,x=jitter(.28)
    switch(name){
      case 'click':
        rush(t,2104,989,.06,.113);thrum(t,485,231,.083,.045,'triangle');break
      case 'coin':
        ring(t,1279,.066,.235);ring(t+.077,1761,.069,.364);break
      case 'chest':
        rush(t,785,128,.37,.31)
        thrum(t,179,93,.304,.121,'triangle')
        ;[62,69,74,77,81].forEach((m,i)=>note(t+i*.086,m,.486,'chime',.086,-.24+i*.1,fx))
        ring(t+.53,1174,.031,.89);break
      case 'discovery':
      case 'victory':{
        const win=name==='victory'
        const melody=win?[62,69,74,77,76,77,81,86]:[69,74,77,81]
        accent=t+(win?2.45:1.28)
        target(music,prefs[1]*.234,.09)
        melody.forEach((m,i)=>{
          const at=t+i*(win?.19:.143),dur=(i===melody.length-1)?1.15:.294
          note(at,m,dur,win?'fiddle':'flute',.112,-.23,fx)
          note(at+.008,m-12,dur,'horn',.107,.23,fx)
          if(win)thrum(at,124,71,.34,.105,'sine',fx)
        })
        ;[50,57,62,65].forEach((m,i)=>note(t+.034*i,m,win?2.23:1.1,'fiddle',.057,i*.22-.37,fx))
        ring(t+(win?1.33:.429),587,.062,1.37)
        rush(t,7561,3501,1.313,.062,.5,fx,-.35,.043,'highpass')
        break
      }
      case 'hurt':
        thrum(t,173,54,.36,.176,'triangle')
        rush(t,1607,208,.334,.36)
        thrum(t+.043,216,73,.23,.062,reed)
        break
      case 'paddle':
        rush(t,430+jitter(50),2044,.183,.091,.52,fx,x,.047)
        rush(t+.087,1537,308,.277,.106,.64,fx,-x,.052)
        break
      case 'plane':
        rush(t,1720+jitter(180),490,.17,.10,.9,fx,x,.009)
        thrum(t,113,74,.089,.073,'triangle',fx,x)
        break
      case 'hammer':
        thrum(t,305+jitter(24),92,.108,.16,'triangle',fx,x)
        rush(t,2815,536,.083,.15,.78,fx,x,.002)
        ring(t+.006,1378+jitter(40),.032,.176)
        break
      case 'splinter':
        for(let i=0;i<5;i++){
          const start=t+i*.031+jitter(.008)
          rush(start,3060+jitter(600),392,.147,.10,.55,fx,x,.005)
          thrum(start,214+jitter(63),64,.23,.073,'triangle',fx,x)
        }
        break
      case 'plank':
        thrum(t,194+jitter(20),94,.143,.078,'sine',fx,x)
        rush(t,1231,234,.121,.121,.57,fx,x,.009)
        break
      case 'land':
        thrum(t,137,45,.224,.128,'sine',fx,x)
        rush(t,1452,130,.233,.22,.52,fx,x,.019)
        break
      case 'thrust':
        rush(t,851,5561,.143,.174,.64,fx,x,.063)
        thrum(t+.09,566,1047,.114,.021,'sine',fx,-x)
        break
      case 'heavy':
        rush(t+.091,752,3490,.22,.251,.84,fx,x,.108)
        rush(t+.215,912,125,.221,.28,1.31,fx,-x,.041)
        break
      case 'sword':
        rush(t,1370,5437,.161,.218,.67,fx,x,.056)
        rush(t+.07,837,228,.217,.219,1.09,fx,-x)
        thrum(t+.038,483,968,.119,.021,'sine',fx,x,.047)
        break
      case 'hit':
        rush(t,5742,674,.131,.289);thrum(t,252,95,.173,.181,'triangle')
        ring(t+.013,1157,.083,.573);ring(t+.029,1721,.061,.398)
        break
      case 'cannon':
      case 'boom':{
        const shot=name==='cannon'
        thrum(t,shot?153:98,32,.818,.371,'sine',fx,x)
        rush(t,shot?7477:2415,129,.421,.598,.8,fx,x)
        rush(t+.052,514,97,1.343,1.097,.88,fx,x,.03,'lowpass')
        rush(t+.312,695,131,1.331,.542,.9,fx,-x,.063,'lowpass')
        thrum(t+.089,97,41,1.129,.134,'triangle',fx,-x)
        if(shot)thrum(t+.112,914,136,.489,.048,'sine',fx,-x,.061)
        break
      }
      case 'splash':
        rush(t,288,934,.317,.328,.62,fx,x,.054)
        rush(t+.07,3592,659,.549,.212,.48,fx,-x,.048)
        for(let i=0;i<5;i++){
          const f=349+random()*576
          thrum(t+.128+random()*.181,f,f*1.67,.086,.016,'sine',fx,x)
        }
        break
      case 'thunder':
        rush(t,2412,217,.46,.318)
        for(let i=0;i<6;i++)rush(t+i*.292,343+jitter(67),74,1.76,1.344-i*.136,1.19,fx,jitter(.68),.054+random()*.261,'lowpass')
        thrum(t+.152,72,29,1.978,.152);break
      case 'step':
        rush(t,932+jitter(176),131,.147,.162,.52,fx,x,.007)
        rush(t+.033,5296,2414,.172,.051,.77,fx,x)
        thrum(t,143+jitter(22),63,.136,.069,'sine',fx,x)
        break
      case 'jump':
        rush(t,237,2368,.254,.177,.65,fx,x,.051)
        thrum(t,208,411,.192,.042,'sine',fx,x,.031)
        break
      case 'heal':
        ;[74,78,81,86].forEach((m,i)=>note(t+i*.067,m,.41,'chime',.083,x,fx));break
      case 'bell':
        ring(t,492,.152,2.411);ring(t+.451,492,.127,2.8);break
    }
  }
  function speak(name,text){
    if(voices&&prefs[0]&&prefs[3])voices.say(name,text)
  }
  return {start,set,update,play,speak,stopVoice:()=>voices?.stop()}
}
