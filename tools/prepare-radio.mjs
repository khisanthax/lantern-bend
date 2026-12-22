// Run after prepare-opening. Only the owner's verified supplement is accepted.
import {readFileSync as read,writeFileSync as write,readdirSync} from "node:fs"
import {join} from "node:path"
import {createHash} from "node:crypto"
import assert from "node:assert/strict"
const hash=b=>createHash("sha256").update(b).digest("hex")
const root=process.argv[2],out="game/public/opening"
const manifest=read(join(root,"SHA256SUMS.txt"))
assert.equal(hash(manifest),"78e7be5d6f1b226bff0b0bdc12751c5baf065f24df71a60818a85ac19eb39ce5")
const files=new Map()
for(const line of manifest.toString().trim().split(/\r?\n/)){
 const [digest,path]=line.split("  "),data=read(join(root,path))
 assert.equal(hash(data),digest)
 files.set(path,data)
}
const timings=[
 [[.7,4],[3.4,8],[5.7,11]],
 [[.7,2],[2,9],[4.5,12],[6.4,17]],
 [[.7,2],[1.65,9],[4.45,13],[6.2,19]],
 [[.7,6],[2.9,10],[4.35,13],[5.5,19]],
 [[.7,3],[1.95,7],[4.05,15],[7.1,21]],
 [[.7,6],[3,12],[5.8,17]],
 [[.7,5],[2.8,8],[4.1,11],[5.45,15],[6.8,20]]
]
const texts=files.get("Captions-draft.txt").toString().trim().split(/\r?\n/).slice(1)
const clips=timings.map((c,i)=>{
 const id=i+2,words=texts[i].trim().split(/\s+/)
 assert.equal(words.shift(),"0"+id)
 const data=[...files].find(([name])=>name.startsWith("audio/Radio-0"+id+"-"))[1]
 const seconds=(data.length-data.indexOf("data")-8)/48000
 let start=0
 const lines=c.map(([time,end])=>{
  const line=words.slice(start,end).join(" ");start=end;return [time,line]
 })
 assert.equal(start,words.length,"check word boundaries "+id+" "+words.length)
 return {id,seconds,data,lines:[[0,"[Radio static]"],...lines,[seconds-.72,"[Radio static]"]]}
})
const receipt=JSON.parse(read(".work/opening.private.json")).filter(e=>e.name!=="leaf.webp"&&e.name!=="compact.webp"&&e.name!=="craft-art.webp"&&!/^item-art-[0-4]\.webp$/.test(e.name)&&!/^cue[2-8]\.wav$/.test(e.name))
assert.equal(receipt.length,71)
for(const {id,data} of clips){
 const name="cue"+id+".wav"
 write(join(out,name),data)
 receipt.push({name,bytes:data.length,hash:hash(data)})
}
assert.equal(readdirSync(out).filter(n=>n!=="leaf.webp"&&n!=="compact.webp"&&n!=="craft-art.webp"&&!/^item-art-[0-4]\.webp$/.test(n)).length,78)
for(const item of receipt)assert.equal(hash(read(join(out,item.name))),item.hash)
write("game/src/broadcasts.private.ts","export const broadcasts:Record<number,{seconds:number,lines:[number,string][]}>="+JSON.stringify(Object.fromEntries(clips.map(({id,seconds,lines})=>[id,{seconds,lines}])))+"\n")
write(".work/opening.private.json",JSON.stringify(receipt,null,2))
console.log("Verified all 10 supplemental inputs and 78 runtime assets")
