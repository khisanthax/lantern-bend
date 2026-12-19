import * as THREE from "three"

// An eight-metre repeat of tarmac, repaired patches, cracks and leaf litter.
// The lane paint, paving flags, gullies and sidewalks are separate geometry.
export function pavement() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 768
  const c = canvas.getContext("2d")!
  let seed = 731
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  c.fillStyle = "#565657"
  c.fillRect(0, 0, 768, 768)
  for (let j = 0; j < 140; j++) {
    c.fillStyle = j % 4 ? "#38363619" : "#a6a79719"
    const x = rand() * 768,
      y = rand() * 768
    c.beginPath()
    for (let k = 0; k < 36; k++) {
      const t = (Math.PI * k) / 18
      c.lineTo(x + Math.cos(t) * (56 + rand() * 21), y + Math.sin(t) * (26 + rand() * 16))
    }
    c.fill()
  }
  for (let i = 0; i < 38; i++) {
    let x = rand() * 768,
      y = rand() * 768,
      t = rand() * 6.28
    c.beginPath()
    c.moveTo(x, y)
    for (let j = 0; j < 25; j++) {
      const angle = t + rand() * 2.1 - 1.05
      x += Math.cos(angle) * 8
      y += Math.sin(angle) * 8
      if (j % 7 === 0) {
        c.lineTo(x + Math.sin(t) * 14, y - Math.cos(t) * 14)
        c.lineTo(x + Math.sin(t) * 18, y - Math.cos(t) * 9)
        c.moveTo(x, y)
      }
      c.lineTo(x, y)
      t += rand() - 0.5
    }
    c.strokeStyle = "#2f3133ab"
    c.lineWidth = 1 + rand() * 2
    c.stroke()
  }
  for (let j = 0; j < 7600; j++) {
    c.fillStyle = j % 3 ? "#28293656" : "#cdc5a349"
    c.fillRect(rand() * 768, rand() * 768, 1 + rand() * 3, rand() * 3)
  }
  for (let j = 0; j < 87; j++) {
    c.save()
    c.translate(rand() * 768, rand() * 768)
    c.rotate(rand() * 6.28)
    c.beginPath()
    c.moveTo(0, 8)
    for (const [x, y] of [
      [-9, 1],
      [-5, -1],
      [-7, -6],
      [-2, -4],
      [0, -10],
      [3, -4],
      [8, -6],
      [6, -1],
      [10, 1],
    ])
      c.lineTo(x, y)
    c.closePath()
    c.strokeStyle = "#362a29"
    c.lineWidth = 2
    c.stroke()
    c.fillStyle = ["#bb5832", "#c47c2d", "#8f3c25", "#6f4138"][j % 4]
    c.fill()
    c.restore()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
