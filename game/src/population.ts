import { combatRules } from "./combat"
import { z } from "zod"
import { initial, pos, dist, T, B, type Point, type Box } from "./content"
import { valid, clear, obstacles, route, follow } from "./nav"
import { stops } from "./district"
import type { State, Enemy } from "./sim"
import data from "./workshop.private.json"

const spot = z.object({ x: z.number().finite(), z: z.number().finite() })
export const group = spot.extend({
  zone: z.string(),
  size: z.int().min(1).max(30),
  course: z.number(),
  rest: z.record(z.string(), z.int().nonnegative()),
  injuries: z.record(z.string(), z.int().nonnegative()),
})
type Group = z.infer<typeof group>
export const yard = (p: Point) => Math.abs(p.x) < 11 && Math.abs(p.z) < 15
const zone = (name: string) => stops.find((q) => q.name === name)!
const areas: [string, Point, number[]][] = [
  ["street", pos(-20, -19), [2, 4, 12]],
  ["block", pos(25, -20), [30]],
  ["clearing", pos(0, 50), [2, 3, 9]],
  ["deep_forest", pos(0, 90), [5, 10, 18]],
  ["library", zone("Library"), [2, 4, 9, 16]],
  ["school", zone("School"), [1, 5, 12, 14, 30]],
  ["intersection", pos(56, -20), [2, 6, 13]],
  ["field", zone("Field"), [2, 4, 9]],
]
function site(g: Point, boxes: Box[]) {
  if (!yard(g) && valid(0, g, boxes)) return
  for (let j = 1; j < 900; j++) {
    const q = pos(g.x + Math.sin(2.4 * j) * Math.sqrt(j), g.z + Math.cos(2.4 * j) * Math.sqrt(j))
    if (!yard(q) && valid(0, q, boxes)) {
      Object.assign(g, q)
      return
    }
  }
}
export function seedGroups(boxes = obstacles({ items: initial(), carry: "" }, 0, true)) {
  const all: Group[] = []
  for (const [zone, c, sizes] of areas)
    for (const [i, size] of sizes.entries()) {
      const course = (i * 2 * Math.PI) / sizes.length + 0.7
      all.push({
        ...pos(c.x + 21 * Math.cos(course), c.z + 21 * Math.sin(course)),
        zone,
        size,
        course,
        rest: {},
        injuries: {},
      })
    }
  for (const g of all) site(g, boxes)
  return all
}
export const waveSize = (day: number) =>
  Object.values(data.Population.soloWavesByNight)[Math.min(5, Math.max(0, Math.floor(day / 3) - 1))]
export const capped = (speed: number) => Math.min(combatRules.maximumZombieSpeed, combatRules.sprint - 0.01, Math.max(0, speed)) / T
export function retire(s: State, u: Enemy) {
  if (!u.id.startsWith("mob_")) return
  const [, i, j] = u.id.split("_"),
    g = s.work?.groups?.[+i]
  if (g) {
    g.rest[j] = s.tick + (180 + Number(j) * 9) * T
    delete g.injuries[j]
  }
}
export function stream(s: State, boxes: Box[], visible: (point: Point) => boolean = () => false, players = [s.p]) {
  const groups = (s.work!.groups ??= seedGroups(boxes))
  // A rendezvous combines routes, never ownership or live member counts.
  if (s.tick % (30 * T) === 0)
    for (const [i, g] of groups.entries()) {
      if (g.size > 6) continue
      const partner = groups.slice(i + 1).find((v) => v.size <= 6 && dist(v, g) < 12)
      if (partner) g.course = partner.course
    }
  const ids = new Set<string>()
  const localBudget = s.wave || s.day % 3 === 0 ? 24 : 30
  const centers=players.filter(p=>!p.f&&!p.dead).reduce<Point[]>((areas,p)=>{
    if(!areas.some(area=>dist(area,p)<75))areas.push(p)
    return areas
  },[])
  const cluster=(q:Point)=>centers.reduce((best,center,i)=>best<0||dist(center,q)<dist(centers[best],q)?i:best,-1)
  const budget=localBudget*Math.max(1,centers.length)
  s.units = s.units.filter((u) => {
    if (!u.id.startsWith("mob_")) return true
    if (players.some(p=>dist(u,p)<75) || visible(u) || u.investigate > s.tick) {
      ids.add(u.id)
      return true
    }
    const [, i, j] = u.id.split("_")
    if (groups[+i]) groups[+i].injuries[j] = u.hp
    return false
  })
  const active=centers.map(()=>0)
  if(centers.length>1)for(const u of s.units){const index=cluster(u);if(index>=0)active[index]++}
  for (const [i, g] of groups.entries()) {
    site(g, boxes)
    const player=players.filter(p=>!p.f&&!p.dead).sort((a,b)=>dist(g,a)-dist(g,b))[0]
    const distance=player?dist(g,player):Infinity
    const drift = g.size >= 16 ? 0.89 : 0.48
    const next = pos(g.x + drift * Math.cos(g.course), g.z + drift * Math.sin(g.course))
    if (yard(next) || !valid(0, next, boxes)) g.course += 1.74
    else Object.assign(g, next)
    if ((Math.floor(s.tick / T) + i) % 24 === 0) g.course += g.size >= 16 ? 0.18 : 1.43
    const region=cluster(g)
    if (distance > 53 || !player || s.units.length >= budget || centers.length>1&&active[region]>=localBudget) continue
    for (let j = 0; j < g.size && s.units.length < budget && (centers.length<=1||active[region]<localBudget); j++) {
      const id = "mob_" + i + "_" + j
      if (ids.has(id) || g.rest[j] > s.tick) continue
      const angle = j * 2.4,
        rad = Math.sqrt(j) * 1.45
      const q = pos(g.x + rad * Math.cos(angle), g.z + rad * Math.sin(angle))
      if (
        yard(q) ||
        players.some(p=>dist(q,p)<16) ||
        stops.some((d) => dist(d, q) < 12) ||
        !valid(0, q, boxes) ||
        s.units.some((u) => dist(q, u) < 0.9)
      )
        continue
      if (visible(q)) {
        // Approach the formation from just beyond the visible edge. Never
        // move a live actor here or use an unseen shortcut through terrain.
        let entry = false
        const dx = q.x - player.x,
          dz = q.z - player.z,
          d = Math.hypot(dx, dz)
        for (let offset = 1; offset <= 30; offset++) {
          const v = pos(q.x + (dx * offset) / d, q.z + (dz * offset) / d)
          if (!valid(0, v, boxes) || yard(v)) break
          if (visible(v) || stops.some((stop) => dist(stop, v) < 12) || s.units.some((u) => dist(v, u) < 0.9))
            continue
          Object.assign(q, v)
          entry = true
          break
        }
        if (!entry) continue
      }
      s.units.push({
        ...q,
        id,
        hp: g.injuries[j] || 30,
        max: 30,
        path: [],
        lane: "patrol",
        hitAt: 0,
        focus: "patrol",
        slow: 0,
        wave: false,
        credit: [],
        hurt: 0,
        investigate: 0,
        noise: q,
      })
      if(centers.length>1)active[region]++
      delete g.rest[j]
    }
  }
}
export function roam(s: State, u: Enemy, boxes: Box[]) {
  if (u.focus !== "patrol") u.path = []
  u.hitAt = 0
  u.focus = "patrol"
  const [, i, j] = u.id.split("_"),
    g = s.work?.groups?.[Number(i)],
    k = Number(j) || 0
  if (!u.path.length && (s.tick + k) % 20 === 0) {
    const q = yard(u)
      ? pos(u.x, u.z >= 0 ? 17 : -17)
      : g
        ? pos(g.x + Math.cos(k * 2.4) * Math.sqrt(k) * 1.34, g.z + Math.sin(k * 2.4) * Math.sqrt(k) * 1.34)
        : pos(u.x + 2, u.z + 2)
    if (!yard(q) && valid(0, q, boxes)) {
      const avoid = yard(u) ? boxes : [...boxes, { x: 0, z: 0, w: 22, d: 30 }]
      if (dist(u, q) < 32) u.path = clear(u, q, avoid) ? [q] : route(0, u, q, avoid, 0.55, 600) || []
    }
  }
  if (u.path.length && (!valid(0, u.path[0], boxes) || (!yard(u) && yard(u.path[0])))) u.path = []
  follow(u, u.path, capped(u.slow ? 0.45 : 0.9))
}
export function forget(s: State) {
  s.heard = 0
  for (const u of s.units) {
    u.investigate = 0
    u.path = []
    u.focus = ""
    u.hitAt = 0
    u.noise = pos(u.x, u.z)
  }
}
