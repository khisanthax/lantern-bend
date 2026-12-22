import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
import {mkdirSync} from "node:fs"
mkdirSync(".work/marker-correct",{recursive:true})
const wk=process.argv.includes("webkit"),b=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
try{
 const p=await b.newPage({viewport:wk?{width:1024,height:768}:{width:1366,height:768},hasTouch:wk,deviceScaleFactor:wk?2:1})
 const tap=locator=>wk?locator.tap():locator.click()
 const close=()=>tap(p.locator('aside [data-do="close"]').first())
 const clickObject=async id=>{
  await p.waitForFunction(()=>!lb.view.init)
  const point=await p.waitForFunction(id=>{
   const i=lb.g.s.items.find(i=>i.id===id),v=lb.view
   for(const h of [.3,.65,1,1.4,1.8,.1]){
    const center=v.screen(i,h)
    for(const dy of [0,-8,8,-16,16])for(const dx of [0,-8,8,-16,16]){
     const x=Math.round(center.x+dx),y=Math.round(center.y+dy)
     if(document.elementFromPoint(x,y)?.tagName==="CANVAS"&&v.pick(x,y).id===id)return {x,y}
    }
   }
   return false
  },id,{timeout:10000})
  const {x,y}=await point.jsonValue();await point.dispose()
  if(wk)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
 }
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto("http://127.0.0.1:5196")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 await tap(p.locator(".table-radio"))
 await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
 await p.evaluate(()=>{lb.g.s.p.bag.wood=3;lb.g.s.storage={}})
 const kinds=["workbench","stove","sewing_table","forge","engineering_table","apothecary_table","cupboard","chest","cabinet","crate","large_crate","storage_wall","repair_post"]
 for(const kind of kinds){
   await p.evaluate(async kind=>{
      const {prop}=await import("/src/content.ts")
      const g=lb.g,s=g.s
      s.items=s.items.filter(i=>!i.id.startsWith("qa_marker_"))
      const i=prop("qa_marker_"+kind,kind,0,-5,-2,1,.6,0,100)
      s.items.push(i)
      Object.assign(s.p,{x:-7.65,z:-2,f:0,path:[],intent:"",seat:""})
      lb.view.init=true
   },kind)
   const marker=p.locator('.interaction-marker[data-object="qa_marker_'+kind+'"]:visible')
   await marker.waitFor({timeout:8000})
   assert(await marker.getAttribute("title"))
   await tap(marker)
   const expected=kinds.indexOf(kind)<6?kind:"storage"
   await p.locator('aside[data-panel="'+expected+'"]:visible').waitFor({timeout:15000})
   assert.equal(await p.locator(".interaction-marker:visible").count(),0)
   if(kind==="cupboard"||kind==="chest")await tap(p.locator('aside [data-do="store-wood"]'))
   await close()
   await p.evaluate(()=>{Object.assign(lb.g.s.p,{x:-7.65,z:-2,f:0,path:[],intent:"",seat:""});lb.view.init=true})
   await clickObject("qa_marker_"+kind)
   try{await p.locator('aside[data-panel="'+expected+'"]:visible').waitFor({timeout:15000})}catch(e){console.log('Direct object failure',kind,await p.evaluate(()=>({p:lb.g.s.p,toast:document.querySelector('#toast')?.textContent,panel:document.querySelector('aside')?.dataset.panel})));throw e}
   await close()
   console.log(kind,"marker and direct object interaction opened",expected)
 }
 assert.deepEqual(await p.evaluate(()=>[lb.g.s.p.bag.wood,lb.g.s.storage.wood]),[1,2])
 await tap(p.locator('[data-do="craftMenu"]:visible').first())
 await tap(p.locator('aside [data-do="plan-bat"]'))
 assert.match(await p.locator("aside .ingredients").last().innerText(),/wood\s+3\/3/i)
 const prior=await p.evaluate(()=>lb.g.s.p.bag.bat)
 await tap(p.locator('aside [data-do="make-bat"]'))
 await p.waitForFunction(prior=>lb.g.s.p.bag.bat===prior+1,prior,{timeout:12000})
 assert.deepEqual(await p.evaluate(()=>[lb.g.s.p.bag.wood,lb.g.s.storage.wood]),[0,0])
 console.log("Two actual container deposits and hand recipe consumed combined supplies exactly once")
 await p.locator('aside [data-do="close"]').first().click().catch(()=>{})
 const classification=await p.evaluate(async()=>{
   const {interactionSymbol}=await import("/src/interactions.ts")
   const {prop,initial}=await import("/src/content.ts")
   const {moonlightItems}=await import("/src/house.ts")
   const {catalog}=await import("/src/workshop.ts")
   const {furnishings}=await import("/src/furniture.ts")
   const all=new Set([...initial().map(i=>i.kind),...moonlightItems().map(i=>i.kind),...catalog.map(r=>r.output),...furnishings.map(i=>i.kind),
    "bed","wardrobe","seat","armchair","sofa","well","sink","water_filter","reading_lamp","remote_switch","stairs","door","window","iron_door","steel_gate","bookcase","rug","table","desk","painting","tree","radio","constructor"])
   return Object.fromEntries([...all].map(kind=>[kind,interactionSymbol(prop("cupboard-lookalike",kind,0,0,0))||null]))
 })
 assert.deepEqual(Object.keys(classification).filter(k=>classification[k]).sort(),[...kinds].sort())
 console.log("Exclusive functional classification passed",Object.keys(classification).length,"kinds including named lookalikes and all recipe/furniture entries")
 await p.screenshot({path:".work/marker-correct/"+(wk?"webkit":"chrome")+"-stations.png"})
}finally{await b.close()}
