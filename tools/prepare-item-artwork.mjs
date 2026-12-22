import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import sharp from "sharp"

const root=process.argv[2]
assert(root, "Provide the authorized private extraction directory")
const readJSON=path=>JSON.parse(readFileSync(path,"utf8"))
const hash=bytes=>createHash("sha256").update(bytes).digest("hex")
const manifest=readJSON(join(root,"extraction.json"))
assert.equal(hash(JSON.stringify(manifest)),"bef0b1619f289358d9b7f5e8e20e9c1c4af41d38207410f8e31d2ea3631ce601")
const archive=readFileSync(join(root,"Lantern-Bend-Icons-All-20-Sheets.zip"))
assert.equal(manifest.archive_sha256,"c4207532ed59a2723377e084c7d340960c9c99d1e17efa5752ffb4da6884fa26")
assert.equal(hash(archive),manifest.archive_sha256)
assert.equal(manifest.entries.length,313)
const slots=Object.values(readJSON("game/src/item-art-map.json"))
assert.equal(new Set(slots).size,slots.length)
assert(slots.every(i=>Number.isInteger(i)&&i>=0&&i<313))
const approved=new Set(slots)
const pieces=Array.from({length:5},()=>[])
for(const [slot,item] of manifest.entries.entries()){
  assert.equal(item.index,slot+1)
  const png=readFileSync(join(root,"extracted",String(item.index).padStart(3,"0")+".png"))
  assert.equal(hash(png),item.sha256)
  const metadata=await sharp(png).metadata()
  assert(metadata.hasAlpha&&metadata.format==="png")
  if(!approved.has(slot))continue
  const image=await sharp(png).resize(112,112,{fit:"contain",background:"#0000"}).extend({
    top:8,bottom:8,left:8,right:8,background:"#0000"
  }).png().toBuffer()
  const cell=slot%64
  pieces[Math.floor(slot/64)].push({input:image,left:cell%8*128,top:Math.floor(cell/8)*128})
}
const receiptPath=".work/opening.private.json"
const receipt=readJSON(receiptPath).filter(e=>!/^item-art-[0-4]\.webp$/.test(e.name))
assert.equal(receipt.length,81)
for (const [i,images] of pieces.entries()){
  const bytes=await sharp({create:{width:1024,height:1024,channels:4,background:"#0000"}})
    .composite(images).webp({quality:88,alphaQuality:100,effort:5}).toBuffer()
  const name=`item-art-${i}.webp`
  writeFileSync("game/public/opening/"+name,bytes)
  receipt.push({name,hash:hash(bytes),bytes:bytes.length})
}
writeFileSync(receiptPath,JSON.stringify(receipt,null,2))
console.log(`Prepared ${slots.length} reviewed icons, 5 private atlases, ${receipt.slice(-5).reduce((n,m)=>n+m.bytes,0)} transfer bytes.`)
