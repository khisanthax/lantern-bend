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
export class Radio {
 private marker=document.createElement("button")
 private caption=document.createElement("div")
 private audio=new Audio()
 private pan?:StereoPannerNode
 private volume?:GainNode
 private clip?:Clip
 private began=0
 private next=Infinity
 private until=0
 private text=""
 private seen=new Set<number>()
 private world=""
 private contact=false
 private warned=false
 private owned=false
 private returning=false
 private wave=false
 private emergency=0
 private last=0
 private lastCue=0
 replay(s:State){if(this.owned&&this.lastCue)this.say(this.lastCue,s,true)}
 get replayable(){return this.owned&&!!this.lastCue}
 private epoch=0
 private paused=0
 private arrow=document.createElement("span")
 constructor(private sound:Soundtrack,pick:()=>void){
   this.marker.className="table-radio"
   this.marker.setAttribute("aria-label","Pick up radio")
   this.marker.innerHTML='<span aria-hidden="true">)))</span><i></i>'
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
       this.paused=0;this.began+=dt;this.next+=dt;this.until+=dt
       if(this.clip)void this.audio.play().catch(()=>{})
     }
   })
   window.addEventListener("pagehide",()=>this.stop())
 }
 private stop(){
   this.epoch++
   this.audio.onended=null
   this.returning=false
   this.audio.pause()
   if(this.clip)this.sound.duck(false)
   this.clip=undefined
   this.next=Infinity
   this.until=0
   this.caption.hidden=true
   this.marker.classList.remove("calling")
 }
 private play(clip:Clip){
   this.stop()
   const id=this.epoch
   this.clip=clip;this.began=performance.now()
   const ctx=this.sound.context
   if(ctx&&!this.volume){
     this.volume=ctx.createGain()
     this.pan=ctx.createStereoPanner()
     ctx.createMediaElementSource(this.audio).connect(this.volume).connect(this.pan).connect(ctx.destination)
   }
   this.audio.muted=this.sound.silent
   this.audio.src="/opening/"+clip+(clip==="stairs"?".mp3":".wav")
   this.audio.onended=()=>{if(this.epoch===id)this.finish()}
   if(!this.sound.silent)this.sound.duck(clip!=="static")
   void this.audio.play().catch(()=>{})
 }
 private finish(){
   const intro=this.clip==="static"&&this.returning
   this.stop()
   this.returning=false
   if(intro)this.play("contact")
   else if(this.contact)this.next=performance.now()+4000+4000*Math.random()
 }
 private start(){
   this.play("static")
   this.returning=true
 }
 say(n:number,s:State,replay=false){
   if((!this.owned&&n!==8)||(!replay&&this.seen.has(n))||n!==8&&(this.clip||performance.now()<this.until))return
   this.seen.add(n)
   this.lastCue=n
   this.text=n===5&&s.p.bag.clean_water?help[n].split(".")[0]+".":help[n]
   this.until=performance.now()+5500
 }
 requirements(s:State,inputs:Record<string,number>){
   const {xp,bag}=s.p
   if(!xp.quest_radio||performance.now()<this.emergency||s.wave)return ""
   const short=(key:string)=>(inputs[key]||0)>(bag[key]||0)
   const n=!xp.done_cook&&(short("berry")||short("clean_water"))?5:
     !xp.done_scrap&&short("scrap")?6:!xp.done_upgrade&&short("nails")?7:0
   if(!n)return ""
   this.lastCue=n
   return '<p class="radio-tip"><span aria-hidden="true">📻</span> '+(n===5&&bag.clean_water?help[n].split(".")[0]+".":help[n])+'</p>'
 }
 hint(msg:string,s:State){
   const xp=s.p.xp
   if(s.carry&&!xp.done_window&&/fit|blocked|closer|space/i.test(msg))this.say(3,s)
   else if(!xp.done_gather&&/chop|axe/i.test(msg))this.say(4,s)
   else if(!xp.done_cook&&/(?:need|missing).*(berr|water)/i.test(msg))this.say(5,s)
   else if(!xp.done_scrap&&/(?:need|missing).*scrap/i.test(msg))this.say(6,s)
   else if(!xp.done_upgrade&&/(?:need|missing).*nail/i.test(msg))this.say(7,s)
 }
 update(s:State,v:View,key:string,hidden:boolean){
   const t=performance.now(),p=s.p,x=p.xp,owned=!!x.quest_radio
   if(this.world!==key){
     this.stop();this.marker.hidden=true;this.world=key;this.seen.clear();this.lastCue=0;this.emergency=0
     this.contact=!!x.radio_contact;this.warned=!!x.radio_warned
     this.owned=owned;this.returning=false;this.wave=false
     if(this.contact&&!owned)this.next=t+4000+4000*Math.random()
   }
   if(!key)return
   const alert=!!s.wave||(s.day%3===0&&s.time>=day-T*Math.max(...B.clock.waveWarningsBeforeDusk)&&s.time<day)
   if(alert&&!this.wave){
     if(this.clip)this.stop()
     this.say(8,s,true);this.emergency=t+5500
     if(!owned&&this.contact)this.next=t+8000
   }
   this.wave=alert
   if(!owned&&x.radio_warned&&x.radio_contact&&!this.warned)this.contact=true
   if(owned!==this.owned){this.stop();this.owned=owned;this.marker.hidden=true;if(t<this.emergency){this.text=help[8];this.until=this.emergency}}
   if(!owned&&!this.warned&&x.radio_warned){
     this.warned=true;this.returning=false;this.stop()
     if(t<this.emergency){this.text=help[8];this.until=this.emergency;if(this.contact)this.next=t+8000}
     else if(upstairsResidents(s).length)this.play("stairs")
     else {this.text="Pick up the radio downstairs.";this.until=t+5000;if(this.contact)this.next=t+6000}
   }
   if(!owned&&!this.contact&&x.radio_contact&&!this.clip&&!p.f&&!p.stair&&t>=this.emergency&&!s.wave){this.contact=true;this.start()}
   if(owned&&t>=this.emergency&&!this.seen.has(2)&&!p.f&&Math.hypot(p.x-landingOn(s,0).x,p.z-landingOn(s,0).z)<1.7&&upstairsResidents(s).length)this.say(2,s)

   if(!owned&&t>=this.emergency&&t>=this.next)this.play("static")
   if(this.clip){
     this.audio.muted=this.sound.silent
     if(t-this.began>duration[this.clip]*1000+350&&(this.audio.paused||this.audio.readyState<2||t-this.began>duration[this.clip]*1000+2000))this.finish()
   }
   if(t-this.last<33)return
   if(owned&&this.caption.hidden&&t>=this.until)return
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
     const seconds=this.audio.currentTime||Math.max(0,t-this.began)/1000
     this.text=lines[clip].findLast(a=>a[0]<=seconds)?.[1]??lines[clip][0][1]
     const d=Math.hypot(pos.x-p.x,pos.z-p.z)
     const level=Math.max(clip==="stairs"?.6:.08,Math.min(1,4/(1+d)))
     if(this.volume&&this.pan){
       this.volume.gain.value=level
       this.pan.pan.value=Math.max(-.85,Math.min(.85,pt.x/innerWidth*2-1))
     }else this.audio.volume=level
   }
   this.caption.hidden=hidden||(!clip&&t>=this.until)
   if(!this.caption.hidden){
     this.arrow.classList.toggle("pulse",owned&&!v.reduced)
     this.arrow.textContent=owned?"📻 ":this.warned?"➤ ":""
     this.arrow.style.transform=owned?"": "rotate("+Math.atan2(pt.y-innerHeight/2,pt.x-innerWidth/2)+"rad)"
     const message=this.text+(clip==="stairs"?" · Pick up the radio downstairs.":"")
     if(this.caption.lastElementChild!.textContent!==message)this.caption.lastElementChild!.textContent=message
   }
 }
}
