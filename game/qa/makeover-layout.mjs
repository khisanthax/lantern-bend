// Disposable local preview. No saved player data or live connections.
import {webkit,chromium} from "playwright"
import {mkdirSync} from "node:fs"
import assert from "node:assert/strict"
const out=".work/layout"
mkdirSync(out,{recursive:true})
const origin="http://127.0.0.1:"+(Number(process.argv[2])||5267)
const wk=process.argv.includes("webkit")
const browser=await (wk?webkit.launch():chromium.launch({channel:"chrome"}))
try{
 for(const [width,height] of wk?[[390,844],[844,390],[768,1024],[1024,768]]:[[1366,768],[360,760],[760,360]]){
   const touch=width!==1366,tag=(wk?"wk":"chrome")+"-"+width
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:touch?2:1,isMobile:touch})
   const errors=[]
   p.on("pageerror",e=>errors.push(e.message))
   await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
   await p.goto(origin);await p.waitForFunction(()=>window.lb&&!lb.view.init)
   await p.evaluate(()=>Object.assign(lb.g.s.p.bag,{wood:250000,stone:100,fiber:120,berry:50,axe:1,clean_water:25,meal:5,fabric:7,resin:20,iron:50,coal:10,rope:8,apple:4,scrap:5,pick:1,sling:1,bat:1,raw_water:10,nuts:3,gear:4,hide:2,flour:50,potato:5,sugar:2,milk:1,glass:9,tomato:4}))
   const button=id=>p.locator('[data-do="'+id+'"]:visible').first()
   const hit=async el=>touch?el.tap({timeout:5500}):el.click({timeout:5500})
   const open=async id=>{
     if(!await button(id).isVisible()){
       await hit(p.getByRole("button",{name:"Actions",exact:true}))
       await hit(p.locator('.touch-wheel:visible [data-radial-action="'+id+'"]'))
     }else await hit(button(id))
   }
   const shot=async name=>{
     await p.waitForTimeout(230)
     await p.screenshot({path:out+"/"+tag+"-"+name+".png"})
     assert(await p.evaluate(()=>{const e=document.querySelector('aside:not([hidden])');return !e||e.scrollWidth<=e.clientWidth+2}),tag+" "+name+" horizontal overflow")
   }
   await open("bag")
   await shot("bag")
   await hit(button("item-wood"))
   assert.equal(await button("item-wood").getAttribute("aria-pressed"),"true")
   assert.equal(await p.locator("aside .tile:has([data-do=item-wood]) b").textContent(),"250000")
   await hit(button("bagnext"));await shot("page2");await hit(button("bagprev"))
   await hit(button("equipmentGrid"));await shot("gear")
   await hit(button("backpackGrid"));await hit(button("close"))
   await open("room");await shot("request")
   await hit(button("makeover-request"))
   await p.locator('#makeover[data-makeover-phase="active"]').waitFor({timeout:4000})
   const frozen=await p.evaluate(()=>lb.g.s.tick)
   await open("room");await shot("decorating")
   await hit(button("catalog"));await shot("catalog")
   await hit(button("close"))
   await hit(button("makeover-resume"));await shot("countdown")
   await p.waitForTimeout(1100);assert.equal(await p.evaluate(()=>lb.g.s.tick),frozen)
   await p.waitForFunction(t=>lb.g.s.tick>t,frozen,{timeout:7000})
   assert.equal(await p.evaluate(()=>lb.g.s.p.bag.wood),250000)
   assert.deepEqual(errors,[])
   console.log(tag,"pagination, counts, equipment, Room and resumed game passed")
   await p.close()
 }
}finally{await browser.close()}
