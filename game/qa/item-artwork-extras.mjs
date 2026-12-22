import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const baseline=process.argv.includes("before"),wk=process.argv.includes("webkit"),browser=await (wk?webkit.launch():chromium.launch({channel:"chrome"}))
const origin="http://127.0.0.1:"+(Number(process.argv[2])||5201)
const out=".work/item-artwork/"+(wk?"webkit":"chrome")+"-"+(baseline?"before":"after")
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"})
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto(origin);await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const squareAtSizes=async (selector,screen)=>{
  for(const [width,height] of [[1366,768],[1024,768],[390,844],[844,390]]){
   await p.setViewportSize({width,height})
   const bounds=await p.locator(selector).evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect(),parent=e.parentElement.getBoundingClientRect();return [b.width,b.height,b.left>=parent.left-1&&b.right<=parent.right+1&&b.top>=parent.top-1&&b.bottom<=parent.bottom+1]}))
   assert(bounds.length&&bounds.every(([w,h,inside])=>w>10&&Math.abs(w-h)<1&&inside),selector+" "+width+" "+JSON.stringify(bounds))
   const labels=await p.locator(selector).evaluateAll(els=>els.map(e=>{const s=e.parentElement.querySelector("small"),parent=e.parentElement.getBoundingClientRect();const r=s?.getBoundingClientRect();return !r||r.bottom<=parent.bottom+1}))
   assert(labels.every(Boolean),screen+" labels clipped at "+width)
   await p.screenshot({path:out+"-"+screen+"-tile-"+width+".png"})
  }
  await p.setViewportSize({width:390,height:844})
 }
 const tap=key=>p.locator('[data-do="'+key+'"]:visible').first().tap()
 await p.evaluate(()=>{const s=lb.g.s;const keys=["sling","bat","axe","wood","berry","meal","cup","rope","stone","pick"];keys.forEach(k=>s.p.bag[k]=5);s.work.quick=keys})
 await p.locator(".equipped-launch:visible").waitFor()
 await p.locator(".equipped-launch:visible").tap()
 const wheel=p.locator(".touch-wheel:visible")
 await wheel.waitFor()
 assert.equal(await wheel.locator(".wheel-options button").count(),10)
 if(!baseline)assert.deepEqual(await wheel.locator("[data-item-art]").evaluateAll(els=>els.map(e=>e.dataset.itemArt)),["sling","bat","axe","wood","berry","meal","cup","rope","stone","pick"])
 await p.screenshot({path:out+"-radial.png"})
 await wheel.locator(".wheel-center").tap()
 await p.locator(".touch-launch[data-wheel=main]:visible").tap()
 await p.locator('[data-radial-action="journal"]:visible').tap()
 await tap("jtab-Upcoming")
 const wanted={cupboard:"cupboard",stove:"stove",workshop:"workbench",bat:"bat",aim:"sling",rest:"bed",sleep:"bed",gather:"wood",fiber:"fiber",stone:"stone",axe:"axe",berries:"berry",water:"raw_water",boil:"clean_water",cook:"meal",trap:"slow_mat",weapon:"bat",scrap:"scrap",trade:"nails",upgrade:"tool_rack",sewing:"sewing_table",timber:"axe",mine:"pick",cover:"sling"}
 const seen=new Set()
 for(let page=0;page<15;page++){
  const tiles=await p.locator('aside [data-do^="jdetail-"].panel-tile').evaluateAll(els=>els.map(e=>[e.dataset.do.slice(8),e.querySelector("[data-item-art]")?.dataset.itemArt]))
  for(const [key,art] of tiles){if(key in wanted){if(!baseline)assert.equal(art,wanted[key],key);seen.add(key)}}
  if(tiles.find(([key])=>key==="bat")){
   if(!baseline)await squareAtSizes("aside .panel-tile > [data-item-art]","journal")
   await p.screenshot({path:out+"-journal-items.png"})
  }
  const next=p.locator('aside [data-do="nextpage"]')
  if(!await next.isEnabled())break
  await next.tap()
 }
 assert(seen.size>=20)
 await tap("close")
 await p.locator(".touch-launch[data-wheel=main]:visible").tap()
 await p.locator('[data-radial-action="bag"]:visible').tap()
 await tap("equipmentGrid")
 if(!baseline)await squareAtSizes("aside .panel-tile > [data-item-art]","equipment")
 await p.screenshot({path:out+"-equipment-tiles.png"})
 await tap("close")
 await p.evaluate(async()=>{const {prop}=await import("/src/content.ts"),s=lb.g.s;s.storage.wood=3;const box=prop("art_extra_chest","chest",s.p.f,s.p.x+1.2,s.p.z,1,.8);s.items.push(box);lb.cmd({type:"use",id:box.id})})
 await p.locator('aside[data-panel="storage"]:visible').waitFor()
 await p.screenshot({path:out+"-storage.png"})
 await tap("take-wood")
 if(!baseline)await p.locator('#toast:not([hidden]) [data-item-art="wood"]').waitFor()
 await p.screenshot({path:out+"-notification.png"})
 await tap("close")
 assert.deepEqual(errors,[])
 console.log(wk?"webkit":"chrome",baseline?"baseline":"candidate","radial ten items, journal",seen.size,"item-related objectives, storage transfer notification verified")
}finally{await browser.close()}
