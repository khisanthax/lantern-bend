import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
for(const engine of [chromium,webkit]){
 const b=await engine.launch(engine===webkit?{}:{channel:"chrome"})
 try{
  for(const port of [5198,5196]){
   const p=await b.newPage({viewport:{width:1024,height:768},deviceScaleFactor:engine===webkit?2:1,hasTouch:true})
   await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
   await p.goto("http://127.0.0.1:"+port)
   await p.waitForFunction(()=>window.lb&&!lb.view.init)
   await p.waitForTimeout(2500)
   for(const phase of ["idle","large bag"]){
     if(phase==="large bag"){
       await p.evaluate(async()=>{const {catalog}=await import("/src/workshop.ts");for(const r of catalog)lb.g.s.p.bag[r.output]=1000000})
       await p.locator('[data-do="bag"]:visible').first().tap()
       await p.locator("aside[data-panel=bag]").waitFor()
       const count=await p.locator("aside .tile").count()
       assert(port===5198?count>=150:count===24)
       if(port===5196){await p.locator('[data-do=bagnext]').tap();assert.match(await p.locator(".bag-pages").innerText(),/2 \/ /);await p.locator('[data-do=bagprev]').tap()}
       await p.screenshot({path:".work/refinements/"+port+"-"+engine.name()+"-large-bag.png"})
     }
     const result=await p.evaluate(()=>new Promise(resolve=>{
       const start=performance.now(),frames=[]
       let last=start
       function sample(now){frames.push(now-last);last=now;if(now-start<5000)requestAnimationFrame(sample);else resolve({fps:frames.length/(now-start)*1000,p95:frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)],heap:performance.memory?.usedJSHeapSize/1e6})}
       requestAnimationFrame(sample)
     }))
     console.log(engine.name(),port,phase,JSON.stringify(result))
   }
   await p.close()
  }
 }finally{await b.close()}
}
