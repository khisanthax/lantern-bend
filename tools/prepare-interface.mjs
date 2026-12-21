// Private input only. One runtime plate per screen, no original boards or package.
import sharp from "sharp"
import {readFileSync as read,writeFileSync,mkdirSync} from "node:fs"
import {join} from "node:path"
import {createHash} from "node:crypto"
import assert from "node:assert/strict"
const base=process.argv[2],out="game/public/illustrated"
const sum=data=>createHash("sha256").update(data).digest("hex")
const files=new Map()
for(const line of read(join(base,"SHA256SUMS"),"utf8").trim().split(/\r?\n/)){
 const [,hash,path]=line.match(/^([a-f0-9]{64})\s+\*?((?:Originals|Screens)\/[\w-]+\.png)$/)
 assert.equal(sum(read(join(base,path))),hash)
 files.set(path,hash)
}
assert.equal(files.size,26)
mkdirSync(out,{recursive:true})
const manifest=[]
// Coordinates in the board's proportional 332 x 186 layout.
// Remove printed examples before shipping. Runtime fields fill the original frames.
const masks={
 5:[[61,268-186,108,11],[63,313-186,10,10]],
 6:[[72,104,85,12]],
 8:[[63,79,101,14],[63,111,101,14]],
 11:[[81,57,119,15],[151,93,80,18],[151,142,80,20]],
 12:[[117,49,119,17],[148,78,83,16],[148,114,83,16],[148,149,83,17]],
 13:[[43,122,101,13]],14:[[40,41,113,18],[43,81,102,11]],
 15:[[67,66,59,58],[47,127,94,13]],
 16:[[68,118,54,14],[69,147,46,13]]
}
for(let id=1;id<=20;id++){
 const file=id===1?"Originals/Landing.png":[...files.keys()].find(p=>p.startsWith("Screens/"+String(id).padStart(2,"0")+"-"))
 const input=sharp(join(base,file)),{width,height}=await input.metadata()
 const rect=([x,y,w,h])=>({left:Math.round(width*x/332),top:Math.round(height*y/186),width:Math.round(width*w/332),height:Math.round(height*h/186)})
 const patches=(masks[id]||[]).map(r=>{
  const {left,top,width,height}=rect(r)
  return {left,top,input:{create:{width,height,channels:3,background:"#efd0a1"}}}
 })
 if(id===20)input.extract(rect([7,5,72,31]))
 const data=await input.composite(patches).webp({quality:93,effort:5,smartSubsample:true}).toBuffer()
 const name=id+".webp"
 writeFileSync(join(out,name),data)
 manifest.push({id,file,source:files.get(file),name,bytes:data.length,hash:sum(data)})
}
mkdirSync(".work",{recursive:true})
writeFileSync(".work/interface.private.json",JSON.stringify(manifest,null,2))
console.log("Verified 26 sources. Landing and full set bytes",manifest[0].bytes,manifest.reduce((n,m)=>n+m.bytes,0))
