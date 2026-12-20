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
   "CREATE TABLE IF NOT EXISTS command_receipts(person TEXT NOT NULL,seq INTEGER NOT NULL,revision INTEGER NOT NULL,accepted INTEGER NOT NULL,PRIMARY KEY(person,seq))"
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
   for(const [id,p] of Object.entries(archive.people))for(const r of p.receipts)this.sql.exec("INSERT INTO command_receipts VALUES(?,?,?,?)",id,r.seq,archive.revision,Number(r.accepted))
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
   this.sql.exec("INSERT OR REPLACE INTO room_head VALUES(1,?,?,?)",next,body,checksum)
   this.sql.exec("INSERT OR REPLACE INTO room_revisions VALUES(?,?,?,?)",next%6,next,body,checksum)
   if(receipt){
    this.sql.exec("INSERT INTO command_receipts VALUES(?,?,?,?)",receipt.person,receipt.seq,next,Number(receipt.accepted))
    this.sql.exec("DELETE FROM command_receipts WHERE person=? AND seq<=?",receipt.person,receipt.seq-128)
   }
  })
  return next
 }
}
