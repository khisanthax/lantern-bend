// Isolated browser media fixture. No account, live site or storage access.
import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
const tablet=process.argv.includes("webkit")
const b=await (tablet?webkit:chromium).launch(tablet?{}:{channel:"chrome"})
try{
const p=await b.newPage({viewport:tablet?{width:1024,height:768}:{width:1366,height:768},hasTouch:tablet})
const errors=[]
p.on("pageerror",e=>errors.push(e.message))
await p.route("**/qa-broadcast",r=>r.fulfill({contentType:"text/html",body:'<button>Start</button>'}))
await p.goto("http://127.0.0.1:5196/qa-broadcast")
await p.evaluate(async()=>{
 const {Radio}=await import("/src/radio.ts")
 const {fresh,Game}=await import("/src/sim.ts")
 const {day,T,B}=await import("/src/content.ts")
 const {seedSites}=await import("/src/forage.ts")
 const {landingOn}=await import("/src/house.ts")
 const {broadcasts}=await import("/src/broadcasts.private.ts")
 const Native=Audio
 window.Audio=class extends Native{constructor(){super();window.voice=this}}
 const {Soundtrack}=await import("/src/audio.ts")
 const {gameOutput}=await import("/src/mix.ts")
 let wave=false
 const sound=new Soundtrack(()=>wave)
 const mix=[]
 const sample=()=>{const ctx=sound.context;if(ctx)mix.push([wave,gameOutput(ctx).gain.value,sound.wave])}
 Object.assign(window,{mix,change:value=>{wave=value},sample})
 const state=fresh("normal"),g=new Game(state)
 seedSites(state)
 const receipts=[],played=[],seen=new Set()
 const radio=new Radio(sound,()=>{},cue=>{receipts.push(cue);g.command({type:"broadcast",cue})})
 const p=state.p
 p.xp.quest_radio=1;p.bag.clean_water=0
 const view={reduced:false,height:0,screen:()=>({x:20,y:20})}
 const line=document.querySelector(".radio-line")
 let helper=false,world="A",peak=0,scope,samples
 function update(){
  radio.update(state,view,world,false,helper)
  if(!line.hidden)seen.add(line.lastElementChild.textContent)
  if(scope){scope.getFloatTimeDomainData(samples);for(const v of samples)peak=Math.max(peak,Math.abs(v))}
 }
 function reset(){
  world+="a";state.time=0;state.day=1;state.carry=""
  p.x=-4;p.z=-1
  update()
 }
 function trigger(n){
  if(n===2)Object.assign(p,landingOn(state,0))
  if(n===3){state.carry="shelf";radio.hint("Clear space beside the opening first",state)}
  if(n===4){p.z=9;radio.hint("Chop! 2 more",state)}
  if(n===5)radio.requirements(state,{clean_water:1,berry:3},"meal")
  if(n===6)radio.requirements(state,{scrap:1},"nails")
  if(n===7)radio.requirements(state,{nails:1},"tool_rack")
  if(n===8){state.day=3;state.time=day-T*Math.max(...B.clock.waveWarningsBeforeDusk)}
  update()
 }
 voice.addEventListener("playing",()=>played.push(voice.src.split("/").at(-1)))
 document.querySelector("button").onclick=()=>{
  sound.unlock()
  if(sound.context&&!scope){
   const ctx=sound.context
   scope=ctx.createAnalyser();samples=new Float32Array(scope.fftSize)
   const pan=ctx.createStereoPanner.bind(ctx)
   ctx.createStereoPanner=()=>{const node=pan();node.connect(scope);return node}
   ctx.resume()
  }
  reset()
  peak=0;seen.clear();trigger(window.cue)
 }
 Object.assign(window,{clock:{day,T,B},rejoin:()=>{world+="r";update()},state,receipts,played,trigger,reset,radio,sound,read:n=>({meter:!!scope,peak,missing:broadcasts[n].lines.filter(([at,t])=>!seen.has(t)).length,played:played.slice(),receipts:receipts.slice()})})
 setInterval(update,20)
})
for(let n=2;n<=8;n++){
 await p.evaluate(n=>window.cue=n,n)
 await p.getByRole("button",{name:"Start"}).click()
 if(n===2){
   await p.waitForFunction(()=>voice.currentTime>.6)
   assert.equal(await p.evaluate(()=>receipts.length),0)
   await p.evaluate(()=>{
     state.p.xp.done_stairs=1
     sound.ambience(state,0)
     sound.effect("Swing")
     sound.impact(state,0,{...state.p,dead:false})
     sample();change(true)
   })
   await p.waitForTimeout(750)
   await p.evaluate(()=>{sample();change(false)})
   await p.waitForTimeout(1050)
   const levels=await p.evaluate(()=>{sample();return mix})
   console.log("Dialogue mix",levels)
   if(levels.length){
     assert.deepEqual(levels.map(x=>x[2]),[false,true,false])
     assert(levels.every(x=>x[1]<.25))
   }
   await p.evaluate(()=>delete state.p.xp.done_stairs)
 }
 await p.waitForFunction(n=>voice.ended&&!radio.clip&&played.length>=n-1,n,{timeout:18000}).catch(async e=>{console.log(errors,await p.evaluate(n=>[read(n),voice.error?.message,voice.readyState,voice.currentTime,voice.canPlayType("audio/wav"),sound.context?.state],n));throw e})
 const result=await p.evaluate(n=>read(n),n)
 console.log(n,result.peak,result.missing,result.played.at(-1))
 assert.equal(result.played.at(-1),"cue"+n+".wav")
 assert.equal(result.missing,0)
 if(result.meter)assert.ok(result.peak>.01)
 else console.log("Web Audio unavailable, media playback only")
 assert.equal(result.receipts.length,n-1)
 await p.evaluate(n=>{if(n!==8)reset();trigger(n)},n)
 await p.waitForTimeout(180)
 assert.equal(await p.evaluate(()=>played.length),n-1)
}
await p.evaluate(()=>{
 // Simulate a return with persisted radio_last, without an automatic emergency edge.
 rejoin()
 radio.replay(state)
})
await p.waitForFunction(()=>played.length===8&&voice.ended&&!radio.clip)
assert.equal(await p.evaluate(()=>receipts.length),7)
await p.evaluate(()=>{reset();delete state.p.xp.radio_b;sound.toggleSound();trigger(2)})
await p.waitForFunction(()=>voice.src.endsWith("cue2.wav")&&voice.ended&&!radio.clip,null,{timeout:20000})
assert.equal(await p.evaluate(()=>receipts.length),7)
await p.waitForTimeout(4200)
assert.equal(await p.evaluate(()=>played.length),9)
await p.evaluate(()=>sound.toggleSound())
await p.waitForFunction(()=>played.length===10&&voice.ended&&!radio.clip,null,{timeout:16000})
assert.equal(await p.evaluate(()=>receipts.length),8)
// Deny initial play, a gesture and visibility recovery. Never credit silence.
await p.evaluate(()=>{
 reset()
 delete state.p.xp.radio_e
 const play=voice.play.bind(voice)
 window.attempts=0
 voice.play=()=>++attempts<=3?Promise.reject(new DOMException("Gesture required","NotAllowedError")):play()
 trigger(5)
})
await p.waitForFunction(()=>attempts===1)
await p.waitForFunction(()=>document.querySelector(".radio-line").hidden&&radio.blockedCue===5,null,{timeout:20000})
await p.keyboard.press("ArrowLeft")
await p.waitForFunction(()=>attempts===2&&radio.retry)
await p.evaluate(()=>{
 Object.defineProperty(document,"hidden",{configurable:true,value:true})
 document.dispatchEvent(new Event("visibilitychange"))
 Object.defineProperty(document,"hidden",{configurable:true,value:false})
 document.dispatchEvent(new Event("visibilitychange"))
 delete document.hidden
})
await p.waitForFunction(()=>attempts===3&&radio.retry)
assert.equal(await p.evaluate(()=>receipts.length),8)
await p.keyboard.press("ArrowRight")
await p.waitForFunction(()=>attempts===4&&voice.ended&&!radio.clip,null,{timeout:20000})
assert.equal(await p.evaluate(()=>receipts.length),9)
// A snapshot at an existing wave warning is not a new trigger.
const priorPlays=await p.evaluate(()=>played.length)
await p.evaluate(()=>{
 reset()
 delete state.p.xp.radio_h
 state.day=3
 const {day,T,B}=window.clock
 state.time=day-T*Math.max(...B.clock.waveWarningsBeforeDusk)
 rejoin()
})
await p.waitForTimeout(400)
assert.equal(await p.evaluate(()=>played.length),priorPlays)
assert.equal(await p.evaluate(()=>receipts.length),9)
assert.deepEqual(errors,[])
console.log("All seven complete with captions, automatic suppression and manual replay")
}finally{await b.close()}
