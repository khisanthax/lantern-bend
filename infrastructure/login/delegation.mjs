const bytes=new TextEncoder(),decode=new TextDecoder()
const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,"0")).join("")
const unhex=h=>Uint8Array.from(h.match(/../g)||[],n=>parseInt(n,16))

// Separate from world membership, legacy permit managers and invitee retry receipts.
export const delegationSchema=[
 "CREATE TABLE IF NOT EXISTS lb_invite_management(invite TEXT PRIMARY KEY,manager TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_invited_managers(person TEXT PRIMARY KEY,manager TEXT NOT NULL,invite TEXT NOT NULL UNIQUE,issued INTEGER NOT NULL,expires INTEGER NOT NULL,word_digest TEXT NOT NULL,sealed TEXT)",
 "CREATE INDEX IF NOT EXISTS lb_invited_managers_manager ON lb_invited_managers(manager)"
]
export function delegatedTo(one,child,manager){
 return !!child&&!child.subject&&!child.manager&&!!one("SELECT 1 FROM lb_invited_managers d JOIN lb_guests g ON g.person=d.person WHERE d.person=? AND d.manager=?",child.id,manager)
}
export function clearStarting(sql,id){sql("UPDATE lb_invited_managers SET sealed=NULL WHERE person=?",id)}
const binding=(manager,person,invite,digest)=>JSON.stringify([manager,person,invite,digest])
async function key(hash,context){return crypto.subtle.importKey("raw",unhex(await hash("manager-starting-receipt",context)),{name:"AES-GCM"},false,["encrypt","decrypt"])}
export async function sealStarting(hash,manager,person,invite,digest,words){
 const context=binding(manager,person,invite,digest),iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:bytes.encode(context)},await key(hash,context),bytes.encode(words))
 return hex(iv)+hex(new Uint8Array(cipher))
}
export async function openStarting(hash,row){
 const context=binding(row.manager,row.person,row.invite,row.word_digest),iv=unhex(row.sealed.slice(0,24))
 return decode.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:bytes.encode(context)},await key(hash,context),unhex(row.sealed.slice(24))))
}
