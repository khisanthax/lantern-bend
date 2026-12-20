import assert from "node:assert/strict"
import {chromium,webkit} from "playwright"
const mode=process.argv[2]||"chrome",engine=mode==="webkit"?webkit:chromium
const browser=await engine.launch(mode==="webkit"?{}:{channel:mode})
const origin=process.env.LB_QA_ORIGIN||"http://127.0.0.1:52783"
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d{4,5}$/)
try{
 const page=await browser.newPage({viewport:{width:mode==="webkit"?1024:1280,height:768},hasTouch:true,deviceScaleFactor:mode==="webkit"?2:1})
 await page.goto(origin);await page.waitForFunction(()=>window.lb&&!lb.view.init)
 const cases=[["bedroom",1,-4,-1.25],["ground",0,0,1],["cellar",-1,0,3],["forest",0,0,75],["night",0,0,2]]
 for(const [scenario,f,x,z] of cases){
  await page.evaluate(async({scenario,f,x,z})=>{const {fresh}=await import('/src/sim.ts'),{previewHouse}=await import('/src/housing.ts'),{day}=await import('/src/content.ts');let s=fresh('normal');for(const id of ['studio','wing','lookout','basement']){const r=previewHouse(s,id);if(!r.ok)throw Error(r.reason);s=r.state};Object.assign(s.p,{f,x,z});if(scenario==='night'){s.day=18;s.time=day-1}Object.assign(lb.g.s,s);lb.view.init=true;lb.view.focus=null},{scenario,f,x,z})
  const angles=process.argv.includes('candidate')?[.95,.62,.25,.10]:[.95,.62]
  for(const pitch of angles){
   await page.evaluate(pitch=>{lb.view.pitch=pitch;lb.view.init=true},pitch);await page.waitForTimeout(500)
   for(let run=0;run<3;run++){
    const sample=await page.evaluate(async()=>{const v=lb.view,frames=[];let then=performance.now(),end=then+2500;while(then<end){const t=await new Promise(requestAnimationFrame);frames.push(t-then);then=t}frames.sort((a,b)=>a-b);const p=q=>frames[Math.min(frames.length-1,Math.floor(frames.length*q))];const info=v.renderer.info;return {fps:1000*frames.length/frames.reduce((a,b)=>a+b,0),p50:p(.5),p95:p(.95),p99:p(.99),calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,heapMB:performance.memory?.usedJSHeapSize/1e6||null,resolution:[v.renderer.domElement.width,v.renderer.domElement.height],dpr:devicePixelRatio,renderer:v.driver,units:lb.g.s.units.length}})
    console.log(JSON.stringify({mode,scenario,pitch,run,...sample}))
   }
  }
 }
}finally{await browser.close()}
