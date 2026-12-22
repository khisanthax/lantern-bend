import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const wk=process.argv.includes("webkit"),browser=await (wk?webkit.launch():chromium.launch({channel:"chrome"}))
const origin="http://127.0.0.1:"+(Number(process.argv[2])||5201)
const out=".work/item-artwork/"+(wk?"webkit":"chrome")
try{
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:wk?2:1})
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto(origin);await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 const tap=key=>p.locator('[data-do="'+key+'"]:visible').first().tap()
 const toast=async (key,text)=>{
  await p.locator('#toast:not([hidden]) [data-item-art="'+key+'"]').waitFor()
  if(text)assert.match(await p.locator("#toast").getAttribute("aria-label"),text)
 }
 await p.evaluate(()=>{lb.g.s.p.bag.energy_bar=2;lb.g.s.p.bag.hiking_boots=1})
 await tap("bag");await tap("item-energy_bar");await tap("usegear-energy_bar");await toast("energy_bar",/used/)
 if(!await p.locator('aside:visible').count())await tap("bag")
 await tap("item-hiking_boots");await tap("usegear-hiking_boots");await toast("hiking_boots",/equipped/)
 if(!await p.locator('aside:visible').count())await tap("bag")
 await tap("item-hiking_boots");await tap("usegear-hiking_boots");await toast("hiking_boots",/removed/)
 if(await p.locator('aside:visible').count())await tap("close")
 await p.evaluate(async()=>{
  const {fresh}=await import("/src/sim.ts");Object.assign(lb.g.s,fresh("normal"));Object.assign(lb.g.s.p,{f:1,x:-4,z:-1.25});lb.view.init=true
 })
 await p.waitForFunction(()=>!lb.view.init)
 await tap("room");await tap("catalog");await tap("freepick-nightstand_amber")
 await toast("free_nightstand_amber",/Free/)
 const id=await p.evaluate(()=>lb.g.s.carry)
 assert(id)
 await p.waitForTimeout(400)
 const spot=await p.evaluate(()=>{
  const {g,view}=lb,p=g.s.p,candidates=[]
  for(let x=-13;x<=13;x+=.5)for(let z=-11;z<=12.5;z+=.5)candidates.push({x,z})
  for(const q of candidates.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))){
   const screen=view.screen(q,0),element=document.elementFromPoint(screen.x,screen.y)
   if(element?.tagName!=="CANVAS"||screen.x<32||screen.x>innerWidth-32||screen.y<75||screen.y>innerHeight-110)continue
   const hit=view.pick(screen.x,screen.y);if(hit.id==="window"||hit.id?.startsWith("stairs"))continue
   if(g.previewPlacement(hit.to,0)&&Math.hypot(hit.to.x-p.x,hit.to.z-p.z)<2.8)return screen
  }
 })
 assert(spot,"find actual accessible placement")
 await p.touchscreen.tap(spot.x,spot.y);await tap("confirm");
 try{await p.waitForFunction(()=>!lb.g.s.carry,{},{timeout:5000})}catch(error){console.log("placement diagnostic",await p.evaluate(()=>({notice:document.querySelector("#toast").textContent,carry:lb.g.s.carry,point:lb.g.s.p.x+","+lb.g.s.p.z})),spot);await p.screenshot({path:out+"-placement-diagnostic.png"});throw error}
 await toast("free_nightstand_amber",/Placed Amber nightstand/)
 await p.screenshot({path:out+"-placed-notification.png"})
 if(await p.locator('[data-do="room"]:visible').count())await tap("room")
 await tap("move");await tap("move-"+id)
 await toast("free_nightstand_amber",/Tap a spot, rotate, then Place|Carrying Amber nightstand/)
 await p.screenshot({path:out+"-carry-notification.png"})
 await p.evaluate(()=>lb.cmd({type:"cancel"}))
 assert.deepEqual(errors,[])
 console.log(wk?"webkit":"chrome","actual gear use, equip, removal, free placement, carry notifications verified")
}finally{await browser.close()}
