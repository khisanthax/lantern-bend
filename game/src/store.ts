import { readWorld, packWorld, snapshot } from "./townSave"
import { trial } from "./district"
import { type SaveStore, type Slot, type State } from "./sim"
import { player, prefix } from "./player"
import { houseLayout } from "./house"
import { housesEnabled } from "./house-release"
const open = new Promise<IDBDatabase>((resolve, reject) => {
  const name=trial?"lantern-stream-prototype-v1":"lantern-bend-v1"
  // Rollback bridge opens the extant version, so merely activating the bridge
  // does not raise a legacy browser's version; it can later read a v2 world.
  const req=housesEnabled?indexedDB.open(name,2):indexedDB.open(name)
  req.onupgradeneeded = () => {if(!req.result.objectStoreNames.contains("worlds"))req.result.createObjectStore("worlds")}
  req.onblocked=()=>reject(Error("Close other Lantern Bend tabs before updating housing saves"))
  req.onsuccess = () => {req.result.onversionchange=()=>req.result.close();resolve(req.result)}
  req.onerror = () => reject(req.error)
})
// Existing unassigned local worlds remain intact. Copy only on confirmation and only
// into empty slots. A second player cannot silently inherit another player's import.
export async function importPreview() {
  // Newly self-enrolled players should never be offered old, unassigned family saves.
  if (!player || !document.querySelector('meta[name="lb-preview-import"][content="allowed"]')) return
  const db = await open
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("worlds", "readwrite")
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
    tx.onabort = () => reject(tx.error)
  })
}

const revisions=new Map<string,string>()
function revision(value:any){return value===undefined?"empty":String(value.townV1?.p?.xp?.workshop_stamp??value.p?.xp?.workshop_stamp??(String(value.tick)+":"+String(value.seq)))}
export const store: SaveStore = {
  async load(slot: Slot, previous = false) {
    const db = await open
    return new Promise((resolve, reject) => {
      const table = db.transaction("worlds").objectStore("worlds")
      const key = prefix + slot + (previous ? ":backup" : "")
      const req = table.get(key),
        extra = table.get(key + ":town"),side=table.get(key+":workshop")
      const alternate=table.get(prefix+slot+(previous?"":":backup")+":workshop")
      alternate.onsuccess = () => {
        try {
          if(!previous)revisions.set(prefix+slot,revision(req.result))
          resolve(req.result === undefined ? undefined : readWorld(req.result, slot, extra.result,side.result,alternate.result))
        } catch (e) {
          reject(e)
        }
      }
      extra.onerror = () => reject(extra.error)
      req.onerror = () => reject(req.error)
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
      previous.onsuccess = () => {
        const expected=revisions.get(key)
        if(revision(old.result)!==(expected??"empty")){tx.abort();return}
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
      tx.onabort = () => reject(tx.error??Error("Another browser tab changed this world. Reload before saving."))
    })
  },
}
