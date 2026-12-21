import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const wk=process.argv.includes("webkit"),b=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome",args:["--autoplay-policy=no-user-gesture-required"]})
try{
 for(const action of ["skip","complete","reduced"]){
  const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:action==="reduced"?"reduce":"no-preference"})
  await p.addInitScript(()=>{
   window.transitions=[]
   new MutationObserver(()=>{
    const d=document.querySelector(".intro-film")
    if(d&&!transitions.some(x=>x.class===d.className))transitions.push({class:d.className,t:performance.now(),time:d.querySelector("video")?.currentTime,duration:d.querySelector("video")?.duration})
   }).observe(document,{attributes:true,subtree:true,childList:true,attributeFilter:["class"]})
  })
  await p.goto("http://127.0.0.1:5196")
  const dialog=p.locator(".intro-film")
  await dialog.waitFor()
  if(action==="complete"){
    const movie=p.locator(".intro-film video")
    const play=p.getByRole("button",{name:"Play intro"})
    if(await play.isVisible())await play.tap()
    await p.waitForFunction(()=>document.querySelector(".intro-film video")?.currentTime>0.4,null,{timeout:10000})
    await dialog.waitFor({state:"detached",timeout:40000})
  }else{
    await dialog.getByRole("button",{name:"Skip"}).tap()
    await dialog.waitFor({state:"detached",timeout:25000})
  }
  await p.waitForFunction(()=>window.lb&&!lb.view.init)
  const stages=await p.evaluate(()=>transitions)
  const fade=stages.find(x=>x.class.includes("intro-finishing")),reveal=stages.find(x=>x.class.includes("intro-reveal"))
  assert(fade)
  if(action!=="reduced"){assert(reveal);assert(reveal.t-fade.t>=450)}
  if(action==="complete")assert(fade.duration-fade.time<1,"Natural playback reached the end")
  assert.equal(await p.locator("video").count(),0)
  console.log(action,stages.map(x=>[x.class,Math.round(x.t)]))
  await p.close()
 }
}finally{await b.close()}
