import {chromium,webkit} from 'playwright'
for(const [engine,viewport] of [[chromium,{width:1366,height:768}],[webkit,{width:1024,height:768}]]){
 const b=await engine.launch(engine===webkit?{}:{channel:"chrome"})
 try{
  for(const port of [5197,5196]){
   const p=await b.newPage({viewport,hasTouch:true,deviceScaleFactor:engine===webkit?2:1})
   await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
   await p.goto('http://127.0.0.1:'+port)
   await p.waitForFunction(()=>window.lb&&!lb.view.init)
   const tap=id=>p.locator('[data-do="'+id+'"]:visible').first().tap()
   await p.locator('.table-radio').tap()
   await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
   await p.waitForTimeout(2000)
   for(const id of ["menu","drawer5","drawer6","close","journal","close","bag"]){
    await tap(id)
    if(id==="bag"&&port===5196)await tap("equipmentGrid")
    if(id==="close"||id==="drawer5")continue
    await p.waitForTimeout(500)
    await p.screenshot({path:".work/compact/"+port+"-"+viewport.width+"-"+id+".png"})
    const frames=await p.evaluate(()=>new Promise(resolve=>{
     let last=performance.now(),start=last,frames=[]
     function sample(t){if(t>last)frames.push(t-last);last=t;if(t-start<3800)requestAnimationFrame(sample);else resolve(frames)}
     requestAnimationFrame(sample)
    }))
    console.log(viewport.width,port,id,Math.round(10000*frames.length/frames.reduce((a,b)=>a+b))/10,"fps",frames.sort((a,b)=>a-b)[Math.floor(.95*frames.length)].toFixed(1),"p95 ms")
   }
   await p.close()
  }
 }finally{await b.close()}
}