// Four disposable signed local Chrome sessions. Gameplay is driven only by UI.
// The ignored wrapper reuses login QA setup; websocket/projection access is observation only.
import fs from "node:fs"
import {resolve} from "node:path"
import {pathToFileURL} from "node:url"

async function exercise({clients,actions,button,until,signed,errors}){
 const state=p=>actions.get(p).state,phase=p=>actions.get(p).makeover?.phase
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 const close=async p=>{if(await button(p,"close").isVisible())await button(p,"close").click()}
 const room=async p=>{await close(p);await button(p,"room").click();await p.locator('aside[data-panel="room"] h1:visible').waitFor()}
 const allPhase=async value=>{
  await until(()=>clients.every(p=>phase(p)===value),"all four project makeover "+value)
  for(const p of clients){
   await p.locator('#makeover[data-makeover-phase="'+value+'"]'+(value==="idle"?"":":visible")).waitFor({state:value==="idle"?"attached":"visible"})
   const voted=actions.get(p).makeover?.approved.includes(state(p).p.id)
   assert.equal(await p.locator('#makeover [data-do="makeover-yes"]').isVisible(),value==="voting"&&!voted,"Yes only visible while awaiting this player's vote")
   assert.equal(await p.locator('#makeover [data-do="makeover-no"]').isVisible(),value==="voting","No/Cancel only visible during consent")
   assert.equal(await p.locator('#makeover [data-do="makeover-resume"]').isVisible(),value==="active","Resume only visible while active")
   if(value!=="idle")assert.equal(await button(p,"makeover-request").isVisible(),false,"Request hidden during pending or active makeover")
  }
 }
 const frozen=p=>{const s=state(p);return {tick:s.tick,time:s.time,day:s.day,seed:s.seed,house:s.house,craft:s.craft,order:s.order,bag:structuredClone(s.p.bag),gold:s.p.gold,hp:s.p.hp,food:s.p.food,water:s.p.water,energy:s.p.energy}}
 const take=async name=>{for(let i=0;i<clients.length;i++)await clients[i].screenshot({path:'.work/makeqa/'+name+'-'+i+'.png'})}
 const request=async requester=>{
  for(const p of clients)await room(p)
  await until(()=>actions.get(requester).makeover?.eligible,"request cooldown and entry safety",40000)
  await button(requester,"makeover-request").click();await allPhase("voting")
  const undecided=clients.find(p=>p!==requester),yes=button(undecided,"makeover-yes")
  await yes.focus();await delay(350)
  assert.equal(await yes.evaluate(el=>document.activeElement===el),true,"vote control retains keyboard focus across server updates")
 }
 const approve=async requester=>{
  for(const p of clients)if(p!==requester)await button(p,"makeover-yes").click()
  await allPhase("active")
 }
 const [owner,one,two,three]=clients
 console.log("makeover four signed connections",clients.length)
 assert.equal(new Set(clients.map(p=>state(p).p.id)).size,4)
 // Declining preserves normal gameplay and never silently counts as approval.
 await request(one)
 assert.equal(actions.get(owner).makeover.approved.length,1)
 await button(two,"makeover-no").click();await allPhase("idle")
 const beforeDeclined=state(owner).tick;await delay(350);assert.ok(state(owner).tick>beforeDeclined)
 console.log("makeover explicit refusal verified")
 // Moving outdoors while a vote is open invalidates the entire pending consent.
 await request(one)
 // Actual Home fast travel ends in the garden, which cannot request an indoor freeze.
 await close(owner)
 if(state(owner).p.f!==0){await button(owner,"stairs-main").click();await until(()=>state(owner).p.f===0&&!state(owner).p.stair,"owner downstairs",45000)}
 await button(owner,"map").click();await button(owner,"pin-0").click();await button(owner,"travel-0").click()
 await until(()=>state(owner).p.f===0&&Math.abs(state(owner).p.z-10)<2,"Home travel arrives in garden")
 await allPhase("idle")
 await room(owner)
 assert.equal(actions.get(owner).makeover.eligible,false)
 assert.match(actions.get(owner).makeover.reason,/inside home/i)
 assert.equal(await button(owner,"makeover-request").isEnabled(),false)
 await close(owner);await button(owner,"map").click();await button(owner,"nearby").click();await button(owner,"cupboard").click()
 await until(()=>Math.abs(state(owner).p.x)<10&&Math.abs(state(owner).p.z)<7&&!state(owner).p.path.length,"walk home indoors through existing interaction",45000)
 console.log("makeover Home movement and outdoor safety refusal verified")
 await request(one)
 await button(owner,"makeover-yes").click();await button(two,"makeover-yes").click()
 assert.equal(phase(owner),"voting")
 await button(three,"makeover-yes").click();await allPhase("active")
 const stable=clients.map(frozen),positions=clients.map(p=>({x:state(p).p.x,z:state(p).p.z}))
 for(const p of clients)await close(p)
 await Promise.all(clients.map(async p=>{await p.keyboard.down("d");await delay(400);await p.keyboard.up("d")}))
 await delay(250)
 for(let i=0;i<clients.length;i++){
  if(Math.hypot(state(clients[i]).p.x-positions[i].x,state(clients[i]).p.z-positions[i].z)<.05){await clients[i].keyboard.down("a");await delay(400);await clients[i].keyboard.up("a");await delay(200)}
  assert.ok(Math.hypot(state(clients[i]).p.x-positions[i].x,state(clients[i]).p.z-positions[i].z)>.05,"player "+i+" moves while frozen")
  assert.deepEqual(frozen(clients[i]),stable[i])
 }
 const priorFloor=state(owner).p.f
 await button(owner,"stairs-main").click();await until(()=>state(owner).p.f!==priorFloor&&!state(owner).p.stair,"stairs work during frozen decorating",45000)
 assert.deepEqual(frozen(owner),stable[0])
 console.log("makeover four-player movement, stairs and complete resource freeze verified")
 const ids=[]
 for(const decorator of [one,two]){
  await room(decorator);await button(decorator,"catalog").click();await button(decorator,"fcat-4").click();await button(decorator,"freepick-rug_amber").click()
  await until(()=>state(decorator).carry.startsWith("free_"),"free furnishing begins through rendered catalog")
  ids.push(state(decorator).carry)
 }
 // Both holds coexist. Point at real rendered world space and commit through Place.
 assert.notEqual(ids[0],ids[1])
 for(const decorator of [one,two]){
  let placed=false
  for(const point of [[510,385],[450,400],[580,430],[390,460],[630,460],[500,320]]){
   await decorator.locator("canvas").click({position:{x:point[0],y:point[1]}})
   if(await button(decorator,"confirm").isVisible()&&await button(decorator,"confirm").isEnabled())await button(decorator,"confirm").click()
   await delay(350);if(!state(decorator).carry){placed=true;break}
  }
  assert.equal(placed,true,"rendered rug placement succeeds")
 }
 await until(()=>clients.every(p=>ids.every(id=>state(p).items.some(i=>i.id===id&&i.on))),"both furniture placements synchronize to all four")
 for(let i=0;i<clients.length;i++)assert.deepEqual(frozen(clients[i]),stable[i])
 await take("active-furniture")
 for(const p of clients){
  await room(p)
  // Socket snapshots precede presentation. Wait for the newly opened Room and
  // relocated banner to render, then inspect both rectangles in one DOM read.
  await p.waitForFunction(()=>{
   const b=document.querySelector('#makeover[data-makeover-phase="active"]'),h=document.querySelector('aside[data-panel="room"] h1')
   return b&&h&&b.getBoundingClientRect().width>0&&h.getBoundingClientRect().width>0
  })
  const boxes=await p.evaluate(()=>{
   const b=document.querySelector("#makeover").getBoundingClientRect(),h=document.querySelector('aside[data-panel="room"] h1').getBoundingClientRect()
   return {visible:b.width>0&&b.height>0&&h.width>0&&h.height>0,separate:b.right<=h.left||h.right<=b.left||b.bottom<=h.top||h.bottom<=b.top}
  })
  assert.equal(boxes.visible,true,"active controls and Room heading both rendered")
  assert.equal(boxes.separate,true,"Makeover banner must not cover Room heading")
 }
 await take("active-controls")
 const tick=state(owner).tick,started=performance.now()
 await button(three,"makeover-resume").click();await allPhase("resuming")
 for(const p of clients)assert.equal(await p.evaluate(()=>!!document.activeElement?.closest("[hidden]")),false,"hidden controls never retain keyboard focus")
 await delay(1800);assert.equal(state(owner).tick,tick)
 await allPhase("idle");const elapsed=performance.now()-started
 assert.ok(elapsed>=2800&&elapsed<6000,"three-second frozen resume countdown: "+elapsed)
 await until(()=>state(owner).tick>tick,"normal gameplay clock resumes")
 console.log("makeover synchronized placement and any-member countdown verified",Math.round(elapsed),"ms")
 // Reconnect interrupts consent/active authority without losing acknowledged furniture.
 await request(owner);await approve(owner)
 const identity=state(two).p.id
 const reload=two.reload()
 await until(()=>clients.filter(p=>p!==two).every(p=>phase(p)==="resuming"),"disconnect starts frozen resume",10000)
 const frozenReconnectTick=state(owner).tick
 await delay(300);assert.equal(state(owner).tick,frozenReconnectTick)
 await reload;await signed(two);await two.getByText("Connected",{exact:true}).waitFor({state:"attached"})
 await until(()=>clients.every(p=>phase(p)==="idle"),"reconnect cancels old authority safely",15000)
 assert.equal(state(two).p.id,identity)
 await until(()=>clients.every(p=>ids.every(id=>state(p).items.some(i=>i.id===id&&i.on))),"acknowledged edits survive reconnect")
 for(const p of clients)assert.equal(state(p).items.filter(i=>ids.includes(i.id)).length,2)
 await take("reconnected")
 assert.deepEqual(errors,[])
 console.log("PASS makeover four signed clients: consent, refusal, Home safety, movement/stairs, freeze, simultaneous furnishing, countdown, identity and durable reconnect")
}

fs.mkdirSync(".work/makeqa",{recursive:true})
let code=fs.readFileSync("game/qa/login.mjs","utf8").replaceAll("\r\n","\n")
const cut=code.indexOf('    if(markerTest){',code.indexOf('const invites=[]'))
if(cut<0)throw Error("Signed room fixture setup changed")
code=code.slice(0,cut)+"    try{await ("+exercise.toString()+")({clients,actions,button,until,signed,errors})}catch(error){for(let i=0;i<clients.length;i++)await clients[i].screenshot({path:'.work/makeqa/failure-'+i+'.png'}).catch(()=>{});throw error}\n  }\n  }\n"+code.slice(code.lastIndexOf("} finally {"))
code=code.replace('await a.screenshot({ path: "evidence/player-login-" + mode + ".png" })','')
 .replaceAll('path:"evidence/','path:".work/makeqa/')
 .replaceAll('from "./','from "'+pathToFileURL(resolve('game/qa')).href+'/')
 .replaceAll('from "../../','from "'+pathToFileURL(process.cwd()).href+'/')
fs.writeFileSync(".work/makeqa/login.mjs",code)
if(!process.env.LB_MAKEOVER_GENERATE_ONLY){
 if(!process.argv.includes("multiplayer"))process.argv.push("multiplayer")
 if(!process.argv.includes("furniture"))process.argv.push("furniture")
 await import("../../.work/makeqa/login.mjs")
}
