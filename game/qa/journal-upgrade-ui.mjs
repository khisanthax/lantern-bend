// Start the verified previous and candidate Vite servers on distinct local ports.
// Both clients share an isolated browser origin to exercise the actual IndexedDB upgrade.
import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const engine=process.argv[2]||"msedge"
const b=await (engine==="webkit"?webkit.launch():chromium.launch({channel:engine}))
const origin="http://127.0.0.1:"+(process.env.LB_PRIOR_PORT||5197)
const current=process.env.LB_QA_PORT||5199
try{
 const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:engine==="webkit"?2:1})
 p.setDefaultTimeout(25000)
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 let candidate=false
 await p.route(origin+"/**",async route=>{
  if(!candidate)return route.continue()
  const url=new URL(route.request().url());url.port=current
  return route.fulfill({response:await route.fetch({url:url.href})})
 })
 const load=async next=>{
  candidate=next;await p.goto(origin+"/")
  await p.waitForFunction(next=>window.lb&&!lb.view.init&&Boolean(document.querySelector('[data-do="journal"]'))===next,next)
 }
 const tap=k=>p.locator('[data-do="'+k+'"]:visible').first().tap()
 const wait=fn=>p.waitForFunction(fn)
 const flush=async()=>{await p.evaluate(()=>{for(let n=0;n<1800&&(lb.g.s.p.path.length||lb.g.s.p.intent||lb.g.s.p.stair);n++)lb.g.tick()});await p.waitForTimeout(200)}
 const save=async()=>{await p.evaluate(()=>lb.save());await p.waitForTimeout(150)}
 await load(false)
 await tap("look");await tap("cycle-top");await tap("wear")
 await save()
 await tap("practice");await wait(()=>lb.g.s.slot==="practice")
 await tap("shelf");await flush();await wait(()=>lb.g.s.carry==="shelf")
 await tap("stairs");await wait(()=>lb.g.s.p.stair?.progress<.8)
 await tap("halt")
 const progress=await p.evaluate(()=>lb.g.s.p.stair.progress)
 assert.ok(progress>0&&progress<1);await save()
 await load(true)
 assert.deepEqual(await p.evaluate(()=>[lb.g.s.p.stair.progress,lb.g.s.carry]),[progress,"shelf"])
 await tap("descend");await flush();await wait(()=>lb.g.s.p.f===0&&!lb.g.s.p.stair)
 await tap("barricade");await flush();await tap("confirm")
 await wait(()=>!lb.g.s.carry)
 assert.equal(await p.evaluate(()=>lb.g.s.items.find(i=>i.id==="shelf").hp),1000)
 await tap("bag");await tap("item-bat");await tap("close");await wait(()=>lb.g.s.p.xp.done_bag)
 await save();await tap("menu");await tap("return");await wait(()=>lb.g.s.slot==="normal")
 assert.equal(await p.evaluate(()=>lb.g.s.p.look.top),1)
 assert.equal(await p.evaluate(()=>lb.g.s.p.bag.sling),1)
 await tap("bag");await tap("item-bat");await tap("close");await wait(()=>lb.g.s.p.xp.done_bag)
 const xp=await p.evaluate(()=>lb.g.s.p.xp.survivor)
 await save()
 await load(false)
 assert.equal(await p.evaluate(()=>lb.g.s.p.look.top),1)
 assert.equal(await p.evaluate(()=>lb.g.s.p.xp.survivor),xp)
 await tap("look");await tap("cycle-top");await tap("wear");await save()
 await load(true)
 assert.equal(await p.evaluate(()=>lb.g.s.p.look.top),2)
 assert.equal(await p.evaluate(()=>lb.g.s.p.xp.survivor),xp)
 assert.equal(await p.evaluate(()=>lb.g.s.p.bag.sling),1)
 await tap("practice");await wait(()=>lb.g.s.slot==="practice")
 assert.deepEqual(await p.evaluate(()=>{const i=lb.g.s.items.find(i=>i.id==="shelf");return [i.f,i.x,i.z,i.hp]}),[0,-9.5,3.5,1000])
 assert.deepEqual(errors,[])
 console.log(engine,"previous > journal > previous > journal actual UI; customization, mid-stair save, both world slots, furniture, sling, XP and rollback progress passed")
}finally{await b.close()}
