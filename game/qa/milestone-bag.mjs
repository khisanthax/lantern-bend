import {chromium,webkit} from "playwright"
import {mkdirSync,writeFileSync} from "node:fs"
import {performance} from "node:perf_hooks"
mkdirSync(".work/milestone",{recursive:true})
const wk=process.argv.includes("webkit"), engine=wk?"webkit":"chrome"
const b=await (wk?webkit.launch():chromium.launch({channel:"chrome"}))
const results=[]
const samples=p=>p.evaluate(async()=>{const times=[];let last=performance.now();return new Promise(resolve=>{function frame(now){times.push(now-last);last=now;if(times.length>1&&times.reduce((a,b)=>a+b,0)>=3000){times.shift();times.sort((a,b)=>a-b);const n=times.length,p=q=>times[Math.min(n-1,Math.floor(n*q))];resolve({fps:1000*n/times.reduce((a,b)=>a+b,0),p50:p(.5),p95:p(.95),p99:p(.99),slow:times.filter(x=>x>50).length})}else requestAnimationFrame(frame)}requestAnimationFrame(frame)})})
try{
 for(let trial=0;trial<3;trial++)for(const [tag,port] of [["bag",Number(process.argv[2])||5196]]){
  const p=await b.newPage({viewport:wk?{width:1024,height:768}:{width:1366,height:768},deviceScaleFactor:wk?2:1,hasTouch:wk})
  await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
  const start=performance.now()
  await p.goto("http://127.0.0.1:"+port);await p.waitForFunction(()=>window.lb&&!lb.view.init)
  const startup=Math.round(performance.now()-start)
  await p.waitForTimeout(300)
  const game=await samples(p)
  await p.evaluate(()=>Object.assign(lb.g.s.p.bag,{wood:100,berry:10,stone:25,resin:8,raw_water:5,iron:3,coal:5,fiber:80,scrap:50,meal:5,clean_water:4,nuts:5,apple:3,axe:1,pick:1,sling:1,bat:1,rope:5}))
  const t=performance.now()
  await p.locator('[data-do="bag"]:visible').first().click();await p.locator("aside:visible").waitFor()
  await p.evaluate(async()=>{const urls=[...new Set([...document.querySelectorAll("aside [data-item-art]")].map(e=>e.style.backgroundImage.slice(5,-2)))];await Promise.all(urls.map(url=>{const im=new Image;im.src=url;return im.decode()}))})
  const bagMs=Math.round(performance.now()-t)
  const menu=await samples(p)
  if(!trial)await p.screenshot({path:".work/milestone/bag-"+engine+".png"})
  const net=await p.evaluate(()=>{const a=performance.getEntriesByType("resource").filter(r=>r.name.includes("/opening/item-art-"));const byURL=new Map(a.map(r=>[r.name,r]));return {atlases:byURL.size,bytes:[...byURL.values()].reduce((sum,r)=>sum+r.decodedBodySize,0)}})
  const heap=wk?null:await p.context().newCDPSession(p).then(async c=>{const result=await c.send("Runtime.getHeapUsage");await c.detach();return Math.round(result.usedSize/1024/1024*10)/10})
  const result={engine,trial,tag,startup,bagMs,game,menu,net,heap}
  results.push(result);console.log(JSON.stringify(result))
  await p.close()
 }
 writeFileSync(".work/milestone/bag-"+engine+".json",JSON.stringify(results,null,2))
}finally{await b.close()}