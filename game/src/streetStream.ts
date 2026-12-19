import * as THREE from "three"
import { local, north, nearby, tileSize, stops } from "./district"
type Segment = [number, number, number, number, number]
type Tile = { controller: AbortController; mesh?: THREE.Mesh }
export class StreetStream {
  readonly active = new Map<string, Tile>()
  readonly root = new THREE.Group()
  private material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
  private cellX = NaN
  private cellZ = NaN
  private radius = NaN
  private retry = 0
  private pending = 0
  private wanted: string[] = []
  private failed = new Map<string, number>()
  constructor(scene: THREE.Scene) {
    scene.add(this.root)
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(5400, 4600),
      new THREE.MeshLambertMaterial({ color: 0x788856 }),
    )
    base.rotation.x = -Math.PI / 2
    base.position.y = -0.11
    this.root.add(base)
    // Flat reference markers. No new collision objects or enemy spawns.
    for (const p of stops.slice(2)) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(5, 5.7, 32),
        new THREE.MeshBasicMaterial({ color: p.name === "Field" ? 0x74c588 : 0xf3bd57 }),
      )
      m.rotation.x = -Math.PI / 2
      m.position.set(p.x, -0.04, p.z)
      this.root.add(m)
    }
  }
  update(x: number, z: number, r: number) {
    const [u, v] = north(x, z)
    const i = Math.floor(u / tileSize),
      j = Math.floor(v / tileSize),
      radius = Math.min(3, Math.ceil(r / tileSize))
    if (
      i === this.cellX &&
      j === this.cellZ &&
      radius === this.radius &&
      (!this.retry || performance.now() < this.retry)
    )
      return
    this.cellX = i
    this.cellZ = j
    this.radius = radius
    this.retry = 0
    this.wanted = nearby(x, z, r)
    for (const [key, t] of this.active)
      if (!this.wanted.includes(key)) {
        t.controller.abort()
        t.mesh?.removeFromParent()
        t.mesh?.geometry.dispose()
        this.active.delete(key)
      }
    for (const key of this.failed.keys()) if (!this.wanted.includes(key)) this.failed.delete(key)
    this.pump()
  }
  private pump() {
    for (const key of this.wanted) {
      if (this.pending >= 4) return
      if (this.active.has(key)) continue
      const next = this.failed.get(key)
      if (next && performance.now() < next) {
        this.retry = this.retry ? Math.min(this.retry, next) : next
        continue
      }
      this.failed.delete(key)
      const tile: Tile = { controller: new AbortController() }
      this.active.set(key, tile)
      this.pending++
      void this.load(key, tile).finally(() => {
        this.pending--
        this.pump()
      })
    }
  }
  private async load(key: string, tile: Tile) {
    const deadline = setTimeout(() => tile.controller.abort(), 10000)
    try {
      const response = await fetch(
        import.meta.env?.DEV !== false ? "/qa/town/" + key + ".json" : "/assets/road_" + key + ".js",
        { signal: tile.controller.signal },
      )
      if (!response.ok) throw Error("Street tile unavailable")
      const roads: Segment[] = await response.json()
      if (this.active.get(key) !== tile) return
      const points: number[] = [],
        colors: number[] = []
      for (const [x, z, u, v, k] of roads) {
        const a = local(x, z),
          b = local(u, v),
          len = Math.hypot(a.x - b.x, a.z - b.z)
        if (!len) continue
        const dx = (b.x - a.x) / len,
          dz = (b.z - a.z) / len
        const lane = Math.abs((a.z + b.z) / 2 + 21) < 2 && Math.abs((a.x + b.x) / 2) < 148
        const half = lane ? 6 : [3.8, 5.4, 7][k]
        const draw = (width: number, height: number, color: number, extra: number) => {
          const c = new THREE.Color(color)
          for (const [s, t] of [
            [0, 1],
            [1, 1],
            [1, -1],
            [0, 1],
            [1, -1],
            [0, -1],
          ]) {
            const l = s ? len + extra : -extra
            points.push(a.x + dx * l - dz * width * t, height, a.z + dz * l + dx * width * t)
            colors.push(c.r, c.g, c.b)
          }
        }
        draw(half + 1.2, -0.085, 0xa39d88, 1.2)
        draw(half, -0.068, 0x494e54, 0.7)
        if (k || lane) draw(0.1, -0.056, 0xe3ba69, 0)
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
      geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3))
      tile.mesh = new THREE.Mesh(geo, this.material)
      this.root.add(tile.mesh)
    } catch {
      if (this.active.get(key) === tile) {
        this.active.delete(key)
        this.failed.set(key, performance.now() + 2000)
      }
    } finally {
      clearTimeout(deadline)
    }
  }
  dispose() {
    this.wanted = []
    for (const t of this.active.values()) t.controller.abort()
    this.active.clear()
    this.failed.clear()
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose()
        if (o.material !== this.material) o.material.dispose()
      }
    })
    this.material.dispose()
    this.root.removeFromParent()
    this.root.clear()
    this.cellX = NaN
  }
}
