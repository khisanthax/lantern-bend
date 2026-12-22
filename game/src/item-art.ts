import indexes from "./item-art-map.json"

const slots: Readonly<Record<string, number>> = indexes

/** Reviewed source slots only. Artwork deliberately withheld during review has no slot. */
export function itemArtSlot(id: string): number | undefined {
  return Object.hasOwn(slots, id) ? slots[id] : undefined
}

export function itemArtwork(id: string): string {
  const value = itemArtSlot(id)
  if (value === undefined) return ""
  const cell = value % 64
  const atlas = Math.floor(value / 64)
  return `<span aria-hidden="true" class="item-art" data-item-art="${id}" style="background-image:url(/opening/item-art-${atlas}.webp);background-position:${cell % 8 * 100 / 7}% ${Math.floor(cell / 8) * 100 / 7}%"></span>`
}

export function furnitureArtKey(item: { id: string; kind: string }): string {
  if (item.kind !== "seat") return item.kind
  if (/^bag[0-3]$/.test(item.id)) return item.id
  // Crafted chairs retain their original inventory identity when placed as seats.
  return /^made_\d+$/.test(item.id) || item.id === "kitchen-chair" ? "chair" : item.kind
}
