import { createHash } from "node:crypto"
import test from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { readFileSync } from "node:fs"
import { nearby, north, local, inside, places } from "../src/district"
import { StreetStream } from "../src/streetStream"
import map from "../src/town.json"
test("entire district, inverse transforms, boundaries and finite local windows", () => {
  for (let u = map.min[0]; u < map.max[0]; u += 37)
    for (let v = map.min[1]; v < map.max[1]; v += 47) {
      const { x, z } = local(u, v)
      const [a, b] = north(x, z)
      assert(Math.hypot(a - u, b - v) < 1e-7)
      assert(nearby(x, z, 48).length <= 9)
      assert(nearby(x, z, 500).length <= 49)
    }
  for (const p of places) assert(inside(p.x, p.z))
  for (const x of [map.min[0] - 1, map.max[0] + 1]) {
    const p = local(x, 0)
    assert(!inside(p.x, p.z))
  }
  for (const key of map.tiles) {
    const data = JSON.parse(readFileSync(new URL("./town/" + key + ".json", import.meta.url), "utf8"))
    for (const [a, b, c, d, k] of data) {
      assert([a, b, c, d, k].every(Number.isFinite))
      assert(Math.hypot(c - a, d - b) <= 24.02)
      assert.equal(key, Math.floor((a + c) / 256) + "_" + Math.floor((b + d) / 256))
    }
  }
})
const turn = () => new Promise((resolve) => setTimeout(resolve, 5))
test("geometry is retired, failed tiles retry, and aborted responses never reappear", async (t) => {
  const scene = new THREE.Scene(),
    s = new StreetStream(scene)
  const raw = globalThis.fetch
  t.after(() => {
    globalThis.fetch = raw
    s.dispose()
  })
  let fail = true,
    late = () => {},
    first = true,
    peak = 0,
    inflight = 0
  globalThis.fetch = async () => {
    inflight++
    peak = Math.max(peak, inflight)
    if (first) {
      first = false
      await new Promise<void>((yes) => {
        late = yes
      })
    }
    inflight--
    if (fail) {
      fail = false
      throw Error("Simulated network failure")
    }
    return new Response("[[0,0,4,2,0]]")
  }
  s.update(0, 0, 50)
  await turn()
  assert(s.active.size < nearby(0, 0, 50).length)
  await new Promise((resolve) => setTimeout(resolve, 2100))
  s.update(0, 0, 50)
  await turn()
  assert.equal(s.active.size, nearby(0, 0, 50).length)
  let disposed = 0
  for (const t of s.active.values()) t.mesh?.geometry.addEventListener("dispose", () => disposed++)
  s.update(700, 300, 50)
  late()
  await turn()
  assert(disposed > 0)
  assert(peak <= 4)
  assert.deepEqual([...s.active.keys()].sort(), nearby(700, 300, 50).sort())
  assert.equal(s.root.children.length, 4 + s.active.size)
  s.dispose()
  assert.equal(scene.children.length, 0)
})

test("approved extent, landmark pins and all road sections stay fixed", () => {
  // Pin the full approved index, including all bounds and pins, without publishing coordinates.
  assert.equal(createHash("sha256").update(readFileSync(new URL("../src/town.json", import.meta.url))).digest("hex"), "087b6d9a2d7c89f9876555e70b210f2237f9a6b2080c1b307e5f60ec721273de")
  assert.equal(new Set(map.tiles).size, 276)
  assert.equal(map.tiles.length, 276)
  let total = 0
  for (const key of map.tiles) {
    const rows = JSON.parse(readFileSync(new URL("./town/" + key + ".json", import.meta.url), "utf8"))
    assert(rows.length > 0)
    total += rows.length
  }
  assert.equal(total, 2904)
  for (const [u, v] of [
    [-1634, 0],
    [1138, 0],
    [0, -672],
    [0, 857],
  ]) {
    const point = local(u, v)
    assert(!inside(point.x, point.z))
  }
})
