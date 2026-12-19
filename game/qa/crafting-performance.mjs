import {chromium,webkit} from 'playwright'
const tablet=process.argv.includes("webkit"),old=process.argv.includes('before')
const b=await (tablet?webkit.launch():chromium.launch({channel:"chrome"}))
try{
 const p=await b.newPage({viewport:tablet?{width:1024,height:768}:{width:1366,height:768},deviceScaleFactor:tablet?2:1,hasTouch:true})
 p.on("pageerror",e=>console.log("ERROR",e.message))
 await p.goto("http://127.0.0.1:"+(old?"5176":"5177"))
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 console.log(await p.evaluate(()=>[lb.view.driver,performance.now()]))
 for(const name of ["bedroom","School","Library","Forest","street","wave","School","bedroom"]){
 await p.evaluate(async name=>{
 const {stops}=await import("/src/district.ts")
 const {fresh}=await import("/src/sim.ts")
 const {g,view}=lb
 if(name==="wave"){Object.assign(g.s,fresh("practice"));g.s.day=18;g.s.time=36000;g.startWave();Object.assign(g.s.p,{x:-4,z:2,f:0})}
 else if(name==="bedroom"){Object.assign(g.s,fresh("normal"))}
 else {
 if(g.s.wave)Object.assign(g.s,fresh("normal"))
 const stop=stops.find(d=>d.name===name)||{x:0,z:-20}
 Object.assign(g.s.p,{x:stop.x,z:stop.z,f:0})
 }
 view.init=true;g.s.p.path=[];g.s.p.intent=""
 },name)
 await p.waitForTimeout(2200)
 console.log(name,await p.evaluate(async()=>{
 const {g,view:v}=lb
 if(Math.hypot(g.s.p.x-v.at.x,g.s.p.z-v.at.z)>10) throw Error("Camera did not follow")
 const times=[];let t=await new Promise(requestAnimationFrame)
 const start=g.s.tick
 for(let i=0;i<100;i++){
 const next=await new Promise(requestAnimationFrame);times.push(next-t);t=next
 }
 times.sort((a,b)=>a-b)
 const r=v.renderer
 return [Math.round(1e5/times.reduce((a,b)=>a+b)),Math.round(times[49]),Math.round(times[94]),Math.round(times[98]),r.domElement.width,r.domElement.height,r.info.render.calls,r.info.render.triangles,r.info.memory.geometries,performance.memory?.usedJSHeapSize,g.s.units.length,g.s.tick-start]
 }))
 }
}finally{await b.close()}