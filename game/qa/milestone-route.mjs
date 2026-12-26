import {chromium} from "playwright"
import fs from 'node:fs'
import assert from 'node:assert/strict'
export async function route(p,state,shared=false){
 fs.mkdirSync(".work/milestone",{recursive:true})
 const label=shared?"shared":"solo"
 const objectives=["radio","walk","camera","bag","journal","cupboard","store","stove","inspect","workshop","bat","swing","aim","stairs","target","welcome","rest","sleep","look","move","window","map","exit","gather","fiber","stone","hand","axe","pine","berries","water","boil","cook","care","trap","weapon"]
 const page=async()=>p.evaluate(()=>[...document.querySelectorAll("[data-do]")].filter(el=>el.offsetWidth&&el.offsetHeight&&getComputedStyle(el).visibility!=="hidden").map(el=>el.dataset.do).join(" "))
 const snapshot=async()=>{const {p:pl,day,time,craft,carry,wave}=await state();const {x,z,f,xp,bag,tool,path,intent}=pl;return [day,time,Math.round(x*10)/10,Math.round(z*10)/10,f,tool,path?.length,intent,carry,craft,wave,bag,Object.keys(xp).filter(k=>k.startsWith("done_")).length]}
 const wait=async(fn,timeout=14000)=>{const now=Date.now();do{const s=await state();if(fn(s))return;await p.waitForTimeout(130)}while(Date.now()<now+timeout);throw Error("Timeout "+fn)}
 const pause=ms=>p.waitForTimeout(ms)
 const tap=async key=>{console.log("tap",key);await p.locator('[data-do="'+key+'"]:visible').first().tap({timeout:3000})}
 const check=async id=>{await wait(s=>s.p.xp["done_"+id]);console.log("credited",id)}
 const nearby=async id=>{await tap("map");await tap("nearby");await tap(id)}
 const dump=async()=>{const s=await state();console.log("status",JSON.stringify(await snapshot()),"xp",Object.keys(s.p.xp).filter(k=>k.startsWith("done_")),"controls",await page(),await p.locator("aside,#toast").allTextContents().then(a=>a.join(" ").slice(-150)))}
 const rest=async()=>{await pause(shared?260:160);await wait(s=>!s.p.path?.length&&!s.p.stair&&!s.p.intent&&!s.craft,56000);await pause(140)}
 const hit=async(key)=>{await tap(key);await rest()}
 const use=async key=>{await nearby(key);await rest()}
 const clickAt=async(x,z,id="")=>{
   const best=await p.evaluate(({x,z,id})=>{
      const v=window.milestoneCamera||window.lb.view
      const start=v.screen({x,z},0)
      for(let i=0;i<62;i+=3)for(let j=-i;j<=i;j+=3)for(const [a,b]of [[j,-i],[j,i],[-i,j],[i,j]]){
        const tx=start.x+a,ty=start.y+b
        if(tx<0||ty<0||tx>=innerWidth||ty>=innerHeight||document.elementFromPoint(tx,ty)?.tagName!=="CANVAS")continue
        const q=v.pick(tx,ty)
        if(q.to&&(id?q.id===id:!q.id||(!window.milestoneCamera&&window.lb.g.s.items.find(r=>r.id===q.id)?.kind==="rug")))return [tx,ty]
      }
      return null
   },{x,z,id})
   if(!best)throw Error("Cannot point at "+[x,z,id])
   console.log('tap world',x,z,id);await p.mouse.click(...best);await rest()
 }
 const walk=async(x,z)=>{await clickAt(x,z);const {p:pl}=await state();console.log("arrived",pl.x,pl.z)}
 const close=async()=>{if(await p.locator("aside:visible [data-do=close]").count())await tap("close")}
 const craft=async(key,station)=>{
  if(station)await use(station);else await tap("craftMenu")
  await tap("plan-"+key);await hit(key==="slow_mat"?"craft":"make-"+key);await close()
 }
 const carryDown=async key=>{await tap(key);await wait(s=>!!s.carry);await tap("stairs-main");await wait(s=>!s.p.stair&&s.p.f===0)}
 const block=async()=>{await tap("barricade");await rest();await hit("confirm");await close()}
 const credit=async()=>console.log("credited so far",(await state()).slot,Object.keys((await state()).p.xp).filter(k=>k.startsWith("done_")).slice(-5).join(" "))
 try{
 if(!(await state()).p.xp.done_stairs){
 await p.keyboard.down("d");await check("walk");await p.keyboard.up("d")
 await p.mouse.move(560,336);await p.mouse.down();await p.mouse.move(625,340,{steps:5});await p.mouse.up()
 await p.mouse.wheel(0,90);await check("camera")
 await p.waitForTimeout(2000)
 if(!(await state()).p.xp.done_radio){await p.locator(".table-radio").tap();await check("radio")}
 await tap("bag");await tap("item-bat");await tap("close");await check("bag")
 await tap("journal");await tap("close");await check("journal")
 await nearby("cupboard");await check("cupboard")
 await tap("store-meal");await check("store");await tap("close")
 await nearby("stove");await check("stove");await tap("close")
 await nearby("window");await check("inspect")
 await nearby("bench");await check("workshop");await tap("close")
 await p.keyboard.press("1");await check("bat");await tap("swing");await check("swing")
 await wait(s=>s.p.cool===0)
 await p.keyboard.press("7")
 await p.keyboard.down("a");await p.waitForTimeout(480);await p.keyboard.up("a")
 await tap("swing");await check("aim")

 await tap("stairs-main");await check("stairs");await rest()
 }
 if(!(await state()).p.xp.done_welcome||!(await state()).p.xp.done_target){
 if((await state()).p.f===0){await tap("stairs-main");await rest()}
 await pause(300)
 await p.keyboard.press("1")
 await tap("minus");await pause(400)
 for(const q of [[-4,-2],[5,-4],[0,-5],[-4,-2],[-4,1.8]]){await walk(...q);await tap("swing");await pause(690);await credit()}
 await credit()
 await credit()
 await pause(700);await tap("swing");await pause(400)
 await check("target");await check("welcome")
 await use("bed");await check("rest");await check("sleep");await close()
 await tap("look");await tap("cycle-top");await tap("wear");await check("look")
 }
 if(!(await state()).p.xp.done_move){
   if((await state()).carry)await tap("cancel")
   await use("shelf");await wait(s=>!!s.carry)
   await tap("stairs-main");await wait(s=>!s.p.stair&&s.p.f===0,30000);await check("move")
 }
 if(!(await state()).p.xp.done_window){await use("window");if((await state()).carry)await block();await check("window")}
 if(!(await state()).p.xp.done_exit){await tap("minus");await pause(500);await walk(0,7.8);await check("exit")}
 if(!(await state()).p.xp.done_hand){for(const k of ["wood","fiber","stone"]){await use("patch-"+k)}
 await credit()
 await dump()
 await craft("pick")
 await p.keyboard.press("2")
 await use("tree");await pause(1000)
 await use("tree");await pause(1000)
 await use("tree");await pause(1300)
 await use("berry")
 await use("stream");await wait(s=>!s.p.cool);if(!(await state()).p.xp.done_water)await use("stream");await check("water")
 }
 if(!(await state()).p.xp.done_water){await close();await wait(s=>!s.p.cool);await use("stream");await check("water")}
 if(!(await state()).p.xp.done_berries||(!(await state()).p.xp.done_cook&&(await state()).p.bag.berry<3)){
   await close()
   for(let i=0;i<4&&(!(await state()).p.xp.done_berries||(await state()).p.bag.berry<3);i++)await use("berry")
   await check("berries")
 }
 if(!(await state()).p.xp.done_boil){await craft("clean_water","stove");await check("boil")}
 if(!(await state()).p.xp.done_cook){await craft("meal","stove");await check("cook")}
 if(!(await state()).p.xp.done_care){
   if(!(await state()).p.xp.quest_eat){await close();await tap("bag");await tap("item-meal");await pause(350);await tap("eat");await wait(s=>s.p.xp.quest_eat);await pause(500)}
   await close();await tap("bag");await tap("item-clean_water");await pause(350);await tap("drink");await check("care")
 }
 if(!(await state()).p.xp.done_trap){await craft("slow_mat");await use("window");await tap("bag");await tap("item-slow_mat");await tap("mat");await check("trap")}
 if(!(await state()).p.xp.done_weapon){await craft("bat");await check("weapon")}
 await credit()
 await dump()
 const final=await state()
 const evidence=objectives.map((id,i)=>({number:i+1,id,observedCredit:final.p.xp["done_"+id]||0,status:final.p.xp["done_"+id]?"VERIFIED":"BLOCKED",source:"Rendered controls; passive state observation"}))
 fs.writeFileSync(".work/milestone/"+label+"-objectives.json",JSON.stringify({at:new Date().toISOString(),mode:label,objectives:evidence},null,2))
 assert(evidence.every(x=>x.observedCredit),"All Q1-36 must be earned")
 }catch(e){await dump();throw e}finally{if(!shared)await p.waitForTimeout(5500);await p.screenshot({path:".work/milestone/"+label+".jpg"})}
}
if(process.argv[1].endsWith("milestone-route.mjs")){
 const b=await chromium.launchPersistentContext(".work/milestone/soloProfile",{channel:"chrome",viewport:{width:1280,height:720},hasTouch:true})
 try{
 const p=b.pages()[0]||await b.newPage()
 p.on("console",m=>{if(m.text().startsWith("user:"))console.log(m.text())})
 await p.addInitScript(()=>document.addEventListener("click",e=>console.log("user:"+e.target.closest("[data-do]")?.dataset.do+" "+e.clientX+","+e.clientY),true))
 await p.goto("http://127.0.0.1:5196/?qa=disposable")
 await Promise.any([p.getByText("Skip",{exact:true}).click({timeout:12000}),p.waitForFunction(()=>!!window.lb)] )
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 if(await p.locator("aside:visible [data-do=close]").count())await p.locator("aside [data-do=close]").first().click()
 await route(p,()=>p.evaluate(()=>lb.g.s))
 }finally{await b.close()}
}
