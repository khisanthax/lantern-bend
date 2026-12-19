import { availableName } from "./player-name.mjs"
import { threeWords } from "./words.mjs"

export const worldSchema = [
 "CREATE TABLE IF NOT EXISTS lb_worlds(id TEXT PRIMARY KEY,owner TEXT NOT NULL UNIQUE,name TEXT NOT NULL,seed TEXT NOT NULL,ready INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_members(person TEXT PRIMARY KEY,world TEXT NOT NULL,role TEXT NOT NULL,joined INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS lb_members_world ON lb_members(world)",
 "CREATE TABLE IF NOT EXISTS lb_invites(id TEXT PRIMARY KEY,digest TEXT UNIQUE NOT NULL,world TEXT NOT NULL,inviter TEXT NOT NULL,issued INTEGER NOT NULL,expires INTEGER NOT NULL,status TEXT NOT NULL,redeemed TEXT,claim TEXT,sealed TEXT)",
 "CREATE INDEX IF NOT EXISTS lb_invites_world ON lb_invites(world)",
 "CREATE TABLE IF NOT EXISTS lb_guests(person TEXT PRIMARY KEY,inviter TEXT NOT NULL,created INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_world_grants(person TEXT PRIMARY KEY,manager TEXT NOT NULL,host INTEGER NOT NULL,other_join INTEGER NOT NULL)",
]
const idPattern=/^[A-Z2-9]{26}$/
const tokenPattern=/^[A-Z2-9]{52}$/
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

export async function worldAction(ctx){
 const {sql,atomic,one,task,a,now,hash,random,token,cookie,readCookie,cookies,sid,role,active,current,signed,out,requireTrue,addSession,throttle,sourceKey}=ctx
 const person=id=>one("SELECT * FROM people WHERE id=?",id)
 const world=id=>one("SELECT * FROM lb_worlds WHERE id=?",id)
 const membership=id=>one("SELECT * FROM lb_members WHERE person=?",id)
 const grant=p=>p?.manager&&one("SELECT * FROM lb_world_grants WHERE person=? AND manager=?",p.id,p.manager)
 const canHost=p=>active(p)&&(!!p.subject||!!grant(p)?.host)
 const canJoin=(p,w)=>active(p)&&(!p.manager||p.manager===w.owner||p.id===w.owner&&!!grant(p)?.host||!!grant(p)?.other_join)
 const authority=(p,id)=>{
  requireTrue(active(p)&&idPattern.test(id),403)
  const m=membership(p.id),w=world(id)
  requireTrue(active(p)&&w?.ready===1&&m?.world===id&&canJoin(p,w),403)
  return {id:p.id,world:id,role:m.role,name:p.alias||"Player",handle:p.handle}
 }
 const ownerOf=(p,id)=>{
  const w=world(id)
  requireTrue(w?.owner===p.id&&membership(p.id)?.world===id&&canHost(p),403)
  return w
 }
 const size=id=>one("SELECT count(*) AS n FROM lb_members WHERE world=?",id).n
 const safeInvite=(row)=>{
  const w=row&&world(row.world)
  requireTrue(row&&w?.ready===1&&w.owner===row.inviter&&canHost(person(row.inviter)),404)
  return w
 }
 if(task==="world-authorize"){
  const p=signed(),result=authority(p,a.world)
  return out({...result,verifier:sid})
 }
 if(task==="world-lease"){
  // Internal method, never exposed as a public access task. The room retains
  // only the lookup verifier, not a session cookie or the permanent credentials.
  const p=one("SELECT p.*,s.handle FROM sessions s JOIN people p ON p.id=s.person WHERE s.digest=? AND s.person=? AND s.expires>?",a.verifier,a.player,now())
  return out(authority(p,a.world))
 }
 if(task==="world-list"){
  const p=signed(),m=membership(p.id),w=m&&world(m.world)
  return out({world:w?{id:w.id,name:w.name,ready:!!w.ready,role:m.role,allowed:!!(w.ready&&canJoin(p,w)),...(m.role==="owner"&&!w.ready?{seed:w.seed}:{})}:null,
   host:!!canHost(p),managed:!!p.manager,guest:guest(sql,p.id)})
 }
 if(task==="world-create"){
  const p=signed()
  requireTrue(a.confirm===true&&canHost(p)&&/^[a-f0-9]{64}$/.test(a.seed),403)
  const name=typeof a.name==="string"?a.name.trim():""
  requireTrue(name.length>=3&&name.length<=40&&/^[A-Za-z0-9 '’-]+$/.test(name),400)
  const id=random(26)
  return atomic(()=>{
   const self=signed(),existing=membership(self.id)
   requireTrue(canHost(self))
   if(existing){
    const w=world(existing.world)
    requireTrue(w.owner===self.id&&w.ready===0&&w.seed===a.seed,409)
    return out({id:w.id,seed:w.seed})
   }
   requireTrue(!one("SELECT 1 FROM lb_worlds WHERE owner=?",self.id),409)
   sql("INSERT INTO lb_worlds VALUES(?,?,?,?,0,?)",id,self.id,name,a.seed,now())
   sql("INSERT INTO lb_members VALUES(?,?,?,?)",self.id,id,"owner",now())
   return out({id,seed:a.seed})
  })
 }
 if(task==="world-cancel-pending"){
  const p=signed()
  return atomic(()=>{
   const w=ownerOf(p,a.world)
   requireTrue(!w.ready&&w.seed===a.seed,409)
   sql("DELETE FROM lb_members WHERE world=?",w.id)
   sql("DELETE FROM lb_worlds WHERE id=? AND ready=0",w.id)
   return out()
  })
 }
 if(task==="world-ready"){
  const w=ownerOf(signed(),a.world)
  requireTrue(w.seed===a.seed)
  sql("UPDATE lb_worlds SET ready=1 WHERE id=?",w.id)
  return out({id:w.id,name:w.name})
 }
 if(task==="world-members"){
  const p=signed(),auth=authority(p,a.world)
  const rows=sql("SELECT m.person AS id,m.role,p.alias AS name,p.paused FROM lb_members m JOIN people p ON p.id=m.person WHERE m.world=? ORDER BY m.joined,m.person",auth.world)
  const invites=auth.role==="owner"?sql("SELECT id,expires,status,redeemed FROM lb_invites WHERE world=? AND issued>? ORDER BY issued DESC LIMIT 32",auth.world,now()-7*86400).map(i=>({ ...i,status:i.status==="waiting"&&i.expires<=now()?"expired":i.status })): []
  return out({members:rows,invites,owner:auth.role==="owner"})
 }
 if(task==="world-invite"){
  const p=signed(),w=ownerOf(p,a.world)
  requireTrue(w.ready===1)
  requireTrue(!!p.alias,409)
  throttle("world-invite-"+p.id,12,3600)
  const secret=token(),digest=await hash("invite",secret),id=random(26)
  return atomic(()=>{
    const self=signed();ownerOf(self,w.id)
    requireTrue(size(w.id)<4,409)
    // Expired offers are visible but do not reserve scarce active seats.
    requireTrue(one("SELECT count(*) AS n FROM lb_invites WHERE world=? AND status='waiting' AND expires>?",w.id,now()).n<4,409)
    sql("INSERT INTO lb_invites(id,digest,world,inviter,issued,expires,status) VALUES(?,?,?,?,?,?,'waiting')",id,digest,w.id,self.id,now(),now()+86400)
    return out({id,token:secret,expires:now()+86400})
  })
 }
 if(task==="world-revoke"){
  const p=signed();ownerOf(p,a.world)
  requireTrue(one("UPDATE lb_invites SET status='revoked' WHERE id=? AND world=? AND status='waiting' AND expires>? RETURNING id",a.id,a.world,now()),409)
  return out()
 }
 if(task==="world-role"||task==="world-remove"){
  const p=signed();ownerOf(p,a.world)
  requireTrue(idPattern.test(a.id)&&a.id!==p.id&&membership(a.id)?.world===a.world,403)
  if(task==="world-role"){
    requireTrue(["builder","helper"].includes(a.role),400)
    sql("UPDATE lb_members SET role=? WHERE person=? AND world=?",a.role,a.id,a.world)
  }else sql("DELETE FROM lb_members WHERE person=? AND world=?",a.id,a.world)
  return out({changed:a.id})
 }
 if(task==="world-leave"){
  const p=signed(),m=membership(p.id);requireTrue(m&&m.world===a.world&&m.role!=="owner",403)
  sql("DELETE FROM lb_members WHERE person=? AND world=?",p.id,m.world)
  return out({changed:p.id})
 }
 if(task==="world-grant"){
  const p=signed(),child=person(a.id)
  requireTrue(role(p)==="manager"&&child?.manager===p.id&&a.confirm===true,403)
  sql("INSERT OR REPLACE INTO lb_world_grants VALUES(?,?,?,?)",child.id,p.id,Number(a.host===true),Number(a.join===true))
  return out({changed:child.id,world:membership(child.id)?.world||null})
 }
 if(task==="world-preview"||task==="world-name-check"||task==="world-redeem"||task==="world-enroll-ack"){
  throttle("world-source-"+sourceKey,60,300)
  requireTrue(tokenPattern.test(a.token),400)
  const digest=await hash("invite",a.token)
  const row=one("SELECT * FROM lb_invites WHERE digest=?",digest)
  const w=safeInvite(row)
  const p=current()
  if(task==="world-preview"||task==="world-name-check"){
   requireTrue(row.status==="waiting"&&row.expires>now(),410)
   requireTrue(size(w.id)<4||(p&&membership(p.id)?.world===w.id),409)
   if(task==="world-name-check")return out(availableName(sql,a.name))
   return out({world:w.name,inviter:person(w.owner)?.alias||"World owner",seats:size(w.id),expires:row.expires,signed:!!p,player:p?.alias||null})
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
    requireTrue(p&&p.id===row.redeemed&&membership(p.id)?.world===w.id,410)
    return out({ok:true,world:w.id})
   }
   const saved=await unseal(hash,claim,row.sealed)
   const proof=await hash("browser",saved.browser)
   return atomic(()=>{
    const prior=one("SELECT * FROM lb_invites WHERE id=?",row.id),existing=current()
    requireTrue(prior.status==="joined"&&prior.claim===claim&&prior.sealed===row.sealed&&prior.redeemed===saved.id&&prior.expires>now(),410)
    requireTrue(!existing||existing.id===saved.id,409)
    requireTrue(active(person(saved.id))&&membership(saved.id)?.world===w.id,403)
    const result=addSession(person(saved.id),"words",proof,[cookie("browser",saved.browser,365*86400)])
    return out({...result.body,world:w.id,words:saved.words,pass:saved.pass},result.set)
   })
  }
  requireTrue(row.status==="waiting"&&row.expires>now(),410)
  if(a.existing===true){
   return atomic(()=>{
    const self=signed(),fresh=one("SELECT * FROM lb_invites WHERE id=?",row.id)
    requireTrue(fresh?.status==="waiting"&&fresh.expires>now()&&safeInvite(fresh).id===w.id,410)
    requireTrue(canJoin(self,w),403)
    const current=membership(self.id)
    requireTrue(!current||current.world===w.id,409)
    if(!current){
      requireTrue(size(w.id)<4,409)
      sql("INSERT INTO lb_members VALUES(?,?,?,?)",self.id,w.id,"helper",now())
    }
    sql("UPDATE lb_invites SET status='joined',redeemed=?,claim=? WHERE id=?",self.id,claim,row.id)
    return out({ok:true,world:w.id})
   })
  }
  requireTrue(!p,409)
  const chosen=availableName(sql,a.name)
  requireTrue(chosen.available,409)
  throttle("world-enroll-"+sourceKey,8,3600)
  const id=random(26),words=threeWords(),pass=random(12),browser=token()
  const [wordDigest,passDigest,proof,sealed]=await Promise.all([
   hash("words",words),hash("pass",pass),hash("browser",browser),seal(hash,claim,{id,words,pass,browser})
  ])
  return atomic(()=>{
   requireTrue(!current(),409)
   const fresh=one("SELECT * FROM lb_invites WHERE id=?",row.id)
   requireTrue(fresh?.status==="waiting"&&fresh.expires>now()&&safeInvite(fresh).id===w.id,410)
   requireTrue(size(w.id)<4,409)
   const chosen=availableName(sql,a.name);requireTrue(chosen.available,409)
   requireTrue(!one("SELECT 1 FROM retired WHERE digest=?",wordDigest),409)
   sql("INSERT INTO retired VALUES(?)",wordDigest)
   sql("INSERT INTO people(id,alias,words) VALUES(?,?,?)",id,chosen.name,wordDigest)
   sql("INSERT INTO lb_guests VALUES(?,?,?)",id,w.owner,now())
   sql("INSERT INTO browsers VALUES(?,?,?)",id,proof,now()+365*86400)
   sql("INSERT INTO passes VALUES(?,?,?)",id,passDigest,now()+86400)
   sql("INSERT INTO lb_members VALUES(?,?,?,?)",id,w.id,"helper",now())
   sql("UPDATE lb_invites SET status='joined',redeemed=?,claim=?,sealed=? WHERE id=?",id,claim,sealed,row.id)
   const result=addSession(person(id),"words",proof,[cookie("browser",browser,365*86400)])
   return out({...result.body,world:w.id,words,pass},result.set)
  })
 }
 requireTrue(false,404)
}
