import { pos, dist, type Point } from "./content"
import { canvasPoint } from "./gameplay-viewport"
export const initialYaw = Math.PI / 4
export const initialPitch = Math.atan(151.31 / Math.hypot(152, 152))
export function movement(x: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    d = Math.sin(yaw)
  const clean = (n: number) => (Math.abs(n) < 1e-9 ? 0 : n)
  return { x: clean(x * c + z * d), z: clean(z * c - x * d), pressure: Math.min(1, Math.hypot(x, z)) }
}
export function stickVector(x: number, z: number) {
  const n = Math.hypot(x, z)
  if (n <= 0.05) return pos(0, 0)
  const k = Math.min(1, (n - 0.05) / 0.95) / n
  return pos(x * k, z * k)
}
export function controls(
  canvas: HTMLCanvasElement,
  stick: HTMLElement,
  zoom: (n: number) => void,
  rotate: (x: number, y: number) => void,
  tap: (e: PointerEvent, start: number) => void,
) {
  let id: number | undefined,
    origin = pos(0, 0),
    start = 0,
    drag = false
  const vector = pos(0, 0),
    touches = new Map<number, Point>()
  let stickCenter = pos(0, 0), radius = 1, renderedRadius = pos(1, 1)
  function resetStick() {
    const captured = id
    id = undefined
    vector.x = vector.z = 0
    stick.firstElementChild!.removeAttribute("style")
    if(captured!==undefined&&stick.hasPointerCapture(captured))stick.releasePointerCapture(captured)
  }
  function steer(e: PointerEvent) {
    if (e.pointerId !== id) return
    e.preventDefault()
    Object.assign(
      vector,
      stickVector((e.clientX - stickCenter.x) / renderedRadius.x, (e.clientY - stickCenter.z) / renderedRadius.z),
    )
    ;(stick.firstElementChild as HTMLElement).style.transform =
      "translate(" + vector.x * radius + "px," + vector.z * radius + "px)"
  }
  stick.onpointerdown = (e) => {
    if (id !== undefined || e.button !== 0) return
    e.preventDefault()
    const r=stick.getBoundingClientRect()
    radius=Math.max(1,stick.offsetWidth*0.34)
    renderedRadius=pos(Math.max(1,r.width*0.34),Math.max(1,r.height*0.34))
    stickCenter=pos(r.left+r.width/2,r.top+r.height/2)
    id = e.pointerId
    stick.setPointerCapture(id)
    steer(e)
  }
  // A pointer remains owned by the joystick even while outside its rectangle
  // or crossing another control. Never transfer ownership to a second touch.
  window.addEventListener("pointermove",steer,{passive:false,capture:true})
  const endStick=(e:PointerEvent)=>{
    if(e.pointerId!==id)return
    e.preventDefault()
    resetStick()
  }
  window.addEventListener("pointerup",endStick,true)
  window.addEventListener("pointercancel",endStick,true)
  stick.onlostpointercapture=endStick
  stick.onclick=e=>{e.preventDefault();e.stopPropagation()}
  function cameraPoint(e: PointerEvent) {
    const point = canvasPoint(canvas, e.clientX, e.clientY)
    return pos(point.x, point.y)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    origin = cameraPoint(e)
    touches.set(e.pointerId, origin)
    start = performance.now()
    drag = touches.size > 1
  }
  canvas.onpointermove = (e) => {
    const old = touches.get(e.pointerId)
    if (!old) return
    const q = cameraPoint(e)
    if (touches.size === 2) {
      const other = [...touches.entries()].find(([id]) => id !== e.pointerId)![1]
      zoom(Math.max(8, dist(old, other)) / Math.max(8, dist(q, other)))
    } else if (touches.size === 1 && (drag || dist(q, origin) > 7)) {
      drag = true
      rotate((old.x - q.x) * 0.007, (q.z - old.z) * 0.004)
    }
    touches.set(e.pointerId, q)
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (touches.delete(e.pointerId)) drag = true
  }
  canvas.onpointerup = (e) => {
    if (touches.delete(e.pointerId) && !drag && dist(origin, cameraPoint(e)) <= 7) tap(e, start)
  }
  function reset() {
    resetStick()
    touches.clear()
    drag = false
  }
  window.addEventListener("blur", reset)
  document.addEventListener("visibilitychange",()=>{if(document.hidden)reset()})
  window.addEventListener("pagehide",reset)
  return { vector, reset }
}
