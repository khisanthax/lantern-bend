import assert from "node:assert/strict"
import {chromium,webkit} from "playwright"
const mode=process.argv[2]||"chrome",engine=mode==="webkit"?webkit:chromium,full=process.argv.includes("full")
const browser=await engine.launch(mode==="webkit"?{}:{channel:mode})
try{
 const page=await browser.newPage({viewport:{width:1280,height:768},hasTouch:true,deviceScaleFactor:mode==="webkit"?2:1})
 const tap=key=>page.locator('[data-do="'+key+'"]:visible').first().tap({timeout:20000})
 page.on("dialog",d=>d.accept());page.setDefaultTimeout(20000)
 await page.goto("http://127.0.0.1:52781/");await page.waitForFunction(()=>window.lb&&!lb.view.init)
 const masks=full?Array.from({length:16},(_,i)=>i):[0,8,15]
 let count=0
 for(const mask of masks)for(const opening of ["front","back","window",...(mask&8?["mh_basement_door"]:[])]){
  const item=opening==="mh_basement_door"?"mh_cellar_tools":"cabinet"
  await page.evaluate(async({mask,opening})=>{
   const {fresh,get}=await import("/src/sim.ts"),{moduleIds}=await import("/src/house.ts"),{previewHouse}=await import("/src/housing.ts")
   const {valid,obstacles}=await import("/src/nav.ts")
   let state=fresh("normal")
   for(const [i,id] of moduleIds.entries())if(mask&(1<<i)){const r=previewHouse(state,id);if(!r.ok)throw Error(r.reason);state=r.state}
   const o=get(state,opening),floor=o.f,nearby=[]
   for(let x=o.x-3;x<=o.x+3;x+=.5)for(let z=o.z-3;z<=o.z+3;z+=.5)if(valid(floor,{x,z},obstacles(state,floor))&&(o.kind==="window"?x>o.x:(z-o.z)*Math.sign(o.z)<0))nearby.push({x,z})
   nearby.sort((a,b)=>Math.abs(Math.hypot(a.x-o.x,a.z-o.z)-2.5)-Math.abs(Math.hypot(b.x-o.x,b.z-o.z)-2.5))
   Object.assign(state.p,nearby[0],{f:floor})
   Object.assign(lb.g.s,state);lb.view.init=true
  },{mask,opening})
  await page.waitForFunction(()=>!lb.view.init)
  await tap("room");await tap("move");await tap("move-"+item);await tap("carryOut");await tap("barricade")
  await page.evaluate(()=>{for(let n=0;n<600&&(lb.g.s.p.path.length||lb.g.s.p.intent);n++)lb.g.tick()})
  await tap("confirm")
  await page.waitForFunction(()=>!lb.g.s.carry)
  assert.equal(await page.evaluate(async opening=>{const {behind}=await import("/src/defense.ts");const o=lb.g.s.items.find(i=>i.id===opening);return behind(lb.g.s,o)?.id},opening),item,mask+" "+opening)
  if(mask===15)await page.screenshot({path:"evidence/moon-barricade-"+opening+"-"+mode+".png"})
  count++
 }
 console.log(mode,count,"actual Room/Carry/Barricade/Place opening configurations")
 // Actual staircase actions using the new distinct destination buttons and a carried object.
 for(const [id,f] of [["main",1],["lookout",1],["basement",0]]){
  await page.evaluate(async({id,f})=>{
   const {fresh,get}=await import("/src/sim.ts"),{flights,endpoint}=await import("/src/house.ts"),{previewHouse}=await import("/src/housing.ts")
   let s=fresh("normal")
   for(const choice of ["lookout","basement"]){const r=previewHouse(s,choice);if(r.ok)s=r.state}
   const a=flights(s).find(a=>a.id===id)
   Object.assign(s.p,endpoint(a,f),{f})
   if(f===0)Object.assign(get(s,"shelf"),{f:0,x:-1.8,z:10.9})
   Object.assign(lb.g.s,s);lb.view.init=true
  },{id,f})
  await page.waitForFunction(()=>!lb.view.init)
  await tap("room");await tap("move");await tap("move-shelf");await tap("carryOut");await tap("stairs-"+id)
  await page.waitForFunction(()=>!!lb.g.s.p.stair)
  await page.screenshot({path:"evidence/moon-stair-"+id+"-"+mode+".png"})
  await page.waitForFunction(({id,f})=>!lb.g.s.p.stair&&lb.g.s.p.f!==f,{id,f})
  assert.equal(await page.evaluate(()=>lb.g.s.carry),"shelf")
  await tap("cancel")
  console.log(mode,"actual stair carry",id)
 }
}finally{await browser.close()}
