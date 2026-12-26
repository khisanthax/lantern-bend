import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const tablet=process.argv.includes("webkit")
const b=await (tablet?webkit:chromium).launch(tablet?{}:{channel:"chrome"})
try{
 const page=await b.newPage({viewport:{width:1024,height:768},hasTouch:true})
 const errors=[]
 page.on("pageerror",e=>errors.push(e.message))
 await page.addInitScript(()=>{
   window.calls=[]
   window.Audio=class extends Audio{
     constructor(){super();this.addEventListener("playing",()=>{
       if(this.src.includes("/opening/")){window.voice=this;calls.push([this.src.split("/").pop(),performance.now()])}
     })}
   }
 })
 await page.goto("http://127.0.0.1:5196/")
 await page.getByText("Skip",{exact:true}).tap()
 await page.waitForFunction(()=>window.lb&&!lb.view.init)
 const start=await page.evaluate(()=>performance.now())
 await page.waitForFunction(()=>window.voice?.currentTime>.9&&voice.src.endsWith("contact.wav"),null,{timeout:13000})
 const read=()=>page.evaluate(()=>[...document.querySelectorAll(".table-radio b")].map(e=>getComputedStyle(e).opacity))
 const a=await read()
 await page.waitForTimeout(350)
 const c=await read()
 const status=await page.evaluate(()=>({calls,track:document.querySelector("#quest-tracker").innerText,caption:document.querySelector(".radio-line").innerText,walk:!!lb.g.s.p.xp.done_walk,camera:!!lb.g.s.p.xp.done_camera}))
 console.log("idle",status,a,c,"delay",status.calls[0][1]-start)
 assert.match(status.track,/radio/i)
 assert.ok(!status.walk&&!status.camera&&status.caption)
 assert.equal(a.length,3)
 assert.ok(a.every((v,i)=>v!==c[i]))
 assert.ok(Math.abs(status.calls[0][1]-start-5000)<900)
 await page.screenshot({path:".work/radio-idle-"+(tablet?"tablet":"chrome")+".png"})
 await page.waitForFunction(()=>calls.filter(x=>x[0]==="contact.wav").length===2,null,{timeout:40000})
 await page.locator(".table-radio").tap()
 await page.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
 assert(await page.evaluate(()=>!voice.paused&&voice.src.endsWith("contact.wav")))
 await page.waitForFunction(()=>lb.g.s.p.xp.quest_radio&&voice.ended&&voice.paused&&document.querySelector(".radio-line").hidden)
 await page.waitForTimeout(6500)
 assert.ok(await page.evaluate(()=>voice.paused&&calls.filter(x=>x[0]==="contact.wav").length===2))
 assert.deepEqual(errors,[])
 console.log("Repeat, pickup and silence passed")
}finally{await b.close()}