import type { MakeoverView, RoomAction } from "./room"
import "./makeover.css"

export type SharedClock = Pick<MakeoverView, "phase" | "remaining" | "eligible" | "reason">

// Mount one set of controls. Clock updates never replace a finger's target.
export function makeoverControls(send:(key:string)=>void) {
  const banner=document.createElement("section")
  banner.id="makeover"
  banner.hidden=true
  banner.setAttribute("aria-label","Makeover Time")
  banner.innerHTML='<div><strong role="status"></strong><small></small></div>'+
    '<button type="button" data-do="makeover-yes">Yes</button>'+
    '<button type="button" data-do="makeover-no">No</button>'+
    '<button type="button" data-do="makeover-resume">Resume</button>'
  const [yes,no,resume]=banner.querySelectorAll("button")
  const title=banner.querySelector("strong")!,detail=banner.querySelector("small")!
  document.body.append(banner)
  banner.addEventListener("click",e=>{
    e.stopPropagation()
    const b=(e.target as HTMLElement).closest("button")
    if(b&&!b.hidden&&!banner.hidden)send(b.dataset.do!)
  })
  let last=""
  return function refresh(aside:HTMLElement,clock:SharedClock|undefined,voted:boolean,approvals:number,total:number){
    // Inside Room use its own space, keeping the title, controls and vote reachable.
    const card=aside.hidden?null:aside.querySelector("[data-makeover-help]")
    const phase=clock?.phase||"idle"
    // The narrow Room catalog can fill the entire viewport. Give the vote its
    // own row below the close control rather than covering that control.
    const header=phase!=="idle"&&!aside.hidden&&["catalog","move"].includes(aside.dataset.panel||"")
      ?aside.querySelector(":scope > header"):null
    const parent=card?.parentElement||header?.parentElement||document.body
    if(banner.parentElement!==parent){
      if(header)header.after(banner)
      else parent.prepend(banner)
    }
    const status=phase==="voting"?"Makeover Time?":phase==="active"?"Makeover Time":"Resuming play"
    const reason=clock?.reason||""
    const note=phase==="voting"?(voted?"You voted yes · ":"")+approvals+" of "+total+" · "+clock!.remaining+"s":
      phase==="active"?"Game paused · Decorate together":phase==="resuming"?clock!.remaining+"s":""
    const show=phase!=="idle"
    const key=[phase,note,reason,clock?.eligible].join("|")
    if(last!==key){
      last=key
      banner.hidden=!show
      banner.dataset.makeoverPhase=phase
      if(title.textContent!==status)title.textContent=status
      detail.textContent=note
      yes.hidden=phase!=="voting"||voted
      no.hidden=phase!=="voting"
      no.textContent=voted?"Cancel":"No"
      resume.hidden=phase!=="active"
      document.body.classList.toggle("decorating",phase==="active"||phase==="resuming")
    }
    if(!card)return
    const request=aside.querySelector<HTMLButtonElement>('[data-do="makeover-request"]')
    if(!request)return
    request.hidden=show
    request.disabled=!clock?.eligible
    const help=card
    const msg=show?phase==="active"?"Walk and decorate. Use Resume to return to play.":"":reason||"Everyone inside and safe? Ask for a decorating pause."
    if(help.textContent!==msg)help.textContent=msg
  }
}
