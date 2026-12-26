

import assert from 'node:assert/strict'
export async function route(p,state,shared=false){
 const before={...(await state()).p.xp}
 const page=async()=>p.evaluate(()=>[...document.querySelectorAll("[data-do]")].filter(el=>el.offsetWidth&&el.offsetHeight&&getComputedStyle(el).visibility!=="hidden").map(el=>el.dataset.do).join(" "))
 const snapshot=async()=>{const {p:pl,day,time,craft,carry,wave}=await state();const {x,z,f,xp,bag,tool,path,intent}=pl;return [day,time,Math.round(x*10)/10,Math.round(z*10)/10,f,tool,path?.length,intent,carry,craft,wave,bag,Object.keys(xp).filter(k=>k.startsWith("done_")).length]}
 const wait=async(fn,timeout=14000)=>{const now=Date.now();do{const s=await state();if(fn(s))return;await p.waitForTimeout(130)}while(Date.now()<now+timeout);throw Error("Timeout "+fn)}
 const pause=ms=>p.waitForTimeout(ms)
 const tap=async key=>{console.log("tap",key);await p.locator('[data-do="'+key+'"]:visible').first().tap({timeout:3000})}
 const check=async id=>{assert.ok(!before["done_"+id],id+" already completed");await wait(s=>s.p.xp["done_"+id]);console.log("credited",id)}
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

 const report=async label=>{const s=await state();console.log(label,s.p.x,s.p.z,s.p.bag,Object.keys(s.p.xp).filter(k=>k.startsWith("done_")).slice(-18),await page())}
 try{
 await report("opened")
 const xp=(await state()).p.xp
 if(!xp.done_stairs&&!xp.done_cover){
  await p.keyboard.press("7");await pause(400);await tap("swing");await check("cover");return
 }
 if(!xp.done_wave && (await state()).wave){
  await wait(s=>s.p.xp.done_wave,40000);await check("wave");await hit("stairs-main");await use("window")
  if(!(await state()).p.xp.done_repair)await hit("repair")
  await check("repair");return
 }
 if(xp.done_sewing&&!xp.done_landmark){
  await tap("minus");await tap("minus");await pause(500)
  await walk(-435,156);await walk(-448,164);await check("landmark");return
 }
 const world=async id=>{const i=(await state()).items.find(q=>q.id===id);await clickAt(i.x,i.z,i.id)}
 if(xp.done_door&&!xp.done_forest){
  await tap("minus");await tap("minus");await pause(500)
  await walk(0,46);await check("forest");return
 }
 if(xp.done_forest&&!xp.done_timber){
  await p.keyboard.press("2")
  await use("tree")
  await check("timber");return
 }
 if(xp.done_timber&&!xp.done_mine){await world("supply_rocky_forest_iron");await check("mine");return
 }
 assert.ok(!xp.done_door,"Unknown late-game checkpoint")
 await world("sofa")
 await wait(s=>!!s.carry)
 await world("front")
 if((await state()).carry)await block()
 await check("door")
 await tap("minus");await pause(460)
 await walk(0,8)
 await world("supply_residential_gardens_wood")
 await check("garden")
 await close()
 await walk(26,8);await walk(36,8)
 await check("neighbor")
 await walk(26,8);await walk(16,8);await walk(9,8);await walk(0,8)
 await use("patch-scrap");await check("scrap")
 await use("patch-scrap")
 await use("patch-wood")
 console.log("materials",(await state()).p.bag)
 await craft("nails","bench")
 await check("trade")
 await use("bench")
 await hit("upgrade-tool_rack");await check("upgrade")
 await close()
 await craft("sewing_table","bench");await check("sewing")
 await report("workshop")
 }catch(err){await dump();throw err}
}
