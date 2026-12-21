import sharp from "sharp"
import {existsSync,readdirSync} from "node:fs"
import {join} from "node:path"
const dir=process.argv[2]
const panels=readdirSync(join(dir,"Screens")).sort()
for(const width of [1280,320,1024,844]){
 const tiles=[]
 const h=width===320?400:180
 for(let n=1;n<=20;n++){
   const shot=".work/screen-"+n+"-"+width+".png"
   if(!existsSync(shot))continue
   const file=n===1?"Originals/Landing.png":"Screens/"+panels[n-1]
   const pair=[]
   for(const [j,src] of [join(dir,file),shot].entries()){
     const input=await sharp(src).resize(320,h,{fit:"contain"}).png().toBuffer()
     pair.push({input,left:320*j,top:0})
   }
   const input=await sharp({create:{width:640,height:h,channels:3,background:"#211622"}}).composite(pair).png().toBuffer()
   await sharp(input).toFile(".work/comparison-"+n+"-"+width+".png")
   tiles.push({input:await sharp(shot).resize(264,Math.round(h*.825),{fit:"contain"}).png().toBuffer(),left:264*((n-1)%4),top:Math.floor((n-1)/4)*Math.round(h*.825)})
 }
 await sharp({create:{width:1056,height:5*Math.round(h*.825),channels:3,background:"#111"}}).composite(tiles).jpeg({quality:93}).toFile(".work/gallery-"+width+".jpg")
 console.log(width,tiles.length)
 if(tiles.length!==20)process.exitCode=1
}
