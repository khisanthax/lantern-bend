import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
import {mkdirSync} from "node:fs"
const wk=process.argv.includes("webkit"),browser=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
const phone="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
const android="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36"
const tablet="Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
const desktop="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36"
const origin="http://127.0.0.1:5196/"
mkdirSync(".work/refinements",{recursive:true})
try{
 for(const [name,agent,touch,width,height,expected] of [
  ["iPhone",phone,true,390,844,true],["Android",android,true,844,390,true],
  ["iPad",tablet,true,768,1024,false],["touchPC",desktop,true,850,460,false],["desktop",desktop,false,1366,768,false]
 ]){
  const p=await browser.newPage({userAgent:agent,hasTouch:touch,viewport:{width,height},deviceScaleFactor:wk?2:1})
  await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
  await p.goto(origin)
  await p.waitForFunction(()=>window.lb&&!lb.view.init)
  await p.waitForFunction(expected=>document.body.classList.contains("mobile-radial")===expected,expected)
  await p.setViewportSize({width:height,height:width})
  await p.waitForTimeout(350)
  assert.equal(await p.locator("body").evaluate(e=>e.classList.contains("mobile-radial")),expected)
  console.log(name,"default and orientation",expected?"Radial":"Standard")
  await p.close()
 }
 const p=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto(origin)
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const marker=p.locator(".interaction-marker:visible")
 await marker.first().waitFor()
 assert.equal(await p.locator(".interaction-marker[data-object='rug']").count(),0)
 console.log("Initial markers",await marker.evaluateAll(bs=>bs.map(b=>b.getAttribute("aria-label"))))
 await p.screenshot({path:".work/refinements/"+(wk?"webkit":"chrome")+"-markers.png"})
 // Select a real visible interactive object, allow the normal navigation
 // and arrival rules to open the corresponding panel.
 const ids=await marker.evaluateAll(bs=>bs.map(b=>b.dataset.object))
 const station=ids.find(id=>/workbench|stove|cupboard|cabinet/.test(id))
 if(station){
  await p.locator('.interaction-marker[data-object="'+station+'"]').click()
  await p.locator("aside:not([hidden])").waitFor({timeout:20000})
  assert.equal(await marker.count(),0)
  console.log("Marker opened",await p.locator("aside h1").innerText())
  await p.locator('aside [data-do="close"]').first().click()
 }else throw Error("No accessible cooking or storage marker from spawn")
 await p.locator(".table-radio").click()
 await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
 await p.locator('[data-do="journal"]:visible').first().click()
 const tap=id=>p.locator('aside [data-do="'+id+'"]:visible').first().click()
 // camera normally remains active until both independent lessons succeed.
 await tap("jdetail-camera")
 const checks=p.locator(".quest-steps")
 assert.match(await checks.innerText(),/○ Rotate/)
 assert.match(await checks.innerText(),/○ Zoom/)
 await tap("skipcamera")
 await p.waitForFunction(()=>lb.g.s.p.xp.quest_rotate&&lb.g.s.p.xp.quest_zoom)
 assert.deepEqual(errors,[])
 console.log("Radio collection and camera checks through UI passed")
 await p.close()
}finally{await browser.close()}
