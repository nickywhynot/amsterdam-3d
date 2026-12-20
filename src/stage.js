import * as T from "three"
import { smooth, mix, cos, sin, PI } from "./objects.js"
import { architecture } from "./house.js"
import { weather } from "./weather.js"
export function bounds(w, h) {
  const phone = w < 760 && w / h < 1.08

  const base = phone ? Math.min(w / 955, h / 1160) : Math.min(h / 992, w / 1095)
  const s = phone ? Math.min(w / 1138, (h * 0.46) / 925) : Math.min((w * 0.624) / 1080, (h * 0.816) / 916)
  const cx = phone ? w * 0.5 : w * 0.322,
    cy = phone ? h * 0.337 : h * 0.499
  return { phone, base, s, cx, cy, dx: (cx - w * 0.5) / base, dy: (h * 0.5 - cy) / base }
}
export async function makeStage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  })
  renderer.autoClear = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera((2 * Math.atan(496 / 1550) * 180) / PI, 1586 / 992, 3, 4800)
  const rain = new T.Scene()
  const loader = new T.TextureLoader()
  const format = bounds(canvas.clientWidth, canvas.clientHeight).phone ? ".webp" : ".png"
  const [exterior, house] = await Promise.all(
    ["exterior", "house"].map((name) => loader.loadAsync("media/" + name + format)),
  )
  for (const m of [exterior, house]) {
    m.wrapS = m.wrapT = T.MirroredRepeatWrapping
    m.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    m.colorSpace = T.NoColorSpace
  }
  const build = architecture(scene, exterior, house)
  const sprinkle = weather(rain, matchMedia("(pointer:coarse)").matches)
  let w, h, layout
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    layout = bounds(w, h)
    renderer.setPixelRatio(
      Math.min(layout.phone ? 1.8 : 1.55, devicePixelRatio, Math.sqrt(2950000 / (w * h))),
    )
    renderer.setSize(w, h, false)
  }
  resize()
  function draw({ time: t, story = 0, p = 0, q = 0, room = 1, px = 0, py = 0, hover = 0, film = 0 }) {
    const { phone, base, s, dx, dy } = layout

    const f = smooth(0.03, 0.97, p),
      approach = sin(f * PI)
    const track = film * (1 - f)
    // A very slow, seamless push toward the entrance in cinema mode.
    const phase = (story * PI) / 7
    const lens = track * (phone ? 0.07 : 0.19) * (1 - cos(phase)) * 0.5
    const camScale = 1 + approach * 0.16 + q * q * 1.67 + lens
    const aimX = -lens * (phone ? 200 : 265)
    const aimY = lens * 213
    const ax = phone ? -46 : 0,
      ay = phone ? -22 : 0
    const moveX =
      (px * 14 + cos(t * 0.41) * 3) * (1 - f) +
      approach * 53 +
      track * 11 * sin(phase)
    const moveY = (py * 6 + sin(t * 0.4) * 1.5) * (1 - f) + approach * 17
    camera.position.set(moveX, 272 + moveY, 1550 - lens * 65)
    const destX = (([332, 678, 851][room] - 571) * s) / base + dx
    const destY = (([739, 431, 747][room] - 473) * s) / base - dy
    const u = base * camScale
    camera.setViewOffset(
      1586,
      992,
      793 - (w * 0.5) / u + mix(ax * (1 - f), destX, q) - moveX + aimX * (phone ? 0.65 : 1),
      496 - (h * 0.5) / u + mix(ay * (1 - f), destY, q) + moveY + aimY,
      w / u,
      h / u,
    )
    build(t, p, s / base, dx, dy, hover)
    sprinkle(t, p)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.render(rain, camera)
  }
  return { resize, draw }
}
