import {illustrate} from "./illustrations"
import { createElement,UserPlus,Plus,LogIn,House } from "lucide"
import { worldResetEpoch } from "./world-reset"
import type { State } from "./sim"
import { displayName } from "./username"
import { player, prefix } from "./player"
import "./shared-menu.css"

type World={id:string;name:string;ownerName?:string;online?:number|null;role:"owner"|"builder"|"helper"|"former";ready:boolean;allowed:boolean}
type Listing={world:World|null;worlds:World[];nextOffset:number|null;lastWorld:string|null;host:boolean;managed:boolean;guest:boolean}
type Invitation={id:string;token:string;code:string;expires:number}
type Members={removed?:{id:string;name:string}[];members:{id:string;name:string;role:string;paused:number;canOwn:boolean}[];online:string[];invites:{id:string;expires:number;status:string}[];owner:boolean;transfer:{sender:string;recipient:string;expires:number}|null}
class WorldRequestError extends Error{
 constructor(readonly status:number,message:string){super(message)}
}
export async function worldRequest<T>(task:string,data:object={}):Promise<T>{
 const response=await fetch("/world/"+task,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data),cache:"no-store",redirect:"error"})
 if(!response.ok)throw new WorldRequestError(response.status,response.status===409?"World full or unavailable.":response.status===403?"You don't have permission for this action.":response.status===410?"Invitation expired, used or revoked.":response.status===429?"Too many tries. Try again later.":response.status===426?"Reload to update Lantern Bend.":"World unavailable. Please try again.")
 return response.json() as Promise<T>
}
type Options={initialInvite?:boolean;initialCreate?:boolean;mode:"account"|"worlds";current:string;copy:()=>Promise<State>;enter:(id:string)=>void;account:()=>void;personal:()=>void}
export async function sharedMenu(box:HTMLElement,opts:Options){
 const el=<K extends keyof HTMLElementTagNameMap>(tag:K,value?:string)=>{const node=document.createElement(tag);if(value)node.textContent=value;return node}
 const find=(label:string)=>Array.from(box.querySelectorAll("button")).find(b=>b.textContent===label)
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
 let management=false,notice="",adding=!!sessionStorage.getItem("lb-world-add")
 const manage=async(id:string)=>{accountChoice=id;management=true;await load()}
 async function access(w:World,mode="show"){
   if(mode!=="show"&&!confirm(mode==="regenerate"?"Replace the code? The old code will stop working. Members stay.":"Change whether new friends can join?"))return
   const data=await worldRequest<{name:string,enabled:boolean,code:string}>("code",{world:w.id,mode,confirm:true})
   reset()
   status.textContent=""
   box.append(el("h2",data.name))
   const words=el("code",data.code);words.className="world-code"
   const url=location.origin+"/#world="+data.code.replaceAll(" ","-")
   if(data.enabled){
     status.setAttribute("aria-live","polite")
     box.append(words,el("small","Only share with friends. Anyone with this code can ask to join."))
     const img=el("img");img.alt="World QR code";img.width=240;img.hidden=true
     const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);status.textContent="Copied!"}catch{status.textContent="Select the three words to copy them."}}
     box.append(button("Copy Code",()=>copy(data.code)),button("QR Code",async()=>{
       if(!img.src)img.src=await (await import("qrcode")).toDataURL(url,{width:400,margin:4})
       img.hidden=false
       const back=button("Back to world",()=>access(w))
       const copyCode=find("Copy Code"),copyLink=find("Copy Link"),share=find("Share")
       reset()
       illustrate(box,15,[[back,23,17,28,20],[img,66,66,58,58],[words,45,125,101,17],[copyCode,37,147,57,19],[copyLink,96,147,58,19]],94)
       if(share)box.append(share)
     }),img,button("Copy Link",()=>copy(url)))
     if(typeof navigator.share==="function")box.append(button("Share",()=>navigator.share({title:"Lantern Bend",url})))
   }else box.append(el("p","New joins are off. Members can still play."))
   box.append(button("Play",()=>opts.enter(w.id)),button("Manage Access",()=>manage(w.id)),
     button("Regenerate Code",()=>access(w,"regenerate")),
     button(data.enabled?"Disable new joins":"Enable new joins",()=>access(w,data.enabled?"disable":"enable")),
     button("Back",load))
   if(data.enabled)illustrate(box,14,[[find("Back"),23,17,29,20],[box.querySelector("h2"),36,38,120,21],[words,42,79,103,15],[find("QR Code"),45,101,99,20],[find("Manage Access"),45,122,99,21],[find("Play"),46,146,98,24]],94)
 }
 async function add(code:string,confirmedWorld?:string){
   const value=code.trim().toLowerCase().replace(/[\s-]+/g," ")
   if(!/^[a-z]{3,24} [a-z]{3,24} [a-z]{3,24}$/.test(value))throw Error("Enter all three words.")
   try{
     const r=await worldRequest<{world:string,name:string}>("add",{code:value,confirm:true,world:confirmedWorld})
     sessionStorage.removeItem("lb-world-add")
     notice=r.name+" is in My Worlds. Choose Play when ready."
     adding=true
     await load()
   }catch(e){
     if(e instanceof WorldRequestError&&e.status===410)throw Error("New joins are off. Ask the owner.")
     if(e instanceof WorldRequestError&&e.status===404)throw Error("Check the three words. For an older invitation, use Managed Player Login.")
     if(e instanceof WorldRequestError&&e.status===403)throw Error("You can’t join this world. Ask the owner or your manager.")
     throw e
   }
 }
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
     else await access({...world,role:"owner",ready:true,allowed:true})
   }
   box.append(button("Create",create),button("Back",load))
   illustrate(box,13,[[find("Back"),23,17,30,20],[name,42,121,102,16],[find("Create"),47,145,97,26]],94)
 }
 async function draw(list:Listing){
  reset()
  const requested=revision
  const worlds=[...list.worlds].sort((a,b)=>Number(b.id===list.lastWorld)-Number(a.id===list.lastWorld))
  if(opts.mode==="worlds"&&!management){
    if(opts.initialInvite){
      opts.initialInvite=false
      const own=list.worlds.find(w=>w.id===opts.current&&w.role==="owner")
      if(own&&list.host)return access(own)
    }
    if(opts.initialCreate){
      opts.initialCreate=false
      if(list.host)return creation(false)
    }
    const create=button("Create a World",()=>creation(false));create.disabled=!list.host
    create.prepend(createElement(Plus))
    const join=button("Join a World",()=>{adding=true;void draw(list)})
    join.prepend(createElement(LogIn))
    if(!adding)box.append(join, create)
    if(!list.host&&!adding)box.append(el("small","Ask your manager for hosting permission."))
    box.append(el("h2","My Worlds"))
    if(adding){
      const code=el("input");code.setAttribute("aria-label","Three-word world code");code.placeholder="Enter three words";code.autocomplete="off";code.maxLength=74
      const pending=sessionStorage.getItem("lb-world-add")
      code.value=pending||""
      let confirmed:string|undefined
      const addButton=button("Add World",()=>add(code.value,confirmed))
      code.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();addButton.click()}}
      code.oninput=()=>{confirmed=undefined;sessionStorage.removeItem("lb-world-add");status.textContent=""}
      box.append(code,addButton,button("Back",()=>{adding=false;sessionStorage.removeItem("lb-world-add");return load()}))
      if(pending){
        addButton.disabled=true
        try{
          const info=await worldRequest<{name:string,world:string}>("inspect",{code:pending})
          if(code.value===pending){confirmed=info.world;status.textContent="Add "+info.name+" to My Worlds?"}
        }catch{status.textContent="World full, disabled or unavailable. Ask your friend for a current code."}
        finally{addButton.disabled=false}
      }
    }
    if(notice){status.textContent=notice;notice=""}
    if(!adding&&!worlds.length)box.append(el("p","Your joined worlds will appear here."))
    for(const world of worlds){
      const card=el("div");card.className="world-list-card"
      card.append(createElement(House),el("strong",world.name+(world.role==="owner"?" · Yours":"")),el("small","Owner · "+(world.ownerName||"Player")),el("small",world.online==null?"Online status unavailable":world.online+"/4 online"))
      if(world.id===list.lastWorld)card.append(el("small","Last played"))
      if(world.allowed){
        const enter=button("Play",()=>opts.enter(world.id));enter.setAttribute("aria-label","Play "+world.name)
        const options=button("•••",()=>manage(world.id));options.setAttribute("aria-label","Manage "+world.name)
        card.append(enter,options)
      }
      else card.append(el("small",world.ready?"World unavailable":"Creation unfinished"))
      box.append(card)
    }
    if(!adding){
      const back=button("Back to modes",()=>box.closest("aside")?.querySelector<HTMLButtonElement>('[data-do="back-start"],[data-do="menu"]')?.click())
      illustrate(box,10,[[back,51,61,30,25],[join,49,96,113,87],[create,168,96,116,87]],166)
    }else{
      const cards=el("div");cards.className="live-list"
      cards.append(...box.querySelectorAll(".world-list-card"))
      const added=status.textContent?.includes("is in My Worlds")
      const input=box.querySelector("input")
      if(!cards.children.length)cards.append(el("strong","Add your first world above."))
      if(added){
        const msg=el("strong","World added!")
        illustrate(box,12,[[find("Back"),50,16,35,23],[msg,100,49,135,17],[cards,47,69,244,113]],167)
      }else illustrate(box,11,[[find("Back"),50,16,35,23],[input,80,55,119,20],[find("Add World"),213,53,75,24],[cards,46,83,245,98]],167)
    }
    const personal=button("Single Player",opts.personal);personal.prepend(createElement(House));box.append(personal)
    return
  }
  if(management)box.append(button("My Worlds",()=>{management=false;return load()}))
  const manageable=worlds.filter(w=>w.role!=="former")
  const world=manageable.find(w=>w.id===accountChoice)||manageable.find(w=>w.role==="owner")||manageable[0]
  if(manageable.length>1){
    const select=el("select");select.setAttribute("aria-label","World to manage")
    for(const w of manageable){const option=el("option",w.name);option.value=w.id;option.selected=w.id===world?.id;select.append(option)}
    select.onchange=()=>{accountChoice=select.value;void draw(list).catch(error=>{status.textContent=error instanceof Error?error.message:"World unavailable."})}
    box.append(select)
  }
  if(list.host&&(!world||world.role==="owner")){
    if(world?.ready)box.append(button("Invite",()=>access(world)))
    const invite=button("Managed player invitation",()=>world?.ready?showInvite(world):creation(true))
    invite.prepend(createElement(UserPlus))
    box.append(invite)
  }
  if(!world?.allowed){box.append(el("p","No active shared world."));return}
  box.append(el("h2",world.name))
  const listMembers=await worldRequest<Members>("members",{world:world.id})
  if(!box.isConnected||requested!==revision)return
  for(const removed of listMembers.removed||[]){
    box.append(button("Allow "+(removed.name||"player")+" to rejoin",async()=>{
      await worldRequest("unblock",{world:world.id,id:removed.id,confirm:true})
      await manage(world.id)
    }))
  }
  box.append(el("h3","Members "+listMembers.members.length+"/4"))
  for(const m of listMembers.members){
   const row=el("div");row.className="shared-member"
   row.append(el("strong",m.name||"Player"),el("small",(listMembers.online.includes(m.id)?"Online":"Offline")+" · "+m.role))
   if(listMembers.owner&&m.role!=="owner"){
     row.append(button(m.role==="helper"?"Allow construction":"Restrict construction",async()=>{await worldRequest("role",{world:world.id,id:m.id,role:m.role==="helper"?"builder":"helper"});await load()}),
       button("Remove",async()=>{if(confirm("Remove and block this player until you allow them to rejoin? Their account and personal world stay safe.")){await worldRequest("remove",{world:world.id,id:m.id});await load()}}))
     if(m.canOwn)row.append(button("Offer ownership",async()=>{if(confirm("Offer ownership to "+m.name+"? You remain a builder only after they accept.")){await worldRequest("offer-owner",{world:world.id,id:m.id,confirm:true});await load()}}))
   }
   box.append(row)
  }
  if(management&&listMembers.owner){
    const data=await worldRequest<{enabled:boolean}>("code",{world:world.id,mode:"show"})
    if(requested!==revision||!box.isConnected)return
    const change=button("Regenerate Code",()=>access(world,"regenerate"))
    const allow=el("input");allow.type="checkbox";allow.checked=data.enabled;allow.setAttribute("aria-label","Allow new joins")
    allow.title="Allow new joins"
    allow.onchange=async()=>{
      allow.disabled=true
      try{await worldRequest("code",{world:world.id,mode:allow.checked?"enable":"disable",confirm:true})}
      catch{allow.checked=!allow.checked;status.textContent="Could not change joining. Try again."}
      finally{allow.disabled=false}
    }
    const members=el("div");members.className="live-list"
    members.append(...box.querySelectorAll(".shared-member"))
    illustrate(box,16,[[find("My Worlds"),20,16,30,22],[allow,124,68,23,12],[change,44,86,101,18],[members,35,112,122,57]],94)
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
