import { readArchive } from "../../game/src/room.ts"

const bytes=new TextEncoder()
const maximumBytes=6_000_000
export async function digest(text){
 const result=await crypto.subtle.digest("SHA-256",bytes.encode(text))
 return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,"0")).join("")
}
export const seedDigest=copy=>digest(JSON.stringify(copy===undefined?null:copy))
export class RoomStore{
 constructor(storage){
  this.storage=storage
  this.sql=storage.sql
  for(const ddl of [
   "CREATE TABLE IF NOT EXISTS room_meta(id TEXT PRIMARY KEY,owner TEXT NOT NULL,seed TEXT NOT NULL)",
   "CREATE TABLE IF NOT EXISTS room_head(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,body TEXT NOT NULL,checksum TEXT NOT NULL)",
   "CREATE TABLE IF NOT EXISTS room_revisions(slot INTEGER PRIMARY KEY,revision INTEGER NOT NULL,body TEXT NOT NULL,checksum TEXT NOT NULL)",
   "CREATE TABLE IF NOT EXISTS room_receipts(person TEXT PRIMARY KEY,revision INTEGER NOT NULL,body TEXT NOT NULL)"
   ,"CREATE TABLE IF NOT EXISTS room_reset(epoch TEXT PRIMARY KEY)"
  ])this.sql.exec(ddl)
 }
 one(q,...params){return this.sql.exec(q,...params).toArray()[0]}
 meta(){return this.one("SELECT * FROM room_meta")}
 async checked(row){
  if(!row)return undefined
  if(await digest(row.body)!==row.checksum)throw Error("Room checksum mismatch")
  const archive=readArchive(JSON.parse(row.body))
  if(archive.revision!==row.revision)throw Error("Room revision mismatch")
  const m=this.meta()
  if(m&&m.id!==archive.id||m&&m.owner!==archive.owner)throw Error("Room ownership mismatch")
  return archive
 }
 async load(){return this.checked(this.one("SELECT * FROM room_head WHERE id=1"))}
 async backup(revision){return this.checked(this.one("SELECT revision,body,checksum FROM room_revisions WHERE revision=?",revision))}
 resetApplied(epoch){return !!this.one("SELECT 1 FROM room_reset WHERE epoch=?",epoch)}
 // The owner-authorized replacement is atomic and monotonic. Repeat calls
 // after an interrupted response must never erase newly earned progress.
 async reset(archive,seed,epoch){
  if(this.resetApplied(epoch))return false
  archive.revision=(this.one("SELECT revision FROM room_head WHERE id=1")?.revision??0)+1
  readArchive(archive)
  const body=JSON.stringify(archive),checksum=await digest(body)
  if(bytes.encode(body).byteLength>maximumBytes)throw Error("World storage limit")
  return this.storage.transactionSync(()=>{
   if(this.resetApplied(epoch))return false
   const prior=this.meta()
   if(prior&&prior.id!==archive.id)throw Error("Reset world mismatch")
   this.sql.exec("DELETE FROM room_receipts")
   this.sql.exec("DELETE FROM room_revisions")
   this.sql.exec("DELETE FROM room_head")
   this.sql.exec("DELETE FROM room_meta")
   this.sql.exec("INSERT INTO room_meta VALUES(?,?,?)",archive.id,archive.owner,seed)
   this.sql.exec("INSERT INTO room_head VALUES(1,?,?,?)",archive.revision,body,checksum)
   this.sql.exec("INSERT INTO room_revisions VALUES(?,?,?,?)",archive.revision%6,archive.revision,body,checksum)
   this.sql.exec("INSERT INTO room_reset VALUES(?)",epoch)
   return true
  })
 }
 // Recovery is only into empty isolated storage. Application rollback keeps the
 // live head and directory intact; it must never rewind membership or progress.
 async restoreIsolated(value,seed){
  const archive=readArchive(value)
  if(!/^[a-f0-9]{64}$/.test(seed))throw Error("Invalid seed")
  const body=JSON.stringify(archive),checksum=await digest(body)
  if(bytes.encode(body).byteLength>maximumBytes)throw Error("World storage limit")
  this.storage.transactionSync(()=>{
   if(this.meta()||this.one("SELECT 1 FROM room_head"))throw Error("Restore requires empty isolated storage")
   this.sql.exec("INSERT INTO room_meta VALUES(?,?,?)",archive.id,archive.owner,seed)
   this.sql.exec("INSERT INTO room_head VALUES(1,?,?,?)",archive.revision,body,checksum)
   this.sql.exec("INSERT INTO room_revisions VALUES(?,?,?,?)",archive.revision%6,archive.revision,body,checksum)
   for(const [id,p] of Object.entries(archive.people))if(p.receipts.length)this.sql.exec("INSERT INTO room_receipts VALUES(?,?,?)",id,archive.revision,JSON.stringify(p.receipts))
  })
 }
 async commit(archive,expected,receipt,initial){
  readArchive(archive)
  const next=archive.revision
  if(next!==expected+1)throw Error("Room sequence mismatch")
  const body=JSON.stringify(archive)
  if(bytes.encode(body).byteLength>maximumBytes)throw Error("World storage limit")
  const checksum=await digest(body)
  this.storage.transactionSync(()=>{
   const current=this.one("SELECT revision FROM room_head WHERE id=1")
   if((current?.revision??0)!==expected)throw Error("Concurrent room writer")
   if(initial){
    if(this.meta())throw Error("Room initialization already exists")
    this.sql.exec("INSERT INTO room_meta VALUES(?,?,?)",archive.id,archive.owner,initial)
   }
   this.sql.exec("INSERT INTO room_head VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,body=excluded.body,checksum=excluded.checksum",next,body,checksum)
   if(receipt){
    const latest=archive.people[receipt.person]?.receipts.at(-1)
    if(latest?.seq!==receipt.seq||latest.accepted!==receipt.accepted)throw Error("Missing command receipt")
    // The bounded per-actor journal and head commit atomically. A duplicate
    // command is answered from the same retained receipt without another write.
    this.sql.exec("INSERT INTO room_receipts VALUES(?,?,?) ON CONFLICT(person) DO UPDATE SET revision=excluded.revision,body=excluded.body",receipt.person,next,JSON.stringify(archive.people[receipt.person].receipts))
   }else{
    // Keep six confirmed checkpoints even when many action revisions occur
    // between checkpoints, without repeatedly copying a full archive per action.
    const rows=this.sql.exec("SELECT slot FROM room_revisions ORDER BY revision").toArray()
    const used=new Set(rows.map(row=>row.slot))
    const slot=rows.length>=6?rows[0].slot:[0,1,2,3,4,5].find(n=>!used.has(n))
    this.sql.exec("INSERT INTO room_revisions VALUES(?,?,?,?) ON CONFLICT(slot) DO UPDATE SET revision=excluded.revision,body=excluded.body,checksum=excluded.checksum",slot,next,body,checksum)
   }
  })
  return next
 }
}
