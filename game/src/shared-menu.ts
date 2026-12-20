import { createElement,UserPlus } from "lucide"
import { worldResetEpoch } from "./world-reset"
import type { State } from "./sim"
import { displayName } from "./username"
import { player } from "./player"
import "./shared-menu.css"

type World={id:string;name:string;role:"owner"|"builder"|"helper";ready:boolean;allowed:boolean}
type Listing={world:World|null;host:boolean;managed:boolean;guest:boolean}
type Invitation={id:string;token:string;expires:number}
type Members={members:{id:string;name:string;role:string;paused:number;canOwn:boolean}[];online:string[];invites:{id:string;expires:number;status:string}[];owner:boolean;transfer:{sender:string;recipient:string;expires:number}|null}
export async function worldRequest<T>(task:string,data:object={}):Promise<T>{
 const response=await fetch("/world/"+task,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data),cache:"no-store",redirect:"error"})
 if(!response.ok)throw Error(response.status===409?"This action is unavailable. Check the world, its four seats and invitations.":response.status===403?"You don't have permission for this action.": "Shared world unavailable. Please try again.")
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
 const reset=()=>box.replaceChildren(status)
 const load=async()=>{const list=await worldRequest<Listing>("list");if(!box.isConnected)return;await draw(list)}
 async function showInvite(world:World){
   const invitation=await worldRequest<Invitation>("invite",{world:world.id})
   const url=location.origin+"/invite#"+invitation.token
   const img=el("img");img.alt="Private invitation QR code";img.width=240;img.height=240
   const QRCode=await import("qrcode")
   img.src=await QRCode.toDataURL(url,{width:480,margin:4,errorCorrectionLevel:"M"})
   reset()
   box.append(el("h2","Invite a friend"),el("p","One player can join "+world.name+" using this link or QR code. They can choose their own username."),img,
     el("p","Expires "+new Date(invitation.expires*1000).toLocaleString()),
     button("Copy Invitation Link",async()=>{await navigator.clipboard.writeText(url);status.textContent="Invitation copied."}),
     button("Save QR Image",()=>{const a=el("a");a.href=img.src;a.download="Lantern-Bend-Invitation.png";a.click()}))
   if(typeof navigator.share==="function")box.append(button("Share invitation",()=>navigator.share({title:"Lantern Bend",url})))
   box.append(button("Revoke invitation",async()=>{if(confirm("Cancel this invitation?")){await worldRequest("revoke",{world:world.id,id:invitation.id});await load()}}),button("Done",load))
 }
 async function creation(inviting:boolean){
   reset();const name=el("input");name.maxLength=40;name.value=displayName()+"'s World";name.setAttribute("aria-label","Shared world name")
   box.append(el("h2","Create a shared world"),el("p","Invite up to three friends. Your personal and practice worlds stay on this device."),name)
   async function create(copy:boolean){
     if(name.value.trim().length<3||name.value.trim().length>40||!(/^[A-Za-z0-9 '’-]+$/.test(name.value.trim())))throw Error("Choose a world name with 3–40 letters, numbers, spaces, apostrophes or hyphens.")
     if(!confirm(copy?"Copy your personal world into a shared world? Your original stays on this device.":"Create a new shared world?"))return
     const world=await worldRequest<{id:string;name:string}>("create",{name:name.value.trim(),confirm:true,epoch:worldResetEpoch,...(copy?{copy:await opts.copy()}:{})})
     if(inviting)await showInvite({...world,role:"owner",ready:true,allowed:true})
     else opts.enter(world.id)
   }
   box.append(button("New shared world",()=>create(false)),button("Copy my personal world",()=>create(true)),button("Back",load))
 }
 async function draw(list:Listing){
  reset()
  const {world}=list
  if(opts.mode==="worlds"){
    box.append(el("h2","My World"),el("p","Play your own world on this device."),button("My World",opts.personal))
    box.append(el("h2","Play Together"),el("p","Play in one persistent shared world with up to four people."))
    if(world?.allowed)box.append(el("strong",world.name),button(opts.current===world.id?"Continue together":"Enter shared world",()=>opts.enter(world.id)),button("Manage in Account",opts.account))
    else if(list.host)box.append(button("Create shared world",()=>creation(false)))
    else box.append(el("p",world?"Your world access is paused.":"Ask a world owner for an invitation. Managed players may need their manager's permission."))
    return
  }
  if(list.host&&(!world||world.role==="owner")){
    const invite=button("Invite Player",()=>world?.ready?showInvite(world):creation(true))
    invite.prepend(createElement(UserPlus))
    box.append(invite)
  }
  if(!world?.allowed){box.append(el("p","No active shared world."));return}
  box.append(el("h2",world.name),button("Enter shared world",()=>opts.enter(world.id)))
  const listMembers=await worldRequest<Members>("members",{world:world.id})
  if(!box.isConnected)return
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
