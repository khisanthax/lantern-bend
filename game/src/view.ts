import {heavyKinds,exteriorKinds,maximum} from "./defense"
import {ordinaryFurniture} from "./furniture"
import { streaming } from "./district"
import { rise, treads } from "./content"
import { lighting } from "./paint"
import { contactShadows } from "./contact"
import { FrameQuality } from "./quality"
import { woodland } from "./woodland"
import * as THREE from "three"
import {
  climbPose,
  jumpPose,
  avatar,
  model,
  gait,
  tool,
  WalkerModels,
  Scenery,
  releaseGeometry,
  fadeScenery,
  type Style,
} from "./art"
import { label, pos, dist, day, bounds, defenseBox, type Point, type Look } from "./content"
import { get, home, carriedByAnyone, jumpHeight, type State, type Game } from "./sim"
import type { Presence } from "./room"
import { interior, exterior, landscape } from "./environment"
import { moonInterior, moonExterior, moonGrounds, updateMoonWalls, floorAt, floorIndex } from "./house-art"
import { layoutKey, elevation, findFlight, insideHouse, hasModule, layoutWalls, floorAreas } from "./house"
import { cameraProfile, cameraCollision, overheadPitch } from "./camera"
import { upstairsResidents } from "./upstairs"
export const gameplaySpan = 13.056

function dispose(m: THREE.Object3D) {
  releaseGeometry(m)
  m.removeFromParent()
}
import { initialYaw, initialPitch } from "./controls"
const outsideKinds = new Set(["tree", "stone", "fiber", "berry", "well", "gate", "slow_mat"])
export const modes = ["Automatic", "Performance", "Balanced", "High Quality"]
import { StreetStream } from "./streetStream"
export class View {
  remotePlayers:Presence[]=[]
  private remotes=new Map<string,{body:THREE.Mesh;tag:HTMLDivElement;key:string;carry?:THREE.Mesh;carryId?:string;shot?:THREE.Line}>()
  private removeShot(line?:THREE.Line){
    if(line){line.geometry.dispose();(line.material as THREE.Material).dispose();line.removeFromParent()}
  }
  private clearRemotes(){
    for(const avatar of this.remotes.values()){dispose(avatar.body);if(avatar.carry)dispose(avatar.carry);this.removeShot(avatar.shot);avatar.tag.remove()}
    this.remotes.clear()
  }
  private drawRemotes(s:State,dt:number,t:number){
    if(!this.remotePlayers.length){if(this.remotes.size)this.clearRemotes();return}
    const present=new Set(this.remotePlayers.map(p=>p.id))
    const own=this.screen(this.hero.position,this.hero.position.y-this.height+2.14)
    const labels=[{x:own.x,y:own.y}]
    for(const [id,a] of this.remotes)if(!present.has(id)){dispose(a.body);if(a.carry)dispose(a.carry);this.removeShot(a.shot);a.tag.remove();this.remotes.delete(id)}
    for(const p of this.remotePlayers){
      const seat=get(s,p.seat),key=JSON.stringify([p.look,p.wear,p.pack,p.held,!!seat,!!p.carry])
      let a=this.remotes.get(p.id)
      if(!a||a.key!==key){
        if(a){dispose(a.body);if(a.carry)dispose(a.carry);this.removeShot(a.shot)}
        const body=avatar(this.style,p.look,!!seat,false,{...p.wear,pack:p.pack})
        const tag=a?.tag||document.createElement("div")
        tag.className="remote-player-tag"
        if(!a)document.body.append(tag)
        if(p.held&&!seat&&!p.carry){const held=tool(this.style,p.held);held.rotation.set(-.42,.72,0);held.position.z=-.14;body.userData.joints[3].add(held)}
        body.position.set(p.x,p.f*rise,p.z)
        this.scene.add(body)
        this.remotes.set(p.id,a={body,tag,key})
      }
      const q=seat||p,altitude=elevation(s,p),air=jumpHeight(p)
      const walking=dist(q,a.body.position)>.025
      a.body.position.lerp(new THREE.Vector3(q.x,altitude+air+.003+(seat?.id?.length? .36:0),q.z),dist(q,a.body.position)>2?1:Math.min(1,dt*15))
      a.body.rotation.y=p.angle
      const swing=this.reduced?0:p.cool?Math.sin(Math.PI*(1-p.cool/14)):0
      a.body.rotation.z=p.dead?1.4:-.155*swing
      gait(a.body,t,walking&&!this.reduced,swing,!!seat)
      if(p.stair)climbPose(a.body,(altitude/rise)*treads,p.angle===0?-1:1,!!p.carry)
      else if(p.jump)jumpPose(a.body,air,swing)
      else if(p.carry)for(const i of [1,3])a.body.userData.joints[i].rotation.x=-1.25
      a.body.visible=(p.f===s.p.f||!!p.stair||!!s.p.stair||(!p.f&&!home(p)))&&dist(q,this.at)<(this.camera===this.perspective?this.viewRange:this.span*(innerWidth/innerHeight+1))
      if(a.carry&&a.carryId!==p.carry){dispose(a.carry);a.carry=undefined}
      const item=p.carry&&get(s,p.carry)
      if(item&&!a.carry){a.carry=model(item,this.style,s.day);a.carryId=p.carry;a.carry.scale.setScalar(.46);this.scene.add(a.carry)}
      if(a.carry){a.carry.visible=a.body.visible;a.carry.position.set(a.body.position.x+.43*Math.sin(p.angle)-.24*Math.cos(p.angle),a.body.position.y+.46,a.body.position.z+.43*Math.cos(p.angle)+.24*Math.sin(p.angle));a.carry.rotation.y=p.angle}
      if(p.shot&&s.tick-p.shot.tick<5&&!this.reduced&&a.body.visible){
        if(!a.shot){const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(new Float32Array(6),3));a.shot=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xffe19c,transparent:true,opacity:.8}));a.shot.frustumCulled=false;this.scene.add(a.shot)}
        const {from,to,f,tick}=p.shot,prop=a.shot.geometry.getAttribute("position"),fraction=Math.min(1,(s.tick-tick+1)/5),tail=Math.max(0,fraction-.35)
        prop.setXYZ(0,from.x+(to.x-from.x)*tail,f*rise+1.1,from.z+(to.z-from.z)*tail)
        prop.setXYZ(1,from.x+(to.x-from.x)*fraction,f*rise+1.1,from.z+(to.z-from.z)*fraction)
        prop.needsUpdate=true;a.shot.visible=true
      }else if(a.shot)a.shot.visible=false
      if(a.tag.textContent!==p.name)a.tag.textContent=p.name
      const point=this.screen(a.body.position,a.body.position.y-this.height+2.14)
      a.tag.hidden=!a.body.visible||!!p.dead||!!this.preview||this.span>50||point.x<0||point.x>innerWidth||point.y<24||point.y>innerHeight
      if(!a.tag.hidden){
        let y=point.y-5
        for(let n=0;n<4&&labels.some(label=>Math.abs(label.x-point.x)<100&&Math.abs(label.y-y)<20);n++)y-=22
        labels.push({x:point.x,y})
        a.tag.style.transform="translate3d("+Math.round(point.x)+"px,"+Math.round(y)+"px,0) translate(-50%,-100%)"
      }
    }
  }
  yaw = initialYaw
  pitch = initialPitch
  daylight = false
  mode = 0
  private economical = false
  private impacts = new Map<string, { hp: number; at: number }>()
  scene = new THREE.Scene()
  private shotLine?: THREE.Line
  showShot(s:State,shot:Game["shot"]){
    const visible=shot&&shot.world===s&&s.tick-shot.tick<5&&!this.reduced
    if(!visible){if(this.shotLine)this.shotLine.visible=false;return}
    if(!this.shotLine){const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(new Float32Array(6),3));this.shotLine=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xffe19c,transparent:true,opacity:.8}));this.shotLine.frustumCulled=false;this.scene.add(this.shotLine)}
    const position=this.shotLine.geometry.getAttribute("position")
    const y=shot.f*3.2+1.1
    const t=Math.min(1,(s.tick-shot.tick+1)/5)
    position.setXYZ(0,shot.from.x+(shot.to.x-shot.from.x)*Math.max(0,t-.35),y,shot.from.z+(shot.to.z-shot.from.z)*Math.max(0,t-.35))
    position.setXYZ(1,shot.from.x+(shot.to.x-shot.from.x)*t,y,shot.from.z+(shot.to.z-shot.from.z)*t)
    position.needsUpdate=true;this.shotLine.visible=true
  }
  streets = streaming ? new StreetStream(this.scene) : undefined
  light = new THREE.PointLight(0xffae45, 8, 5)
  actionTool: THREE.Mesh | null = null

  step = 0
  lastHero = pos(0, 0)
  carry: THREE.Mesh | null = null
  private overhead = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 620)
  private perspective = new THREE.PerspectiveCamera(45, 1, .1, 620)
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera = this.overhead
  private viewRange = Infinity
  private cameraDistance = 263
  renderer: THREE.WebGLRenderer
  private present = new Set<string>()
  items = new Map<string, THREE.Mesh>()
  impact(hit:import("./sim").ZombieHit){
    const mesh=this.actors.get(hit.id)
    if(!mesh?.visible)return
    if(hit.dead)mesh.userData.fallAt=performance.now()
    else mesh.userData.recoilUntil=performance.now()+250
  }
  actors = new Map<string, THREE.Mesh>()
  private walkers?: WalkerModels
  // At most one inactive style. Retain no world data here. draw() reconciles
  // item IDs, wearables, health, transforms and live walkers on every activation.
  private alternate?: Pick<
    View,
    "world" | "house" | "lot" | "border" | "floors" | "items" | "actors" | "hero" | "key" | "actionTool"
  > & { scenery: Scenery; walkers: WalkerModels | undefined }
  private scenery: Scenery
  border: THREE.Group
  lot: THREE.Group
  world: THREE.Group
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
  supplyRing=this.ring.clone()
  at = pos(-5.9, -3.22)
  private entryAt=pos(-5.9,-3.22)
  shadows = contactShadows()
  height = 0
  zoom = gameplaySpan
  span = this.zoom
  focus: Point | null = null

  // Include both the currently rendered footprint and the landing camera after
  // travel. Expand by the silhouette, zoom easing and a one-step movement margin.
  entryVisible(q:Point,player:Point){
    const aspect = innerWidth/innerHeight
    const wide=this.zoom>50
    const yaw=wide||this.preview?initialYaw:this.yaw
    const pitch=wide||this.preview?initialPitch:Math.max(overheadPitch,this.pitch)
    const span=Math.max(this.span,this.zoom*Math.max(1,(wide?1.39:.79)/aspect))
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const covers=(center:Point)=>{
      const x=q.x-center.x,z=q.z-center.z
      return Math.abs(x*cos-z*sin)<span*.5*aspect+1.4 &&
        Math.abs((x*sin+z*cos)*Math.sin(pitch))<span*.5+2+this.height
    }
    return covers(this.entryAt)||covers(player)||!!this.focus&&covers(this.focus)
  }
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
    this.scene.add(this.sun, this.sun.target, this.ambient, this.marker, this.ring, this.supplyRing, this.flies)
    this.supplyRing.visible=false
    this.supplyRing.rotation.x=this.ring.rotation.x = -Math.PI / 2
    const lamp = this.light
    this.scene.add(this.shadows.mesh)
    const glow = new THREE.PointLight(0xffb854, 5.1, 5)
    glow.position.set(-6, rise + 1.865, -5.6)
    this.scene.add(lamp, glow, this.rim)
    this.deskLamp = glow
    const kitchen = new THREE.PointLight(0xffad5d, 7, 6)
    kitchen.position.set(-7.9, 2.2, 3.5)
    this.scene.add(kitchen)
    this.border = streaming ? new THREE.Group() : woodland(style)
    this.scene.add(this.border)
    this.lot = landscape(style, s, true)
    this.scene.add(this.lot)
    this.world = landscape(style, s)
    this.house = exterior(style)
    this.floors = [interior(style, 0), interior(style, 1)]
    if(s.layout)this.rebuildHouse(s,false)
    this.hero = avatar(style, s.p.look)
    this.scene.add(this.world, this.house, ...this.floors, this.hero)
    this.resize()
  }
  private layoutSignature="legacy"
  private grounds?:THREE.Mesh
  private rebuildHouse(s:State,replace=true){
    if(replace){for(const m of this.items.values())this.scenery.remove(m);this.items.clear();dispose(this.house);for(const f of this.floors)dispose(f);if(this.grounds)dispose(this.grounds);dispose(this.lot);dispose(this.world)
      if(this.alternate){for(const f of this.alternate.floors)dispose(f);dispose(this.alternate.house);dispose(this.alternate.lot);dispose(this.alternate.world);for(const i of this.alternate.items.values())this.alternate.scenery.remove(i);this.alternate.scenery.dispose();this.alternate.walkers?.dispose();dispose(this.alternate.hero);this.alternate=undefined}
      this.lot=landscape(this.style,s,true);this.world=landscape(this.style,s);this.scene.add(this.lot,this.world)
    }
    this.layoutSignature=layoutKey(s)
    if(s.layout){this.house=moonExterior(this.style,s);this.floors=[0,1,2,3].map(i=>moonInterior(this.style,s,floorAt(i)));this.grounds=moonGrounds(this.style,s);this.scene.add(this.grounds)}
    else{this.house=exterior(this.style);this.floors=[interior(this.style,0),interior(this.style,1)];this.grounds=undefined}
    for(const [i,mesh] of this.floors.entries())mesh.position.y=floorAt(i)*rise
    if(replace)this.scene.add(this.house,...this.floors)
  }
  private deskLamp: THREE.PointLight
  private rim = new THREE.PointLight(0xffdfa2, 1.68, 3.2)
  private software = false
  // Limit the cold-start buffer on dense touch displays. Four fast windows restore full detail.
  readonly quality = new FrameQuality((navigator.maxTouchPoints>0 || matchMedia("(pointer: coarse)").matches) && devicePixelRatio>=1.5 && innerWidth*innerHeight*devicePixelRatio**2>1650000?1:0)
  resize() {
    // High-density tablets can otherwise allocate several million shaded pixels per frame.
    const pixels = Math.max(1, innerWidth * innerHeight)
    const economical = this.mode === 1 || (this.mode === 0 && this.quality.scale < 0.9)
    this.economical = economical
    document.body.classList.toggle("economical", economical)
    const budget = [
      this.quality.scale<.8?360000:this.software?400000:this.quality.scale<.9?540000:1650000,
      400000,
      850000,
      1650000,
    ][this.mode]
    const scale = Math.min(this.software ? 1 : Math.min(devicePixelRatio, 1.5), Math.sqrt(budget / pixels))
    this.renderer.setDrawingBufferSize(
      innerWidth,
      innerHeight,
      Math.max(0.4, scale * (this.mode === 0 ? this.quality.scale : 1)),
    )
  }
  private adapt(dt: number) {
    if (this.mode === 0 && this.quality.sample(dt)) this.resize()
  }
  swap(s: State) {
    this.clearRemotes()
    const style = this.style === "Blocky" ? "Storybook" : "Blocky"
    const next = this.alternate ?? {
      border: streaming ? new THREE.Group() : woodland(style),
      world: landscape(style, s),
      house: exterior(style),
      floors: [interior(style, 0), interior(style, 1)],
      lot: landscape(style, s, true),
      items: new Map<string, THREE.Mesh>(),
      actors: new Map<string, THREE.Mesh>(),
      hero: avatar(style, s.p.look),
      key: JSON.stringify(s.p.look) + false,
      actionTool: null,
      scenery: new Scenery(style),
      walkers: undefined,
    }
    const { border, world, house, lot, floors, items, actors, hero, key, actionTool, scenery, walkers } = this
    this.alternate = {
      border,
      world,
      house,
      lot,
      floors,
      items,
      actors,
      hero,
      key,
      actionTool,
      scenery,
      walkers,
    }
    this.scene.remove(border, world, house, lot, ...floors, hero, ...items.values(), ...actors.values())
    Object.assign(this, next)
    this.hero.userData.id = "hero"
    this.hero.position.copy(hero.position)
    this.scene.add(
      next.border,
      next.world,
      next.house,
      next.lot,
      ...next.floors,
      next.hero,
      ...next.items.values(),
      ...next.actors.values(),
    )
    if (this.carry) {
      dispose(this.carry)
      this.carry = null
    }
    if (this.previewMesh) {
      dispose(this.previewMesh)
      ;(this.previewMesh.material as THREE.Material).dispose()
      this.previewMesh = null
    }
    this.style = style
    if(s.layout)this.rebuildHouse(s)
  }
  private releaseWalkers() {
    this.walkers?.dispose()
    this.walkers = undefined
  }
  screen(p: Point, h = 0) {
    const v = new THREE.Vector3(p.x, h + this.height, p.z)
    if(this.camera===this.perspective && v.clone().applyMatrix4(this.camera.matrixWorldInverse).z>=-.1)return {x:-1,y:-1}
    v.project(this.camera)
    return { x: ((1 + v.x) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2 }
  }
  pick(x: number, y: number) {
    this.ray.setFromCamera(
      new THREE.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.camera,
    )
    const hit = this.ray
      .intersectObjects(
        [
          ...this.items.values(),
          ...this.actors.values(),
          this.hero,
          ...["back", "front"].flatMap((id) => {
            const m = this.items.get(id)
            return m?.visible && m.userData.interactive ? m.children.filter((c) => c.name === "leaf") : []
          }),
        ].filter((o) => o.visible && o.userData.interactive !== false),
        false,
      )
      .find(({ object, point }) => {
        if(object.userData.occludes||object.parent?.userData.occludes){
          const hero=lighting.eye.value.clone();hero.y+=1.05+lighting.heroLift.value
          const ray=lighting.cameraEye.value.clone().sub(hero),toward=point.clone().sub(hero),along=toward.dot(ray)/Math.max(.01,ray.lengthSq())
          const gap=toward.addScaledVector(ray,-THREE.MathUtils.clamp(along,0,1));gap.y*=.55
          if(along>.015&&along<1.02&&gap.length()<.88)return false
        }
        if (object.userData.kind !== "tree") return true
        const eye = lighting.eye.value,
          dy = point.y - eye.y - 0.85
        return (
          dy <= -0.64 ||
          Math.hypot(
            point.x - eye.x - dy * lighting.sight.value.x,
            point.z - eye.z - dy * lighting.sight.value.y,
          ) > 1.64
        )
      })
    const v = new THREE.Vector3()
    const ground=this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.height), v)
    const to=ground&&dist(ground,this.at)<=this.viewRange?pos(v.x,v.z):hit?pos(hit.point.x,hit.point.z):undefined
    return { id: hit?.object.userData.id as string | undefined, to }
  }
  draw(s: State, dt: number, t: number, houseInspection=false) {
    this.adapt(dt)
    if(this.layoutSignature!==layoutKey(s))this.rebuildHouse(s)
    const p = s.p,
      f = p.f,
      seat = get(s, p.seat),
      night = s.time >= day,
      asp = innerWidth / innerHeight
    const k = this.reduced || this.init ? 1 : 1 - Math.exp(-8 * dt)
    if (this.lastF !== f) {
      if(!houseInspection)this.focus = null
      this.lastF = f
    }
    this.shadows.mesh.count = 0
    const climb = p.stair?.progress ?? f
    const altitude = elevation(s,p)
    this.height += (altitude - this.height) * (this.init || this.reduced ? 1 : 1 - Math.exp(-24 * dt))
    if (Math.abs(altitude - this.height) < 0.002) this.height = altitude
    lighting.eye.value.set(p.x, this.height, p.z)
    lighting.heroLift.value=jumpHeight(p)
    lighting.reveal.value = climb
    const wide = this.zoom > 50
    this.border.visible =
      wide || this.span > 23 || Math.abs(this.at.z + 8) > 27 || Math.abs(this.at.x - 18) > 53
    const pitch = this.preview || wide ? initialPitch : s.carry||houseInspection||this.focus ? Math.max(overheadPitch,this.pitch) : this.pitch
    const profile=cameraProfile(pitch,this.span,this.economical)
    this.viewRange=profile.blend>0 ? profile.range+(1-profile.blend)*(60-profile.range) : Infinity
    const bedroom =
      f && !this.preview && this.zoom >= 9 && Math.abs(this.yaw - initialYaw) < 0.001
        ? THREE.MathUtils.smoothstep(-p.x, 1.8, 3.85) * THREE.MathUtils.smoothstep(-p.z, 0, 1.2)
        : 0
    const aim =
      this.focus ||
      (wide
        ? streaming
          ? pos(p.x, p.z)
          : pos(18, -21)
        : pos(
            THREE.MathUtils.lerp(p.x, -5.9 + (p.x + 4) * 0.26, bedroom),
            THREE.MathUtils.lerp(p.z, -3.22 + (p.z + 1.25) * 0.26, bedroom),
          ))
    this.entryAt.x+=(aim.x-this.entryAt.x)*k
    this.entryAt.z+=(aim.z-this.entryAt.z)*k
    const blended=this.focus||wide?aim:pos(THREE.MathUtils.lerp(aim.x,p.x,profile.blend),THREE.MathUtils.lerp(aim.z,p.z,profile.blend))
    this.at.x += (blended.x - this.at.x) * k
    this.at.z += (blended.z - this.at.z) * k
    const span = this.zoom * (this.preview ? 1 : Math.max(1, (wide ? 1.39 : 0.79) / asp))
    this.span += (span - this.span) * k
    this.lot.visible = profile.blend===0 &&
      Math.max(Math.abs(this.at.x), Math.abs(this.at.z)) + (asp + 1.4) * this.span * 0.37 < 21
    this.world.visible = !this.lot.visible
    if(this.world.visible)for(const child of this.world.children){
      const lod=child.userData.lod
      if(!lod)continue
      const distance=Math.hypot(lod.x-this.at.x,lod.z-this.at.z)
      const far=profile.blend>.5&&distance>(lod.low.visible?28:33)
      child.visible=!far&&distance<this.viewRange+20
      lod.low.visible=far&&distance<this.viewRange+20
    }
    if(s.layout&&altitude<-.4){this.world.visible=false;this.lot.visible=false}
    if(this.grounds)this.grounds.visible=altitude>=-.4
    const v = this.span / 2
    const yaw = this.preview || wide ? initialYaw : this.yaw
    const sx = Math.sin(yaw), sz = Math.cos(yaw)
    let cameraPitch=pitch
    const target=this.height+profile.target
    let desired=profile.distance
    if(profile.blend>0 && desired<65){
      const boxes=layoutWalls(s,f).filter(w=>{
        const dx=w.x-p.x,dz=w.z-p.z
        const fence=f===0&&(Math.abs(w.x)>=17.9||Math.abs(w.z+15)<.01||Math.abs(w.z-13)<.01||Math.abs(w.x)>10.1&&Math.abs(w.z+4)<.01)
        return fence||f===-1||!s.layout||!(dx*sx+dz*sz>-.08&&dx*sx+dz*sz<14&&Math.abs(dx*sz-dz*sx)<Math.abs(w.w*sz)/2+Math.abs(w.d*sx)/2+1.4)
      }).map(w=>({...w,base:f*rise,height:3}))
      if(insideHouse(s,p)&&!p.stair)for(const area of floorAreas(s,f))boxes.push({...area,base:(f+1)*rise-.12,height:.24})
      for(const i of s.items)if(i.f===f&&i.on&&i.gone<0&&!carriedByAnyone(s,i.id)&&dist(i,p)<40){
        if(i.hp>0&&(i.kind==='window'||i.kind==='door'&&dist(i,p)>=1.97||/^(bars|steel_bars|iron_grille|shutter|armored_shutter|steel_gate|iron_door)$/.test(i.kind))){boxes.push({...defenseBox(i),base:f*rise,height:2.8});continue}
        if(i.kind==='tree'){boxes.push({x:i.x,z:i.z,w:.8,d:.8,base:0,height:5});continue}
        if(i.w>0&&i.d>0&&!outsideKinds.has(i.kind)&&!['stairs','rug','door','window'].includes(i.kind))boxes.push({...bounds(i),base:f*rise,height:i.kind==='locked'?8:/wardrobe|bookcase|cabinet|shelf/.test(i.kind)?2:1})
      }
      const clear=(angle:number)=>cameraCollision(this.at,target,sx*Math.cos(angle),Math.sin(angle),sz*Math.cos(angle),profile.distance,boxes)
      desired=clear(pitch)
      // Pull in first. If a tall furnishing would fill the screen, look down
      // from a slightly higher unobstructed position instead.
      if(desired<3.5){for(const angle of [.24,.38,.52,.7])if(angle>pitch){const open=clear(angle);if(open>desired){cameraPitch=angle;desired=open}if(desired>=3.5)break}}
    }
    const usePerspective=profile.blend>0&&desired>.4
    if(!usePerspective){desired=263;cameraPitch=Math.max(overheadPitch,pitch)}
    this.cameraDistance=desired<this.cameraDistance||!usePerspective?desired:Math.min(desired,this.cameraDistance+dt*70)
    if(usePerspective){
      this.camera=this.perspective
      this.perspective.aspect=asp
      this.perspective.fov=Math.min(90,THREE.MathUtils.radToDeg(2*Math.atan(v/this.cameraDistance)))
      this.perspective.far=Math.min(620,this.cameraDistance+this.viewRange+20)
    }else{
      this.camera=this.overhead
      Object.assign(this.overhead,{left:-v*asp,right:v*asp,top:v,bottom:-v})
    }
    const cp=Math.cos(cameraPitch),sp=Math.sin(cameraPitch)
    lighting.sight.value.set(sx / Math.tan(Math.max(.16,cameraPitch)), sz / Math.tan(Math.max(.16,cameraPitch)))
    this.camera.position.set(this.at.x+this.cameraDistance*cp*sx,target+this.cameraDistance*sp,this.at.z+this.cameraDistance*cp*sz)
    lighting.cameraEye.value.copy(this.camera.position)
    this.camera.lookAt(this.at.x,target,this.at.z)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    const story = this.style === "Storybook"
    const warm = this.daylight ? 0 : Math.min(1, Math.max(0, (s.time - day + 2400) / 2400))
    this.sun.intensity = (story ? 1.41 : 1.68) - warm * 1.23
    this.ambient.intensity = (this.daylight ? 1.63 : story ? 1.13 : 1.39) - warm * 0.47
    this.ambient.color
      .set(story ? "#d4deff" : "#fff1dc")
      .lerp(new THREE.Color(story ? "#8ca4dd" : "#a6b4fc"), warm)
    this.sun.color.set(story ? "#ffeae0" : "#ffe0bb").lerp(new THREE.Color("#ffbf91"), warm)
    const lamp = s.items.filter(i=>i.on&&i.f===f&&s.carry!==i.id&&["lamp","reading_lamp","light_beacon","candle"].includes(i.kind)).sort((a,b)=>dist(a,p)-dist(b,p))[0]||get(s,"lamp")
    const brightness=lamp.kind==="reading_lamp"?[1.3,1.8,.65][lamp.charges%3]:lamp.kind==="candle"?.55:lamp.kind==="light_beacon"?2:1
    lighting.lampStrength.value=brightness
    this.light.intensity=8*brightness
    this.light.distance=5*Math.sqrt(brightness)
    this.light.position.set(lamp.x, lamp.f * rise + 1.43, lamp.z)
    this.light.visible = lamp.on && lamp.f === f && s.carry !== lamp.id
    this.rim.position.set(p.x + 1.12, this.height + 1.76, p.z + 1.05)
    this.rim.intensity = 1.48 + warm * 3.45+((s.work?.buffs.night_tonic||0)>s.tick?3:0)
    const desk = get(s, "desk"),
      angle = (desk.rot * Math.PI) / 2
    this.deskLamp.position.set(
      desk.x - 0.613 * Math.cos(angle),
      desk.f * rise + 1.68,
      desk.z + 0.613 * Math.sin(angle),
    )
    this.deskLamp.visible = s.carry !== "desk" && desk.on && desk.f === f
    lighting.evening.value = warm
    lighting.fog.value.set(this.viewRange===Infinity?1000:this.viewRange*.65,this.viewRange===Infinity?1001:this.viewRange,profile.blend)
    ;(this.scene.background as THREE.Color).set('#8fab74').lerp(new THREE.Color(f===-1?'#302923':'#89979a').multiplyScalar(1-warm*.81),profile.blend)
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
      this.span > 50 || (!f && !insideHouse(s,p) && dist(p, pos(0, 0)) > 17 && !s.wave && !this.focus)
    if(s.layout){
      const a=p.stair?findFlight(s,p.stair.flight):undefined
      const lower=altitude<-.4
      this.floors.forEach((o,j)=>{const level=floorAt(j);o.visible=!this.house.visible&&(level===-1?lower&&hasModule(s,"basement"):!lower&&(level===0||level===f||(f===2&&level===1)||(!!a&&(level===a.low||level===a.high)))) ;o.castShadow=o.visible;updateMoonWalls(o,p,yaw)})
    }else{
      this.floors.forEach((o,j)=>(o.visible=(!j||climb>0)&&!this.house.visible));this.floors[1].castShadow=climb===1
    }
    this.sun.castShadow =
      !this.house.visible && !this.software && (this.mode === 3 || (this.mode === 0 && !this.economical))
    const shadowX=profile.blend>.5?p.x:0,shadowZ=profile.blend>.5?p.z:0
    this.sun.position.set(shadowX+5,14+profile.blend*this.height,shadowZ+3)
    this.sun.target.position.set(shadowX,profile.blend*this.height,shadowZ)
    const look = this.preview || p.look,
      key = JSON.stringify(look) + !!seat+(this.preview?"":JSON.stringify([s.work?.wear,s.work?.pack]))
    if (key !== this.key) {
      this.key = key
      dispose(this.hero)
      this.actionTool = null
      this.hero = avatar(this.style, look, !!seat,false,this.preview?{}:{...s.work?.wear,pack:s.work?.pack||""})
      this.hero.userData.id = "hero"
      this.scene.add(this.hero)
    }
    this.hero.visible=!houseInspection
    const q = seat || p,air=jumpHeight(p)
    const walking = !!p.path.length || dist(q, this.lastHero) > 0.012 || dist(q, this.hero.position) > 0.075
    this.lastHero = pos(q.x, q.z)
    if (walking) this.step = t
    this.hero.position.lerp(
      new THREE.Vector3(
        q.x,
        this.height + air +
          0.003 +
          (seat ? 0.36 : walking && !this.reduced && !p.jump ? 0.04 * Math.abs(Math.sin(t * 0.012)) : 0),
        q.z,
      ),
      this.init || seat || dist(q, this.hero.position) > 2 ? 1 : Math.min(1, dt * 20),
    )
    this.hero.rotation.y = this.preview ? 0.8 + this.turn : seat ? (seat.rot * Math.PI) / 2 : p.angle
    const swing = this.reduced ? 0 : p.cool ? Math.sin(Math.PI * (1 - p.cool / 14)) : 0
    this.hero.rotation.z = p.dead ? 1.4 : -0.155 * swing
    if (!seat && !wide && !p.stair&&!houseInspection) this.shadows.add(q.x, this.height + 0.088, q.z, 1.43-air*.28, 1.25-air*.24)
    gait(this.hero, this.step, walking && !this.reduced, swing, !!seat)
    if (p.stair) {
      const phase = p.stair.progress*treads
      this.hero.position.y = .003+altitude
      climbPose(this.hero, phase, p.angle === 0 ? -1 : 1, !!s.carry)
    } else if(p.jump){
      jumpPose(this.hero,air,swing)
    } else if (s.carry && !s.paused) {
      for (const i of [1, 3]) this.hero.userData.joints[i].rotation.x = -1.25
    }
    const held = s.work?.weapon||p.held||"bat",
      display = !seat && !this.preview && !p.dead && !s.carry && !!p.bag[held]
    if (this.actionTool && (!display || this.actionTool.name !== held)) {
      dispose(this.actionTool)
      this.actionTool = null
    }
    if (display && !this.actionTool) {
      this.actionTool = tool(this.style, held)
      this.actionTool.name = held
      this.actionTool.rotation.y = 0.72
      this.actionTool.rotation.x = -0.42
      this.actionTool.position.z = -0.14
      this.hero.userData.joints[3].add(this.actionTool)
    }
    this.hero.userData.joints[3].rotation.y = -swing * 1.68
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
    this.marker.visible = false // The overhead username identifies the player.
    this.ring.visible = !!p.path.length && !p.stair
    const goal = p.path.at(-1)
    if (goal) this.ring.position.set(goal.x, this.height + 0.088, goal.z)
    const retireDistance2 = Math.max(48, (Number.isFinite(this.viewRange)?this.viewRange+10:0),this.span * (asp + 2)) ** 2
    this.present.clear()
    for (const i of s.items) {
      // Keep harvested state in the save, release distant grove meshes.
      if (
        streaming &&
        i.id.startsWith("grove_") &&
        (i.x - this.at.x) ** 2 + (i.z - this.at.z) ** 2 > retireDistance2
      )
        continue
      this.present.add(i.id)
      const outside = outsideKinds.has(i.kind)||i.kind.startsWith("supply_")
      if (i.kind === "locked") continue
      let m = this.items.get(i.id)
      const dx = i.x - this.at.x,
        dz = i.z - this.at.z
      const visible =
        ((outside&&altitude>=-.4) || ((i.f === f || (p.stair && i.kind !== "stairs"&&(!s.layout||i.f===findFlight(s,p.stair.flight)?.low||i.f===findFlight(s,p.stair.flight)?.high))) && !this.house.visible)) &&
        (i.on || ((heavyKinds.has(i.kind)||ordinaryFurniture(i.kind))&&!i.hp)) &&
        (i.gone < 0 || i.kind === "tree") &&
        !carriedByAnyone(s,i.id) &&
        (profile.blend>0?Math.hypot(dx,dz)<this.viewRange+5:Math.abs(dx * sz - dz * sx) < v * asp + 3 &&
        Math.abs(dx * sx + dz * sz) * Math.sin(pitch) < v + (i.kind === "tree" ? 10 : 5))
      if (!visible) {
        if (m) m.visible = false
        continue
      }
      const structure = maximum(i.kind)>0
      let impact = this.impacts.get(i.id)
      if (structure && impact?.hp !== i.hp) {
        impact = { hp: i.hp, at: impact && impact.hp > i.hp ? t : -9999 }
        this.impacts.set(i.id, impact)
      }
      const damage =
        i.kind === "door"
          ? Math.ceil(i.hp / 50)
          : i.kind === "window"
            ? i.hp === 60
              ? 6
              : Math.ceil(i.hp / 12)
            : (heavyKinds.has(i.kind)||ordinaryFurniture(i.kind))
              ? Number(i.hp > 0)
              : exteriorKinds.has(i.kind)?Math.ceil(i.hp/maximum(i.kind)*2):i.hp
      const distant=i.kind==='tree'&&profile.blend>.5&&Math.hypot(dx,dz)>(m?.userData.distant?26:30)
      const key = i.kind + ":" + damage + ":" + i.charges + ":" + (i.gone < 0 ? 0 : s.day - i.gone + 1)+":"+Number(distant)
      if (!m || m.userData.key !== key) {
        if (m) this.scenery.remove(m)
        m = this.scenery.create(i, s.day,distant)
        m.userData = { id: i.id, key, kind: i.kind, distant, fallback: !label[i.kind] }
        this.items.set(i.id, m)
        this.scene.add(m)
      }
      m.visible = true
      if(s.layout&&i.w&&i.d&&i.kind!=="stairs"&&i.kind!=="tree"&&!m.userData.houseScale){const size=new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());if(size.x>.05&&size.z>.05){m.scale.x=i.w/size.x;m.scale.z=i.d/size.z}m.userData.houseScale=true}
      if (!s.layout && p.stair && i.f && i.kind !== "stairs") {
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
        m.castShadow = !distant && (profile.blend<.5||Math.hypot(dx,dz)<18)
        for (const o of m.children) o.visible = i.kind !== "window" || lighting.siege.value < 0.18
      }
      const a=i.kind==="stairs"?findFlight(s,i.id):undefined
      const y = a?a.low*rise:i.f*rise
      const occludes=profile.blend>.25&&this.camera===this.perspective&&Math.hypot(i.x-p.x,i.z-p.z)<this.cameraDistance+4&&Math.abs((i.x-p.x)*sz-(i.z-p.z)*sx)<Math.max(i.w,i.d)/2+3&&(i.x-p.x)*sx+(i.z-p.z)*sz>-.5
      if(occludes||m.userData.occludes){fadeScenery(m,occludes);m.userData.occludes=occludes}
      if(a&&s.layout){m.scale.x=1.7/1.58;m.scale.z=dist(a.from,a.to)/4}
      m.position.set(i.x, y+(i.charges&&["pennant","bouquet"].includes(i.kind)?1.6:0), i.z)
      if (impact) {
        const age = t - impact.at
        if (age < 300 && !this.reduced) m.position.x += 0.095 * Math.sin(age * 0.066) * (1 - age / 300)
        const chips = m.children.find((c) => c.name === "chips")
        if (chips) {
          chips.visible = age < 490 && !this.reduced
          chips.scale.setScalar(0.25 + Math.min(1, age / 490))
          chips.position.y = 1.26 - 1.2 * (age / 490) ** 2
          chips.rotation.y = age * 0.007
        }
      }
      if (i.kind === "door") {
        const leaf = m.children.find((c) => c.name === "leaf")
        if (leaf) {
          const d = dist(p, i),
            open = i.f===f && d < 1.97
          const goal = open ? 1.53 * Math.sign(i.z) : 0
          leaf.rotation.y +=
            (goal - leaf.rotation.y) * (this.reduced || d < 0.76 || this.init ? 1 : 1 - Math.exp(-12 * dt))
        }
      }
      if (i.kind === "door") {
        const leaf = m.children.find((c) => c.name === "leaf")
        if (leaf) leaf.userData = { id: i.id, kind: i.kind }
      }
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
      m.rotation.y = (a&&s.layout?Math.atan2(a.from.x-a.to.x,a.from.z-a.to.z):(i.rot*Math.PI)/2) + (exteriorKinds.has(i.kind)&&s.work?.depleted[i.id]?Math.PI/2:0)
      if (i.kind === "tree") {
        m.castShadow = false
        if (i.gone < 0) this.shadows.add(i.x - 0.38, 0.017, i.z - 0.26, 4.3, 3.8)
      }
    }
    for (const [id, m] of this.items)
      if (!this.present.has(id)) {
        this.scenery.remove(m)
        this.items.delete(id)
      }
    const residents=f===1?upstairsResidents(s):[]
    for (const [id, m] of this.actors)
      if (!s.units.some((u) => u.id === id)&&!residents.some(u=>u.id===id)) {
        const elapsed=t-m.userData.fallAt
        if(!this.reduced&&elapsed<480&&m.visible){
          const progress=Math.max(0,elapsed/480)
          m.rotation.z=progress*1.48
          m.position.y-=dt*progress*.6
          continue
        }
        m.removeFromParent()
        this.actors.delete(id)
      }
    const compactWalkers=this.mode===1||(this.mode===0&&this.quality.scale<.8)
    if(this.walkers&&this.walkers.compact!==compactWalkers){for(const actor of this.actors.values())actor.removeFromParent();this.actors.clear();this.releaseWalkers()}
    if (!this.actors.size && !s.units.length && !residents.length && this.walkers) this.releaseWalkers()
    for(const resident of residents){
      let m=this.actors.get(resident.id)
      if(!m){
        this.walkers??=new WalkerModels(this.style,compactWalkers)
        m=this.walkers.create(resident.id)
        this.actors.set(resident.id,m)
        this.scene.add(m)
      }
      m.position.set(resident.x,rise,resident.z)
      m.rotation.y=resident.angle
      m.rotation.z=!this.reduced&&t<m.userData.recoilUntil?.31:0
      m.visible=dist(resident,this.at)<(profile.blend>0?this.viewRange:this.span*(asp+.7))
      if(!m.visible)continue
      gait(m,t,false,0,false,true)
      if(m.userData.low!==this.economical){
        m.userData.low=this.economical
        m.traverse(o=>{if(o instanceof THREE.LineSegments)o.visible=!this.economical})
      }
      this.shadows.add(resident.x,rise+.074,resident.z,1.17,1.22)
    }
    for (const u of s.units) {
      let m = this.actors.get(u.id)
      if (!m) {
        this.walkers ??= new WalkerModels(this.style,compactWalkers)
        m = this.walkers.create(u.id)
        this.actors.set(u.id, m)
        this.scene.add(m)
      }
      const enemyFloor=u.f??0,enemyY=u.stair?(-1+u.stair.progress)*rise:enemyFloor*rise
      if(enemyFloor===f||u.stair)this.shadows.add(u.x,enemyY+.074,u.z,1.17,1.22)
      m.visible =
        (enemyFloor===f||!!u.stair||enemyFloor===0&&f>0&&(Math.abs(u.x)>10||Math.abs(u.z)>7)) && dist(u, this.at) < (profile.blend>0?this.viewRange:this.span * (asp + 0.7))
      if (!m.visible) continue
      if (m.userData.low !== this.economical) {
        m.userData.low = this.economical
        m.traverse((o) => {
          if (o instanceof THREE.LineSegments) o.visible = !this.economical
        })
      }
      gait(m, t, !!u.path.length && !this.reduced, 0, false, true)
      const y=enemyY+(!this.reduced&&u.path.length?.045*Math.abs(Math.sin(.008*t)):0)
      if(this.remotePlayers.length&&dist(u,m.position)<2)m.position.lerp(new THREE.Vector3(u.x,y,u.z),Math.min(1,dt*15))
      else m.position.set(u.x,y,u.z)
      const aim = (u.hitAt && (get(s, u.focus)||this.remotePlayers.find(other=>"player:"+other.id===u.focus))) || u.path[0] || p
      m.rotation.y = Math.atan2(aim.x-u.x,aim.z-u.z)
      if(u.stair)climbPose(m,u.stair.progress*treads,u.stair.direction,false)
      if (u.hitAt && !this.reduced) {
        const remaining = u.hitAt - s.tick
        const wind = Math.max(0, 1 - Math.abs(remaining - 5) / 6)
        const strike = remaining > 33 ? (remaining - 33) / 7 : 0
        for (const j of [1, 3]) m.userData.joints[j].rotation.x = -0.22 - wind * 1.38 + strike * 0.35
        m.rotation.x = strike * 0.45 - wind * 0.19
      } else m.rotation.x = 0
      m.rotation.z = u.hurt
        ? 0.31
        : u.hitAt && u.hitAt - s.tick < 10
          ? -0.24
          : this.reduced
            ? 0
            : 0.08 * Math.sin(t * 0.007)
    }
    this.flies.visible = night && !this.daylight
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
    if (this.streets) {
      this.border.visible = false
      // The town's continuous ground plane would otherwise cover the walkout cellar.
      this.streets.root.visible = !s.layout || altitude>=-.4
      if(this.streets.root.visible)this.streets.update(this.at.x, this.at.z, Math.min(this.viewRange+22,Math.hypot(asp, 1 / Math.max(0.22, Math.sin(pitch))) * v + 22))
    }
    this.drawRemotes(s,dt,t)
    this.renderer.render(this.scene, this.camera)
    this.init = false
  }
}
