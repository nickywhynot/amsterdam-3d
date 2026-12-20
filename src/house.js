import * as T from "three"
import { group, block, glow, PI, sin, cos, mix, smooth } from "./objects.js"
const D = 1550
export const screenToSpace = (x, y, z = 0) => [(x - 793) * (1 - z / D), 272 - (y - 496) * (1 - z / D), z]
function photograph(map, street = 0) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: false,
    uniforms: {
      atlas: { value: map },
      time: { value: 0 },
      gain: { value: 1 },
      opaque: { value: 1 },
      street: { value: street },
    },
    vertexShader: `
  attribute vec3 proj;varying vec3 uvw;
  void main(){uvw=proj;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 uniform sampler2D atlas; uniform float time,gain,opaque,street;
 varying vec3 uvw;
 float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.9898,78.233)))*43758.545);}
 void main(){
   vec2 px=uvw.xy/uvw.z;
   vec2 uv=px/vec2(1586.,992.);
   vec3 col=texture2D(atlas,vec2(uv.x,1.-uv.y)).rgb;
   float t=time;
   float flame=max(0.,col.r-col.b*.93);
   if(street>0.){
    float on=smoothstep(.04,1.25,t+.2*sin(px.x*.011));
    float glow=.035*sin(t*4.4+sin(px.x*.05)*2.)+.022*sin(t*9.41+px.x*.022);
    col*=1.+flame*(glow-.58*(1.-on));
    if(street==2.){
     float border=smoothstep(0.,290.,max(-px.x,px.x-1586.))+smoothstep(0.,160.,-px.y);
     col=mix(col,vec3(.014,.049,.097),clamp(border,0.,1.));
    }
    if(street==3.){
     float ripple=sin(px.y*1.32+sin(t*3.1+px.x*.13)+t*1.9);
     float n=hash(floor(px*vec2(.085,.62))+.12);
     col+=vec3(.13,.135,.18)*max(0.,n*ripple)*(.14+flame*1.9);
     col=mix(col,vec3(.017,.046,.09),smoothstep(915.,1180.,px.y));
     col*=1.-.82*smoothstep(0.,230.,max(-px.x,px.x-1586.));
    }
   }else{
    col*=1.+flame*.036*sin(px.x*.016+time*3.6);
   }
   gl_FragColor=vec4(col*gain,opaque);
 }
 `,
  })
}
// A projection atlas preserves fine masonry, fabric and glass at the rest
// camera. Vertices are in 3D and carry homogeneous texture coordinates.
function surface(parent, mat, points, indices) {
  const g = new T.BufferGeometry(),
    pts = [],
    tex = []
  for (const [x, y, z = 0] of points) {
    const q = 1 - z / D
    pts.push(...screenToSpace(x, y, z))
    tex.push(x * q, y * q, q)
  }
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3))
  g.setAttribute("proj", new T.Float32BufferAttribute(tex, 3))
  g.setIndex(
    indices ||
      T.ShapeUtils.triangulateShape(
        points.map(([x, y]) => new T.Vector2(x, y)),
        [],
      ).flat(),
  )
  const mesh = new T.Mesh(g, mat)
  parent.add(mesh)
  return mesh
}
function panel(p, m, x0, y0, x1, y1, z = 0) {
  return surface(
    p,
    m,
    [
      [x0, y0, z],
      [x0, y1, z],
      [x1, y1, z],
      [x1, y0, z],
    ],
    [0, 1, 2, 2, 3, 0],
  )
}
function facade(scene, m) {
  const root = group(scene),
    roof = group(scene),
    west = group(root, -444, 0, 0),
    east = group(root, 403, 0, 0),
    left = group(west, 444, 0, 0),
    right = group(east, -403, 0, 0)
  const oak = new T.MeshBasicMaterial({ color: 0x351b14 })
  for (const [p, a, b] of [
    [left, 344, 633],
    [right, 774, 1195],
  ]) {
    const mid = (a + b) * 0.5 - 793
    block(p, oak, mid, 138, -30, b - a - 3, 275, 54)
    panel(p, m, a, 478, b, 768)
  }
  // Divide the glazed entrance on its centre mullion with the two wings.
  panel(left, m, 633, 481, 704, 768)
  panel(right, m, 704, 481, 774, 768)
  block(left, oak, -124.5, 115, -4, 70, 229, 6)
  block(right, oak, -54, 115, -4, 69, 229, 6)
  const silhouette = [
    [307, 485, 28],
    [415, 375, -56],
    [489, 301, -73],
    [504, 293, -69],
    [528, 268, 28],
    [546, 292, 24],
    [671, 293, -125],
    [716, 240, 41],
    [761, 293, -126],
    [907, 294, -123],
    [925, 275, 17],
    [945, 294, -66],
    [976, 304, -76],
    [1027, 345, -56],
    [1094, 211, -55],
    [1117, 248, -50],
    [1207, 370, -30],
    [1189, 381, -31],
    [1189, 493, 0],
    [1149, 506, 17],
    [771, 493, 28],
    [635, 493, 28],
    [342, 501, 12],
  ]
  surface(roof, m, silhouette)
  // Pitched planes rise to the back ridge. Each dormer and the canopy
  // is brought forward as a separate architectural volume.
  const plane = (...points) => surface(roof, m, points)
  plane([319, 484, 34], [495, 301, -40], [663, 295, -70], [560, 482, 36])
  plane([775, 295, -72], [971, 305, -44], [1161, 488, 39], [881, 488, 38])
  for (const [x, y, half] of [
    [528, 268, 54],
    [924, 276, 51],
    [716, 240, 118],
  ]) {
    const top = y + (half > 90 ? 189 : 130)
    plane(
      [x - half, top, 36],
      [x - half + 9, y + half * 1.28, 37],
      [x, y, 42],
      [x + half - 5, y + half * 1.35, 35],
      [x + half, top, 36],
    )
  }
  plane([550, 463, 52], [597, 339, 85], [884, 372, 87], [888, 453, 90], [807, 488, 86], [586, 486, 85])
  // Raised stone pilasters around the entrance.
  for (const [p, x0, x1] of [
    [left, 562, 632],
    [right, 775, 854],
  ]) {
    panel(p, m, x0, 484, x1, 767, 12)
  }
  const lamps = []
  for (let [par, x, y, z, w] of [
    [left, 595, 547, 24, 138],
    [right, 817, 546, 24, 142],
    [roof, 703, 419, 97, 304],
    [left, 453, 655, 15, 98],
    [right, 916, 662, 15, 100],
    [roof, 726, 357, 95, 141],
    [roof, 525, 333, 77, 97],
    [roof, 919, 336, 79, 99],
  ]) {
    lamps.push(glow(par, 0xff9031, ...screenToSpace(x, y, z), w, 0.2))
  }
  return (t, p, s, ox, oy) => {
    const f = smooth(0.1, 0.77, p)
    root.visible = f < 1
    const spread = f * f * (3 - 2 * f)
    const u = smooth(0.03, 0.93, p)
    const sc = mix(1, s, u)
    roof.scale.setScalar(sc)
    roof.position.set(
      mix(0, ox + 35 * s, u),
      mix(0, 272 + oy - 75 * s, u) + 51 * sin(u * PI),
      85 * sin(u * PI),
    )
    roof.rotation.x = -0.07 * sin(u * PI)
    for (const [g, s] of [
      [west, -1],
      [east, 1],
    ]) {
      g.position.x = (s < 0 ? -444 : 403) + s * 1260 * spread
      g.position.z = 426 * f
      g.rotation.y = s * 0.75 * spread
    }
    lamps.forEach(
      (s, i) =>
        (s.material.opacity =
          (i === 2 ? 0.18 : 0.36) *
          (0.88 + 0.12 * sin(t * 5 + i * 4) + 0.04 * cos(t * 9 + i)) *
          (1 - smooth(0.2, 0.6, p))),
    )
  }
}
function room(p, m, x0, x1, y0, y1, depth, l = 16, r = 16) {
  const a = x0 + l,
    b = x1 - r,
    c = y0 + 26,
    d = y1 - 35
  const vl = [
    [x0, y0, 12],
    [x1, y0, 12],
    [x1, y1, 12],
    [x0, y1, 12],
    [a, c, -depth * 0.47],
    [b, c, -depth * 0.47],
    [b, d, -depth * 0.47],
    [a, d, -depth * 0.47],
  ]
  surface(
    p,
    m,
    vl,
    [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7],
  )
}
function section(scene, house) {
  const root = group(scene),
    ground = group(root),
    upper = group(root),
    m = photograph(house)
  const wood = new T.MeshBasicMaterial({ color: 0x512916 })
  const dark = new T.MeshBasicMaterial({ color: 0x20151a })
  const base = (par, x0, y0, x1, y1) => {
    block(par, wood, (x0 + x1) / 2 - 793, 768 - (y0 + y1) / 2, -149, x1 - x0 - 1, y1 - y0 - 2, 300)
    panel(par, m, x0, y0, x1, y1, 4)
  }
  base(ground, 48, 877, 1103, 909)
  base(ground, 81, 584, 1067, 602)
  base(upper, 82, 551, 1065, 568)
  base(upper, 102, 301, 1037, 318)
  room(ground, m, 114, 661, 598, 881, 124, 39, 12)
  room(ground, m, 661, 1020, 598, 881, 99, 15, 29)
  room(upper, m, 113, 1027, 312, 558, 134, 40, 41)
  const posts = [
    [ground, 84, 117, 596, 879],
    [ground, 639, 677, 597, 887],
    [ground, 1014, 1064, 597, 876],
    [upper, 112, 146, 313, 553],
    [upper, 996, 1027, 313, 554],
  ]
  for (const [floor, a, b, t, u] of posts) {
    block(floor, dark, (a + b) / 2 - 793, 768 - (t + u) * 0.5, -15, b - a - 2, u - t - 1, 41)
    panel(floor, m, a, t, b, u, 19)
  }
  // Carved balcony trim, lights, bicycle and planters project past the walls.
  for (const x of [91, 1059]) {
    surface(ground, m, [
      [x - 12, 600, 29],
      [x + 11, 600, 29],
      [x + 30, 640, 29],
      [x + 19, 697, 29],
      [x - 17, 697, 29],
      [x - 32, 641, 29],
    ])
  }
  surface(ground, m, [
    [48, 888, 31],
    [60, 840, 31],
    [40, 796, 31],
    [62, 766, 31],
    [101, 770, 31],
    [119, 812, 31],
    [203, 804, 38],
    [221, 792, 38],
    [231, 809, 38],
    [277, 804, 38],
    [325, 831, 38],
    [316, 905, 31],
    [151, 910, 31],
    [143, 894, 31],
  ])
  surface(ground, m, [
    [1037, 886, 25],
    [1040, 825, 25],
    [1017, 798, 27],
    [1032, 770, 27],
    [1084, 769, 27],
    [1109, 808, 25],
    [1084, 835, 25],
    [1088, 888, 25],
  ])

  const points = []
  for (let [p, x, y, size] of [
    [upper, 235, 358, 74],
    [upper, 347, 380, 58],
    [upper, 476, 391, 58],
    [upper, 575, 392, 55],
    [upper, 666, 396, 76],
    [upper, 842, 425, 104],
    [upper, 916, 434, 111],
    [ground, 92, 664, 116],
    [ground, 1055, 661, 126],
    [ground, 630, 649, 99],
  ]) {
    points.push(glow(p, 0xffa641, ...screenToSpace(x, y, 54), size, 0.35))
  }

  return (t, p, s, ox, oy, hover) => {
    root.visible = p > 0.079
    m.uniforms.time.value = t
    const u = smooth(0.12, 1, p),
      r = mix(0.72, s, u),
      a = smooth(0.08, 0.94, p)
    root.position.set(mix(137, ox + 222 * s, u), mix(56, 272 + oy - 295 * s, u), -205 * (1 - u))
    root.rotation.y = 0.098 * sin(u * PI)
    root.scale.setScalar(r)
    ground.position.y = -16 * sin(a * PI)
    upper.position.y = -50 * (1 - a) + 14 * sin(a * PI) + hover * 4

    m.uniforms.gain.value = 0.26 + 0.74 * smooth(0.06, 0.68, p)
    points.forEach((o, i) => (o.material.opacity = (0.28 + 0.07 * sin(5 * t + i * 3)) * smooth(0.2, 0.7, p)))
  }
}
export function architecture(scene, exterior, house) {
  const sky = photograph(exterior, 2),
    road = photograph(exterior, 3),
    front = photograph(exterior, 1)
  const background = panel(scene, sky, -882, -807, 2445, 780, -640)
  const floor = surface(scene, road, [
    [-982, 768, 0],
    [2550, 768, 0],
    [2550, 1630, D * (1 - 272 / 1134)],
    [-982, 1630, D * (1 - 272 / 1134)],
  ])
  const houseFront = facade(scene, front)
  const rooms = section(scene, house)
  const specks = []
  for (const [x, y] of [
    [35, 357],
    [53, 376],
    [78, 392],
    [106, 406],
    [134, 417],
    [162, 426],
    [190, 437],
    [218, 456],
    [1261, 446],
    [1308, 425],
    [1341, 410],
    [1391, 395],
    [1444, 379],
    [1471, 363],
    [1508, 340],
    [1549, 332],
  ]) {
    specks.push(glow(scene, 0xffa04b, ...screenToSpace(x, y, 12), 55, 0.32))
  }
  return (t, p, s, ox, oy, hover) => {
    for (const material of [sky, road, front]) material.uniforms.time.value = t
    sky.uniforms.gain.value = 1 - 0.5 * smooth(0.02, 0.45, p)
    road.uniforms.gain.value = 1 - 0.86 * smooth(0.03, 0.63, p)
    floor.visible = p < 0.41
    road.transparent = true
    road.uniforms.opaque.value = 1 - smooth(0.09, 0.4, p)
    floor.renderOrder = -1
    front.uniforms.gain.value = 1 - 0.08 * sin(p * PI)
    background.visible = p < 0.415
    if (p > 0.01) {
      sky.transparent = true
      sky.uniforms.opaque.value = 1 - smooth(0.04, 0.3, p)
      background.renderOrder = -2
    } else {
      sky.transparent = false
      sky.uniforms.opaque.value = 1
    }
    specks.forEach(
      (m, i) => (m.material.opacity = (0.32 + 0.14 * sin(i * 3 + t * 3.4)) * (1 - smooth(0.08, 0.5, p))),
    )
    houseFront(t, p, s, ox, oy)
    rooms(t, p, s, ox, oy, hover)
  }
}
