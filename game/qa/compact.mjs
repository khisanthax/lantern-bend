import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
import {mkdirSync} from "node:fs"
const wk=process.argv.includes("webkit"),root=".work/compact/"
mkdirSync(root,{recursive:true})
const b=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
try{
for(const [width,height] of (wk?[[1024,768],[390,844],[844,390]]:[[1888,786],[320,568],[412,915],[1366,768],[768,1024]])){
 const agent=Math.min(width,height)<600?"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1":undefined
 const p=await b.newPage({viewport:{width,height},hasTouch:true,...(agent?{userAgent:agent}:{})})
 p.setDefaultTimeout(5500)
 const errors=[]
 p.on("pageerror",e=>errors.push(e.message))
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto("http://127.0.0.1:5196/")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const tap=async id=>p.locator('[data-do="'+id+'"]:visible').first().tap()
 const snap=async name=>{
  const a=p.locator("aside.compact:visible")
  await a.waitFor()
  await p.waitForTimeout(100)
  const result=await a.evaluate(e=>[e.clientWidth,e.clientHeight,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
  console.log(width,name,result)
  await a.screenshot({path:root+width+name+".png"})
  if(width===1888)await p.screenshot({path:root+"full-"+name+".png"})
  assert.ok(result[2]<2&&result[3]<2)
  assert.deepEqual(await a.evaluate(el=>[...el.querySelectorAll('button:not(:disabled)')].filter(b=>{
   const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
   return r.width<47.99||r.height<47.99||!b.contains(hit)
  }).map(b=>b.dataset.do)),[],name)
 }
 await tap("menu");await tap("drawer5")
 for(const [n,name] of [[6,"Display"],[7,"Audio"],[8,"Controls"],[16,"Help"]]){
  await tap("drawer"+n);await snap(name)
  if(width===1888)for(const key of ({6:["quality","swap","light","fps"],7:["quiet","music"],8:["reduced","tips","touchHUD"]}[n]||[])){
    const button=p.locator('aside [data-do="'+key+'"]')
    const before=await button.getAttribute("aria-label")
    await tap(key)
    assert.notEqual(await button.getAttribute("aria-label"),before,key)
    for(let j=0;j<4&&await button.getAttribute("aria-label")!==before;j++)await tap(key)
    assert.equal(await button.getAttribute("aria-label"),before,key)
  }
  if(n===8&&await p.locator("aside input[type=range]").count()){
    const slider=p.locator("aside input[type=range]")
    await slider.focus();await p.keyboard.press("ArrowRight")
    assert.equal(await slider.getAttribute("aria-valuetext"),"25%")
    await p.keyboard.press("ArrowLeft")
  }
  if(n===16)for(let j=0;j<3;j++){await tap("help"+j);await p.keyboard.press("Escape")}
  await tap("drawerback")
 }
 await tap("close")
 const quick=async key=>{
  await p.locator("aside").waitFor({state:"hidden"})
  const launcher=p.getByRole("button",{name:"Actions",exact:true})
  await launcher.or(p.locator('[data-do="'+key+'"]:visible').first()).first().waitFor()
  if(await launcher.isVisible()){await launcher.tap();await p.locator('[data-radial-action="'+key+'"]').tap()}
  else await tap(key)
 }
 await p.locator(".table-radio").tap();await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
 await quick("journal");await snap("Journal")
 await tap("jdetail-bag");await tap("jtrack-bag");await tap("jgrid");await tap("nextpage");await tap("prevpage");await tap("close")
 await quick("bag");await tap("equipmentGrid");await snap("Equipment")
 await tap("selectgear-axe");await tap("wearitem-axe")
 await p.waitForFunction(()=>lb.g.s.p.held==="axe")
 assert.deepEqual(errors,[])
 await p.close()
 if(process.argv.includes("once"))break
}
}finally{await b.close()}