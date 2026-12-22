import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
import {readFileSync,mkdirSync} from "node:fs"

const isWebKit=process.argv.includes("webkit"),browser=await (isWebKit?webkit.launch():chromium.launch({channel:"chrome"}))
const mapping=JSON.parse(readFileSync("game/src/item-art-map.json","utf8"))
const origin="http://127.0.0.1:"+(Number(process.argv[2])||5201),output=".work/item-artwork"
mkdirSync(output,{recursive:true})
const mode=isWebKit?"webkit":"chrome",observed=new Set()
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,deviceScaleFactor:isWebKit?2:1})
 const failures=[]
 p.on("pageerror",e=>failures.push(e.message))
 p.on("response",r=>{if(r.url().includes("/opening/item-art-")&&r.status()>=400)failures.push(r.url()+": "+r.status())})
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto(origin);await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const panel=p.locator("aside"),tap=async key=>p.locator('[data-do="'+key+'"]:visible').first().tap()
 const close=()=>tap("close")
 const expect=async (locator,key)=>{
  const have=await locator.locator("[data-item-art]").evaluateAll(els=>els.map(e=>({id:e.dataset.itemArt,style:e.style.backgroundImage,position:e.style.backgroundPosition})))
  if(!Object.hasOwn(mapping,key)){assert.equal(have.length,0,key);return}
  assert.equal(have.length,1,key)
  assert.equal(have[0].id,key)
  const slot=mapping[key],cell=slot%64
  assert(have[0].style.includes("/opening/item-art-"+Math.floor(slot/64)+".webp"),key)
  const positions=have[0].position.split(" ").map(parseFloat)
  assert(Math.abs(positions[0]-cell%8*100/7)<0.001&&Math.abs(positions[1]-Math.floor(cell/8)*100/7)<0.001,key)
  observed.add(key)
 }
 const scan=async selector=>{
  const list=await panel.locator(selector).evaluateAll(els=>els.map(e=>e.dataset.do))
  for(const cmd of list){
   const key=cmd.replace(/^plan-|^item-|^selectgear-/,"")
   await expect(panel.locator('[data-do="'+cmd+'"]'),key)
  }
 }
 const catalog=await p.evaluate(async()=>{const {catalog}=await import("/src/workshop.ts");return catalog})
 for(const station of ["hands","workbench","stove","sewing_table","forge","engineering_table","apothecary_table"]){
  for(const rank of station==="hands"?[0]:[1,2,3]){
   await p.evaluate(async({station,rank})=>{
    const {prop}=await import("/src/content.ts"),s=lb.g.s
    s.items=s.items.filter(i=>i.id!=="qa_art_station")
    if(rank){
     const site=prop("qa_art_station",station,s.p.f,s.p.x+1.4,s.p.z,1.3,1.3)
     site.charges=rank-1;s.items.push(site);lb.cmd({type:"use",id:site.id})
    }
   },{station,rank})
   if(!rank)await tap("craftMenu")
   await p.locator("aside.crafting-panel:visible").waitFor()
   await scan(".recipe-tile")
   const upgrade=catalog.find(r=>r.station===station&&r.level===rank&&r.opens)
   if(upgrade)await expect(panel.locator(".craft-upgrade-title"),upgrade.output)
   if(rank===0||rank===1){
    for(const r of catalog.filter(r=>r.station===station&&!r.opens)){
     await panel.locator('[data-do="plan-'+r.output+'"]').click()
     const ids=await panel.locator(".craft-summary .craft-ingredient").evaluateAll(els=>els.map(e=>e.querySelector("[data-item-art]")?.dataset.itemArt||null))
     assert.deepEqual(ids,Object.keys(r.inputs).map(key=>Object.hasOwn(mapping,key)?key:null),r.output)
     for(const id of ids)if(id)observed.add(id)
    }
   }
   if(station==="stove"&&rank===1){
    await tap("plan-meal")
    for(const [w,h] of [[1366,768],[1024,768],[390,844],[844,390]]){
     await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150)
     const sizes=await panel.locator(".recipe-tile [data-item-art], .craft-ingredient [data-item-art], .craft-upgrade-title [data-item-art]").evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect();return [b.width,b.height]}))
     assert(sizes.every(([w,h])=>w>10&&h>10&&Math.abs(w-h)<2),"Icon crop or stretching at "+w)
     await p.screenshot({path:output+"/"+mode+"-after-stove-"+w+".png"})
    }
    await p.setViewportSize({width:1366,height:768})
   }
   await close()
  }
 }
 const allItems=await p.evaluate(async()=>{
  const {catalog}=await import("/src/workshop.ts"),{default:raw}=await import("/src/workshop.private.json")
  const keys=[...Object.keys(raw.Sources),...catalog.filter(r=>!r.opens).map(r=>r.output)]
  lb.g.s.p.bag=Object.fromEntries(keys.map(k=>[k,3]))
  lb.g.s.storage={wood:2,scrap:3,berry:4,bat:1,meal:2}
  lb.g.s.work.quick=["sling","bat","axe","wood","berry","meal","cup","rope","stone","pick"]
  return keys
 })
 await tap("bag")
 for(let i=0;i<Math.ceil(allItems.length/24);i++){
  await scan('[data-do^="item-"]')
  if(i+1<Math.ceil(allItems.length/24))await tap("bagnext")
 }
 await p.screenshot({path:output+"/"+mode+"-after-bag.png"})
 await tap("equipmentGrid")
 const gearSeen=new Set()
 for(let i=0;i<100;i++){
  const ids=await panel.locator('[data-do^="selectgear-"]').evaluateAll(els=>els.map(e=>e.dataset.do.slice(11)))
  for(const k of ids){await expect(panel.locator('[data-do="selectgear-'+k+'"]'),k);gearSeen.add(k)}
  const next=panel.locator('[data-do="nextpage"]')
  if(!await next.isEnabled())break
  await next.click()
 }
 assert(gearSeen.size>10)
 await close()
 await p.evaluate(async()=>{const {prop}=await import("/src/content.ts"),s=lb.g.s;const site=prop("qa_art_chest","chest",s.p.f,s.p.x+1.3,s.p.z,1,.8);s.items.push(site);lb.cmd({type:"use",id:site.id})})
 await p.locator("aside:visible").waitFor()
 assert.match(await panel.innerText(),/Storage/)
 const storageKeys=await panel.locator("[data-item-art]").evaluateAll(els=>els.map(e=>e.dataset.itemArt))
 for(const k of allItems.filter(k=>Object.hasOwn(mapping,k)))assert(storageKeys.includes(k),"Storage "+k)
 await close()
 await tap("room");await tap("catalog")
 const furnishings=await p.evaluate(async()=>{const {furnishings}=await import("/src/furniture.ts");return furnishings})
 const freeSeen=new Set()
 const categories=await panel.locator('[data-do^="fcat-"]').evaluateAll(els=>els.map(e=>e.dataset.do))
 for(const category of categories){
  await tap(category)
  const ids=await panel.locator('[data-do^="freepick-"]').evaluateAll(els=>els.map(e=>e.dataset.do.slice(9)))
  for(const id of ids){const item=furnishings.find(f=>f.id===id);assert(item,id);await expect(panel.locator('[data-do="freepick-'+id+'"]'),item.kind);freeSeen.add(id)}
 }
 assert.equal(freeSeen.size,88)
 await p.screenshot({path:output+"/"+mode+"-after-furnishing.png"})
 await close()
 await p.evaluate(async()=>{
  const {prop}=await import("/src/content.ts"),s=lb.g.s
  const types=["bathtub","bed","board","coffee","sofa","dresser","moon","nightstand","plant","planter","cabinet","chest","toilet","stars","wardrobe","sink","rug","desk"]
  s.items=s.items.filter(i=>!/^bag[0-3]$/.test(i.id))
  for(const [index,kind] of types.entries())s.items.push(prop("qa_base_"+kind,kind,s.p.f,-9+index%6,1+Math.floor(index/6),.7,.7))
  for(let i=0;i<4;i++)s.items.push(prop("bag"+i,"seat",s.p.f,-7+i,5,.8,.8))
  s.items.push(prop("made_919","seat",s.p.f,-1,5,.94,.94))
 })
 await tap("room");await tap("move")
 for(const kind of ["bathtub","bed","board","coffee","sofa","dresser","moon","nightstand","plant","planter","cabinet","chest","toilet","stars","wardrobe","sink","rug","desk","bag0","bag1","bag2","bag3"]){
  const id=kind.startsWith("bag")?kind:"qa_base_"+kind
  await expect(panel.locator('[data-do="manage-'+id+'"]').locator("xpath=.."),kind)
 }
 await expect(panel.locator('[data-do="manage-made_919"]').locator("xpath=.."),"chair")
 await close()
 const quick=await p.locator("#tools [data-item-art]").evaluateAll(els=>els.map(e=>e.dataset.itemArt))
 for(const k of ["sling","bat","axe","wood","berry","meal","cup","rope","stone","pick"])assert(quick.includes(k),"Hotbar "+k)
 const missing=Object.keys(mapping).filter(k=>!observed.has(k))
 assert.deepEqual(missing,[])
 await p.evaluate(async()=>{await Promise.all(Array.from({length:5},(_,i)=>{const img=new Image;img.src="/opening/item-art-"+i+".webp";return img.decode()}))})
 assert.deepEqual(failures,[])
 console.log(mode,"verified",observed.size,"unique new item art mappings across recipes, upgrades, ingredients, inventory, storage, equipment, hotbar and furniture")
}finally{await browser.close()}
