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
 Object.assign(s.p.bag,r.inputs)
 s.p.xp[r.skill]=425
 if(r.level){
 const station=prop("sample",r.station,1,s.p.x+1.45,s.p.z,1.4,1.3)
 station.charges=r.level-1;s.items.push(station)
 lb.cmd({type:"use",id:"sample"})
 }
 },r)
 if(!r.level)await tap("craftMenu")
 if(r.opens)await tap("upgrade-"+r.output)
 else{
 await tap("plan-"+r.output)
 await tap(r.output==="slow_mat"?"craft":"make-"+r.output)
 }
 const ok=await p.evaluate(r=>{
 const {g}=lb,s=g.s
 if(!s.craft||s.order!==r.output)return [false,g.events]
 for(let t=0;t<r.seconds*20&&s.craft;t++)g.tick()
 if(Object.keys(r.inputs).some(k=>s.p.bag[k]!==0))return [false,"cost"]
 return [r.opens?s.items.find(i=>i.id==="sample").charges===r.level:s.p.bag[r.output]===r.quantity]
 },r)
 assert.equal(ok[0],true,JSON.stringify(ok))
 }
 assert.deepEqual(errors,[])
 console.log("All menu actions passed",recipes.length)
}finally{await browser.close()}