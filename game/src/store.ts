import { readWorld, packWorld, snapshot } from "./townSave"
import { trial } from "./district"
import { type SaveStore, type Slot, type State } from "./sim"
import { player, prefix } from "./player"
import { houseLayout } from "./house"
import { housesEnabled } from "./house-release"
import { worldResetEpoch, worldStorageVersion } from "./world-reset"
const hostedReset = !!player && document.querySelector<HTMLMetaElement>('meta[name="lb-world-reset"]')?.content === worldResetEpoch
const resetEnabled = hostedReset
export let didResetWorlds = false
export class StorageUnavailableError extends Error {}
export class WorldConflictError extends Error {}
const storageTimeout = 10000

function watchTransaction(tx: IDBTransaction, reject: (reason: unknown) => void) {
  const timer = window.setTimeout(() => {
    try {
      tx.abort()
      reject(new StorageUnavailableError("World storage did not respond."))
    } catch { /* transaction settled; its queued event reports the actual outcome */ }
  }, storageTimeout)
  tx.addEventListener("complete", () => clearTimeout(timer))
  tx.addEventListener("abort", () => clearTimeout(timer))
}
const open = new Promise<IDBDatabase>((resolve, reject) => {
  const name=trial?"lantern-stream-prototype-v1":"lantern-bend-v1"
  // The Worker emits the reset marker only after the shared reset finishes.
  // A pre-reset bridge opens the extant version; a post-reset bridge upgrades
  // still-unvisited devices and retains any already-upgraded progress.
  const req=resetEnabled?indexedDB.open(name,worldStorageVersion):housesEnabled?indexedDB.open(name,2):indexedDB.open(name)
  let abandoned = false
  let upgradeStarted = false
  req.onupgradeneeded = event => {
    if (abandoned) { req.transaction?.abort(); return }
    upgradeStarted = true
    if (!req.result.objectStoreNames.contains("worlds")) req.result.createObjectStore("worlds")
    if (resetEnabled && event.oldVersion < worldStorageVersion) {
      const table = req.transaction!.objectStore("worlds")
      const cursor = table.openCursor()
      cursor.onsuccess = () => {
        const row = cursor.result
        if (!row) return
        if (row.key !== "preview-claimed") row.delete()
        row.continue()
      }
      didResetWorlds = true
    }
  }
  const timer = window.setTimeout(() => {
    // Once versionchange begins, do not report failure while a destructive
    // upgrade can still commit. Abort if active; otherwise its queued
    // success/error event determines the outcome.
    if (upgradeStarted) {
      try {
        if (!req.transaction) return
        req.transaction.abort()
      } catch { return }
    }
    fail("World storage did not open.")
  }, storageTimeout)
  function fail(message: string) {
    abandoned = true
    clearTimeout(timer)
    reject(new StorageUnavailableError(message))
  }
  req.onblocked=()=>fail("Close other Lantern Bend tabs before updating housing saves")
  req.onsuccess = () => {
    clearTimeout(timer)
    if (abandoned) { req.result.close(); return }
    req.result.onversionchange=()=>req.result.close()
    resolve(req.result)
  }
  req.onerror = () => fail("World storage could not be opened.")
})
// Existing unassigned local worlds remain intact. Copy only on confirmation and only
// into empty slots. A second player cannot silently inherit another player's import.
export async function importPreview() {
  // Newly self-enrolled players should never be offered old, unassigned family saves.
  if (hostedReset || !player || !document.querySelector('meta[name="lb-preview-import"][content="allowed"]')) return
  const db = await open
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("worlds", "readwrite")
    watchTransaction(tx, reject)
    const table = tx.objectStore("worlds")
    const marker = table.get("preview-claimed")
    marker.onsuccess = () => {
      if (marker.result) return
      const checks = ["normal", "practice"].map((slot) => table.get(prefix + slot))
      const original = ["normal", "practice"].map((slot) => table.get(slot))
      const backups = ["normal", "practice"].map((slot) => table.get(slot + ":backup"))
      backups[1].onsuccess = () => {
        if (checks.some((r) => r.result !== undefined) || original.every((r) => r.result === undefined))
          return
        if (!housesEnabled && [...original, ...backups].some(r => r.result?.townV1?.layout || r.result?.layout)) return
        if (
          !confirm(
            "This browser has an earlier family preview. Copy its saved worlds to this player? Only one player can do this. Choose Cancel to start separately.",
          )
        )
          return
        const slots: Slot[] = ["normal", "practice"]
        slots.forEach((slot, i) => {
          if (original[i].result !== undefined) table.put(original[i].result, prefix + slot)
          if (backups[i].result !== undefined) table.put(backups[i].result, prefix + slot + ":backup")
        })
        table.put(player, "preview-claimed")
      }
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(new StorageUnavailableError("World import was interrupted."))
  })
}
export async function prepareWorldStorage() {
  await open
  return didResetWorlds
}

type CopyRecord=[string,unknown]
const copyFormat="lantern-bend-device-copy-v1"
const copyKey=/^(normal|practice)(?::(?:town|workshop|backup(?::town|:workshop)?|pre-town-v1|housing-recovery:\d+))?$/
const slotForKey=(key:string)=>key.split(":")[0] as Slot

async function authorizeCopy(task:"transfer-sign"|"transfer-verify",payload:string,signature?:string){
  if(!player)throw Error("Sign in before copying worlds.")
  const bytes=new TextEncoder().encode(payload)
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("")
  const response=await fetch("/access/"+task,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({digest,signature}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error("Could not confirm this account and save copy. Sign in and try again.")
  const result=await response.json()
  if(result.player!==player)throw Error("This save copy belongs to another player.")
  return result
}

function validateCopyRecords(records:unknown):CopyRecord[]{
  if(!Array.isArray(records)||records.length===0||records.length>128)throw Error("No saved worlds in this copy.")
  const values=new Map<string,unknown>()
  for(const row of records){
    if(!Array.isArray(row)||row.length!==2||typeof row[0]!=="string"||!copyKey.test(row[0])||row[1]===undefined||values.has(row[0]))
      throw Error("Invalid world copy.")
    values.set(row[0],row[1])
  }
  for(const slot of ["normal","practice"] as const){
    if(![...values.keys()].some(key=>slotForKey(key)===slot))continue
    if(!values.has(slot))throw Error("A world copy is missing its current revision.")
    const side=(key:string)=>values.get(key) as Parameters<typeof readWorld>[3]
    readWorld(values.get(slot),slot,values.get(slot+":town"),side(slot+":workshop"),side(slot+":backup:workshop"))
    if(values.has(slot+":backup"))readWorld(values.get(slot+":backup"),slot,values.get(slot+":backup:town"),side(slot+":backup:workshop"),side(slot+":workshop"))
  }
  return [...values.entries()]
}

// Export raw records from the current immutable player namespace, without
// changing optimistic save revisions or transferring gameplay data to a server.
export async function exportDeviceWorldCopy(){
  if(!player)throw Error("Sign in before copying worlds.")
  const db=await open
  const records=await new Promise<CopyRecord[]>((resolve,reject)=>{
    const tx=db.transaction("worlds"),table=tx.objectStore("worlds")
    const result:CopyRecord[]=[]
    watchTransaction(tx,reject)
    const request=table.openCursor(IDBKeyRange.bound(prefix,prefix+"\uffff"))
    request.onsuccess=()=>{
      const cursor=request.result
      if(!cursor)return
      const key=typeof cursor.key==="string"?cursor.key.slice(prefix.length):""
      if(copyKey.test(key))result.push([key,cursor.value])
      cursor.continue()
    }
    tx.oncomplete=()=>resolve(result)
    tx.onabort=()=>reject(Error("Could not read saved worlds."))
  })
  validateCopyRecords(records)
  const payload=JSON.stringify({format:copyFormat,player,records})
  const {signature}=await authorizeCopy("transfer-sign",payload)
  if(typeof signature!=="string"||!/^[a-f0-9]{64}$/.test(signature))throw Error("Copy authorization unavailable.")
  return JSON.stringify({payload,signature})
}

export async function importDeviceWorldCopy(text:string,selected:Slot|"both"){
  if(!player)throw Error("Sign in before copying worlds.")
  if(text.length>50*1024*1024)throw Error("World copy is too large.")
  const envelope=JSON.parse(text)
  if(typeof envelope?.payload!=="string"||typeof envelope.signature!=="string"||!/^[a-f0-9]{64}$/.test(envelope.signature))
    throw Error("Choose a Lantern Bend world copy file.")
  const payload=JSON.parse(envelope.payload)
  if(payload?.format!==copyFormat||payload.player!==player)throw Error("This world copy belongs to a different account.")
  await authorizeCopy("transfer-verify",envelope.payload,envelope.signature)
  const records=validateCopyRecords(payload.records).filter(([key])=>selected==="both"||slotForKey(key)===selected)
  const slots=new Set(records.map(([key])=>slotForKey(key)))
  if(!slots.size)throw Error("This copy does not contain the selected world.")
  const db=await open
  return new Promise<Slot[]>((resolve,reject)=>{
    const tx=db.transaction("worlds","readwrite"),table=tx.objectStore("worlds")
    watchTransaction(tx,reject)
    const keys=table.getAllKeys(IDBKeyRange.bound(prefix,prefix+"\uffff"))
    keys.onsuccess=()=>{
      const occupied=keys.result.some(key=>typeof key==="string"&&copyKey.test(key.slice(prefix.length))&&slots.has(slotForKey(key.slice(prefix.length))))
      if(occupied){
        reject(Error("That world already has a save on this device. Nothing was replaced. Choose an empty world."))
        tx.abort();return
      }
      for(const [key,value] of records)table.add(value,prefix+key)
    }
    tx.oncomplete=()=>resolve([...slots])
    tx.onabort=()=>reject(Error("World copy interrupted. Existing worlds are safe."))
  })
}

const revisions=new Map<string,string>()
function revision(value:any){return value===undefined?"empty":String(value.townV1?.p?.xp?.workshop_stamp??value.p?.xp?.workshop_stamp??(String(value.tick)+":"+String(value.seq)))}
export const store: SaveStore = {
  async load(slot: Slot, previous = false) {
    const db = await open
    return new Promise((resolve, reject) => {
      const tx = db.transaction("worlds")
      watchTransaction(tx, reject)
      const table = tx.objectStore("worlds")
      const key = prefix + slot + (previous ? ":backup" : "")
      const req = table.get(key),
        extra = table.get(key + ":town"),side=table.get(key+":workshop")
      const alternate=table.get(prefix+slot+(previous?"":":backup")+":workshop")
      tx.oncomplete = () => {
        try {
          if(!previous)revisions.set(prefix+slot,revision(req.result))
          resolve(req.result === undefined ? undefined : readWorld(req.result, slot, extra.result,side.result,alternate.result))
        } catch (e) {
          reject(e)
        }
      }
      tx.onabort = () => reject(new StorageUnavailableError("World read was interrupted."))
    })
  },
  async save(state: State,options?:{resetPractice?:boolean}) {
    const value = packWorld(state),
      key = prefix + value.slot
    const [hi,lo]=crypto.getRandomValues(new Uint32Array(2))
    const stamp=(hi&0xfffff)*4294967296+lo||1
    if(value.townV1.work)value.townV1.p.xp.workshop_stamp=stamp
    const db = await open
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction("worlds", "readwrite"),
        table = tx.objectStore("worlds"),
        old = table.get(key),
        extra = table.get(key + ":town"),
        side=table.get(key+":workshop"),archive = table.get(key + ":pre-town-v1"),
        previous = table.get(key + ":backup")
      watchTransaction(tx, reject)
      let conflict = false
      previous.onsuccess = () => {
        const expected=revisions.get(key)
        if(revision(old.result)!==(expected??"empty")){conflict=true;tx.abort();return}
        const rawLayout=old.result?.townV1?.layout??old.result?.layout
        const previousLayout=rawLayout===undefined?undefined:houseLayout.safeParse(rawLayout)
        const nextLayout=value.townV1.layout
        if(nextLayout&&(db.version<2||(!housesEnabled&&!previousLayout))){tx.abort();return}
        if(previousLayout&&(!previousLayout.success||(!(options?.resetPractice&&state.slot==="practice")&&(!nextLayout||nextLayout.revision<previousLayout.data.revision||previousLayout.data.modules.some(id=>!nextLayout.modules.includes(id)))))){tx.abort();return}
        if (old.result) {
          if (!archive.result && !old.result.townV1)
            table.put({ current: old.result, previous: previous.result }, key + ":pre-town-v1")
          try {
            const prior = readWorld(old.result, value.slot, extra.result,side.result)
            if(value.townV1.layout&&value.townV1.layout.revision!==(prior.layout?.revision??-1))table.add({current:old.result,previous:previous.result,town:extra.result,workshop:side.result},key+":housing-recovery:"+stamp)
            table.put(old.result, key + ":backup")
            if(side.result)table.put(side.result,key+":backup:workshop")
            table.put(prior, key + ":backup:town")
          } catch {
            if(nextLayout&&nextLayout.revision!==(previousLayout?.success?previousLayout.data.revision:-1)){tx.abort();return}
            /* keep the last known-good backup */
          }
        }
        if(value.townV1.work)table.put(snapshot(value.townV1,stamp,value.crowd),key+":workshop")
        table.put(value.townV1, key + ":town")
        table.put(value, key)
      }
      tx.oncomplete = () => {revisions.set(key,revision(value));resolve()}
      tx.onabort = () => reject(conflict ? new WorldConflictError("Another browser tab changed this world. Reload before saving.") : tx.error ?? Error("World save was interrupted."))
    })
  },
}
