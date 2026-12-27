// Run against a protected loopback Worker, with four disposable identities.
// The normal login runner provisions a world, issues invitations and observes server acks.
import fs from "node:fs"
import {pathToFileURL} from "node:url"
import {resolve} from "node:path"
fs.mkdirSync(".work/inventory",{recursive:true})
const measure=async({clients,actions,button,until,assert,mode})=>{
 const [owner,peer]=clients
 const ui=async key=>button(owner,key).click()
 await ui("bag")
 const tile=owner.locator('[data-do="item-wood"]')
 await tile.waitFor()
 await tile.click()
 await owner.waitForTimeout(900)
 await owner.evaluate(()=>{
   const tiles=document.querySelector("aside .tiles"),first=tiles.querySelector('[data-do="item-wood"]')
   const record={list:tiles,item:first,removed:0,images:0,stalls:0}
   window.bagEvidence=record
   new MutationObserver(m=>{
     for(const entry of m)for(const old of entry.removedNodes){
       record.removed++
       if(old.nodeType===1)record.images+=old.querySelectorAll("[data-item-art]").length+Number(old.hasAttribute("data-item-art"))
     }
   }).observe(document.querySelector("aside"),{childList:true,subtree:true})
 })
 const before=actions.get(owner).frames
 const time=performance.now()
 // Actor issues real commands with the bag open. Peers send independent input.
 await Promise.all(clients.slice(1).map(async(p,i)=>{
   const key=i%2?"a":"d"
   for(let j=0;j<6;j++){
     await p.keyboard.down(key);await p.waitForTimeout(250);await p.keyboard.up(key)
     await p.waitForTimeout(100)
   }
 }))
 await until(()=>actions.get(owner).frames>before+5,"new snapshots during movement")
 const idle=await owner.evaluate(()=>({removed:window.bagEvidence.removed,images:window.bagEvidence.images}))
 await ui("item-bat")
 await ui("item-wood")
 await until(()=>actions.get(owner).frames>before+7,"active snapshot delivery while inspecting")
 await owner.waitForTimeout(550)
 const result=await owner.evaluate(()=>{
   const r=window.bagEvidence
   return {kept:r.list.isConnected&&r.item.isConnected,removed:r.removed,images:r.images}
 })
 console.log(mode,"inventory during 4-client movement",JSON.stringify({...result,idle,elapsedMs:Math.round(performance.now()-time),frames:actions.get(owner).frames-before}))
 if(process.env.LB_BAG_CONTROL==="1"){
   // The predecessor must actually reproduce grid churn for this comparison.
   assert(!result.kept);assert(result.images>2)
 }else{
   assert(result.kept);assert.equal(idle.images,0);assert.equal(result.images,2)
 }
 await ui("equipmentGrid")
 await owner.locator("aside.compact").waitFor()
 await owner.locator(".tiles-six button").first().click()
 await ui("backpackGrid")
 await tile.waitFor()
 await ui("close")
 await ui("bag")
 await tile.waitFor()
 await ui("close")
 await ui("map");await ui("nearby");await ui("cupboard")
 await owner.locator('aside[data-panel="storage"]:visible').waitFor()
 await ui("store-wood")
 await until(()=>actions.get(owner).state.storage.wood>0,"wood moved to shared storage")
 await ui("take-wood")
 await until(()=>actions.get(owner).state.p.bag.wood===15,"wood returned to the bag")
 assert.equal(actions.get(owner).state.p.bag.wood,15)
 assert.equal(actions.get(peer).state.p.bag.wood||0,0)
 await owner.screenshot({path:".work/inventory/bag-"+mode+".png"})
}
let code=fs.readFileSync("game/qa/login.mjs","utf8").replaceAll("\r\n","\n")
const cut=code.indexOf('    if(markerTest){',code.indexOf('const invites=[]'))
if(cut<0)throw Error("Signed fixture setup changed")
code=code.slice(0,cut)+"    await ("+measure.toString()+")({clients,actions,button,until,assert,mode})\n  }\n  }\n"+code.slice(code.lastIndexOf("} finally {"))
code=code.replace('fixture.p.bag.wood=15','Object.assign(fixture.p.bag,{wood:15,stone:12,fiber:15,berry:10,resin:2})')
 .replaceAll('path:"evidence/','path:".work/inventory/')
 .replaceAll('from "./','from "'+pathToFileURL(resolve('game/qa')).href+'/')
 .replaceAll('from "../../','from "'+pathToFileURL(process.cwd()).href+'/')
fs.writeFileSync(".work/inventory/login.mjs",code)
process.argv.push("multiplayer","furniture")
await import("../../.work/inventory/login.mjs")
