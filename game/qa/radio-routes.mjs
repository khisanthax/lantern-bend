import {chromium} from "playwright"
import assert from "node:assert/strict"
const browser=await chromium.launch({channel:"chrome",args:["--autoplay-policy=no-user-gesture-required"]})
try{
 for(const scenario of ["simultaneous","early","static","contact","idle","muted","blocked","cleared","pickup","return","emergency"]){
  if(process.argv.length>2&&!process.argv.slice(2).includes(scenario))continue
  console.log("begin",scenario)
  const p=await browser.newPage({viewport:{width:1024,height:768}})
  const errors=[]
  p.on("pageerror",e=>{console.error(e.stack);errors.push(e.message)})
  p.setDefaultTimeout(20000)
  await p.addInitScript(scenario=>{
   sessionStorage.setItem("lb-opening-v2","seen")
   window.clips=[]
   const Old=window.Audio
   window.Audio=class extends Old{
    constructor(){super();window.table=this;this.addEventListener("playing",()=>{
      if(this.src.endsWith("stairs.mp3"))window.warningStart={floor:lb.g.s.p.f,flight:!!lb.g.s.p.stair}
    })}
    play(){
     window.clips.push({file:this.src.split('/').at(-1),time:Math.round(performance.now()),muted:this.muted})
     if(scenario==="blocked")return Promise.reject(new Error("blocked"))
     return super.play()
    }
   }
  },scenario)
  await p.goto("http://127.0.0.1:5196/")
  await p.waitForFunction(()=>window.lb&&!lb.view.init)
  const tap=id=>p.locator('[data-do="'+id+'"]:visible').first().click()
  if(scenario==="muted"){for(const id of ["menu","drawer5","drawer7","quiet","close"])await tap(id)}
  if(scenario==="cleared")await p.evaluate(()=>lb.g.s.work.practiceHp=[0,0,0])
  if(["contact","idle","pickup","blocked"].includes(scenario)){
    await p.waitForFunction(()=>!lb.view.init&&lb.g.s.tick>5);await p.keyboard.down("d");await p.waitForFunction(()=>lb.g.s.p.xp.done_walk&&lb.g.s.p.x>-3.4);await p.keyboard.up("d")
    await tap("journal");await tap("jtab-Upcoming");await tap("jdetail-camera");await tap("skipcamera")
    await p.waitForFunction(()=>clips.length>=2,null,{timeout:6000}).catch(async e=>{console.log(await p.evaluate(()=>[lb.g.s.p.xp,clips,document.querySelector("aside").hidden]));throw e})
    if(scenario==="idle")await p.waitForFunction(()=>table.ended)
  }
  if(scenario==="pickup"){
    await p.locator(".table-radio").click()
    await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
    assert(await p.evaluate(()=>!table.paused&&table.currentTime>0&&table.src.endsWith("contact.wav")))
    await p.waitForFunction(()=>table.ended&&table.paused)
    assert.equal(await p.evaluate(()=>clips.filter(c=>c.file==="contact.wav").length),1)
    await tap("stairs-main")
    await p.waitForFunction(()=>lb.g.s.p.f===1&&!lb.g.s.p.stair)
  }else{
    if(scenario==="static"){
      // Enter the landing radius during the initial static burst.
      await p.evaluate(()=>{const g=lb.g;Object.assign(g.s.p,{x:1,z:1.25});g.learn("walk");g.command({type:"lesson",key:"skip"})})
      await p.waitForFunction(()=>clips.length===1)
    }
    if(scenario==="simultaneous"){
      await p.evaluate(()=>{const s=lb.g.s;s.day=3;s.time=1500*20;s.p.xp.radio_warned=1})
      await p.waitForFunction(()=>document.querySelector(".radio-line").textContent.includes("coming"))
      assert(!await p.evaluate(()=>clips.some(e=>e.file==="stairs.mp3")))
      assert.deepEqual(errors,[])
      await p.close()
      console.log("same-frame emergency wins")
      continue
    }
    await tap("stairs-main")
    await p.waitForFunction(()=>lb.g.s.p.xp.radio_warned,null,{timeout:11000}).catch(async err=>{console.log(await p.evaluate(()=>[lb.g.s.p.x,lb.g.s.p.z,lb.g.s.p.xp,lb.g.s.p.intent,lb.g.s.tick,lb.g.s.paused,lb.g.s.p.path.length,document.visibilityState,document.querySelector("#toast").innerText,clips]));throw err})
    await p.waitForFunction(()=>!document.querySelector(".radio-line").hidden)
    if(scenario==="muted")assert(await p.evaluate(()=>table.muted))
    if(scenario==="emergency"){
      await p.evaluate(()=>{lb.g.s.day=3;lb.g.s.time=1500*20})
      await p.waitForFunction(()=>document.querySelector(".radio-line").textContent.includes("coming")&&table.paused)
    }
    await p.waitForFunction(()=>lb.g.s.p.f===1&&!lb.g.s.p.stair)
    if(scenario==="return"){
      await tap("stairs-main")
      await p.waitForFunction(()=>!lb.g.s.p.f&&!lb.g.s.p.stair)
      await p.locator(".table-radio").click()
      await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio&&table.paused)
      assert(await p.locator(".radio-line").isHidden())
    }
    if(scenario==="blocked")await p.waitForFunction(()=>document.querySelector(".radio-line").hidden)
    if(scenario==="early"){
      await tap("stairs-main");await p.waitForFunction(()=>!lb.g.s.p.f&&!lb.g.s.p.stair)
      await tap("stairs-main");await p.waitForFunction(()=>lb.g.s.p.f===1&&!lb.g.s.p.stair)
    }
  }
  const entries=await p.evaluate(()=>clips)
  const start=await p.evaluate(()=>window.warningStart)
  if(["early","static","contact","idle","return"].includes(scenario))assert.deepEqual(start,{floor:0,flight:false})
  console.log(scenario,JSON.stringify(entries),start)
  assert.equal(entries.filter(e=>e.file==="stairs.mp3").length,["cleared","pickup"].includes(scenario)?0:1)
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await browser.close()}