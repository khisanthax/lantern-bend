import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { Game, freshLegacy as fresh, get, range } from "../src/sim"
import { landing, spawn, pos, type Floor, type Box, type Point } from "../src/content"
import { route, obstacles, valid } from "../src/nav"

test("a blocked tap rejects locally without expanding the walkable floor", () => {
  const g = new Game(fresh("practice"))
  const s = g.s
  Object.assign(s.p, landing[0], { f: 0 })
  const wall = pos(10, 0)
  let reads = 0
  const boxes = obstacles(s, 0)
  // Count collision queries, not machine-dependent timing. Only one grid cell is in range.
  const counted = new Proxy(boxes, {
    get(target, key) {
      if (key === "some") reads++
      return Reflect.get(target, key)
    },
  })
  assert.equal(route(0, s.p, wall, counted, 0.36), null)
  assert.equal(reads, 1)
  assert.equal(route(0, s.p, pos(-1800, 26), counted, 0.36), null)
  assert.equal(reads, 1)
  assert(valid(0,pos(-55,26),[])) // Former lane edge is now open.
  g.go(wall)
  assert.equal(g.events.at(-1)?.text, "No clear path. Try a spot nearby.")
  assert.deepEqual(s.p.path, [])
})

test("already in reach wins before grid checks, even off grid or inside a box", () => {
  const p = pos(1.21, 2.21),
    boxes = [{ ...p, w: 1, d: 1 }]
  assert.deepEqual(route(0, p, p, boxes, 0), [])
  assert.deepEqual(route(0, p, pos(1.23, 2.24), boxes, 0.05), [])
  assert.equal(route(0, pos(0, 0), p, [], 0.1), null)
  // A solid center can have a legal destination exactly at the action radius.
  const solid = { x: 0, z: 0, w: 1, d: 1 }
  const path = route(0, pos(-2, 0), solid, [solid], 1)
  assert.deepEqual(path, [pos(-1.5, 0), pos(-1, 0)])
  assert.equal(route(0, pos(-2, 0), solid, [solid], 0.99), null)
  assert.deepEqual(route(0, pos(87, 0), pos(90.5, 0), [], 0.5)?.at(-1), pos(90, 0))
  // A valid destination behind an impassable wall must still be rejected by A*.
  assert.equal(route(1, pos(2, 0), pos(-2, 0), [{ x: 0, z: 0, w: 1, d: 14 }]), null)
})

test("every waypoint and rejection matches the original search across floors and after placement", () => {
  const g = new Game(fresh("practice"))
  const paths: (Point[] | null)[] = []
  function walk(f: Floor, start: Point, to: Point, boxes: Box[], radius = 0.36) {
    const path = route(f, start, to, boxes, radius)
    paths.push(path)
    return path
  }
  for (const f of [0, 1] as const) {
    const boxes = obstacles(g.s, f),
      start = f ? spawn : landing[0]
    for (const item of g.s.items.filter((it) => it.f === f && it.on && Math.hypot(it.x, it.z) < 14)) {
      walk(f, start, item, boxes, range(item))
    }
    for (const r of [0, 0.18, 0.2, 0.32, 0.36, 0.45, 0.5, 0.8, 1.45, 2.5, 3]) {
      walk(f, start, pos(start.x + 1.88, start.z + 0.63), boxes, r)
    }
    for (const point of [pos(10, 0), pos(-10, 3.5), pos(0, 7), pos(0, -7), pos(0, 0), pos(-6, -1)])
      walk(f, start, point, boxes)
  }
  const down = obstacles(g.s, 0)
  for (const point of [pos(0, 7), pos(0, 6), pos(0, 8), pos(-10, 3.5)]) {
    for (const enemy of [true, false]) walk(0, pos(0, 10), point, obstacles(g.s, 0, enemy), 0.18)
  }
  assert.equal(
    walk(
      0,
      landing[0],
      g.s.items.find((it) => it.kind === "locked")!,
      down,
    ),
    null,
  )
  assert.equal(walk(0, landing[0], pos(44, 26), down)?.length, 100)
  const to = pos(-3.25, -4.5)
  g.command({ type: "pause" })
  g.command({ type: "carry", id: "bag0" })
  const empty = obstacles(g.s, 1)
  assert(valid(1, to, empty))
  walk(1, spawn, to, empty)
  g.command({ type: "place", to, rot: 1 })
  assert.equal(g.s.carry, "")
  const occupied = obstacles(g.s, 1)
  assert(!valid(1, to, occupied))
  assert.equal(walk(1, spawn, to, occupied), null)
  assert(walk(1, spawn, to, occupied, range(get(g.s, "bag0"))))
  // Preserve the actual old endpoint in this historical comparison.
  walk(1, spawn, pos(-0.75, -1.5), occupied)
  assert(route(1, spawn, landing[1], occupied))
  // Digest of full coordinate arrays (including nulls) from the pre-optimization implementation.
  assert.equal(
    createHash("sha256").update(JSON.stringify(paths)).digest("hex"),
    "ca4bb4fdc85979a8de37c62336c83d9138dd087d6cedc3f5e01808d8c56e40b3",
  )
})

test("tile filtering matches exhaustive collision checks at seams and fractional starts", () => {
  // Pad with distant obstacles to engage the index on otherwise identical terrain.
  const far = Array.from({ length: 32 }, (_, i) => ({ x: 200 + i, z: 200, w: 2, d: 1 }))
  const crossings: Box[] = [
    { x: 0, z: -1, w: 0.21, d: 5.3 },
    { x: 6.2, z: 4, w: 1.1, d: 6 },
    { x: -6.4, z: 6.1, w: 4.5, d: 0.2 },
    { x: 2, z: 7, w: 19, d: 0.3 },
    { x: 5.21, z: -5.7, w: 0.1, d: 2 },
  ]
  let accepted = 0,
    refused = 0
  for (const x of [-6, 0, 6])
    for (const z of [-6, 0, 6]) {
      for (const delta of [-0.249, 0.25])
        for (const r of [0.36, 1.5]) {
          for (const dir of [-1, 1]) {
            const start = pos(x + delta, z - delta),
              end = pos(x + dir * 3, z + dir * 2)
            const expected = route(1, start, end, crossings, r)
            assert.deepEqual(route(1, start, end, [...crossings, ...far], r), expected)
            expected ? accepted++ : refused++
          }
        }
    }
  assert(accepted > 0 && refused > 0)
})
