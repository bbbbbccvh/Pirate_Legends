const fs=require('fs'); let s=fs.readFileSync('characters.js','utf8').replace(/\r/g,'')
const replace=(a,b)=>{if(!s.includes(a))throw Error(a);s=s.replace(a,b)}
replace('const walk=motion*(1-wet)','const walk=min(1,motion/.63)*(1-wet)')
replace('gait+=dt*((6.5+3.3*motion+3.8*run)*(1-.48*wet-.33*onRope))*(.2+.8*motion)','gait+=dt*((3.87+8.97*motion)*(1-.49*wet-.33*onRope))*min(1,.2+1.46*motion)')
replace('const bob=walk*mix(-.009-.076*stride*stride,-.089+.121*stride*stride,run)','const effort=smooth((motion-.29)/.33)\n    const bob=walk*mix(-.009-.076*stride*stride,-.078-.026*run+(.108+.041*run)*stride*stride,effort)')
replace('const offGround=walk*(lift*(.131+.196*run)+run*max(0,.66+s*plant)*.127)','const offGround=walk*(lift*(.129+.092*effort+.111*run)+effort*max(0,.44+s*plant)*(.083+.055*run))')
replace('const reach=walk*((.337+.141*run)*swing-lift*(.087+.089*run)+.031*passing)','const reach=walk*((.337+.153*effort+.132*run)*swing-lift*(.087+.089*run)+.016*passing)')
replace('let ax=-.125-.052*idle-s*stride*walk*(.629+.39*run)-run*walk*.226','let ax=-.125-.052*idle-s*stride*walk*(.629+.39*run)-run*walk*.226')
replace('swing*(.209+motion*.32)','swing*(.167+motion*.33)')

fs.writeFileSync('characters.js',s)
