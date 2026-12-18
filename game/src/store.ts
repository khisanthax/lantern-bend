import { validate, type SaveStore, type Slot, type State } from "./sim"
const open = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open("lantern-bend-v1", 1)
  req.onupgradeneeded = () => req.result.createObjectStore("worlds")
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error)
})
export const store: SaveStore = {
  async load(slot: Slot, previous = false) {
    const db = await open
    return new Promise((resolve, reject) => {
      const req = db
        .transaction("worlds")
        .objectStore("worlds")
        .get(slot + (previous ? ":backup" : ""))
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
      key = value.slot
    const db = await open
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction("worlds", "readwrite"),
        table = tx.objectStore("worlds"),
        old = table.get(key)
      old.onsuccess = () => {
        if (old.result)
          try {
            table.put(validate(old.result, key), key + ":backup")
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
