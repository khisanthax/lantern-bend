// Render the real menu and activate the player's button. Supply isolated materials,
// then advance the simulation clock for long orders. No hosted fixture or shared profile.
import {readFileSync} from 'node:fs'
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
const recipes=JSON.parse(readFileSync(new URL("../src/workshop.private.json",import.meta.url))).Recipes
const browser=await (process.argv.includes("webkit")?webkit.launch():chromium.launch({channel:"chrome"}))
try{
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true})
 const errors=[]
 p.on("pageerror",e=>errors.push(e.message))
 p.setDefaultTimeout(7000)
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto("http://127.0.0.1:"+(Number(process.argv[2])||5177))
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const tap=k=>p.locator('[data-do="'+k+'"]:visible').first().tap()
 for(const r of recipes){
 console.log(r.id)
 await p.evaluate(async r=>{
 const {prop}=await import("/src/content.ts")
 const s=lb.g.s
 s.items=s.items.filter(i=>i.id!=="sample")
 for(const k in s.p.bag)s.p.bag[k]=0
 s.storage={}
 for(const [key,n] of Object.entries(r.inputs)){
  s.p.bag[key]=Math.floor(n/2)
  s.storage[key]=n-s.p.bag[key]
 }
 s.p.xp[r.skill]=425
 if(r.level){
 const station=prop("sample",r.station,s.p.f,s.p.x+1.45,s.p.z,1.4,1.3)
 station.charges=r.level-1;s.items.push(station)
 lb.cmd({type:"use",id:"sample"})
 }
 },r)
 if(!r.level)await tap("craftMenu")
 const panel=p.locator("aside.crafting-panel:visible")
 await panel.waitFor()
 if(r.opens){
 const upgrade=panel.locator('[data-do="upgrade-'+r.output+'"]')
 assert.equal(await upgrade.isEnabled(),true)
 assert.equal(await panel.locator(".craft-upgrade .craft-ingredient.sufficient").count(),Object.keys(r.inputs).length)
 await upgrade.tap()
 }else{
 await tap("plan-"+r.output)
 const tile=panel.locator('[data-do="plan-'+r.output+'"]')
 assert.equal(await tile.getAttribute("aria-pressed"),"true")
 assert.equal(await panel.locator(".recipe-tile[aria-pressed=true]").count(),1)
 assert.equal(await panel.locator(".recipe-tile button").count(),0)
 assert.equal(await panel.locator(".craft-summary .craft-ingredient.sufficient").count(),Object.keys(r.inputs).length)
 assert.equal(await panel.locator(".craft-footer button").count(),1)
 assert.equal(await panel.locator(".craft-footer button").isEnabled(),true)
 await tap(r.output==="slow_mat"?"craft":"make-"+r.output)
 }
 const ok=await p.evaluate(r=>{
 const {g}=lb,s=g.s
 if(!s.craft||s.order!==r.output)return [false,g.events]
 for(let t=0;t<r.seconds*20&&s.craft;t++)g.tick()
 if(Object.keys(r.inputs).some(k=>s.p.bag[k]!==0||s.storage[k]!==0))return [false,"cost"]
 return [r.opens?s.items.find(i=>i.id==="sample").charges===r.level:s.p.bag[r.output]===r.quantity]
 },r)
 assert.equal(ok[0],true,JSON.stringify(ok))
 }
 assert.deepEqual(errors,[])
 console.log("All menu actions passed",recipes.length)
}finally{await browser.close()}