import map from "./town.json"
// All players use the town. Retain isolated local trial saves for prior prototype review.
export const streaming = true
export const trial =
  !!import.meta.env?.DEV &&
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("stream") === "1" &&
  !document.querySelector('meta[name="lb-player"]')
export const streamPrefix = trial ? "lb-stream:" : ""
export const tileSize = 128
const cs = Math.cos(0.126),
  sn = Math.sin(0.126)
// Align the starter lane to the existing street with a single rigid rotation.
export function local(x: number, z: number) {
  return { x: cs * x - sn * (z + 21), z: sn * x + cs * (z + 21) - 21 }
}
export function north(x: number, z: number) {
  return [cs * x + sn * (z + 21), -sn * x + cs * (z + 21) - 21]
}
export function inside(x: number, z: number) {
  const [u, v] = north(x, z)
  return u >= map.min[0] && u <= map.max[0] && v >= map.min[1] && v <= map.max[1]
}
export const places = /* @__PURE__ */ makePlaces()
function makePlaces() {
  return Object.entries(map.places).map(([name, [x, z]]) => ({ name, ...local(x, z) }))
}
const available = /* @__PURE__ */ new Set(map.tiles)
export function nearby(x: number, z: number, r: number) {
  const [u, v] = north(x, z),
    reach = Math.max(1, Math.min(3, Math.ceil(r / tileSize)))
  const i = Math.floor(u / tileSize),
    j = Math.floor(v / tileSize)
  const list: string[] = []
  for (let d = 0; d <= reach; d++)
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== d) continue
        const key = i + a + "_" + (j + b)
        if (available.has(key)) list.push(key)
      }
  return list
}

export const stops = [{ name: "Home", x: 0, z: 10 }, { name: "Forest", x: 0, z: 50 }, ...places]
export const forestContains = (x: number, z: number) => x >= -49 && x <= 49 && z >= 43 && z <= 96
