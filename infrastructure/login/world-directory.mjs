import { availableName } from "./player-name.mjs"
import { threeWords } from "./words.mjs"
import { sealStarting } from "./delegation.mjs"
import { worldResetEpoch } from "../../game/src/world-reset.ts"

export const worldSchema = [
 "CREATE TABLE IF NOT EXISTS lb_keys_v1(world TEXT PRIMARY KEY,digest TEXT UNIQUE NOT NULL,sealed TEXT NOT NULL,enabled INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_blocked_v1(world TEXT NOT NULL,person TEXT NOT NULL,PRIMARY KEY(world,person))",
 "CREATE TABLE IF NOT EXISTS lb_worlds(id TEXT PRIMARY KEY,owner TEXT NOT NULL UNIQUE,name TEXT NOT NULL,seed TEXT NOT NULL,ready INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_members(person TEXT PRIMARY KEY,world TEXT NOT NULL,role TEXT NOT NULL,joined INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS lb_members_world ON lb_members(world)",
 "CREATE TABLE IF NOT EXISTS lb_invites(id TEXT PRIMARY KEY,digest TEXT UNIQUE NOT NULL,world TEXT NOT NULL,inviter TEXT NOT NULL,issued INTEGER NOT NULL,expires INTEGER NOT NULL,status TEXT NOT NULL,redeemed TEXT,claim TEXT,sealed TEXT)",
 "CREATE INDEX IF NOT EXISTS lb_invites_world ON lb_invites(world)",
 "CREATE TABLE IF NOT EXISTS lb_guests(person TEXT PRIMARY KEY,inviter TEXT NOT NULL,created INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_world_grants(person TEXT PRIMARY KEY,manager TEXT NOT NULL,host INTEGER NOT NULL,other_join INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_world_transfer(world TEXT PRIMARY KEY,sender TEXT NOT NULL,recipient TEXT NOT NULL,expires INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_world_reset(epoch TEXT PRIMARY KEY,finished INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_world_reset_pending(world TEXT PRIMARY KEY,owner TEXT NOT NULL)",
]
const idPattern=/^[A-Z2-9]{26}$/
const tokenPattern=/^[A-Z2-9]{52}$/
const normalizedCode=value=>typeof value==="string"?value.trim().toLowerCase().replace(/[\s-]+/g," "):""
const enc=new TextEncoder(),dec=new TextDecoder()
const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,"0")).join("")
const unhex=h=>Uint8Array.from(h.match(/../g)||[],n=>parseInt(n,16))
// The encrypted receipt is only available for an interrupted claim with both
// the original single-use invitation and an independent browser claim secret.
async function receiptKey(hash,claim){
 return crypto.subtle.importKey("raw",unhex(await hash("invite-receipt",claim)),{name:"AES-GCM"},false,["encrypt","decrypt"])
}
async function seal(hash,claim,data){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(claim)},await receiptKey(hash,claim),enc.encode(JSON.stringify(data)))
 return hex(iv)+hex(new Uint8Array(ciphertext))
}
async function unseal(hash,claim,data){
 const iv=unhex(data.slice(0,24))
 return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:enc.encode(claim)},await receiptKey(hash,claim),unhex(data.slice(24)))))
}
export function guest(sql,id){return !!sql("SELECT 1 FROM lb_guests WHERE person=?",id).length}

// Internal Worker operations only. No public route accepts these tasks.
// Block room actions while a reset is pending; existing account operations
// remain available. The pending list survives interrupted Worker requests.
export function resetWorldDirectory({sql,atomic,one,task,a,requireTrue,out}) {
 requireTrue(a.epoch===worldResetEpoch,403)
 return atomic(()=>{
  let reset=one("SELECT finished FROM lb_world_reset WHERE epoch=?",worldResetEpoch)
  if(task==="world-reset-status")return out({finished:reset?.finished===1})
  if(task==="world-reset-begin"&&!reset){
   sql("INSERT INTO lb_world_reset VALUES(?,0)",worldResetEpoch)
   sql("INSERT INTO lb_world_reset_pending SELECT id,owner FROM lb_worlds")
   reset={finished:0}
  }
  requireTrue(reset,409)
  if(task==="world-reset-done"&&!reset.finished){
   requireTrue(idPattern.test(a.world)&&idPattern.test(a.owner)&&/^[a-f0-9]{64}$/.test(a.seed),400)
   const pending=one("SELECT owner FROM lb_world_reset_pending WHERE world=?",a.world)
   if(pending){
    requireTrue(pending.owner===a.owner,409)
    sql("UPDATE lb_worlds SET seed=?,ready=1 WHERE id=? AND owner=?",a.seed,a.world,a.owner)
    sql("DELETE FROM lb_world_reset_pending WHERE world=?",a.world)
   }
  }
  if(!one("SELECT 1 FROM lb_world_reset_pending LIMIT 1")){
   sql("UPDATE lb_world_reset SET finished=1 WHERE epoch=?",worldResetEpoch)
   return out({finished:true,rooms:[]})
  }
  return out({finished:false,rooms:sql("SELECT world,owner FROM lb_world_reset_pending ORDER BY world LIMIT 12")})
 })
}

export async function worldAction(ctx){
 const {sql,atomic,one,task,a,now,hash,random,token,cookie,readCookie,cookies,sid,role,active,current,signed,out,requireTrue,addSession,throttle,sourceKey}=ctx
 requireTrue(one("SELECT finished FROM lb_world_reset WHERE epoch=?",worldResetEpoch)?.finished!==0,503)
 const person=id=>one("SELECT * FROM people WHERE id=?",id)
 const world=id=>one("SELECT * FROM lb_worlds WHERE id=?",id)
 const membership=(id,world)=>one("SELECT * FROM lb_members WHERE person=? AND world=?",id,world)
 const grant=p=>p?.manager&&one("SELECT * FROM lb_world_grants WHERE person=? AND manager=?",p.id,p.manager)
 const canHost=p=>active(p)&&(!!p.subject||!!one("SELECT 1 FROM lb_password_v1 WHERE person=? AND independent=1",p.id)||!!grant(p)?.host)
 const canJoin=(p,w)=>active(p)&&(!p.manager||p.manager===w.owner||p.id===w.owner&&!!grant(p)?.host||!!grant(p)?.other_join)
 // Legacy helper records remain valid. Membership grants the same gameplay
 // permissions to every admitted non-owner; owner checks stay separate.
 const gameplayRole=stored=>{
  requireTrue(["owner","builder","helper"].includes(stored),403)
  return stored==="owner"?"owner":"builder"
 }
 const authority=(p,id)=>{
  requireTrue(active(p)&&idPattern.test(id),403)
  const m=membership(p.id,id),w=world(id)
  requireTrue(active(p)&&w?.ready===1&&m?.world===id&&canJoin(p,w),403)
  return {id:p.id,world:id,role:gameplayRole(m.role),name:p.alias||"Player",handle:p.handle}
 }
 const ownerOf=(p,id)=>{
  const w=world(id)
  requireTrue(w?.owner===p.id&&membership(p.id,id)?.role==="owner"&&canHost(p),403)
  return w
 }
 const size=id=>one("SELECT count(*) AS n FROM lb_members WHERE world=?",id).n
 const rememberWorld=(id,w)=>sql("INSERT INTO lb_world_history VALUES(?,?,?,?,?) ON CONFLICT(person,world) DO UPDATE SET name=excluded.name,owner_name=excluded.owner_name,joined=excluded.joined",id,w.id,w.name,person(w.owner)?.alias||"Player",now())
 const safeInvite=(row)=>{
  const w=row&&world(row.world)
  requireTrue(row&&w?.ready===1&&w.owner===row.inviter&&canHost(person(row.inviter)),404)
  return w
 }
 const keyFor=id=>one("SELECT * FROM lb_keys_v1 WHERE world=?",id)
 const blocked=(w,p)=>one("SELECT 1 FROM lb_blocked_v1 WHERE world=? AND person=?",w,p)
 const issueKey=async(id,replace=false)=>{
  for(let n=0;n<6;n++){
   const code=threeWords()
   const [digest,sealed]=await Promise.all([hash("world-invite-code",code),seal(hash,"world-key:"+id,code)])
   if(one("SELECT 1 FROM lb_invite_codes WHERE digest=?",digest))continue
   return {digest,sealed,replace}
  }
  throw Error("Code unavailable")
 }
 const installKey=(id,key)=>{
   if(!key.replace&&keyFor(id))return
   requireTrue(!one("SELECT 1 FROM lb_invite_codes WHERE digest=?",key.digest),409)
   sql("INSERT INTO lb_invite_codes VALUES(?,?)",key.digest,"reserved:"+key.digest)
   sql("INSERT INTO lb_keys_v1 VALUES(?,?,?,1) ON CONFLICT(world) DO UPDATE SET digest=excluded.digest,sealed=excluded.sealed",id,key.digest,key.sealed)
 }
 if(task==="world-code"){
   const p=signed(),w=ownerOf(p,a.world)
   requireTrue(w.ready===1&&["show","disable","enable","regenerate"].includes(a.mode),400)
   const change=a.mode!=="show"
   if(change){requireTrue(a.confirm===true,400);throttle("world-key-"+p.id,24,300)}
   const replace=a.mode==="regenerate"
   const key=replace||!keyFor(w.id)?await issueKey(w.id,replace):null
   const row=atomic(()=>{
     ownerOf(signed(),w.id)
     if(key)installKey(w.id,key)
     if(["disable","enable"].includes(a.mode))sql("UPDATE lb_keys_v1 SET enabled=? WHERE world=?",a.mode==="enable"?1:0,w.id)
     return keyFor(w.id)
   })
   const code=await unseal(hash,"world-key:"+w.id,row.sealed)
   ownerOf(signed(),w.id)
   return out({code,enabled:!!row.enabled,name:w.name,world:w.id})
 }
 if(task==="world-add"||task==="world-inspect"){
   const actor=signed()
   throttle("key-player-"+actor.id,18,300)
   throttle("key-house-"+sourceKey,80,300)
   throttle("key-total",600,300)
   const code=normalizedCode(a.code)
   requireTrue(/^[a-z]{3,24} [a-z]{3,24} [a-z]{3,24}$/.test(code),400)
   const digest=await hash("world-invite-code",code)
   return atomic(()=>{
     const p=signed();requireTrue(p.id===actor.id,403)
     const row=one("SELECT world,enabled FROM lb_keys_v1 WHERE digest=?",digest)
     requireTrue(row,404)
     const w=world(row.world)
     requireTrue(w?.ready===1&&active(person(w.owner)),404)
     const member=membership(p.id,w.id)
     requireTrue(canJoin(p,w)&&!blocked(w.id,p.id),403)
     requireTrue(member||row.enabled,410)
     requireTrue(member||size(w.id)<4,409)
     if(task==="world-add"&&!member){
       requireTrue(a.confirm===true&&(!a.world||a.world===w.id),400)
       sql("INSERT INTO lb_members VALUES(?,?,?,?)",p.id,w.id,"builder",now())
       rememberWorld(p.id,w)
     }
     return out({world:w.id,name:w.name,joined:!!member||task==="world-add"})
   })
 }
 if(task==="world-authorize"){
  const p=signed(),result=authority(p,a.world)
  return out({...result,verifier:sid})
 }
 if(task==="world-lease"||task==="world-lease-batch"){
  // Internal methods, never exposed as public access tasks.
  const lease=(entry)=>{
   const p=one("SELECT p.*,s.handle FROM sessions s JOIN people p ON p.id=s.person WHERE s.digest=? AND s.person=? AND s.expires>?",entry.verifier,entry.player,now())
   return authority(p,a.world)
  }
  if(task==="world-lease"){
   const member=lease(a)
   const row=one("SELECT appearance FROM lb_avatars WHERE person=?",member.id)
   if(row?.appearance)member.look=JSON.parse(row.appearance)
   return out(member)
  }
  requireTrue(Array.isArray(a.entries)&&a.entries.length<=4&&idPattern.test(a.world),400)
  return out({leases:a.entries.map(entry=>{try{return lease(entry)}catch{return null}})})
 }
 if(task==="world-list"){
  const p=signed(),last=one("SELECT world FROM lb_world_last WHERE person=?",p.id)?.world
  const memberships=sql("SELECT w.*,m.role,m.joined,owner.alias AS ownerName FROM lb_members m JOIN lb_worlds w ON w.id=m.world JOIN people owner ON owner.id=w.owner WHERE m.person=? ORDER BY m.joined DESC,w.id",p.id)
  const former=sql("SELECT h.* FROM lb_world_history h WHERE h.person=? AND NOT EXISTS(SELECT 1 FROM lb_members m WHERE m.person=h.person AND m.world=h.world)",p.id)
  const worlds=[...memberships.map(w=>({id:w.id,name:w.name,ownerName:w.ownerName||"Player",ready:!!w.ready,role:gameplayRole(w.role),allowed:!!(w.ready&&canJoin(p,w)),joined:w.joined,...(w.role==="owner"&&!w.ready?{seed:w.seed}:{})})),...former.map(w=>({id:w.world,name:w.name,ownerName:w.owner_name,role:"former",ready:true,allowed:false,joined:w.joined}))].sort((a,b)=>b.joined-a.joined||a.id.localeCompare(b.id))
  const selected=worlds.find(w=>w.id===last&&w.allowed)||worlds.find(w=>w.allowed)||worlds[0]||null
  const offset=Number.isSafeInteger(a.offset)&&a.offset>=0?a.offset:0
  return out({worlds:worlds.slice(offset,offset+20),nextOffset:offset+20<worlds.length?offset+20:null,world:selected,lastWorld:last||null,pending:worlds.find(w=>w.role==="owner"&&!w.ready)||null,
   host:!!canHost(p),managed:!!p.manager,guest:guest(sql,p.id)})
 }
 if(task==="world-played"){
  const p=signed();authority(p,a.world)
  sql("INSERT INTO lb_world_last VALUES(?,?,?) ON CONFLICT(person) DO UPDATE SET world=excluded.world,played=excluded.played",p.id,a.world,now())
  return out()
 }
 if(task==="world-create"){
  const p=signed()
  requireTrue(a.confirm===true&&canHost(p)&&/^[a-f0-9]{64}$/.test(a.seed),403)
  const name=typeof a.name==="string"?a.name.trim():""
  requireTrue(name.length>=3&&name.length<=40&&/^[A-Za-z0-9 '’-]+$/.test(name),400)
  const id=random(26)
  return atomic(()=>{
   const self=signed(),request=typeof a.request==="string"&&/^[a-f0-9-]{36}$/.test(a.request)?a.request:null
   requireTrue(canHost(self))
   if(request){
    const prior=one("SELECT world,seed FROM lb_world_create_requests WHERE person=? AND request=?",self.id,request)
    if(prior){
     const w=ownerOf(self,prior.world)
     requireTrue(w.name===name&&w.seed===prior.seed,409)
     if(!w.ready)requireTrue(prior.seed===a.seed,409)
     return out({id:w.id,seed:w.seed,ready:!!w.ready})
    }
   }
   // A different request must never cancel or reuse an in-flight reservation.
   const pending=one("SELECT * FROM lb_worlds w WHERE w.owner=? AND w.ready=0 AND NOT EXISTS(SELECT 1 FROM lb_world_create_requests r WHERE r.world=w.id) AND w.name=? AND w.seed=?",self.id,name,a.seed)
   if(pending){
    requireTrue(pending.seed===a.seed&&pending.name===name,409)
    if(request)sql("INSERT INTO lb_world_create_requests VALUES(?,?,?,?)",self.id,request,pending.id,a.seed)
    return out({id:pending.id,seed:pending.seed,ready:false})
   }
   sql("INSERT INTO lb_worlds VALUES(?,?,?,?,0,?)",id,self.id,name,a.seed,now())
   sql("INSERT INTO lb_members VALUES(?,?,?,?)",self.id,id,"owner",now())
   rememberWorld(self.id,{id,name,owner:self.id})
   if(request)sql("INSERT INTO lb_world_create_requests VALUES(?,?,?,?)",self.id,request,id,a.seed)
   return out({id,seed:a.seed,ready:false})
  })
 }
 if(task==="world-cancel-pending"){
  const p=signed()
  return atomic(()=>{
   const w=ownerOf(p,a.world)
   requireTrue(!w.ready&&w.seed===a.seed,409)
   sql("DELETE FROM lb_world_create_requests WHERE world=?",w.id)
   sql("DELETE FROM lb_world_history WHERE world=?",w.id)
   sql("DELETE FROM lb_members WHERE world=?",w.id)
   sql("DELETE FROM lb_worlds WHERE id=? AND ready=0",w.id)
   return out()
  })
 }
 if(task==="world-ready"){
  const w=ownerOf(signed(),a.world)
  requireTrue(w.seed===a.seed)
  const initial=keyFor(w.id)?null:await issueKey(w.id)
  atomic(()=>{
    ownerOf(signed(),w.id)
    if(initial)installKey(w.id,initial)
    sql("UPDATE lb_worlds SET ready=1 WHERE id=?",w.id)
  })
  return out({id:w.id,name:w.name})
 }
 if(task==="world-members"){
  const p=signed(),auth=authority(p,a.world)
  const rows=sql("SELECT m.person AS id,m.role,p.alias AS name,p.paused FROM lb_members m JOIN people p ON p.id=m.person WHERE m.world=? ORDER BY m.joined,m.person",auth.world)
  const invites=auth.role==="owner"?sql("SELECT id,expires,status,redeemed FROM lb_invites WHERE world=? AND issued>? ORDER BY issued DESC LIMIT 32",auth.world,now()-7*86400).map(i=>({ ...i,status:i.status==="waiting"&&i.expires<=now()?"expired":i.status })): []
  const transfer=one("SELECT sender,recipient,expires FROM lb_world_transfer WHERE world=? AND expires>?",auth.world,now())
  const removed=auth.role==="owner"?sql("SELECT b.person AS id,p.alias AS name FROM lb_blocked_v1 b JOIN people p ON p.id=b.person WHERE b.world=?",auth.world):[]
  return out({removed,members:rows.map(member=>({...member,role:gameplayRole(member.role),canOwn:!!canHost(person(member.id))})),invites,owner:auth.role==="owner",transfer:transfer&&(auth.role==="owner"||transfer.recipient===p.id)?transfer:null})
 }
 if(task==="world-invite"){
  const p=signed(),w=ownerOf(p,a.world)
  requireTrue(w.ready===1)
  requireTrue(!!p.alias,409)
  throttle("world-invite-"+p.id,12,3600)
  const secret=token(),code=threeWords(),id=random(26)
  const [digest,codeDigest]=await Promise.all([hash("invite",secret),hash("world-invite-code",code)])
  return atomic(()=>{
    const self=signed();ownerOf(self,w.id)
    requireTrue(size(w.id)<4,409)
    // Expired offers are visible but do not reserve scarce active seats.
    requireTrue(one("SELECT count(*) AS n FROM lb_invites WHERE world=? AND status='waiting' AND expires>?",w.id,now()).n<4,409)
    requireTrue(!one("SELECT 1 FROM lb_invite_codes WHERE digest=?",codeDigest),409)
    sql("INSERT INTO lb_invites(id,digest,world,inviter,issued,expires,status) VALUES(?,?,?,?,?,?,'waiting')",id,digest,w.id,self.id,now(),now()+86400)
    sql("INSERT INTO lb_invite_codes VALUES(?,?)",codeDigest,id)
    if(self.subject)sql("INSERT INTO lb_invite_management VALUES(?,?)",id,self.id)
    return out({id,token:secret,code,expires:now()+86400,managed:!!self.subject})
  })
 }
 if(task==="world-revoke"){
  const p=signed();ownerOf(p,a.world)
  requireTrue(one("UPDATE lb_invites SET status='revoked' WHERE id=? AND world=? AND status='waiting' AND expires>? RETURNING id",a.id,a.world,now()),409)
  return out()
 }
 if(task==="world-offer-owner"||task==="world-cancel-owner"||task==="world-accept-owner"){
  signed()
  return atomic(()=>{
   const self=signed(),w=world(a.world)
   requireTrue(a.confirm===true&&w?.ready===1,400)
   if(task==="world-offer-owner"){
    ownerOf(self,w.id)
    requireTrue(idPattern.test(a.id)&&a.id!==self.id&&!!membership(a.id,w.id)&&canHost(person(a.id)),403)
    sql("INSERT OR REPLACE INTO lb_world_transfer VALUES(?,?,?,?)",w.id,self.id,a.id,now()+86400)
    return out()
   }
   if(task==="world-cancel-owner"){
    ownerOf(self,w.id);sql("DELETE FROM lb_world_transfer WHERE world=?",w.id);return out()
   }
   const offer=one("SELECT * FROM lb_world_transfer WHERE world=?",w.id)
   requireTrue(offer?.recipient===self.id&&offer.sender===w.owner&&offer.expires>now()&&!!membership(self.id,w.id)&&canHost(self)&&canHost(person(w.owner)),403)
   sql("DELETE FROM lb_keys_v1 WHERE world=?",w.id)
   sql("UPDATE lb_worlds SET owner=? WHERE id=?",self.id,w.id)
   sql("UPDATE lb_members SET role='builder' WHERE person=? AND world=?",w.owner,w.id)
   sql("UPDATE lb_members SET role='owner' WHERE person=? AND world=?",self.id,w.id)
   sql("UPDATE lb_invites SET status='revoked' WHERE world=? AND status='waiting'",w.id)
   sql("DELETE FROM lb_world_transfer WHERE world=?",w.id)
   return out({changed:[self.id,w.owner],world:w.id})
  })
 }
 if(task==="world-unblock"){
  ownerOf(signed(),a.world)
  requireTrue(a.confirm===true&&idPattern.test(a.id),400)
  sql("DELETE FROM lb_blocked_v1 WHERE world=? AND person=?",a.world,a.id)
  return out({ok:true})
 }
 if(task==="world-role"||task==="world-remove"){
  const p=signed();ownerOf(p,a.world)
  requireTrue(idPattern.test(a.id)&&a.id!==p.id&&!!membership(a.id,a.world),403)
  if(task==="world-role"){
    requireTrue(["builder","helper"].includes(a.role),400)
    // Keep old clients compatible without allowing construction restrictions.
    return out({changed:a.id,role:"builder"})
  }else atomic(()=>{
    sql("INSERT OR IGNORE INTO lb_blocked_v1 VALUES(?,?)",a.world,a.id)
    sql("DELETE FROM lb_members WHERE person=? AND world=?",a.id,a.world)
  })
  return out({changed:a.id})
 }
 if(task==="world-leave"){
  const p=signed(),m=membership(p.id,a.world);requireTrue(m&&m.role!=="owner",403)
  sql("DELETE FROM lb_members WHERE person=? AND world=?",p.id,m.world)
  return out({changed:p.id})
 }
 if(task==="world-grant"){
  const p=signed(),child=person(a.id)
  requireTrue(role(p)==="manager"&&child?.manager===p.id&&a.confirm===true,403)
  sql("INSERT OR REPLACE INTO lb_world_grants VALUES(?,?,?,?)",child.id,p.id,Number(a.host===true),Number(a.join===true))
  return out({changed:child.id,worlds:sql("SELECT world FROM lb_members WHERE person=?",child.id).map(m=>m.world)})
 }
 if(task==="world-preview"||task==="world-name-check"||task==="world-redeem"||task==="world-enroll-ack"){
  throttle("world-source-"+sourceKey,60,300)
  let row
  if(a.code!==undefined){
   requireTrue(a.token===undefined,400)
   throttle("world-code-source-"+sourceKey,20,300)
   const actor=current()
   if(actor)throttle("world-code-player-"+actor.id,20,300)
   const code=normalizedCode(a.code)
   requireTrue(/^[a-z]{3,24} [a-z]{3,24} [a-z]{3,24}$/.test(code),400)
   const digest=await hash("world-invite-code",code)
   row=one("SELECT i.* FROM lb_invites i JOIN lb_invite_codes c ON i.id=c.invite WHERE c.digest=?",digest)
  }else{
   requireTrue(tokenPattern.test(a.token),400)
   const digest=await hash("invite",a.token)
   row=one("SELECT * FROM lb_invites WHERE digest=?",digest)
  }
  const w=row?.status==="waiting"?safeInvite(row):row&&world(row.world)
  requireTrue(row&&w?.ready===1,404)
  const p=current()
  if(task==="world-preview"||task==="world-name-check"){
   requireTrue(row.status==="waiting"&&row.expires>now(),410)
   requireTrue(size(w.id)<4||(p&&!!membership(p.id,w.id)),409)
   if(task==="world-name-check")return out(availableName(sql,a.name))
   return out({world:w.name,inviter:person(row.inviter)?.alias||"World owner",seats:size(w.id),expires:row.expires,signed:!!p,player:p?.alias||null,managed:!!one("SELECT 1 FROM lb_invite_management WHERE invite=? AND manager=?",row.id,row.inviter)})
  }
  requireTrue(tokenPattern.test(a.claim),400)
  const claim=await hash("invite-claim",a.claim)
  if(task==="world-enroll-ack"){
   requireTrue(p&&row.status==="joined"&&row.claim===claim&&row.redeemed===p.id,403)
   sql("UPDATE lb_invites SET sealed=NULL WHERE id=?",row.id)
   return out()
  }
  requireTrue(a.confirm===true,400)
  if(row.status==="joined"){
   requireTrue(row.claim===claim&&row.expires>now(),410)
   if(!row.sealed){
    requireTrue(p&&p.id===row.redeemed&&!!membership(p.id,w.id),410)
    return out({ok:true,world:w.id})
   }
   const saved=await unseal(hash,claim,row.sealed)
   const [proof,wordsDigest]=await Promise.all([hash("browser",saved.browser),hash("words",saved.words)])
   return atomic(()=>{
    const prior=one("SELECT * FROM lb_invites WHERE id=?",row.id),existing=current()
    requireTrue(prior.status==="joined"&&prior.claim===claim&&prior.sealed===row.sealed&&prior.redeemed===saved.id&&prior.expires>now(),410)
    requireTrue(!existing||existing.id===saved.id,409)
    const enrolled=person(saved.id)
    requireTrue(active(enrolled)&&enrolled.words===wordsDigest&&one("SELECT 1 FROM browsers WHERE person=? AND proof=? AND expires>?",saved.id,proof,now()),403)
    const result=addSession(enrolled,"words",proof,[cookie("browser",saved.browser,365*86400)])
    return out({...result.body,world:membership(saved.id,w.id)?w.id:null,words:saved.words,pass:saved.pass},result.set)
   })
  }
  requireTrue(row.status==="waiting"&&row.expires>now(),410)
  if(a.existing===true){
   return atomic(()=>{
    const self=signed(),fresh=one("SELECT * FROM lb_invites WHERE id=?",row.id)
    requireTrue(fresh?.status==="waiting"&&fresh.expires>now()&&safeInvite(fresh).id===w.id,410)
    requireTrue(canJoin(self,w)&&!blocked(w.id,self.id),403)
    const current=membership(self.id,w.id)
    if(!current){
      requireTrue(size(w.id)<4,409)
      sql("INSERT INTO lb_members VALUES(?,?,?,?)",self.id,w.id,"builder",now())
      rememberWorld(self.id,w)
    }
    sql("UPDATE lb_invites SET status='joined',redeemed=?,claim=? WHERE id=?",self.id,claim,row.id)
    return out({ok:true,world:w.id})
   })
  }
  requireTrue(!p,409)
  const managed=!!one("SELECT 1 FROM lb_invite_management WHERE invite=? AND manager=?",row.id,row.inviter)
  if(managed)requireTrue(a.manage===true,400)
  const chosen=availableName(sql,a.name)
  requireTrue(chosen.available,409)
  throttle("world-enroll-"+sourceKey,8,3600)
  const id=random(26),words=threeWords(),pass=random(12),browser=token()
  const [wordDigest,passDigest,proof,sealed]=await Promise.all([
   hash("words",words),hash("pass",pass),hash("browser",browser),seal(hash,claim,{id,words,pass,browser})
  ])
  const starting=managed?await sealStarting(hash,row.inviter,id,row.id,wordDigest,words):null
  return atomic(()=>{
   requireTrue(!current(),409)
   const fresh=one("SELECT * FROM lb_invites WHERE id=?",row.id)
   requireTrue(fresh?.status==="waiting"&&fresh.expires>now()&&safeInvite(fresh).id===w.id,410)
   const delegation=one("SELECT manager FROM lb_invite_management WHERE invite=?",row.id)
   requireTrue(managed===!!delegation&&(!delegation||(delegation.manager===row.inviter&&!!person(row.inviter)?.subject&&a.manage===true)),403)
   requireTrue(size(w.id)<4,409)
   const chosen=availableName(sql,a.name);requireTrue(chosen.available,409)
   requireTrue(!one("SELECT 1 FROM retired WHERE digest=?",wordDigest),409)
   sql("INSERT INTO retired VALUES(?)",wordDigest)
   sql("INSERT INTO people(id,alias,words) VALUES(?,?,?)",id,chosen.name,wordDigest)
   sql("INSERT INTO lb_avatars(person) VALUES(?)",id)
   sql("INSERT INTO lb_guests VALUES(?,?,?)",id,w.owner,now())
   if(managed)sql("INSERT INTO lb_invited_managers VALUES(?,?,?,?,?,?,?)",id,row.inviter,row.id,now(),now()+86400,wordDigest,starting)
   sql("INSERT INTO browsers VALUES(?,?,?)",id,proof,now()+365*86400)
   sql("INSERT INTO passes VALUES(?,?,?)",id,passDigest,now()+86400)
   sql("INSERT INTO lb_members VALUES(?,?,?,?)",id,w.id,"builder",now())
   rememberWorld(id,w)
   sql("UPDATE lb_invites SET status='joined',redeemed=?,claim=?,sealed=? WHERE id=?",id,claim,sealed,row.id)
   const result=addSession(person(id),"words",proof,[cookie("browser",browser,365*86400)])
   return out({...result.body,world:w.id,words,pass},result.set)
  })
 }
 requireTrue(false,404)
}
