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
 const sound={silent:false,duck(){}}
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
 voice.onplaying=()=>played.push(voice.src.split("/").at(-1))
 document.querySelector("button").onclick=()=>{
  if(window.AudioContext&&!sound.context){
   const ctx=sound.context=new AudioContext()
   scope=ctx.createAnalyser();samples=new Float32Array(scope.fftSize)
   const pan=ctx.createStereoPanner.bind(ctx)
   ctx.createStereoPanner=()=>{const node=pan();node.connect(scope);return node}
   ctx.resume()
  }
  reset()
  peak=0;seen.clear();trigger(window.cue)
 }
 Object.assign(window,{state,receipts,played,trigger,reset,radio,sound,read:n=>({meter:!!scope,peak,missing:broadcasts[n].lines.filter(([at,t])=>!seen.has(t)).length,played:played.slice(),receipts:receipts.slice()})})
 setInterval(update,20)
})
for(let n=2;n<=8;n++){
 await p.evaluate(n=>window.cue=n,n)
 await p.getByRole("button",{name:"Start"}).click()
 await p.waitForFunction(n=>voice.ended&&played.length>=n-1,n,{timeout:18000}).catch(async e=>{console.log(errors,await p.evaluate(n=>[read(n),voice.error?.message,voice.readyState,voice.currentTime,voice.canPlayType("audio/wav"),sound.context?.state],n));throw e})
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
await p.evaluate(()=>radio.replay(state))
await p.waitForFunction(()=>played.length===8)
assert.equal(await p.evaluate(()=>receipts.length),7)
assert.deepEqual(errors,[])
console.log("All seven complete with captions, automatic suppression and manual replay")
}finally{await b.close()}
