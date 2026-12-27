import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {join} from "node:path"

// Observe the browser's own media events and the actual outgoing room commands.
// Keep the native promise, media clock and all responses and events intact.
export function observeRadio(){
  const events=window.radioEvents=[]
  // Read the latest delivered player state in the same event loop as "playing".
  // A console callback in the driver may run several room updates later.
  let floor,stair
  window.WebSocket=class extends WebSocket{
    constructor(...args){
      super(...args)
      if(this.url.includes("/world/socket/"))this.addEventListener("message",event=>{
        const message=JSON.parse(event.data)
        if(message.type==="snapshot"){
          floor=message.state.p.f
          stair=!!message.state.p.stair
        }else if(message.type==="delta"&&message.patch){
          const {remove,set}=message.patch.player
          if(remove.includes("stair"))stair=false
          if("stair" in set)stair=!!set.stair
          if("f" in set)floor=set.f
        }
      })
    }
  }
  const media=/\/opening\/(?:static\.wav|contact\.wav|stairs\.mp3|cue[2-8]\.wav)$/
  const meters=new WeakMap()
  // A passive analyser branch samples this clip only, upstream of the game mix.
  if(typeof AudioContext!=="undefined"){
    const source=AudioContext.prototype.createMediaElementSource
    AudioContext.prototype.createMediaElementSource=function(element){
      const node=source.call(this,element)
      if(element instanceof HTMLAudioElement){
        const meter=this.createAnalyser()
        node.connect(meter)
        meters.set(element,meter)
      }
      return node
    }
  }
  // Observe actual caption release, not the time the driver later inspects it.
  new MutationObserver(changes=>{
    for(const change of changes){
      const audio=window.radioMedia
      if(change.target.matches(".radio-line")&&change.target.hidden&&audio?.ended)
        events.push({type:"released",clip:audio.src.split("/").at(-1),at:performance.now(),graph:meters.get(audio)?.context.currentTime})
    }
  }).observe(document,{attributes:true,attributeFilter:["hidden"],subtree:true})
  window.Audio=class extends Audio{
    constructor(){
      super()
      for(const type of ["play","playing","timeupdate","ended","error","seeking","pause","waiting","stalled","abort"])this.addEventListener(type,event=>{
        if(!media.test(this.src))return
        window.radioMedia=this
        const meter=meters.get(this)
        let peak=0
        if(meter){
          const samples=new Float32Array(meter.fftSize)
          meter.getFloatTimeDomainData(samples)
          for(const value of samples)peak=Math.max(peak,Math.abs(value))
        }
        events.push({type,clip:this.src.split("/").at(-1),at:performance.now(),clock:Date.now(),stamp:event.timeStamp,time:this.currentTime,
          graph:meter?.context.currentTime,peak,duration:this.duration,ended:this.ended,muted:this.muted,code:this.error?.code,trusted:event.isTrusted})
        if(type==="playing"&&this.src.endsWith("/stairs.mp3"))window.landingStart??=[floor,stair]
      })
    }
    play(){
      if(this.src.endsWith("/opening/stairs.mp3"))window.stairRequest??=[floor,stair]
      if(media.test(this.src))events.push({type:"request",clip:this.src.split("/").at(-1),at:performance.now(),time:this.currentTime,graph:meters.get(this)?.context.currentTime})
      return super.play()
    }
  }
  const send=WebSocket.prototype.send
  WebSocket.prototype.send=function(data){
    if(typeof data==="string"&&this.url.includes("/world/socket/")){
      const message=JSON.parse(data)
      if(message.type==="action"&&message.action?.type==="broadcast")
        events.push({type:"receipt",cue:message.action.cue,at:performance.now(),graph:meters.get(window.radioMedia)?.context.currentTime})
    }
    return send.call(this,data)
  }
}

export async function radioDelivery(clients,origin,directory){
  const anonymous=await clients[0].context().browser().newContext({ignoreHTTPSErrors:true})
  try{
    for(const name of ["static.wav","contact.wav","cue2.wav","stairs.mp3"]){
      const url=origin+"/opening/"+name
      const denied=await anonymous.request.get(url,{headers:{Range:"bytes=0-15"},maxRedirects:0})
      assert.equal(denied.status(),401)
      assert.equal(denied.headers()["content-range"],undefined)
      const expected=readFileSync(join(directory,"opening",name))
      const signed=clients[0].context().request
      const full=await signed.get(url)
      assert.equal(full.status(),200)
      assert((await full.body()).equals(expected),"full audio changed")
      assert.equal(full.headers()["content-type"],name.endsWith(".wav")?"audio/wav":"audio/mpeg")
      await Promise.all(clients.map(async(p,i)=>{
        const offset=i*1024
        const response=await p.context().request.get(url,{headers:{Range:"bytes="+offset+"-"+(offset+511)}})
        assert.equal(response.status(),206)
        assert.equal(response.headers()["content-range"],"bytes "+offset+"-"+(offset+511)+"/"+expected.length)
        assert.equal(response.headers()["accept-ranges"],"bytes")
        assert((await response.body()).equals(expected.subarray(offset,offset+512)),"audio range changed")
      }))
      const beyond=await signed.get(url,{headers:{Range:"bytes="+expected.length+"-"}})
      assert.equal(beyond.status(),416)
      assert.equal(beyond.headers()["content-range"],"bytes */"+expected.length)
    }
  }finally{await anonymous.close()}
  console.log("Authenticated audio matched private inputs for all four clips, including four listener ranges, invalid offsets and anonymous denial")
}

export async function checkPlayback(page,clip){
  await page.waitForFunction(name=>radioEvents.some(e=>e.clip===name&&["ended","error"].includes(e.type)),clip,{timeout:45000})
    .catch(async error=>{
      const trace=await page.evaluate(name=>radioEvents.filter(e=>e.clip===name||e.type==="request").slice(-8),clip)
      console.error("Incomplete native media",clip,trace)
      throw error
    })
  await page.waitForFunction(name=>radioEvents.some(e=>e.clip===name&&e.type==="released"),clip,{timeout:15000})
  const events=await page.evaluate(()=>radioEvents)
  const track=events.filter(e=>e.clip===clip)
  const end=track.findLast(e=>e.type==="ended")
  const request=track.findLast(e=>e.type==="request"&&e.at<=end?.at)
  const output=track.find(e=>e.type==="released"&&e.at>=end?.at)
  const start=track.find(e=>e.type==="playing"&&e.at>=request?.at)
  assert(!track.some(e=>e.type==="error"),clip+" native error "+track.find(e=>e.code)?.code)
  assert(start?.trusted&&end?.trusted&&end.ended&&!start.muted&&!end.muted&&output,clip+" must play and naturally end")
  assert(Number.isFinite(end.duration)&&end.duration>0&&end.time>=end.duration-.1)
  assert(track.some(e=>e.type==="timeupdate"&&e.at>=start.at&&e.at<end.at&&e.trusted&&e.time>0&&e.time<end.duration))
  // GStreamer can render before JS receives play/playing. Time from the
  // synchronous request and also retain native playing-to-end media progress.
  assert(request&&track.some(e=>e.type==="play"&&e.trusted))
  const nativeMs=Math.round(end.at-request.at)
  const decoded=track.filter(e=>e.at>=request.at&&e.at<=end.at&&e.trusted&&e.peak>.0001)
  const peak=Math.max(0,...decoded.map(e=>e.peak))
  console.log("Native clock",clip,{nativeMs,first:start.time,last:end.time,duration:end.duration,peak})
  const elapsedMs=Math.round(output.at-request.at)
  if(request.graph!==undefined){
    assert(decoded.length>=2&&decoded.at(-1).graph-decoded[0].graph>end.duration*.5,clip+" missing sustained decoded samples")
    // Native decoder time can lead the render graph by one queue (measured
    // 1.109s on WPE). Neither that lead nor JS event delivery is playback
    // evidence: require a trusted full end, real samples and a full graph.
    assert(nativeMs>=end.duration*1000-1200,clip+" native end outside measured audio queue")
    assert(end.graph-request.graph>=end.duration-1.2,clip+" excessive unrendered tail")
    assert(output.graph-request.graph>=end.duration-.02,clip+" graph still draining")
  }else assert(nativeMs>=end.duration*1000-600,clip+" ended prematurely without graph")
  assert(elapsedMs>=(end.duration-request.time)*1000-600,
    clip+" ended prematurely "+JSON.stringify({nativeMs,elapsedMs,from:request.time,to:end.time,duration:end.duration}))
  const receipts=events.filter(e=>e.type==="receipt")
  if(clip==="cue2.wav"){
    assert.deepEqual(receipts.map(e=>e.cue),[2])
    assert(receipts[0].at>=end.at)
    assert(receipts[0].at-request.at>=end.duration*1000-600)
    if(request.graph!==undefined)assert(receipts[0].graph-request.graph>=end.duration-.02)
  }else if(clip==="stairs.mp3")assert.deepEqual(receipts,[])
  return {clip,playingAt:start.time,time:end.time,duration:end.duration,nativeMs,elapsedMs,peak,
    renderedMs:Math.round((output.graph-request.graph)*1000),samplePoints:decoded.length,
    receiptMs:receipts.length?Math.round(receipts[0].at-request.at):undefined,
    graphAtReceiptMs:receipts.length?Math.round((receipts[0].graph-request.graph)*1000):undefined,
    graphMs:Math.round((end.graph-request.graph)*1000),
    playingMs:Math.round(end.stamp-start.stamp),receipts:receipts.length,start:start.clock,end:end.clock}
}

export async function checkListeners(clients){
  const results=await Promise.all(clients.map((p,i)=>checkPlayback(p,i<2?"cue2.wav":"stairs.mp3")))
  const overlap=Math.min(...results.map(r=>r.end))-Math.max(...results.map(r=>r.start))
  console.log("Native four-listener playback",results.map(({start,end,...r})=>r),"overlap (ms)",overlap)
  assert(overlap>0,"four native playbacks must overlap")
}
