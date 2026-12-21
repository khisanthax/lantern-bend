import {chromium,webkit} from "playwright"
for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===webkit?{}:{channel:"chrome"})
 try{
  for(const port of [5200,5196]){
   for(let repeat=0;repeat<3;repeat++){
    const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:engine===webkit?2:1})
    await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
    await p.goto("http://127.0.0.1:"+port)
    await p.waitForFunction(()=>window.lb&&!lb.view.init)
    await p.evaluate(()=>{const g=lb.g,stove=g.s.items.find(i=>i.id==="stove");Object.assign(g.s.p,{x:stove.x+1.3,z:stove.z,f:stove.f,path:[],intent:""});lb.cmd({type:"use",id:stove.id})})
    await p.locator('aside[data-panel="stove"]:visible').waitFor()
    await p.waitForTimeout(500)
    const select=async key=>{
      const before=performance.now()
      await p.locator('[data-do="plan-'+key+'"]').tap()
      await p.locator('.plan[data-active="true"]').filter({hasText:new RegExp(key.replaceAll("_"," "),"i")}).waitFor()
      return performance.now()-before
    }
    const selection=await select("bread")
    const frames=await p.evaluate(()=>new Promise(resolve=>{
      const start=performance.now(),times=[];let last=start
      function next(t){if(t>last)times.push(t-last);last=t;if(t-start<3800)requestAnimationFrame(next);else resolve(times)}
      requestAnimationFrame(next)
    }))
    console.log(engine.name(),port,repeat,JSON.stringify({fps:frames.length*1000/frames.reduce((a,b)=>a+b),p95:frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)],selectionMs:selection}))
    await p.close()
   }
  }
 }finally{await browser.close()}
}
