import { rise, treads } from "./content"
import { lighting } from "./paint"
import { contactShadows } from "./contact"
import { FrameQuality } from "./quality"
import { woodland } from "./woodland"
import * as THREE from "three"
import {
  climbPose,
  avatar,
  model,
  gait,
  tool,
  WalkerModels,
  Scenery,
  releaseGeometry,
  type Style,
} from "./art"
import { label, pos, dist, day, type Point, type Look } from "./content"
import { get, home, type State } from "./sim"
import { interior, exterior, landscape } from "./environment"
export const gameplaySpan = 13.056

function dispose(m: THREE.Object3D) {
  releaseGeometry(m)
  m.removeFromParent()
}
export class View {
  scene = new THREE.Scene()
  light = new THREE.PointLight(0xffae45, 8, 5)
  actionTool: THREE.Mesh | null = null
  axe = false
  step = 0
  lastHero = pos(0, 0)
  carry: THREE.Mesh | null = null
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 620)
  renderer: THREE.WebGLRenderer
  items = new Map<string, THREE.Mesh>()
  actors = new Map<string, THREE.Mesh>()
  private walkers?: WalkerModels
  private scenery: Scenery
  border: THREE.Group
  lot: THREE.Mesh
  world: THREE.Mesh
  house: THREE.Mesh
  floors: THREE.Mesh[]
  hero: THREE.Mesh
  sun = new THREE.DirectionalLight(0xffe6be, 2)
  ambient = new THREE.HemisphereLight(0xfff4e8, 0xffc6a6, 1.72)
  marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.132),
    new THREE.MeshBasicMaterial({ color: 0xffdf6d }),
  )
  ring = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.45, 36),
    new THREE.MeshBasicMaterial({ color: 0xffed9e, side: THREE.DoubleSide }),
  )
  at = pos(-5.9, -3.22)
  shadows = contactShadows()
  height = 0
  zoom = gameplaySpan
  span = this.zoom
  focus: Point | null = null
  reduced = false
  init = true
  driver = ""
  ray = new THREE.Raycaster()
  ghost: Point | null = null
  rot = 0
  previewMesh: THREE.Mesh | null = null
  flies = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        Array.from({ length: 240 }, (_, j) => (j % 3 === 1 ? 1 + Math.sin(j * 43) : Math.sin(j * 884) * 18)),
        3,
      ),
    ),
    new THREE.PointsMaterial({ color: 0xe2baff, size: 0.069 }),
  )
  key = ""
  lastF = 1
  preview: Look | null = null
  turn = 0
  constructor(
    public canvas: HTMLCanvasElement,
    s: State,
    public style: Style,
  ) {
    this.scenery = new Scenery(style)
    const test = document.createElement("canvas").getContext("webgl2")
    const debugInfo = test?.getExtension("WEBGL_debug_renderer_info")
    const cpu =
      !!test &&
      !!debugInfo &&
      /SwiftShader|Software|llvmpipe/i.test(test.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
    test?.getExtension("WEBGL_lose_context")?.loseContext()
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !cpu,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    })
    const gl = this.renderer.getContext(),
      debug = gl.getExtension("WEBGL_debug_renderer_info")
    this.driver = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : ""
    this.software = /SwiftShader|Software|llvmpipe/i.test(this.driver)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.scene.background = new THREE.Color("#8fab74")
    this.sun.position.set(5, 14, 3)
    this.sun.castShadow = true
    Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 0.1, far: 45 })
    this.sun.shadow.mapSize.set(1536, 1536)
    this.sun.shadow.normalBias = 0.028
    this.sun.shadow.bias = -0.00035
    this.scene.add(this.sun, this.ambient, this.marker, this.ring, this.flies)
    this.ring.rotation.x = -Math.PI / 2
    const lamp = this.light
    this.scene.add(this.shadows.mesh)
    const glow = new THREE.PointLight(0xffb854, 5.1, 5)
    glow.position.set(-6, rise + 1.865, -5.6)
    this.scene.add(lamp, glow, this.rim)
    this.deskLamp = glow
    const kitchen = new THREE.PointLight(0xffad5d, 7, 6)
    kitchen.position.set(-7.9, 2.2, 3.5)
    this.scene.add(kitchen)
    this.border = woodland(style)
    this.scene.add(this.border)
    this.lot = landscape(style, s, true)
    this.scene.add(this.lot)
    this.world = landscape(style, s)
    this.house = exterior(style)
    this.floors = [interior(style, 0), interior(style, 1)]
    this.hero = avatar(style, s.p.look)
    this.scene.add(this.world, this.house, ...this.floors, this.hero)
    this.resize()
  }
  private deskLamp: THREE.PointLight
  private rim = new THREE.PointLight(0xffdfa2, 1.68, 3.2)
  private software = false
  readonly quality = new FrameQuality()
  resize() {
    // High-density tablets can otherwise allocate several million shaded pixels per frame.
    const pixels = Math.max(1, innerWidth * innerHeight)
    const budget = this.software ? 400000 : this.quality.scale < 0.8 ? 850000 : 1650000
    const scale = Math.min(this.software ? 1 : Math.min(devicePixelRatio, 1.5), Math.sqrt(budget / pixels))
    this.renderer.setDrawingBufferSize(innerWidth, innerHeight, Math.max(0.4, scale * this.quality.scale))
  }
  private adapt(dt: number) {
    if (this.quality.sample(dt)) this.resize()
  }
  swap(s: State) {
    const style = this.style === "Blocky" ? "Storybook" : "Blocky"
    const border = woodland(style)
    const floors = [interior(style, 0), interior(style, 1)],
      env = landscape(style, s),
      house = exterior(style)
    this.border.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) {
        o.dispose()
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    this.border.removeFromParent()
    this.scene.add(border)
    this.border = border
    dispose(this.lot)
    this.lot = landscape(style, s, true)
    this.scene.add(this.lot)
    for (const o of [...this.floors, this.world, this.house]) dispose(o)
    for (const obj of this.items.values()) this.scenery.remove(obj)
    this.scenery.dispose()
    this.scenery = new Scenery(style)
    if (this.carry) {
      dispose(this.carry)
      this.carry = null
    }
    if (this.previewMesh) {
      dispose(this.previewMesh)
      ;(this.previewMesh.material as THREE.Material).dispose()
      this.previewMesh = null
    }
    this.actionTool = null
    this.style = style
    this.items.clear()
    for (const actor of this.actors.values()) actor.removeFromParent()
    this.actors.clear()
    this.releaseWalkers()
    this.key = ""
    this.world = env
    this.house = house
    this.floors = floors
    this.scene.add(env, house, ...floors)
  }
  private releaseWalkers() {
    this.walkers?.dispose()
    this.walkers = undefined
  }
  screen(p: Point, h = 0) {
    const v = new THREE.Vector3(p.x, h + this.height, p.z).project(this.camera)
    return { x: ((1 + v.x) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2 }
  }
  pick(x: number, y: number) {
    this.ray.setFromCamera(
      new THREE.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.camera,
    )
    const hit = this.ray
      .intersectObjects(
        [...this.items.values(), ...this.actors.values(), this.hero].filter(
          (o) => o.visible && o.userData.interactive !== false,
        ),
        false,
      )
      .find(({ object, point }) => {
        if (object.userData.kind !== "tree") return true
        const eye = lighting.eye.value,
          dy = point.y - eye.y - 0.85
        return dy <= -0.64 || Math.hypot(point.x - eye.x - dy, point.z - eye.z - dy) > 1.64
      })
    const v = new THREE.Vector3()
    this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.height), v)
    return { id: hit?.object.userData.id as string | undefined, to: pos(v.x, v.z) }
  }
  draw(s: State, dt: number, t: number) {
    this.adapt(dt)
    const p = s.p,
      f = p.f,
      seat = get(s, p.seat),
      night = s.time >= day,
      asp = innerWidth / innerHeight
    const k = this.reduced || this.init ? 1 : 1 - Math.exp(-8 * dt)
    if (this.lastF !== f) {
      this.focus = null
      this.lastF = f
    }
    this.shadows.mesh.count = 0
    const climb = p.stair?.progress ?? f
    const altitude = THREE.MathUtils.clamp((climb * 4.25 - 0.25) / 4, 0, 1) * rise
    this.height += (altitude - this.height) * (this.init || this.reduced ? 1 : 1 - Math.exp(-24 * dt))
    if (Math.abs(altitude - this.height) < 0.002) this.height = altitude
    lighting.eye.value.set(p.x, this.height, p.z)
    lighting.reveal.value = climb
    const wide = this.zoom > 50
    this.border.visible =
      wide || this.span > 23 || Math.abs(this.at.z + 8) > 27 || Math.abs(this.at.x - 18) > 53
    const bedroom = f
      ? THREE.MathUtils.smoothstep(-p.x, 1.8, 3.85) * THREE.MathUtils.smoothstep(-p.z, 0, 1.2)
      : 0
    const aim =
      this.focus ||
      (wide
        ? pos(18, -21)
        : pos(
            THREE.MathUtils.lerp(p.x, -5.9 + (p.x + 4) * 0.26, bedroom),
            THREE.MathUtils.lerp(p.z, -3.22 + (p.z + 1.25) * 0.26, bedroom),
          ))
    this.at.x += (aim.x - this.at.x) * k
    this.at.z += (aim.z - this.at.z) * k
    const span = this.zoom * (this.preview ? 1 : Math.max(1, (wide ? 1.39 : 0.79) / asp))
    this.span += (span - this.span) * k
    this.lot.visible =
      Math.max(Math.abs(this.at.x), Math.abs(this.at.z)) + (asp + 1.4) * this.span * 0.37 < 21
    this.world.visible = !this.lot.visible
    const v = this.span / 2
    Object.assign(this.camera, { left: -v * asp, right: v * asp, top: v, bottom: -v })
    this.camera.position.set(this.at.x + 152, 152.1 + this.height, this.at.z + 152)
    this.camera.lookAt(this.at.x, 0.79 + this.height, this.at.z)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    const story = this.style === "Storybook"
    const warm = Math.min(1, Math.max(0, (s.time - day + 2400) / 2400))
    this.sun.intensity = (story ? 1.41 : 1.68) - warm * 1.23
    this.ambient.intensity = (story ? 1.22 : 1.47) - warm * 0.47
    this.ambient.color
      .set(story ? "#d4deff" : "#fff1dc")
      .lerp(new THREE.Color(story ? "#8ca4dd" : "#a6b4fc"), warm)
    this.sun.color.set(story ? "#ffeae0" : "#ffe0bb").lerp(new THREE.Color("#ffbf91"), warm)
    const lamp = get(s, "lamp")
    this.light.position.set(lamp.x, lamp.f * rise + 1.43, lamp.z)
    this.light.visible = lamp.on && lamp.f === f && s.carry !== "lamp"
    this.rim.position.set(p.x + 1.12, this.height + 1.76, p.z + 1.05)
    this.rim.intensity = 1.48 + warm * 3.45
    const desk = get(s, "desk"),
      angle = (desk.rot * Math.PI) / 2
    this.deskLamp.position.set(
      desk.x - 0.613 * Math.cos(angle),
      desk.f * rise + 1.68,
      desk.z + 0.613 * Math.sin(angle),
    )
    this.deskLamp.visible = s.carry !== "desk" && desk.on && desk.f === f
    lighting.evening.value = warm
    lighting.siege.value = 0
    if (!f)
      for (const u of s.units) {
        if (u.lane === "window")
          lighting.siege.value = Math.max(
            lighting.siege.value,
            1 - THREE.MathUtils.smoothstep(Math.hypot(u.x + 11, u.z - 3.5), 1.45, 4.3),
          )
      }
    if (this.light.visible) lighting.bulb.value.copy(this.light.position)
    else lighting.bulb.value.set(0, -100, 0)
    this.floors[1].position.y = rise
    this.floors[0].renderOrder = 2
    this.world.renderOrder = this.lot.renderOrder = 3
    this.world.castShadow = this.lot.castShadow = false
    this.house.visible =
      this.span > 50 || (!f && !home(p) && dist(p, pos(0, 0)) > 17 && !s.wave && !this.focus)
    this.floors.forEach((o, j) => (o.visible = (!j || climb > 0) && !this.house.visible))
    this.floors[1].castShadow = climb === 1
    this.sun.castShadow = !this.house.visible && !this.software && this.quality.scale > 0.8
    const look = this.preview || p.look,
      key = JSON.stringify(look) + !!seat
    if (key !== this.key) {
      this.key = key
      dispose(this.hero)
      this.hero = avatar(this.style, look, !!seat)
      this.hero.userData.id = "hero"
      this.scene.add(this.hero)
    }
    const q = seat || p
    const walking = !!p.path.length || dist(q, this.lastHero) > 0.012 || dist(q, this.hero.position) > 0.075
    this.lastHero = pos(q.x, q.z)
    if (walking) this.step = t
    this.hero.position.lerp(
      new THREE.Vector3(
        q.x,
        this.height +
          0.003 +
          (seat ? 0.36 : walking && !this.reduced ? 0.04 * Math.abs(Math.sin(t * 0.012)) : 0),
        q.z,
      ),
      this.init || seat || dist(q, this.hero.position) > 2 ? 1 : Math.min(1, dt * 20),
    )
    this.hero.rotation.y = this.preview ? 0.8 + this.turn : seat ? (seat.rot * Math.PI) / 2 : p.angle
    const swing = this.reduced ? 0 : p.cool ? Math.sin(Math.PI * (1 - p.cool / 14)) : 0
    this.hero.rotation.z = p.dead ? 1.4 : -0.155 * swing
    if (!seat && !wide && !p.stair) this.shadows.add(q.x, this.height + 0.088, q.z, 1.43, 1.25)
    gait(this.hero, this.step, walking && !this.reduced, swing, !!seat)
    if (p.stair) {
      const phase = (altitude / rise) * treads
      this.hero.position.y = 0.003 + (phase * rise) / treads
      climbPose(this.hero, phase, p.angle === 0 ? -1 : 1, !!s.carry)
    } else if (s.carry && !s.paused) {
      for (const i of [1, 3]) this.hero.userData.joints[i].rotation.x = -1.25
    }
    if (p.cool && !this.actionTool) {
      this.actionTool = tool(this.style, this.axe)
      this.hero.userData.joints[3].add(this.actionTool)
    }
    if (!p.cool && this.actionTool) {
      dispose(this.actionTool)
      this.actionTool = null
    }
    if (!s.carry && this.carry) {
      dispose(this.carry)
      this.carry = null
    }
    if (s.carry && !s.paused) {
      if (!this.carry) {
        this.carry = model(get(s, s.carry), this.style, s.day)
        this.carry.scale.setScalar(0.46)
        this.scene.add(this.carry)
      }
      this.carry.position.set(
        this.hero.position.x + 0.43 * Math.sin(p.angle) - 0.24 * Math.cos(p.angle),
        this.hero.position.y + 0.46,
        this.hero.position.z + 0.43 * Math.cos(p.angle) + 0.24 * Math.sin(p.angle),
      )
      this.carry.rotation.y = p.angle
    } else if (this.carry) this.carry.visible = false
    if (this.carry) this.carry.visible = !s.paused && !!s.carry

    this.marker.position.set(
      q.x,
      this.height + 0.003 + (seat ? 2.51 : 2.12) + (this.reduced ? 0 : 0.046 * Math.sin(t * 0.003)),
      q.z,
    )
    this.marker.scale.setScalar(Math.max(1, this.span / 11))
    this.marker.visible = !this.preview && !s.carry && !wide
    this.ring.visible = !!p.path.length && !p.stair
    const goal = p.path.at(-1)
    if (goal) this.ring.position.set(goal.x, this.height + 0.088, goal.z)
    for (const i of s.items) {
      const outside = ["tree", "stone", "fiber", "berry", "well", "gate", "slow_mat"].includes(i.kind)
      if (i.kind === "locked") continue
      let m = this.items.get(i.id)
      const dx = i.x - this.at.x,
        dz = i.z - this.at.z
      const visible =
        (outside || ((i.f === f || (p.stair && i.kind !== "stairs")) && !this.house.visible)) &&
        i.on &&
        (i.gone < 0 || i.kind === "tree") &&
        i.id !== s.carry &&
        Math.abs(dx - dz) < this.span * asp * 0.71 + 4 &&
        Math.abs(dx + dz) < this.span * 1.24 + 10
      if (!visible) {
        if (m) m.visible = false
        continue
      }
      const key = i.kind + ":" + i.hp + ":" + i.charges + ":" + (i.gone < 0 ? 0 : s.day - i.gone + 1)
      if (!m || m.userData.key !== key) {
        if (m) this.scenery.remove(m)
        m = this.scenery.create(i, s.day)
        m.userData = { id: i.id, key, kind: i.kind, fallback: !label[i.kind] }
        this.items.set(i.id, m)
        this.scene.add(m)
      }
      m.visible = true
      if (p.stair && i.f && i.kind !== "stairs") {
        const edge = i.z + Math.abs(i.x - 1.5) * 0.43 + (i.x > 1.8 ? 3 : 0)
        const limit =
          -9 +
          10 * THREE.MathUtils.smoothstep(climb, 0.04, 0.59) +
          15 * THREE.MathUtils.smoothstep(climb, 0.69, 1)
        if (edge > limit + 2.9) {
          m.visible = false
          continue
        }
        m.castShadow = edge < limit
        for (const o of m.children) o.visible = edge < limit - 1.2
      } else {
        m.castShadow = true
        for (const o of m.children) o.visible = i.kind !== "window" || lighting.siege.value < 0.18
      }
      const y = i.kind === "stairs" ? 0 : i.f * rise
      m.position.set(i.x, y, i.z)
      m.userData.interactive = outside || i.f === f
      if (i.w && i.kind !== "stairs" && (!p.stair || !i.f))
        this.shadows.add(
          i.x + 0.07,
          y + (outside ? 0.026 : 0.076),
          i.z + 0.055,
          i.w * 1.57 + 0.47,
          i.d * 1.57 + 0.47,
          (i.rot * Math.PI) / 2,
        )
      m.rotation.y = (i.rot * Math.PI) / 2
      if (i.kind === "tree") {
        m.castShadow = false
        if (i.gone < 0) this.shadows.add(i.x - 0.38, 0.017, i.z - 0.26, 4.3, 3.8)
      }
    }
    const existing = new Set(s.items.map((o) => o.id))
    for (const [id, m] of this.items)
      if (!existing.has(id)) {
        this.scenery.remove(m)
        this.items.delete(id)
      }
    for (const [id, m] of this.actors)
      if (!s.units.some((u) => u.id === id)) {
        m.removeFromParent()
        this.actors.delete(id)
      }
    if (!s.units.length && this.walkers) this.releaseWalkers()
    for (const u of s.units) {
      let m = this.actors.get(u.id)
      if (!m) {
        this.walkers ??= new WalkerModels(this.style)
        m = this.walkers.create(u.id)
        this.actors.set(u.id, m)
        this.scene.add(m)
      }
      if (!f) this.shadows.add(u.x, 0.074, u.z, 1.17, 1.22)
      m.visible =
        (!f || Math.abs(u.x) > 10 || Math.abs(u.z) > 7) && dist(u, this.at) < this.span * (asp + 0.7)
      gait(m, t, !!u.path.length && !this.reduced, 0, false, true)
      m.position.set(u.x, !this.reduced && u.path.length ? 0.045 * Math.abs(Math.sin(0.008 * t)) : 0, u.z)
      m.rotation.y = Math.atan2((u.path[0] || p).x - u.x, (u.path[0] || p).z - u.z)
      m.rotation.z = u.hurt
        ? 0.31
        : u.hitAt && u.hitAt - s.tick < 10
          ? -0.24
          : this.reduced
            ? 0
            : 0.08 * Math.sin(t * 0.007)
    }
    this.flies.visible = night
    if (!this.reduced) {
      this.flies.rotation.y = t * 0.000038
      this.flies.position.y = 0.28 * Math.sin(t * 0.002)
    }
    const item = get(s, s.carry)
    if (this.previewMesh && (!item || this.previewMesh.userData.id !== item.id || !this.ghost)) {
      dispose(this.previewMesh)
      ;(this.previewMesh.material as THREE.Material).dispose()
      this.previewMesh = null
    }
    if (item && this.ghost) {
      if (!this.previewMesh) {
        const m = model(item, this.style, s.day)
        ;(m as THREE.Mesh).material = new THREE.MeshBasicMaterial({
          color: 0xffd976,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        })
        m.userData.id = item.id
        this.scene.add(m)
        this.previewMesh = m
      }
      this.previewMesh.position.set(this.ghost.x, this.height + 0.15, this.ghost.z)
      this.previewMesh.rotation.y = (this.rot * Math.PI) / 2
    }
    this.shadows.mesh.instanceMatrix.needsUpdate = true
    this.renderer.render(this.scene, this.camera)
    this.init = false
  }
}
