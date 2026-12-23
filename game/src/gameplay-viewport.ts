// Keep the browser's layout viewport and camera coordinates separate from
// the visual viewport. Safari may honor accessibility magnification even
// when the document requests scale 1.
export function canvasPoint(canvas: HTMLCanvasElement, x: number, y: number) {
  if (!document.body.classList.contains("gameplay-magnified")) return { x, y }
  const bounds = canvas.getBoundingClientRect()
  return {
    x: (x - bounds.left) * innerWidth / bounds.width,
    y: (y - bounds.top) * innerHeight / bounds.height,
  }
}

export function gameplayViewport(resetInput: () => void) {
  const root = document.documentElement
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')!
  const original = meta.content
  const touch = navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches
  const viewport = window.visualViewport
  let active = false
  let previous = ""
  function fit() {
    // Browsers which ignore the zoom lock still draw and hit-test the
    // gameplay surface within the visible region. Menus retain native zoom.
    const magnified = active && touch && viewport && viewport.scale > 1.02
    const geometry = magnified
      ? [viewport.offsetLeft, viewport.offsetTop, viewport.width / innerWidth, viewport.height / innerHeight]
      : []
    const signature = geometry.join(",")
    if (signature === previous) return
    previous = signature
    if (magnified) {
      const [left, top, scaleX, scaleY] = geometry
      document.body.style.setProperty("--gameplay-fit", `translate(${left}px,${top}px) scale(${scaleX},${scaleY})`)
      document.body.classList.add("gameplay-magnified")
    } else {
      document.body.classList.remove("gameplay-magnified")
      document.body.style.removeProperty("--gameplay-fit")
    }
    resetInput()
  }
  function prevent(event: Event) {
    if (active && event.cancelable) event.preventDefault()
  }
  function preventPinch(event: TouchEvent) {
    if (event.touches.length > 1) prevent(event)
  }
  // iOS exposes proprietary gesture events in addition to Pointer Events.
  for (const type of ["gesturestart", "gesturechange", "gestureend"])
    document.addEventListener(type, prevent, { passive: false, capture: true })
  document.addEventListener("touchmove", preventPinch, { passive: false, capture: true })
  document.addEventListener("wheel", event => { if (event.ctrlKey) prevent(event) }, { passive: false, capture: true })
  viewport?.addEventListener("resize", fit)
  viewport?.addEventListener("scroll", fit)
  window.addEventListener("resize", () => {
    resetInput()
    fit()
  })
  window.addEventListener("pagehide", () => setActive(false))
  function setActive(value: boolean) {
    if (active === value) return
    active = value
    resetInput()
    root.classList.toggle("gameplay-active", active)
    if (touch) meta.content = active ? original + ",maximum-scale=1,user-scalable=no" : original
    fit()
  }
  return { setActive }
}
