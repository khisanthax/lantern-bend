import sharp from 'sharp'
import {join} from 'node:path'
const folder='.work/compact'
for(const width of [1888,1366,1024,768,844,412,390,320]){
 const stack=[]
 for(const [i,n] of ['Journal','Equipment','Display','Audio','Controls','Help'].entries()){
  const ref=await sharp(join(process.argv[2],'Approved',n+'.jpg')).extract({left:1318,top:105,width:560,height:560}).resize(280,280).png().toBuffer()
  const runtime=await sharp(join(folder,width+n+'.png')).resize(280,280,{fit:'contain'}).png().toBuffer()
  for(const [j,input] of [ref,runtime].entries())stack.push({input,left:(i%2*2+j)*283,top:Math.floor(i/2)*283})
 }
 await sharp({create:{width:1132,height:849,channels:3,background:'#29180b'}}).composite(stack).jpeg({quality:94}).toFile(join(folder,width+'-compare.jpg'))
}