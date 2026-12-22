// Private sprite atlas. Ship only cutouts used by the live controls.
import sharp from "sharp"
import {readFileSync as read,writeFileSync as write} from "node:fs"
import {createHash} from "node:crypto"
import assert from "node:assert/strict"
const hash=b=>createHash("sha256").update(b).digest("hex")
for(const [i,path] of process.argv.slice(2).entries()){
 const sums=read(path+"/SHA256SUMS")
 assert.equal(hash(sums),["501c01e104858941cf80d5d7d9c27533f526fe44c52e36b3fd9ae05edca9bf91","2c0460e1a807759db553511d3bb04027f00334f85f421b568250d47705704eaf"][i])
 for(const line of sums.toString().trim().split(/\r?\n/)){
  const [h,f]=line.split("  ")
  assert.equal(hash(read(path+"/"+f)),h)
 }
}
assert.equal(process.argv.length,4)
const source=process.argv[2]+"/Approved/Six-Panels.png"
const cut=(left,top,width,height)=>sharp(source).extract({left,top,width,height}).png().toBuffer()
const pieces=[]
async function paste(x,y,w,h,left=x,top=y){
 pieces.push({input:await cut(x,y,w,h),left,top})
}
for(let i=0;i<6;i++)await paste(i%3*512+104,Math.floor(i/3)*512+32,323,67)
await paste(32,34,70,57)
await paste(435,18,47,48)
await paste(37,604,437,245)
for(const y of [631,744,860])await paste(1064,y,431,108)
for(const [x,y,w,h,start,end] of [[1060,114,442,78,1297,1457],[1060,194,442,76,1298,1457],[1060,273,442,77,1300,1457],[1060,353,442,78,1300,1457],[547,629,442,76,825,944],[547,708,442,76,825,944],[547,788,442,80,830,944],[39,851,436,70,322,431],[39,923,436,70,322,431]]){
 await paste(x,y,w,h)
 const t=y+(h===70?17:19)
 const input=await sharp(await cut(1306,217,6,27)).resize(end-start,h===70?36:39,{fit:"fill"}).png().toBuffer()
 pieces.push({input,left:start,top:t})
}
await paste(548,874,444,105)
await paste(1080,438,253,31,644,927)
await paste(1080,438,253,9,644,958)
await paste(913,918,5,35,914,918)
for(let x=918;x<967;x+=5)await paste(913,919,5,34,x,919)
await paste(1068,436,409,36)
await paste(320,415,157,60)

for(let i=0;i<6;i++){
 const x=[40,189,335,552,701,844][i],w=[142,139,140,143,136,142][i]
 for(const y of [111,257])await paste(x,y,w,137)
}
// Remove baked badges. The game draws live progress in their place.
for(const [x,y,w,h] of [[131,202,47,43],[276,202,48,43],[408,202,63,42],[111,349,66,40],[647,204,43,42],[942,204,40,40],[647,349,43,40],[940,350,42,39]]){
 await paste(1080,438,w,30,x,y)
 await paste(1080,440,w,h-30,x,y+30)
}
await paste(130,200,48,46,22,425)
// Preserve the parchment perimeter, replacing only the printed interior with blank paper.
const raw=await sharp(source).ensureAlpha().raw().toBuffer()
const sheet=Buffer.alloc(484*484*4)
for(let y=0;y<484;y++)for(let x=0;x<484;x++){
 const edge=Math.min(x,y,483-x,483-y)<17
 const from=edge?[(x+14),(y+10)]:[1084+(x%370),437+(y%32)]
 const off=(from[1]*1536+from[0])*4,d=(y*484+x)*4
 raw.copy(sheet,d,off,off+4)
 if(edge&&raw[off]<18&&raw[off+1]<18&&raw[off+2]<18)sheet[d+3]=0
}
const paper=await sharp(sheet,{raw:{width:484,height:484,channels:4}}).webp({quality:92}).toBuffer()
const data=await sharp({create:{width:1536,height:1024,channels:4,background:"#00000000"}}).composite(pieces).webp({quality:95}).toBuffer()
// Owner-approved station plates supply exact item illustrations for the
// recipes that have matching artwork. Crop the objects, not baked labels.
const stationPlate=process.argv[2]+"/Archive/04-Stations.png"
const benchPlate=process.argv[2]+"/Reference/View-21.jpg"
const crops=[
 [stationPlate,480,146,132,97],[stationPlate,644,151,126,86],
 [stationPlate,1307,197,123,133],[stationPlate,1492,204,121,119],
 [stationPlate,648,647,123,124],
 [benchPlate,1347,354,100,87],[benchPlate,1470,354,102,88],
 [benchPlate,1704,354,101,88],[benchPlate,1351,459,100,88],
 [benchPlate,1590,354,95,87]
]
const stationPieces=[]
for(const [index,[plate,left,top,width,height]] of crops.entries()){
 const {data:rgba,info}=await sharp(plate).extract({left,top,width,height}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 // Erase only contiguous background from the edge of the source crop.
 const visited=new Uint8Array(width*height),todo=[]
 const background=(j)=>{
   const [r,g,b]=rgba.subarray(j*4,j*4+3)
   return plate===stationPlate?g>r*1.07&&b>r*1.03&&r<125:r>145&&g>95&&r>g&&g>b
 }
 const add=(j)=>{if(!visited[j]&&background(j)){visited[j]=1;todo.push(j)}}
 for(let y=0;y<height;y++){add(y*width);add(y*width+width-1)}
 for(let x=0;x<width;x++){add(x);add((height-1)*width+x)}
 for(let n=0;n<todo.length;n++){
  const j=todo[n],x=j%width,y=Math.floor(j/width);rgba[j*4+3]=0
  if(x)add(j-1);if(x<width-1)add(j+1);if(y)add(j-width);if(y<height-1)add(j+width)
 }
 const image=await sharp(rgba,{raw:{width:info.width,height:info.height,channels:4}}).resize(96,96,{fit:"contain",background:"#0000"}).png().toBuffer()
 stationPieces.push({input:image,left:(index%5)*96,top:Math.floor(index/5)*96})
}
const stationArt=await sharp({create:{width:480,height:192,channels:4,background:"#0000"}}).composite(stationPieces).webp({quality:93}).toBuffer()
const craftName="craft-art.webp"
write("game/public/opening/"+craftName,stationArt)
const name="compact.webp",file=".work/opening.private.json"
const receipt=JSON.parse(read(file)).filter(e=>e.name!==name&&e.name!=="leaf.webp"&&e.name!==craftName&&!/^item-art-[0-4]\.webp$/.test(e.name))
assert.equal(receipt.length,78)
write("game/public/opening/"+name,data)
write("game/public/opening/leaf.webp",paper)
write(file,JSON.stringify([...receipt,{name:"leaf.webp",hash:hash(paper),bytes:paper.length},{name,hash:hash(data),bytes:data.length},{name:craftName,hash:hash(stationArt),bytes:stationArt.length}],null,2))
console.log("Verified 62 source checksums and produced private atlas",data.length)
