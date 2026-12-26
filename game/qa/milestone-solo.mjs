import {chromium} from "playwright"
import {route} from "./milestone-late.mjs"
if(process.argv.length<3)throw Error("Supply paths to the generated disposable checkpoints")
const b=await chromium.launch({channel:"chrome"})
try{
 for(const name of process.argv.slice(2)){
 const p=await b.newPage({hasTouch:true,viewport:{width:1280,height:800}})
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 p.on("dialog",d=>d.accept())
 await p.goto("http://127.0.0.1:5196/")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 await p.locator('[data-do=menu]:visible').first().click()
 for(const n of [2,9,10])await p.locator('[data-do=drawer'+n+']:visible').first().click()
 const chooser=p.waitForEvent("filechooser")
 await p.locator('[data-do=import]:visible').first().click()
 await (await chooser).setFiles(name)
 await p.waitForTimeout(800)
 console.log(await p.evaluate(()=>[document.querySelector("#toast")?.textContent,lb.g.s.p.xp.done_radio,lb.g.s.p.x,document.querySelector("aside")?.textContent?.slice(0,65)]))
 await p.waitForFunction(()=>lb.g.s.p.xp.done_radio,null,{timeout:3000})
 await route(p,()=>p.evaluate(()=>lb.g.s))
 console.log("finish",name)
 await p.close()
 }
}finally{await b.close()}