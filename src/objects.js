import * as T from "three"
export const { sin, cos, PI, max, min } = Math
export const clamp = (n, lo = 0, hi = 1) => max(lo, min(hi, n)),
  mix = (a, b, x) => a + (b - a) * x
export const smooth = (a, b, t) => {
  const u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export function group(par, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  par?.add(g)
  return g
}
export function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
const boxGeo = new T.BoxGeometry()
export function block(p, c, x, y, z, w, h, d) {
  const m = new T.Mesh(boxGeo, c)
  p.add(m)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  return m
}
let glowMap
export function glow(par, hex, x, y, z, size, alpha) {
  if (!glowMap) {
    const res = 96,
      data = new Uint8Array(res * res)
    for (let i = 0; i < data.length; i++) {
      let d = Math.hypot(((i % res) + 0.5) / res - 0.5, (Math.floor(i / res) + 0.5) / res - 0.5) * 2
      data[i] = 255 * max(0, (1 - d) ** 2.8)
    }
    const pixels = new Uint8Array(data.length * 4)
    pixels.fill(255)
    data.forEach((v, i) => (pixels[4 * i + 3] = v))
    glowMap = new T.DataTexture(pixels, res, res)
    glowMap.magFilter = T.LinearFilter
    glowMap.needsUpdate = true
  }
  const m = new T.SpriteMaterial({
    map: glowMap,
    color: hex,
    opacity: alpha,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const s = new T.Sprite(m)
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  par.add(s)
  return s
}
