import {ingredientCount} from "./workshop"
import type {Item} from "./content"
import {broadcasts} from "./broadcasts.private"
import {behind} from "./defense"
import {get} from "./sim"
import {readySite} from "./yard"
import {landingOn} from "./house"
import {day,T,B} from "./content"
import {radioPosition,type State} from "./sim"
import {upstairsResidents} from "./upstairs"
import type {View} from "./view"
import type {Soundtrack} from "./audio"

type Clip="static"|"contact"|"stairs"
const duration={static:.72,contact:12.322,stairs:14.922}
const lines:Record<Clip,[number,string][]>={
 static:[[0,"[Radio static]"]],
 contact:[[0,"[Radio static]"],[.5,"Hello?"],[1.7,"Hello, can you hear me?"],[3.1,"Please, over here on the table."],[4.8,"Pick me up."],[6,"Please, just pick me up and keep me with you."],[9.4,"You’re going to need me."],[11.4,"[Radio static]"]],
 stairs:[[0,"[Radio static]"],[.7,"Wait! Stop! Don’t go up there without me."],[3.1,"Please. I’m right here on the table."],[5.85,"Pick me up first."],[7.15,"It knows you’re in the house now."],[9.5,"If you go up those stairs alone…"],[11.8,"you won’t come back down."],[14,"[Radio static]"]]
}
const help=["","","Wait… there’s something upstairs. Make sure you’re ready. You’re not alone.",
"Carry it close to the kitchen window. Now choose Barricade.",
"Look down. Pick up loose wood first. Save your axe for the trees.",
"Three berries and clean water. Boil a cup at the stove first.",
"Try the abandoned cars or the salvage piles near the other houses.",
"Make nails at the workbench. One piece of scrap is enough.",
"They’re coming. Get inside. Keep one way out."]
const receipt=(n:number)=>"radio_"+"abcdefgh"[n-1]
function available(s:State,id:string){
 const item=get(s,id)
 return !!item&&item.on&&item.gone<0&&(s.work?.depleted[id]||0)<=s.day
}
export function relevant(s:State,n:number,helper=false){
 const p=s.p,x=p.xp,b=p.bag
 if(!x.quest_radio||s.slot!=="normal"||p.dead)return false
 switch(n){
  case 2:return !x.done_stairs&&upstairsResidents(s).length>0
  case 3:return !helper&&!x.done_window&&!p.f&&get(s,s.carry)?.kind==="bookcase"&&!behind(s,get(s,"window"))
  case 4:return !x.done_gather&&!p.f&&s.items.some(i=>i.kind==="supply_wood"&&/^supply_(starter_yard|home)_/.test(i.id)&&readySite(s,i)&&Math.hypot(i.x-p.x,i.z-p.z)<16)
  case 5:return !x.done_cook&&!b.clean_water
  case 6:return !x.done_scrap&&!b.scrap&&available(s,"supply_abandoned_cars_scrap")&&available(s,"supply_residential_salvage_scrap")
  case 7:return !helper&&!x.done_upgrade&&!b.nails
  case 8:return s.day%3===0&&s.time>=day-T*Math.max(...B.clock.waveWarningsBeforeDusk)&&s.time<day&&!s.wave
  default:return false
 }
}
export class Radio {
 private marker=document.createElement("button")
 private caption=document.createElement("div")
 private audio=new Audio()
 private outputStart=0
 private drain?:()=>void
 private pan?:StereoPannerNode
 private volume?:GainNode
 private clip?:Clip
 private began=0
 private next=Infinity
 private until=0
 private text=""
 private seen=new Set<number>()
 private silentCues=new Set<number>()
 private wasSilent=false
 private retry=false
 private blockedCue=0
 private state?:State
 private lastMediaTime=0
 private progressedAt=0
 private audible=false
 private carried=0
 private request=0
 private requestedAt=0
 private searching=0
 private struggle=0
 private checkAt=0
 private world=""
 private callAt=Infinity
 private quietUntil=0
 private warned=false
 private owned=false
 private returning=false
 private wave=false
 private warning=0
 private emergency=0
 private last=0
 private lastCue=0
 replay(s:State){if(this.owned&&this.lastCue)this.broadcast(this.lastCue,s,true,this.helper)}
 get replayable(){return this.owned&&!!this.lastCue}
 private epoch=0
 private paused=0
 private arrow=document.createElement("span")
 private helper=false
 constructor(private sound:Soundtrack,pick:()=>void,private remember:(cue:number)=>void){
   this.marker.className="table-radio"
   this.marker.setAttribute("aria-label","Pick up radio")
   this.marker.title="Radio"
   this.marker.innerHTML='<span aria-hidden="true"><b>)</b><b>)</b><b>)</b></span><i></i>'
   this.marker.onclick=pick
   this.caption.className="radio-line"
   this.caption.role="status"
   this.caption.append(this.arrow,document.createElement("span"))
   this.caption.hidden=this.marker.hidden=true
   document.body.append(this.marker,this.caption)
   document.addEventListener("visibilitychange",()=>{
     if(document.hidden){this.paused=performance.now();this.audio.pause()}
     else if(this.paused){
       const dt=performance.now()-this.paused
       this.paused=0;this.progressedAt+=dt;this.began+=dt;this.next+=dt;this.callAt+=dt;this.until+=dt
       if(this.clip)this.tryPlayback()
     }
   })
   const resume=()=>{
     if(document.hidden)return
     if(this.blockedCue&&!this.clip&&this.state){
       const cue=this.blockedCue
       this.blockedCue=0
       if(this.lastCue===cue&&!this.sound.silent&&!this.state.p.xp[receipt(cue)])this.broadcast(cue,this.state,true,this.helper)
       return
     }
     if(!this.retry||!this.clip)return
     this.tryPlayback()
   }
   window.addEventListener("pointerdown",resume)
   window.addEventListener("keydown",resume)
   window.addEventListener("pagehide",()=>this.stop())
 }
 private tryPlayback(){
   if(this.drain)return
   const id=this.epoch
   this.retry=false
   if(this.audio.currentTime===0)this.outputStart=this.volume?.context.currentTime??0
   void this.audio.play().catch(()=>{
     if(this.epoch===id&&this.clip&&this.audio.paused)this.retry=true
   })
 }
 private stop(){
   this.epoch++
   this.retry=false
   this.audio.onended=null
   this.audio.onplaying=null
   this.drain=undefined
   this.returning=false
   this.audio.pause()
   if(this.carried||this.owned&&this.clip)this.quietUntil=performance.now()+3500
   if(this.clip)this.sound.duck(false)
   this.carried=0
   this.clip=undefined
   this.next=Infinity
   this.until=0
   this.caption.hidden=true
   this.marker.classList.remove("calling")
 }
 private play(clip:Clip,cue=0){
   this.stop()
   const id=this.epoch
   this.carried=cue;this.clip=clip;this.lastMediaTime=0;this.progressedAt=this.began=performance.now()
   const ctx=this.sound.context
   const warning=clip==="stairs"&&this.audio.src.endsWith("/opening/stairs.mp3")&&!this.audio.error&&!this.audio.currentTime
   if(ctx&&!this.volume){
     this.volume=ctx.createGain()
     this.pan=ctx.createStereoPanner()
     ctx.createMediaElementSource(this.audio).connect(this.volume).connect(this.pan).connect(ctx.destination)
   }
   this.outputStart=ctx?.currentTime??0
   this.audio.muted=this.sound.silent
   if(cue&&this.volume&&this.pan){this.volume.gain.value=1;this.pan.pan.value=0}
   this.audio.volume=1
   if(!warning)this.audio.src=cue?"/opening/cue"+cue+".wav":"/opening/"+clip+(clip==="stairs"?".mp3":".wav")
   this.audible=false
   this.audio.onplaying=event=>{
     if(event.isTrusted&&this.epoch===id&&!this.audio.muted&&(!ctx||ctx.state==="running"))this.audible=true
   }
   this.audio.onended=event=>{
     // A stale event, failed decode or partial stream is not a completed broadcast.
     const {ended,error,currentTime,duration}=this.audio
     if(this.epoch!==id||!event.isTrusted||!ended||error||!Number.isFinite(duration)||duration<=0||currentTime<duration-.1)return
     // WebKit/GStreamer can emit ended while the final audio is still queued
     // in the media source. Keep the line and ducking until the audio graph
     // has rendered the clip. Only this native completion can arm the drain.
     this.drain=()=>{
       if(document.hidden||this.epoch!==id)return
       if(ctx?.state==="running"&&ctx.currentTime-this.outputStart<duration)return
       if(cue&&this.audible&&!this.audio.muted&&!this.sound.silent&&(!ctx||ctx.state==="running")){
         if(!this.seen.has(cue)){
           this.seen.add(cue)
           this.remember(cue)
         }
       }else if(cue)this.silentCues.add(cue)
       this.finish()
     }
     this.drain()
   }
   if(!this.sound.silent)this.sound.duck(clip!=="static")
   this.tryPlayback()
 }
 private finish(){
   const intro=this.clip==="static"&&this.returning
   this.stop()
   this.returning=false
   if(intro)this.play("contact")
   else if(!this.owned)this.next=performance.now()+4000+4000*Math.random()
 }
 private start(){
   this.callAt=performance.now()+30000
   this.play("static")
   this.returning=true
 }
 private broadcast(n:number,s:State,replay=false,helper=false){
   if(!this.owned||!relevant(s,n,helper)||(!replay&&(this.seen.has(n)||s.p.xp[receipt(n)])))return
   if(!replay&&n!==8&&performance.now()<this.quietUntil)return
   if(this.clip||(n!==8&&(performance.now()<this.emergency||this.wave)))return
   if(s.p.xp[receipt(n)])this.seen.add(n)
   if(!replay&&this.silentCues.has(n))return
   this.blockedCue=0
   this.lastCue=n
   this.play("contact",n)
 }
 private ask(n:number){
   if(!this.owned||this.clip||this.wave||this.seen.has(n))return
   this.request=n;this.requestedAt=performance.now()
 }
 requirements(s:State,inputs:Record<string,number>,output="",station?:Item){
   const {xp,bag}=s.p
   if(!xp.quest_radio||performance.now()<this.emergency||s.wave)return ""
   const short=(key:string)=>(inputs[key]||0)>ingredientCount(s,key,station)
   const n=!xp.done_cook&&(short("berry")||short("clean_water"))?5:
     !xp.done_scrap&&short("scrap")?6:!xp.done_upgrade&&short("nails")?7:0
   if(!n)return ""
   if(output==="meal"&&short("clean_water"))this.ask(5)
   else if(output==="tool_rack"&&short("nails"))this.ask(7)
   else if(short("scrap"))this.ask(6)
   return '<p class="radio-tip"><span aria-hidden="true">📻</span> '+(n===5&&bag.clean_water?help[n].split(".")[0]+".":help[n])+'</p>'
 }
 hint(msg:string,s:State,helper=false){
   if(!helper&&s.carry&&/clear space beside|blocked|move closer|no clear path|not enough room|choose a spot closer|too far|open space/i.test(msg))this.ask(3)
   else if(/chop!|need.*axe/i.test(msg))this.ask(4)
   else if(/(?:need|missing).*scrap/i.test(msg))this.ask(6)
 }
 /** Receive the household cue on the incoming state, before a slow scene draw.
  * Normal frame checks remain authoritative for solo and retry scheduling. */
 checkLanding(s:State,key:string,t=performance.now()){
   if(!key||this.world!==key||this.warned||this.owned||document.hidden||s.p.dead)return
   const p=s.p,x=p.xp,owned=!!x.quest_radio
   if(owned)return
   const alert=!!s.wave||(s.day%3===0&&s.time>=day-T*Math.max(...B.clock.waveWarningsBeforeDusk)&&s.time<day)
   if(alert&&!this.wave)return // let the urgent call take priority on the next update
   // Warm the signed warning on the idle radio only. Never cut off the
   // table call or replace a live audio graph to get a faster warning.
   if(!alert&&!p.f&&p.intent==="stairs-down"&&!this.clip&&!this.audio.src.endsWith("/opening/stairs.mp3")){
     this.audio.preload="auto"
     this.audio.src="/opening/stairs.mp3"
   }
   if(x.radio_warned){
     this.state=s
     this.callAt=t+30000;this.warned=true;this.returning=false;this.stop()
     if(t<this.emergency){this.text=help[8];this.until=this.emergency;this.next=t+8000}
     else if(upstairsResidents(s).length)this.play("stairs")
     else {this.text="Pick up the radio downstairs.";this.until=t+5000;this.next=t+6000}
   }

 }
 update(s:State,v:View,key:string,hidden:boolean,helper=false){
   this.state=s
   this.helper=helper
   const t=performance.now(),p=s.p,x=p.xp,owned=!!x.quest_radio
   const joining=this.world!==key
   if(joining){
     this.stop();this.text="";this.marker.hidden=true;this.world=key;this.blockedCue=0;this.seen.clear();this.silentCues.clear();this.request=this.struggle=this.searching=this.checkAt=0;this.lastCue=x.radio_last||0;this.emergency=0
     this.callAt=t+5000;this.quietUntil=0;this.warned=!!x.radio_warned
     this.owned=owned;this.returning=false;this.wave=false;this.warning=0
   }
   if(!key)return
   if(this.wasSilent&&!this.sound.silent)this.silentCues.clear()
   this.wasSilent=this.sound.silent
   const alert=!!s.wave||(s.day%3===0&&s.time>=day-T*Math.max(...B.clock.waveWarningsBeforeDusk)&&s.time<day)
   const warning=alert&&!s.wave?B.clock.waveWarningsBeforeDusk.filter(seconds=>s.time>=day-T*seconds).length:0
   if(alert&&(!this.wave||warning>this.warning&&!x.radio_h&&!this.seen.has(8)&&this.carried!==8)){
     if(this.clip)this.stop()
     this.request=0
     if(!joining&&owned&&this.owned&&warning&&B.clock.waveWarningsBeforeDusk.some(seconds=>Math.abs(day-T*seconds-s.time)<2*T))this.broadcast(8,s)
     this.text=help[8];this.until=this.emergency=t+5500
     if(!owned)this.next=t+8000
   }
   this.wave=alert;this.warning=warning
   if(owned!==this.owned){
     if(owned&&this.clip==="contact"&&!this.carried){
       this.next=this.callAt=Infinity
       this.returning=false
     }else this.stop()
     this.owned=owned;this.marker.hidden=true;if(t<this.emergency){this.text=help[8];this.until=this.emergency}}
   this.checkLanding(s,key,t)
   if(!owned&&!this.clip&&!document.hidden&&!alert&&t>=this.emergency&&t>=this.callAt)this.start()
   // Eligibility gates new calls only. Completing the objective cannot cut off speech.
   if(this.lastCue&&!relevant(s,this.lastCue,helper))this.lastCue=0
   if(owned&&!alert&&t>=this.emergency&&!document.hidden){
     if(this.request){
       const n=this.request;this.request=0
       if(t-this.requestedAt<900)this.broadcast(n,s,false,helper)
     }
     if(!this.clip&&!hidden&&!p.f&&!p.stair&&!x.done_stairs&&!x.radio_b&&Math.hypot(p.x-landingOn(s,0).x,p.z-landingOn(s,0).z)<1.7)this.broadcast(2,s)
     if(t>=this.checkAt){
       this.checkAt=t+500
       if(!hidden&&s.carry&&!x.radio_c&&relevant(s,3,helper)){
         if(!this.struggle)this.struggle=t
         else if(t-this.struggle>=12000)this.broadcast(3,s,false,helper)
       }else this.struggle=0
       const n=!hidden&&!p.f&&!p.stair&&!s.carry?(x.done_exit&&!x.done_gather&&!x.radio_d?4:x.done_garden&&!x.done_scrap&&!x.radio_f?6:0):0
       if(!n||!relevant(s,n,helper))this.searching=0
       else if(!this.searching)this.searching=t
       else if(t-this.searching>=12000)this.broadcast(n,s)
     }
   }

   if(!owned&&!alert&&!document.hidden&&t>=this.emergency&&t>=this.next)this.play("static")
   const track=broadcasts[this.carried]
   if(this.clip){
     if(this.sound.silent!==this.audio.muted){
       this.audio.muted=this.sound.silent
       this.audible=false
       this.sound.duck(!this.sound.silent&&this.clip!=="static")
     }
     if(this.audio.currentTime!==this.lastMediaTime){
       this.lastMediaTime=this.audio.currentTime
       this.progressedAt=t
     }
     if(this.drain){
       this.drain()
       if(!this.clip)return
     }
     if(!document.hidden&&t-this.began>(track?.seconds??duration[this.clip])*1000+350&&(this.audio.paused||this.audio.readyState<2||t-this.progressedAt>6000)){
       if(this.carried){
         this.silentCues.add(this.carried)
         if(this.retry)this.blockedCue=this.carried
       }
       this.finish()
     }
   }
   if(t-this.last<33)return
   if(owned&&!this.clip&&this.caption.hidden&&t>=this.until)return
   this.last=t
   const pos=radioPosition(s),pt=v.screen(pos,.8-v.height),clip=this.clip
   const distant=!!p.stair||p.f!==0
   this.marker.hidden=hidden||owned||distant&&clip!=="stairs"||pt.x<0||pt.y<0
   this.marker.disabled=distant
   this.marker.style.pointerEvents=distant?"none":"auto"
   if(!this.marker.hidden)this.marker.style.transform="translate("+Math.round(pt.x-28)+"px,"+Math.round(pt.y-28)+"px)"
   this.marker.classList.toggle("calling",!!clip)
   this.marker.classList.toggle("steady",v.reduced)
   if(clip){
     // A new clip can begin after this frame sampled t.
     const mediaTime=this.audio.currentTime||Math.max(0,t-this.began)/1000
     const seconds=this.volume?Math.min(mediaTime,Math.max(0,this.volume.context.currentTime-this.outputStart)):mediaTime
     this.text=(track?.lines??lines[clip]).findLast(a=>a[0]<=seconds)?.[1]??lines[clip][0][1]
     const d=Math.hypot(pos.x-p.x,pos.z-p.z)
     const level=track||owned?1:Math.max(clip==="stairs"?.6:.08,Math.min(1,4/(1+d)))
     if(this.volume&&this.pan){
       this.volume.gain.value=level
       this.pan.pan.value=track||owned?0:Math.max(-.85,Math.min(.85,pt.x/innerWidth*2-1))
     }else this.audio.volume=level
   }
   this.caption.hidden=(hidden&&clip==="static")||(!clip&&t>=this.until)
   if(!this.caption.hidden){
     this.arrow.classList.toggle("pulse",owned&&!v.reduced)
     this.arrow.textContent=owned?"📻 ":this.warned?"➤ ":""
     this.arrow.style.transform=owned?"": "rotate("+Math.atan2(pt.y-innerHeight/2,pt.x-innerWidth/2)+"rad)"
     const message=this.text+(clip==="stairs"?" · Pick up the radio downstairs.":"")
     if(this.caption.lastElementChild!.textContent!==message)this.caption.lastElementChild!.textContent=message
   }
 }
}
