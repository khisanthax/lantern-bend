import { streaming, inside } from "./district"
import { layoutWalls, floorAreas, floorVoids, contains, type Property } from "./house"
import { type Item, type Point, type Floor, near, dist, walls, bounds, defenseBox, pos, type Box } from "./content"
export type Terrain = Property & { items: Item[]; carry: string; roomCarried?: string[]; work?:{depleted:Record<string,number>} }
export function obstacles(s: Terrain, f: Floor, enemy = false) {
  const boxes = layoutWalls(s,f).slice()
  if(s.layout){
    if(f!==0) boxes.push(...floorAreas(s,f).map(b=>({...b,terrain:"region" as const})))
    boxes.push(...floorVoids(s,f).map(b=>({...b,terrain:"void" as const})))
  }
  for (const i of s.items)
    if (i.f === f && i.id !== s.carry && !s.roomCarried?.includes(i.id) && i.gone < 0 && i.on) {
      if (i.w) boxes.push(bounds(i))
      if (i.hp>0&&!s.work?.depleted[i.id]&&/^(bars|steel_bars|iron_grille|shutter|armored_shutter|steel_gate|iron_door)$/.test(i.kind))boxes.push(defenseBox(i))
      if (i.kind === "window" && i.hp > 0) boxes.push(defenseBox(i))
      if (i.kind === "door" && i.hp > 0 && enemy) boxes.push(defenseBox(i))
    }
  return boxes
}
export const valid = (f: Floor, p: Point, boxes: Box[]) => {
 const regions=boxes.filter(b=>b.terrain==="region")
 const safe=regions.length?regions.some(b=>contains(p,b)):f!==0
    ? Math.abs(p.x)<=9.5&&Math.abs(p.z)<=6.5
    : streaming?inside(p.x,p.z):p.x>=-54&&p.x<=90&&p.z>=-57&&p.z<=42
 return safe&&!boxes.some(b=>b.terrain==="void"?contains(p,b,.01):near(p,b))
}
export function clear(a: Point, b: Point, boxes: Box[], r = 0.38) {
  const n = Math.ceil(dist(a, b) * 5)
  for (let j = 1; j < n; j++)
    if (boxes.some((box) => {const q=pos(a.x+((b.x-a.x)*j)/n,a.z+((b.z-a.z)*j)/n);return box.terrain==="void"?contains(q,box,.01):near(q,box,r)}))
      return false
  return true
}

// Every possible last waypoint is a legal grid point in the action radius.
// This only disproves reachability. Even a solid target may have a usable neighbor.
function hasDestination(f: Floor, end: Point, boxes: Box[], range: number) {
  // Only preflight small disks. Round outward, then apply the exact A* predicate.
  if (!(range >= 0 && range <= 2.5)) return true
  const left = Math.floor(2 * (end.x - range)),
    right = Math.ceil(2 * (end.x + range))
  const top = Math.floor(2 * (end.z - range)),
    bottom = Math.ceil(2 * (end.z + range))
  if (![left, right, top, bottom].every(Number.isSafeInteger)) return true
  for (let x = left; x <= right; x++) {
    for (let z = top; z <= bottom; z++) {
      const p = pos(x / 2, z / 2)
      if (dist(p, end) <= range && valid(f, p, boxes)) return true
    }
  }
  return false
}

// Half-meter A* with checked diagonals. Targets may be solid, so approach to interaction range.
export function route(f: Floor, start: Point, end: Point, boxes: Box[], range = 0.32, budget=15000): Point[] | null {
  if (dist(start, end) <= range) return []
  if (!hasDestination(f, end, boxes, range)) return null
  // The first edge can move 0.75 m per axis, later edges at most 0.5 m.
  // Include every box touching the tile plus that margin and the 0.4 m radius.
  // Buckets live for just this search so moved furniture and broken doors stay current.
  const tiles = new Map<number, Box[]>()
  function nearby(x: number, z: number) {
    if (boxes.length < 32) return boxes
    const tx = Math.floor(x / 6),
      tz = Math.floor(z / 6)
    const key = tx * (streaming ? 8192 : 1000) + tz
    let list = tiles.get(key)
    if (!list) {
      const center = pos(tx * 6 + 3, tz * 6 + 3)
      list = boxes.filter((box) => box.terrain||near(center, box, 4.25))
      tiles.set(key, list)
    }
    return list
  }
  type Node = Point & { cost: number; score: number; prev?: Node }
  const queue: Node[] = [],
    seen = new Map<number, number>()
  const test = (x: number, z: number, cost: number, prev?: Node) => {
    const key = x * (streaming ? 8192 : 1000) + z
    if ((seen.get(key) ?? Infinity) <= cost) return
    const local = nearby(x, z)
    if (!valid(f, { x, z }, local)) return
    const p = { x, z, prev, cost, score: cost + dist({ x, z }, end) * 1.06 }
    if (!clear(prev || start, p, local)) return
    seen.set(key, cost)
    let l = 0,
      h = queue.length
    while (l < h) {
      const m = (l + h) >> 1
      if (queue[m].score > p.score) l = m + 1
      else h = m
    }
    queue.splice(l, 0, p)
  }
  const x = Math.round(start.x * 2) / 2,
    z = Math.round(start.z * 2) / 2
  for (let i = -0.5; i <= 0.5; i += 0.5)
    for (let j = -0.5; j <= 0.5; j += 0.5) test(x + i, z + j, dist(start, pos(x + i, z + j)))
  while (queue.length && seen.size < budget) {
    const p = queue.pop()!
    if (dist(p, end) <= range) {
      const path: Point[] = []
      for (let n: Node | undefined = p; n; n = n.prev) path.unshift(pos(n.x, n.z))
      return path
    }
    for (let i = -0.5; i <= 0.5; i += 0.5)
      for (let j = -0.5; j <= 0.5; j += 0.5) if (i || j) test(p.x + i, p.z + j, p.cost + Math.hypot(i, j), p)
  }
  return null
}
export function follow(p: Point, path: Point[], budget: number) {
  while (path.length && budget > 0) {
    const q = path[0],
      length = dist(p, q)
    if (length <= budget) {
      Object.assign(p, q)
      path.shift()
      budget -= length
    } else {
      p.x += ((q.x - p.x) * budget) / length
      p.z += ((q.z - p.z) * budget) / length
      break
    }
  }
}
