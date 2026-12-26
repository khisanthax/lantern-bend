// Synthetic local game events, real Web Audio and private media. No live account.
import {chromium} from "playwright"
import assert from "node:assert/strict"
const b=await chromium.launch({channel:"chrome"})
try{
 const p=await b.newPage()
 await p.route("**/mix-test",r=>r.fulfill({contentType:"text/html",body:"<button>Play</button>"}))
 await p.goto("http://127.0.0.1:5196/mix-test")
 await p.evaluate(async()=>{
  const {fresh}=await import("/src/sim.ts")
  const {Radio}=await import("/src/radio.ts")
  const {Soundtrack}=await import("/src/audio.ts")
  const {gameOutput}=await import("/src/mix.ts")
  const state=fresh("normal")
  let wave=false
  const sound=new Soundtrack(()=>wave)
  const radio=new Radio(sound,()=>{},()=>{})
  state.p.xp.quest_radio=1
  state.p.bag.clean_water=0
  const door=state.items.find(i=>i.id==="front")
  Object.assign(state.p,{x:door.x,z:door.z-1})
  state.units.push({hp:10,x:door.x,z:door.z+1})
  document.querySelector("button").onclick=()=>{
   sound.unlock()
   const ctx=sound.context,output=gameOutput(ctx)
   const meter=ctx.createAnalyser(),data=new Float32Array(meter.fftSize)
   output.connect(meter)
   const stats=window.stats={voices:0,peak:0,breaks:0,hits:0}
   const tick=()=>{
    radio.update(state,{screen:()=>({x:22,y:22})},"fixture",false)
    sound.ambience(state,0)
    if(radio.audio.currentTime>.2&&!radio.audio.ended){
     meter.getFloatTimeDomainData(data)
     stats.peak=Math.max(stats.peak,...data.map(Math.abs))
     stats.voices=Math.max(stats.voices,sound.voices.active.size)
     stats.gain=output.gain.value
     if(!stats.hits){
      sound.effect("Swing")
      sound.impact(state,0,{x:door.x,z:door.z,dead:false})
      stats.hits=sound.defenses.playing.size
     }
     if(radio.audio.currentTime>1&&door.hp>0){
      door.hp=0
      wave=true
     }
     if(!door.hp)stats.breaks=Math.max(stats.breaks,sound.defenses.playing.size)
     stats.wave=sound.wave
     stats.time=radio.audio.currentTime
    }
   }
   tick()
   radio.requirements(state,{clean_water:1},"meal")
   setInterval(tick,30)
  }
 })
 await p.locator("button").first().click()
 await p.waitForTimeout(4600)
 const s=await p.evaluate(()=>stats)
 console.log(s)
 assert(s.voices&&s.hits&&s.breaks&&s.peak>0&&s.gain<.25&&s.wave&&s.time>2)
}finally{await b.close()}
