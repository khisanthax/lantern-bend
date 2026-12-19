import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const engine=process.argv[2]||"chrome"
const b=await (engine==="webkit"?webkit.launch():chromium.launch({channel:engine}))
try{
 const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:engine==="webkit"?2:1})
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 p.setDefaultTimeout(20000)
 await p.goto("http://127.0.0.1:"+(Number(process.env.LB_QA_PORT)||5199))
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const tap=k=>p.locator('[data-do="'+k+'"]:visible').first().tap()
 const completed=id=>p.waitForFunction(id=>lb.g.s.p.xp["done_"+id],id)
 const flush=async()=>{await p.evaluate(()=>{for(let i=0;i<1800&&(lb.g.s.p.path.length||lb.g.s.p.intent||lb.g.s.p.stair);i++)lb.g.tick()});await p.waitForTimeout(200)}
 const nearby=async id=>{await tap("map");await tap("nearby");await tap(id);await flush()}
 await p.waitForFunction(()=>lb.g.s.tick>=20)
 if(engine==="webkit"){
  const hall=await p.evaluate(()=>lb.view.screen({x:-1,z:-1.25},0))
  await p.touchscreen.tap(hall.x,hall.y);await flush();await completed("welcome")
 }else{
  await p.keyboard.down("d");await p.keyboard.down("s")
  try{await completed("welcome")}finally{await p.keyboard.up("d");await p.keyboard.up("s")}
 }
 await tap("bag");await tap("item-bat");await tap("close");await completed("bag")
 await p.keyboard.press("1");await completed("bat")
 await p.keyboard.press("7");await tap("swing");await completed("aim")
 await tap("bag");await tap("item-meal");await tap("eat")
 await tap("bag");await tap("item-clean_water");await tap("drink");await completed("care")
 await tap("look");await tap("cycle-top");await tap("wear");await completed("look")
 await nearby("bed");await completed("rest")
 assert.equal(await p.evaluate(()=>lb.g.s.day),1)
 await nearby("shelf");await p.waitForFunction(()=>lb.g.s.carry==="shelf")
 await tap("stairs");await flush();await completed("stairs")
 await tap("barricade");await flush();await tap("confirm")
 await completed("move");await completed("window")
 await nearby("window");await completed("inspect")
 await nearby("bench");await completed("workshop")
 await tap("close")
 await tap("journal")
 await p.screenshot({path:"evidence/journal-home-"+engine+".jpg"})
 await tap("close");await p.evaluate(()=>lb.save());await p.reload();await p.waitForFunction(()=>window.lb&&!lb.view.init)
 for(const id of ["welcome","bag","bat","aim","care","look","rest","stairs","move","window","workshop","inspect"])await completed(id)
 assert.equal(await p.evaluate(()=>lb.g.s.p.xp.survivor),190)
 assert.deepEqual(errors,[])
 console.log(engine,"first twelve quests through normal player controls and reload passed")
 if(process.argv.includes("complete")){const {expedition}=await import("./journal-expedition.mjs");await expedition(p,tap,completed,flush,nearby,engine);assert.deepEqual(errors,[])}
}finally{await b.close()}
