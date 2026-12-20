import { createElement,UserPlus,Plus,LogIn,House } from "lucide"
import { worldResetEpoch } from "./world-reset"
import type { State } from "./sim"
import { displayName } from "./username"
import { player, prefix } from "./player"
import "./shared-menu.css"

type World={id:string;name:string;ownerName?:string;online?:number|null;role:"owner"|"builder"|"helper"|"former";ready:boolean;allowed:boolean}
type Listing={world:World|null;worlds:World[];nextOffset:number|null;lastWorld:string|null;host:boolean;managed:boolean;guest:boolean}
type Invitation={id:string;token:string;code:string;expires:number}
type Members={members:{id:string;name:string;role:string;paused:number;canOwn:boolean}[];online:string[];invites:{id:string;expires:number;status:string}[];owner:boolean;transfer:{sender:string;recipient:string;expires:number}|null}
class WorldRequestError extends Error{
 constructor(readonly status:number,message:string){super(message)}
}
export async function worldRequest<T>(task:string,data:object={}):Promise<T>{
 const response=await fetch("/world/"+task,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data),cache:"no-store",redirect:"error"})
 if(!response.ok)throw new WorldRequestError(response.status,response.status===409?"World full or unavailable.":response.status===403?"You don't have permission for this action.":response.status===410?"Invitation expired, used or revoked.":response.status===429?"Too many tries. Try again later.":response.status===426?"Reload to update Lantern Bend.":"World unavailable. Please try again.")
 return response.json() as Promise<T>
}
type Options={mode:"account"|"worlds";current:string;copy:()=>Promise<State>;enter:(id:string)=>void;account:()=>void;personal:()=>void}
export async function sharedMenu(box:HTMLElement,opts:Options){
 const el=<K extends keyof HTMLElementTagNameMap>(tag:K,value?:string)=>{const node=document.createElement(tag);if(value)node.textContent=value;return node}
 const status=el("p")
 status.setAttribute("role","status")
 const button=(label:string,work:()=>void|Promise<void>)=>{
   const b=el("button",label)
   b.type="button"
   b.onclick=async()=>{b.disabled=true;status.textContent="";try{await work()}catch(error){status.textContent=error instanceof Error?error.message:"Try again."}finally{b.disabled=false}}
   return b
 }
 let revision=0
 const reset=()=>{revision++;box.replaceChildren(status)}
 let accountChoice=opts.current
 const load=async()=>{
   const requested=++revision
   let list=await worldRequest<Listing>("list"),next=list.nextOffset
   const worlds=new Map(list.worlds.map(w=>[w.id,w]))
   while(typeof next==="number"){
     const page=await worldRequest<Listing>("list",{offset:next})
     if(!box.isConnected||requested!==revision)return
     for(const w of page.worlds)worlds.set(w.id,w)
     next=page.nextOffset
   }
   if(!box.isConnected||requested!==revision)return
   list={...list,worlds:[...worlds.values()]}
   await draw(list)
 }
 async function showInvite(world:World){
   const requested=++revision
   const invitation=await worldRequest<Invitation>("invite",{world:world.id})
   const url=location.origin+"/invite#"+invitation.token
   const img=el("img");img.alt="Private invitation QR code";img.width=240;img.height=240
   const QRCode=await import("qrcode")
   img.src=await QRCode.toDataURL(url,{width:480,margin:4,errorCorrectionLevel:"M"})
   if(!box.isConnected||requested!==revision)return
   reset()
   const code=el("code",invitation.code);code.className="world-code";code.setAttribute("aria-label","Three-word world invitation code")
   box.append(el("h2","Invite a friend"),el("p","One player can join "+world.name+" using this world code, link or QR code."),code,
     button("Copy World Code",async()=>{try{await navigator.clipboard.writeText(invitation.code);status.textContent="World code copied."}catch{status.textContent="Select and copy the three words above."}}),img,
     el("p","Expires "+new Date(invitation.expires*1000).toLocaleString()),
     button("Copy Invitation Link",async()=>{await navigator.clipboard.writeText(url);status.textContent="Invitation copied."}),
     button("Save QR Image",()=>{const a=el("a");a.href=img.src;a.download="Lantern-Bend-Invitation.png";a.click()}))
   if(typeof navigator.share==="function")box.append(button("Share invitation",()=>navigator.share({title:"Lantern Bend",url})))
   box.append(button("Revoke invitation",async()=>{if(confirm("Cancel this invitation?")){await worldRequest("revoke",{world:world.id,id:invitation.id});await load()}}),button("Done",load))
 }
 async function creation(inviting:boolean){
   reset()
   const draftKey=prefix+"lb-world-create-request"
   let draft:{request:string;name:string;copy:boolean}|undefined
    let snapshot:State|undefined
   try{draft=JSON.parse(sessionStorage.getItem(draftKey)||"null")||undefined}catch{}
   const name=el("input");name.maxLength=40;name.value=draft?.name||displayName()+"'s World";name.setAttribute("aria-label","Shared world name")
   const copy=el("input");copy.type="checkbox";copy.checked=draft?.copy??false
   const label=el("label");label.className="world-copy";label.append(copy,document.createTextNode("Copy my personal world"))
   box.append(el("h2","Create New World"),name,label,el("p","A copy leaves your personal and practice worlds on this device."))
   async function create(){
     if(name.value.trim().length<3||name.value.trim().length>40||!(/^[A-Za-z0-9 '’-]+$/.test(name.value.trim())))throw Error("Choose a world name with 3–40 letters, numbers, spaces, apostrophes or hyphens.")
     const nameValue=name.value.trim(),copyValue=copy.checked
     if(!draft||draft.name!==nameValue||draft.copy!==copyValue){draft={request:crypto.randomUUID(),name:nameValue,copy:copyValue};snapshot=undefined}
     sessionStorage.setItem(draftKey,JSON.stringify(draft))
     status.textContent="Creating…"
     if(copyValue&&!snapshot)snapshot=await opts.copy()
     const world=await worldRequest<{id:string;name:string}>("create",{name:nameValue,confirm:true,epoch:worldResetEpoch,request:draft.request,...(copyValue?{copy:snapshot}:{})})
     sessionStorage.removeItem(draftKey)
     accountChoice=world.id
     if(inviting)await showInvite({...world,role:"owner",ready:true,allowed:true})
     else opts.enter(world.id)
   }
   box.append(button("Create",create),button("Back",load))
 }
 async function draw(list:Listing){
  reset()
  const requested=revision
  const worlds=[...list.worlds].sort((a,b)=>Number(b.id===list.lastWorld)-Number(a.id===list.lastWorld))
  if(opts.mode==="worlds"){
    const create=button("Create New World",()=>creation(false));create.disabled=!list.host
    create.prepend(createElement(Plus))
    box.append(create)
    if(!list.host)box.append(el("small","Ask your manager for hosting permission."))
    const code=el("input");code.setAttribute("aria-label","Three-word world invitation code");code.placeholder="Three-word world code";code.autocomplete="off";code.maxLength=74;code.autocapitalize="none";code.spellcheck=false
    const joinKey=prefix+"lb-world-join-request"
    let joinDraft:{code:string;claim:string}|undefined
    try{joinDraft=JSON.parse(sessionStorage.getItem(joinKey)||"null")||undefined}catch{}
    if(joinDraft)code.value=joinDraft.code
    const join=button("Join",async()=>{
      const words=code.value.trim().toLowerCase().replace(/[\s-]+/g," ")
      if(!/^[a-z]{3,24} [a-z]{3,24} [a-z]{3,24}$/.test(words))throw Error("Enter the three words your friend shared.")
      if(!joinDraft||joinDraft.code!==words)joinDraft={code:words,claim:Array.from(crypto.getRandomValues(new Uint8Array(52)),n=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n&31]).join("")}
      sessionStorage.setItem(joinKey,JSON.stringify(joinDraft))
      status.textContent="Joining…"
      const result=await worldRequest<{world:string}>("redeem",{code:words,claim:joinDraft.claim,existing:true,confirm:true})
      sessionStorage.removeItem(joinKey)
      opts.enter(result.world)
    })
    join.prepend(createElement(LogIn))
    code.onkeydown=event=>{if(event.key==="Enter"&&!join.disabled){event.preventDefault();join.click()}}
    box.append(el("h2","Join"),code,join,el("h2","Previous Worlds"))
    if(!worlds.length)box.append(el("p","Your joined worlds will appear here."))
    for(const world of worlds){
      const card=el("div");card.className="world-list-card"
      card.append(el("strong",world.name),el("small","Owner · "+(world.ownerName||"Player")),el("small",world.online==null?"Online status unavailable":world.online+"/4 online"))
      if(world.id===list.lastWorld)card.append(el("small","Last played"))
      if(world.allowed){
        const enter=button("Join",()=>opts.enter(world.id));enter.setAttribute("aria-label","Join "+world.name);card.append(enter)
      }
      else card.append(el("small",world.ready?"World unavailable":"Creation unfinished"))
      box.append(card)
    }
    const personal=button("Single Player",opts.personal);personal.prepend(createElement(House));box.append(personal)
    return
  }
  const manageable=worlds.filter(w=>w.role!=="former")
  const world=manageable.find(w=>w.id===accountChoice)||manageable.find(w=>w.role==="owner")||manageable[0]
  if(manageable.length>1){
    const select=el("select");select.setAttribute("aria-label","World to manage")
    for(const w of manageable){const option=el("option",w.name);option.value=w.id;option.selected=w.id===world?.id;select.append(option)}
    select.onchange=()=>{accountChoice=select.value;void draw(list).catch(error=>{status.textContent=error instanceof Error?error.message:"World unavailable."})}
    box.append(select)
  }
  if(list.host&&(!world||world.role==="owner")){
    const invite=button("Invite Player",()=>world?.ready?showInvite(world):creation(true))
    invite.prepend(createElement(UserPlus))
    box.append(invite)
  }
  if(!world?.allowed){box.append(el("p","No active shared world."));return}
  box.append(el("h2",world.name))
  const listMembers=await worldRequest<Members>("members",{world:world.id})
  if(!box.isConnected||requested!==revision)return
  box.append(el("h3","Members "+listMembers.members.length+"/4"))
  for(const m of listMembers.members){
   const row=el("div");row.className="shared-member"
   row.append(el("strong",m.name||"Player"),el("small",(listMembers.online.includes(m.id)?"Online":"Offline")+" · "+m.role))
   if(listMembers.owner&&m.role!=="owner"){
     row.append(button(m.role==="helper"?"Allow construction":"Restrict construction",async()=>{await worldRequest("role",{world:world.id,id:m.id,role:m.role==="helper"?"builder":"helper"});await load()}),
       button("Remove",async()=>{if(confirm("Remove this player from your shared world? Their account and personal world stay safe.")){await worldRequest("remove",{world:world.id,id:m.id});await load()}}))
     if(m.canOwn)row.append(button("Offer ownership",async()=>{if(confirm("Offer ownership to "+m.name+"? You remain a builder only after they accept.")){await worldRequest("offer-owner",{world:world.id,id:m.id,confirm:true});await load()}}))
   }
   box.append(row)
  }
  if(listMembers.owner){
    if(listMembers.transfer)box.append(button("Cancel ownership offer",async()=>{await worldRequest("cancel-owner",{world:world.id,confirm:true});await load()}))
    box.append(el("h3","Invitations"))
    for(const i of listMembers.invites){
      const row=el("div")
      row.append(el("p",i.status.charAt(0).toUpperCase()+i.status.slice(1)+" · "+new Date(i.expires*1000).toLocaleString()))
      if(i.status==="waiting")row.append(button("Revoke",async()=>{await worldRequest("revoke",{world:world.id,id:i.id});await load()}))
      box.append(row)
    }
  }else{
    if(listMembers.transfer?.recipient===player)box.append(button("Accept ownership",async()=>{if(confirm("Become the owner of this shared world?")){await worldRequest("accept-owner",{world:world.id,confirm:true});await load()}}))
    box.append(button("Leave shared world",async()=>{if(confirm("Leave this shared world? Your personal world stays safe.")){await worldRequest("leave",{world:world.id});opts.personal()}}))
  }
 }
 try{await load()}catch(error){reset();status.textContent=error instanceof Error?error.message:"Shared world unavailable."}
}
