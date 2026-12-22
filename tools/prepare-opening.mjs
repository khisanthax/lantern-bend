import {readFileSync,mkdirSync,copyFileSync} from "node:fs"
import {join} from "node:path"
import {createHash} from "node:crypto"
const root=process.argv[2], dest="game/public/opening"
const manifest=readFileSync(join(root,"SHA256SUMS.txt"),"utf8")
const files=new Map()
for(const line of manifest.trim().split(/\r?\n/)){
 const [,hash,file]=line.match(/^([a-f0-9]{64})  ([\w .\/-]+)$/)||[]
 if(!file||file.includes("..")||file.startsWith("/")||createHash("sha256").update(readFileSync(join(root,file))).digest("hex")!==hash)throw Error("Opening checksum failed")
 files.set(file,hash)
}
mkdirSync(dest,{recursive:true})
for(const [src,out] of Object.entries({
 "Lantern-Bend-Moonlight-House-Hybrid-20s.mp4":"intro.mp4",
 "Lantern Bend radio - stairs warning.mp3":"stairs.mp3",
 "lantern-bend-radio-pick-me-up-v2b.wav":"contact.wav",
 "Lantern-Bend-Radio-Static.wav":"static.wav"
})){
 if(!files.has(src))throw Error("Missing opening media")
 copyFileSync(join(root,src),join(dest,out))
}

import sharp from "sharp"
import {readdirSync} from "node:fs"
const folder=join(root,"Lantern-Bend-In-Game-Menus","Individual")
const filesIn=readdirSync(folder).sort()
if(filesIn.length!==16)throw Error("Expected sixteen menu plates")
for(const [i,name] of filesIn.entries()){
 const source=sharp(join(folder,name))
 const box=async(key,left,top,width,height)=>source.clone().extract({left,top,width,height}).webp({quality:96}).toFile(join(dest,key+".webp"))
 // Retain the central parchment crest. Exclude sample settings, profiles and room backgrounds.
 const [left,right,top,bottom]=[[15,172,21,54],[44,168,20,57],[42,189,23,62],[43,184,22,58],[39,176,19,54],[47,164,22,54],[46,168,22,49],[44,169,19,53],[32,157,18,57],[56,161,19,57],[40,178,35,70],[36,168,17,48],[20,173,19,52],[56,166,17,52],[50,164,18,51],[55,168,16,52]][i]
 await box("title"+(i+1),428+left*2,top*2,(right-left)*2,(bottom-top)*2)
 const buttons={
  2:[[20,60,184,110],[20,114,183,163],[20,167,183,216]],
  3:[[19,68,184,132],[19,136,184,201]],
  4:[[20,168,184,216]],
  9:[[29,69,181,116],[29,118,181,164],[29,168,181,215]],
  10:[[28,69,181,116],[28,118,181,164],[28,168,181,215]],
  11:[[25,138,103,203],[105,138,181,203]],
  12:[[28,100,182,136],[28,138,182,175],[28,176,182,214]],
  13:[[29,79,186,116],[29,117,186,154],[29,155,186,191],[29,192,186,224]],
  14:[[29,85,189,128],[27,131,189,174],[27,175,189,219]],
  15:[[28,96,186,134],[28,135,186,175],[28,177,186,218]],
  16:[[28,59,191,109],[28,110,191,160],[28,162,191,213]]
 }[i+1]||[]
 for(const [n,[x,y,r,b]] of buttons.entries())await box("action"+(i+1)+"-"+n,428+x*2,y*2,(r-x)*2,(b-y)*2)
 // Strip the sample values from each control. Keep original icons and lettering.
 const labels=({6:[[58,102],[96,102],[135,105],[174,105]],7:[[154,117],[190,117]],8:[[58,119],[96,119],[135,119],[173,119]]})[i+1]||[]
 for(const [j,[y,right]] of labels.entries())await box("label"+(i+1)+"-"+j,456,y*2,(right-14)*2,66)
 if(i===0){
   await box("paper",572,103,110,10)
   for(const [j,top] of [119,205,287,369].entries())await box("main"+j,477,top,312,71)
 }
 if(i===4)for(const [j,top] of [116,200,283,364].entries())await box("settings"+j,489,top,299,70)
 if(i===6)await box("gramophone",458,100,334,206)
 if(i===3)await box("night",464,118,332,164)
}

import {writeFileSync} from "node:fs"
const derived=readdirSync(dest).filter(name=>name!=="leaf.webp"&&name!=="compact.webp"&&name!=="craft-art.webp"&&!/^item-art-[0-4]\.webp$/.test(name)&&!/^cue[2-8]\.wav$/.test(name)).sort().map(name=>{
 if(!/^(?:(?:action(?:[2349]|1[0-6])-[0-3]|label[678]-[0-3]|title(?:[1-9]|1[0-6])|main[0-3]|settings[0-3]|paper|gramophone|night)\.webp|intro\.mp4|stairs\.mp3|contact\.wav|static\.wav)$/.test(name))throw Error("Unexpected opening asset")
 const data=readFileSync(join(dest,name))
 return {name,hash:createHash("sha256").update(data).digest("hex"),bytes:data.length}
})
mkdirSync(".work",{recursive:true})
writeFileSync(".work/opening.private.json",JSON.stringify(derived,null,2))
