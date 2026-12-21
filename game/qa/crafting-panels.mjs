import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
import {mkdirSync} from "node:fs"
const wk=process.argv.includes("webkit"),browser=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
const origin="http://127.0.0.1:"+(Number(process.argv[2])||5196)
const stationKinds=["workbench","stove","sewing_table","forge","engineering_table","apothecary_table"]
mkdirSync(".work/crafting-panels",{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,deviceScaleFactor:wk?2:1})
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto(origin)
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const panel=p.locator("aside.crafting-panel:visible")
 const tap=key=>p.locator('[data-do="'+key+'"]:visible').first().tap()
 for(const station of process.argv.includes("stove")?["stove"]:["hands",...stationKinds]){
  for(const rank of station==="hands"?[0]:[1,2,3]){
   const expected=await p.evaluate(async ({station,rank})=>{
    const {prop}=await import("/src/content.ts"),{available,upgrades}=await import("/src/workshop.ts")
    const g=lb.g,s=g.s
    s.items=s.items.filter(i=>i.id!=="sample")
    for(const key in s.p.bag)s.p.bag[key]=0
    s.storage={};
    for(const key in s.p.xp)if(!key.startsWith("quest_")&&!key.startsWith("done_"))s.p.xp[key]=425
    const recipes=available.filter(r=>r.station===station)
    if(rank){const i=prop("sample",station,s.p.f,s.p.x+1.45,s.p.z,1.4,1.3);i.charges=rank-1;s.items.push(i);lb.cmd({type:"use",id:i.id})}
    return {recipes:recipes.map(r=>({id:r.output,level:r.level,inputs:r.inputs,seconds:r.seconds})),next:upgrades.find(r=>r.station===station&&r.level===rank)}
   },{station,rank})
   if(!rank)await tap("craftMenu")
   await panel.waitFor()
   assert.equal(await panel.locator(".recipe-tile").count(),expected.recipes.length)
   assert.equal(await panel.locator(".recipe-tile button").count(),0)
   if(rank){
    assert.match(await panel.locator("header").innerText(),new RegExp("Level "+rank))
    assert.equal(await panel.locator(".craft-upgrade .craft-primary").count(),rank<3?1:0)
    if(rank<3){
     assert.equal(await panel.locator(".craft-upgrade .craft-primary").isDisabled(),true)
     assert.equal(await panel.locator(".craft-upgrade .craft-ingredient.missing").count(),Object.keys(expected.next.inputs).length)
    }else assert.match(await panel.locator(".craft-upgrade").innerText(),/Fully upgraded/i)
   }
   const r=expected.recipes.find(r=>r.level<=rank)||expected.recipes[0]
   await tap("plan-"+r.id)
   assert.equal(await panel.locator(".recipe-tile[aria-pressed=true]").count(),1)
   assert.equal(await panel.locator(".craft-footer button").count(),1)
   assert.equal(await panel.locator(".craft-footer button").isDisabled(),true)
   assert.equal(await panel.locator(".craft-summary .craft-ingredient.missing").count(),Object.keys(r.inputs).length)
   const current=await panel.locator(".recipe-tile[aria-pressed=true]").evaluate(el=>({outline:getComputedStyle(el).outlineColor,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height}))
   assert.equal(current.outline,"rgb(24, 139, 130)")
   assert(current.width>=48&&current.height>=48)
   await p.evaluate(r=>{for(const [k,n] of Object.entries(r.inputs)){lb.g.s.p.bag[k]=Math.floor(n/2);lb.g.s.storage[k]=n-Math.floor(n/2)}},r)
   await tap("plan-"+r.id)
   assert.equal(await panel.locator(".craft-footer button").isEnabled(),true)
   assert.equal(await panel.locator(".craft-summary .craft-ingredient.sufficient").count(),Object.keys(r.inputs).length)
   const locked=expected.recipes.find(r=>r.level>rank)
   if(locked){await tap("plan-"+locked.id);assert.equal(await panel.locator(".craft-footer button").isDisabled(),true);await tap("plan-"+r.id)}
   for(const [width,height] of [[1366,768],[1024,768],[768,1024],[390,844],[844,390],[320,568]]){
    await p.setViewportSize({width,height})
    const rect=await panel.evaluate(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom,el.scrollWidth-el.clientWidth]})
    assert(rect[0]>=0&&rect[1]>=0&&rect[2]<=width+1&&rect[3]<=height+1&&rect[4]<=1, station+rank+" "+width+" "+rect)
    await panel.locator(".craft-footer button").scrollIntoViewIfNeeded()
    const hit=await panel.locator(".craft-footer button").evaluate(e=>{const b=e.getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest("button")===e})
    assert(hit,station+" "+rank+" craft button "+width)
    const unobscured=await panel.locator(".craft-summary .craft-ingredient").evaluateAll(els=>els.every(el=>{
      const r=el.getBoundingClientRect(),footer=document.querySelector(".craft-footer").getBoundingClientRect()
      return r.bottom<=footer.top+1
    }))
    assert(unobscured,station+" "+rank+" ingredient display overlaps Craft "+width)
    const iconsFit=await panel.locator('.craft-ingredient .pic svg').evaluateAll(els=>els.every(svg=>{const a=svg.getBoundingClientRect(),b=svg.parentElement.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1}))
    assert(iconsFit,station+" "+rank+" ingredient illustrations overflow at "+width)
    if(station==="stove"||rank===3)await p.screenshot({path:".work/crafting-panels/"+(wk?"webkit":"chrome")+"-"+station+"-"+rank+"-"+width+".png"})
   }
   await p.setViewportSize({width:1366,height:768})
   await panel.locator('header [data-do="close"]').tap()
   console.log(station,rank,"all recipes, upgrade, ingredients, select, lock and six layouts passed")
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
