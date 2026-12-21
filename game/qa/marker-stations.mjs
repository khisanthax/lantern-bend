import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const wk=process.argv.includes("webkit"),b=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
try{
 const p=await b.newPage({viewport:{width:1366,height:768},hasTouch:true})
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto("http://127.0.0.1:5196")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 await p.locator(".table-radio").tap()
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
   await marker.tap()
   const expected=kinds.indexOf(kind)<6?kind:"storage"
   await p.locator('aside[data-panel="'+expected+'"]:visible').waitFor({timeout:15000})
   assert.equal(await p.locator(".interaction-marker:visible").count(),0)
   if(kind==="cupboard"||kind==="chest")await p.locator('aside [data-do="store-wood"]').tap()
   await p.locator('aside [data-do="close"]').tap()
   console.log(kind,"marker interaction opened",expected)
 }
 assert.deepEqual(await p.evaluate(()=>[lb.g.s.p.bag.wood,lb.g.s.storage.wood]),[1,2])
 await p.locator('[data-do="craftMenu"]:visible').first().tap()
 await p.locator('aside [data-do="plan-bat"]').tap()
 assert.match(await p.locator("aside .ingredients").last().innerText(),/wood\s+3\/3/i)
 const prior=await p.evaluate(()=>lb.g.s.p.bag.bat)
 await p.locator('aside [data-do="make-bat"]').tap()
 await p.waitForFunction(prior=>lb.g.s.p.bag.bat===prior+1,prior,{timeout:12000})
 assert.deepEqual(await p.evaluate(()=>[lb.g.s.p.bag.wood,lb.g.s.storage.wood]),[0,0])
 console.log("Two actual container deposits and hand recipe consumed combined supplies exactly once")
 await p.locator('aside [data-do="close"]').first().click().catch(()=>{})
 const classification=await p.evaluate(async()=>{
   const {interactionSymbol}=await import("/src/interactions.ts")
   const {prop}=await import("/src/content.ts")
   const {furnishings}=await import("/src/furniture.ts")
   return Object.fromEntries([...["bed","wardrobe","seat","armchair","well","sink","water_filter","reading_lamp","remote_switch","stairs","door","window","iron_door","steel_gate","bookcase","rug","table","painting"],...furnishings.map(i=>i.kind)].map(kind=>[kind,interactionSymbol(prop("fixture",kind,0,0,0))||null]))
 })
 for(const k of ["bed","wardrobe","seat","armchair","well","sink","water_filter","reading_lamp","remote_switch","stairs","door","window","iron_door","steel_gate"])assert.ok(classification[k],k)
 for(const k of ["bookcase","rug","table","painting"])assert.equal(classification[k],null,k)
 console.log("Functional and decorative classification passed",Object.keys(classification).length)
 await p.screenshot({path:".work/refinements/"+(wk?"webkit":"chrome")+"-stations.png"})
}finally{await b.close()}
