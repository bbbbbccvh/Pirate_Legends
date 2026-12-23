const fs=require("fs"), es=require("esbuild")
const read=f=>fs.readFileSync(f,"utf8"), data=f=>fs.readFileSync(f).toString('base64')
const fonts=[["cinzel",900],["cinzel",700],["alegreya-sans",500],["alegreya-sans",700],["alegreya",500]]
const css=fonts.map(([font,w])=>"@font-face{font-family:"+font+";font-weight:"+w+";src:url(data:font/woff2;base64,"+data("node_modules/@fontsource/"+font+"/files/"+font+"-latin-"+w+"-normal.woff2")+")}").join("")
const game=es.buildSync({entryPoints:["main.js"],loader:{'.bin':'binary'},write:false,bundle:true,minify:true,legalComments:"none",target:'chrome106',define:{DEBUG:process.argv.includes('--dev')?'true':'false'}}).outputFiles[0].text
const licenses=["mqtt-LICENSE.txt","node_modules/three/LICENSE",...new Set(fonts.map(([font])=>"node_modules/@fontsource/"+font+"/LICENSE"))].map(read).join('\n\n')
let html=read("shell.html").replace('<head>','<head><link rel="icon" href="data:image/x-icon;base64,'+data('pirat.ico')+'">').replace("/*style*/",()=>css+read("game.css")+'\n'+read("crew.css")+'\n'+read("studio.css")+'\n'+read("shipyard.css")+'\n'+read("damage.css")+'\n'+read("mainchart.css")+'\n'+read("workshop.css")+'\n'+read("cabinet.css")).replace("{cover}",()=>data("title.png")).replace("/*script*/",()=>game).replace("{credits}",()=>licenses+"\n\nTitelbild · OpenAI Imagegen (integriert)\n"+read('bildauftrag.txt'))
fs.writeFileSync(process.argv.includes('--dev')?'game.local.html':'index.html',html.replace(/\r\n/g,'\n'))

