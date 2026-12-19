import { validate, type SaveStore, type Slot, type State } from "./sim"
import { player, prefix } from "./player"
const open = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open("lantern-bend-v1", 1)
  req.onupgradeneeded = () => req.result.createObjectStore("worlds")
  req.onsuccess = () => resolve(req.result)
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

export const store: SaveStore = {
  async load(slot: Slot, previous = false) {
    const db = await open
    return new Promise((resolve, reject) => {
      const req = db
        .transaction("worlds")
        .objectStore("worlds")
        .get(prefix + slot + (previous ? ":backup" : ""))
      req.onsuccess = () => {
        try {
          resolve(req.result === undefined ? undefined : validate(req.result, slot))
        } catch (e) {
          reject(e)
        }
      }
      req.onerror = () => reject(req.error)
    })
  },
  async save(state: State) {
    const value = structuredClone(state),
      key = prefix + value.slot
    const db = await open
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction("worlds", "readwrite"),
        table = tx.objectStore("worlds"),
        old = table.get(key)
      old.onsuccess = () => {
        if (old.result)
          try {
            table.put(validate(old.result, value.slot), key + ":backup")
          } catch {
            /* retain last valid backup */
          }
        table.put(value, key)
      }
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
  },
}
