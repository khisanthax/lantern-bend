import { Art, dark, oak, maple, cream, gold, type Style } from "./art"
import { walls } from "./content"
import type { State } from "./sim"
function house(a: Art, x: number, z: number, k: number, s: number) {
  const b = a.box,
    c = ["#516baf", "#924942", "#5a907e", "#ca7532", "#756395"][k % 5]
  b(a.soft ? "#e8bd9e" : "#dea268", x, 2.76, z, 19.96, 5.6, 13.97)
  b(cream, x, 2.81, z, 20.23, 0.183, 14.1)
  b(dark, x, 0.26, z, 20.15, 0.54, 14.09)
  for (const side of [-1, 1]) {
    b(cream, x + side * 9.85, 2.8, z, 0.29, 5.55, 14.23)
    for (const xx of [-6.4, 5.1]) {
      b("#af6d44", x + xx, 6.56, z + side * 4.7, 3.64, 2.31, 2.21)
      b(c, x + xx, 7.755, z + side * 4.7, 4.22, 0.24, 2.94, 0.15 * side)
      b(cream, x + xx, 6.648, z + side * 5.83, 1.98, 1.69, 0.172)
      for (const k of [-1, 1]) b("#fbc662", x + xx + k * 0.422, 6.647, z + side * 5.93, 0.726, 1.39, 0.092)
    }
  }
  for (const t of [-1, 1]) {
    b(c, x, 6.83, z + t * 3.69, 21.67, 0.51, 8.75, 0.389 * t)
    b(cream, x, 5.36, z + t * 7, 20, 0.264, 0.47)
    for (const j of [-7, -4, 4, 7])
      for (const y of [1.5, 4.15]) {
        b("#fff1a4", x + j, y, z + t * 7.06, 1.66, 1.66, 0.17)
        b(dark, x + j, y, z + t * 7.19, 0.1, 1.66, 0.15)
        b(dark, x + j, y, z + t * 7.19, 1.66, 0.11, 0.15)
        b("#ffe7a4", x + t * 10.02, y, z + j * 0.71, 0.15, 1.61, 1.5)
      }
  }
  b(oak, x, 1.34, z + s * 7.04, 2.045, 2.67, 0.287)
  b(c, x, 3.14, z + s * 8, 5.32, 0.28, 2.81, 0.164 * s)
  b("#934d39", x - 5, 7.54, z + 1, 1.27, 2.56, 1.41)
  for (const j of [-1, 1]) b(cream, x + j * 2.33, 1.5, z + s * 9, 0.21, 3, 0.2)
}
export function exterior(style: Style) {
  const a = new Art(style)
  house(a, 0, 0, 0, -1)
  return a.mesh()
}
export function landscape(style: Style, s: State, local = false) {
  const a = new Art(style),
    b = a.box
  b(a.soft ? "#90b97f" : "#769456", 9, -0.26, 0, 370, 0.33, 320)
  b("#736f76", 18, -0.079, -21, 370, 0.08, 12)
  for (let j = -142; j < 175; j += 6) b("#f1ce87", j, -0.028, -21, 2.77, 0.03, 0.18)
  for (const t of [-1, 1]) b("#d3b69b", 18, -0.057, -21 + t * 7, 370, 0.082, 2.1)
  let k = 0
  for (const i of [...s.items.filter((x) => x.kind === "locked"), { x: 0, z: 0, rot: 2 }]) {
    const { x, z } = i,
      t = i.rot ? -1 : 1
    if (local && (x || z)) continue
    b(a.soft ? "#93be7a" : k % 2 ? "#97ac57" : "#90ac62", x, -0.133, z, 35.62, 0.121, 28)
    b("#e3bb87", x, -0.05, z + t * 11, 2.64, 0.058, 8)
    for (const n of [-1, 1]) {
      b("#cb954e", x + n * 9, -0.004, z - 13 * t, 14.9, 0.64, 0.16)
      for (let j = 2; j < 17; j += 1.2) b("#f2c17a", x + n * j, 0.324, z - 13 * t, 0.151, 0.932, 0.19)
      for (let j = -2; j < 3; j++)
        a.leaf(j % 2 ? "#62964f" : "#539061", x + n * (6 + j * 1.42), 0.36, z + t * 8, 1.87, 1.314, 1.29)
      b(dark, x + n * 3, 1.42, z + t * 12, 0.126, 2.84, 0.126)
      b(gold, x + n * 3, 2.935, z + t * 12, 0.453, 0.651, 0.46)
    }
    if (x || z) house(a, x, z, (k++ % 4) + 1, t)
    for (const n of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const xx = x + n * (1.9 + j * 0.77),
          zz = z + 9.33 * t
        a.leaf(j % 2 ? "#557338" : "#658643", xx, 0.17, zz, 0.8, 0.54, 0.65)
        a.disc(j % 3 ? "#ffdb75" : "#f58271", xx, 0.47, zz, 0.29, 0.155)
      }
      for (let j = 0; j < 5; j++)
        b(j % 2 ? "#dabe95" : "#f1d29c", x + n * 1.1, -0.009, z + t * (8 + j * 1.26), 0.5, 0.074, 0.98)
    }
  }
  // Low garden beds, cobbles, pumpkins and lantern posts along the back path.
  for (let j = 0; j < 11; j++)
    b(
      j % 2 ? "#d7b37b" : "#cda079",
      Math.sin(j) * 0.14,
      -0.017,
      7.57 + j * 0.975,
      1.72,
      0.08,
      0.88,
      0,
      0.04 * Math.sin(j),
    )
  for (const side of [-1, 1]) {
    const x = 9 * side
    for (const dx of [-1, 1]) b(maple, x + dx * 1.54, 0.129, 10, 0.119, 0.301, 3)
    for (const dz of [-1, 1]) b(maple, x, 0.129, 10 + dz * 1.46, 3.11, 0.31, 0.119)
    b("#764734", x, 0.055, 10, 3, 0.17, 2.93)
    for (let j = 0; j < 12; j++) {
      const u = x + (j % 4) * 0.695 - 1.05,
        v = 9 + Math.floor(j / 4) * 0.9
      a.leaf("#416f51", u, 0.264, v, 0.72, 0.35, 0.71)
      a.leaf(j % 3 ? "#e98b37" : "#fab646", u, 0.436, v, 0.48, 0.469, 0.47)
      b("#688843", u, 0.716, v, 0.079, 0.159, 0.081)
    }
  }
  // Wildflowers and fallen leaves around the kitchen, quiet paths and a soft forest floor.
  for (let j = 0; j < 380; j++) {
    const x = -18 + ((j * 67) % 353) * 0.102,
      z = -14 + ((j * 31) % 271) * 0.105
    if (
      (Math.abs(x) < 10.6 && Math.abs(z) < 7.4) ||
      Math.abs(x) < 1.48 ||
      (Math.abs(z - 10) < 2 && Math.abs(Math.abs(x) - 9) < 2)
    )
      continue
    b(j % 3 ? "#b88b43" : "#d8a52b", x, 0.016, z, 0.224, 0.033, 0.115, 0, j)
    for (let n = 0; n < 3; n++)
      b(n % 2 ? "#789144" : "#acb552", x + n * 0.094, 0.107, z + 0.155, 0.086, 0.252, 0.064, j, 0.3, n * 0.56)
    if (j % 5 === 0) {
      b("#637d40", x, 0.201, z, 0.064, 0.41, 0.061)
      a.leaf(j % 3 ? "#f8c54f" : "#e97262", x, 0.437, z, 0.264, 0.203, 0.252)
    }
  }
  for (let j = 0; j < 1500; j++) {
    const x = Math.sin(j * 565) * 79 + 16,
      z = Math.cos(j * 491) * 49
    if (local && (Math.abs(x) > 19 || Math.abs(z) > 20)) continue
    if (
      ((Math.abs(z) < 7 || Math.abs(z + 42) < 7) && Math.abs(x - Math.round(x / 36) * 36) < 10) ||
      Math.abs(z + 21) < 8
    )
      continue
    for (let d = 0; d < 3; d++)
      b(
        ["#8ca34b", "#d0bd63", "#718e4c"][d],
        x + d * 0.095,
        0.006,
        z,
        0.093,
        0.218,
        0.066,
        0,
        j,
        d * 0.4 - 0.4,
      )
  }
  if (!local)
    for (const side of [-1, 1])
      for (let j = 0; j < 7; j++) {
        b("#eee2be", 18 + side * 63, -0.022, -26 + j * 1.67, 2.95, 0.034, 0.694)
      }
  for (let j = 0; j < 510; j++) {
    const x = Math.sin(j * 778) * 63,
      z = Math.cos(j * 91) * 38
    if (local && (Math.abs(x) > 19 || Math.abs(z) > 20)) continue
    if ((z < -14 && z > -28) || (Math.abs(z) < 7 && Math.abs(x) < 10)) continue
    b(j % 3 ? "#ddae4b" : "#e88c3a", x, -0.011, z, 0.174, 0.031, 0.11, 0, j)
  }
  return a.mesh()
}
export function interior(style: Style, f: number) {
  const a = new Art(style),
    b = a.box
  const plank = a.soft
    ? ["#cf9a7a", "#d9a985", "#d59a6b", "#e9b68c", "#e3a686", "#daa37b"]
    : ["#c88454", "#d28e59", "#bc744b", "#d68e55", "#cd8352", "#c67d50"]
  b("#785040", 0, -0.16, 0, 20.34, 0.29, 14.34)
  for (let j = 0; j < 40; j++)
    for (let k = 0; k < 6; k++) {
      const left = -12 + k * 4 + (j % 3) * 0.84,
        x = Math.max(-10, left),
        right = Math.min(10, left + 4)
      if (right > x)
        b(
          plank[(j * 7 + k * 13 + j * k) % 6],
          (x + right) / 2,
          -0.035,
          -6.825 + j * 0.35,
          right - x - 0.014,
          0.069,
          0.338,
        )
    }
  for (const t of walls[f]) {
    const along = t.w > t.d,
      high = along ? t.z <= -2 : t.x < -8 && f === 1
    const wall = (c: string, y: number, h: number, pad = 0) => b(c, t.x, y, t.z, t.w + pad, h, t.d + pad)
    const h = high ? 2.87 : 0.31
    wall(high ? (a.soft ? "#6376a1" : "#426f70") : "#c38863", h / 2, h)
    wall("#f7d49e", h, 0.118, 0.123)
    wall(oak, 0.119, 0.24, 0.085)
    if (high) {
      wall("#9a6043", 0.364, 0.37, 0.049)
      wall("#e6ac77", 0.596, 0.122, 0.095)
    }
  }
  const framed = (x: number, z: number, c: string) => {
    b(dark, x, 1.73, z, 1.45, 1.145, 0.092)
    b(cream, x, 1.733, z + 0.061, 1.35, 1.058, 0.04)
    b(c, x, 1.74, z + 0.099, 1.2, 0.92, 0.04)
    a.orb("#ffe1a3", x + 0.226, 1.939, z + 0.13, 0.27, 0.27, 0.05)
    for (let j = -1; j <= 1; j++)
      b(
        j === 0 ? "#3f7f78" : "#92b89a",
        x + j * 0.294,
        1.494,
        z + 0.14 + j * 0.01,
        0.455,
        0.417,
        0.03,
        0,
        0,
        0.785,
      )
    b(maple, x, 1.223, z + 0.166, 1.454, 0.094, 0.079)
  }
  if (f) {
    framed(-4.056, -6.857, "#cd8474")
    framed(8, -6.84, "#527186")
    framed(3.44, -6.84, "#a77e89")
    for (let j = 0; j < 13; j++) b("#734a33", -9.759, 0.374, -6.65 + j * 0.495, 0.09, 0.38, 0.041)
    for (const [x, z, col] of [
      [5.7, -4.7, "#6387a8"],
      [-7, 5, "#906b92"],
      [5.5, 4.6, "#4a9689"],
      [0.4, 3.8, "#cb664b"],
    ] as const) {
      b("#f8ce85", x, 0.013, z, 4, 0.03, 1.64)
      b(col, x, 0.035, z, 3.86, 0.025, 1.5)
      for (const k of [-1, 1])
        for (let n = -1; n <= 1; n++)
          b(cream, x + 1.65 * k, 0.051, z + n * 0.37, 0.186, 0.02, 0.186, 0, 0.785)
    }
    for (let j = 0; j < 9; j++) {
      b("#a2583d", 2.65 + j * 0.38, 0.453, 2.72, 0.083, 0.93, 0.094)
    }
    b(maple, 4.15, 0.956, 2.72, 3.28, 0.105, 0.15)
    a.window(-6, -6.92)
    a.window(1.21, -6.92)
    a.window(6, -6.92)
    for (let i = 0; i < 26; i++) {
      const y = 2.626 + 0.132 * Math.cos(i * 0.52),
        x = -9.78 + i * 0.308
      b("#52382d", x, y, -6.73, 0.324, 0.027, 0.037, 0, 0, -0.21 * Math.sin(i * 0.52))
      if (i % 2 === 0) a.orb("#ffed83", x, y - 0.064, -6.717, 0.113)
    }
    for (let k = 0; k < 24; k++) {
      const z = -6.6 + k * 0.277,
        y = 2.638 + 0.127 * Math.sin(k * 0.55)
      b(dark, -9.792, y, z, 0.04, 0.028, 0.302)
      if (k % 2 === 0) a.orb("#fff2a3", -9.792, y - 0.077, z, 0.12)
    }
    a.plant(-3.12, 0, -0.67)
    a.plant(-9.34, 0, -5.29)
    a.plant(3, 0, 3)
  } else {
    a.window(4, -6.86)
    a.window(-5, -6.86)
    framed(-7.39, -6.83, "#d7885e")
    framed(-2.58, -6.83, "#467b9c")
    for (const p of [
      [-2, -5],
      [5, -5],
      [9, 5],
      [-8, 6],
      [-8, -6],
      [4, -2],
    ])
      a.plant(p[0], 0, p[1])
    for (const [j, c] of ["#38556c", "#f0c577", "#467584"].entries())
      b(c, -5.97, 0.033 + j * 0.007, -3, 4.7 - j * 0.25, 0.016, 2.69 - j * 0.25)
    a.lantern(-8.4, 0, -4.9)
    for (let j = 0; j < 10; j++)
      for (let k = 0; k < 12; k++)
        b((j + k) % 2 ? "#dfbc8d" : "#f7dcb0", -9.5 + j * 0.75, 0.009, -2.03 + k * 0.75, 0.74, 0.012, 0.74)
  }
  return a.mesh()
}
