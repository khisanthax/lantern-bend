import assert from "node:assert/strict"
import {chromium,webkit} from "playwright"
for(const [name,engine,viewport,dpr] of [
 ["desktop",chromium,{width:1280,height:768},1],
 ["tablet",webkit,{width:1024,height:768},2],
 ["phone",webkit,{width:390,height:844},2],
]){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({viewport,deviceScaleFactor:dpr,hasTouch:name!=="desktop"})
  await page.goto("http://127.0.0.1:52780/")
  await page.waitForFunction(()=>window.lb&&!lb.view.init)
  const click=key=>page.locator('[data-do="'+key+'"]:visible').first().click()
  await click("room");await click("catalog")
  const categories=await page.locator(".furnishing-categories button").count()
  let cards=0
  for(let index=0;index<categories;index++){
   await click("fcat-"+index)
   const result=await page.locator(".furnishing-card").evaluateAll(items=>items.map(item=>{
    const label=item.querySelector("span"),box=item.getBoundingClientRect()
    return {good:box.width>=48&&box.height>=48&&label.scrollWidth<=label.clientWidth+1&&box.left>=0&&box.right<=innerWidth+1,label:label.textContent}
   }))
   assert.ok(result.length)
   assert.deepEqual(result.filter(item=>!item.good),[],name+" category "+index)
   cards+=result.length
   if(index===0)await page.screenshot({path:"evidence/furniture-responsive-"+name+".png"})
  }
  assert.equal(cards,88)
  console.log(name,viewport,dpr,cards,"illustrated cards fit, all touch targets >=48px")
 }finally{await browser.close()}
}
