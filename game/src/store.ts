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
