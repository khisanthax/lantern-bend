import {chromium} from "playwright"
import assert from "node:assert/strict"
const b=await chromium.launch({channel:"chrome"})
try{
 for(const mode of ["blocked","failed","stalled","keyboard"]){
  const p=await b.newPage()
  const errors=[]
  p.on("pageerror",e=>errors.push(e.message))
  await p.addInitScript(mode=>{
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
    if(this instanceof HTMLVideoElement){
     if(mode==="failed"){queueMicrotask(()=>this.dispatchEvent(new Event("error")));return Promise.resolve()}
     if(mode==="blocked"&&!window.once){window.once=true;return Promise.reject(new Error("No autoplay"))}
     if(mode==="stalled")return new Promise(()=>{})
    }
    return play.call(this)
   }
  },mode)
  await p.goto("http://127.0.0.1:5196/")
  if(mode==="blocked"){
   await p.getByRole("button",{name:"Play intro"}).click()
   await p.waitForFunction(()=>document.querySelector("dialog video")?.currentTime>0)
   await p.getByRole("button",{name:"Skip",exact:true}).click()
  }
  if(mode==="keyboard"){await p.getByRole("button",{name:"Skip",exact:true}).focus();await p.keyboard.press("Enter")}
  await p.waitForFunction(()=>window.lb?.view.items.size>0)
  assert.equal(await p.locator("dialog video").count(),0)
  assert.equal(await p.locator(".table-radio").count(),1)
  assert.deepEqual(errors,[])
  await p.close()
  console.log("intro",mode,"passed")
 }
}finally{await b.close()}
