import * as T from 'three'
import {
  PI,
  tau,
  group,
  canvas,
  plane,
  box,
  cylinder,
  rod,
  V,
  lit,
  mesh,
  shadow,
  sphere,
  label,
  random,
  glowMap,
  batch,
  ink,
} from './art'
import { parkingCars } from './drive'
import { automobile } from './car'

type Obj = T.Object3D
const iron = 0x20323a,
  cream = 0xffe6bc,
  brass = 0xd79842
export const tables = [-8.3, -4.75, -1.2]
function surface(rain: boolean) {
  const rand = random(18)
  const map = canvas(1024, 1024, (c) => {
    c.fillStyle = rain ? '#303b54' : '#68656a'
    c.fillRect(0, 0, 1024, 1024)
    if (rain)
      for (let row = 0; row < 32; row++)
        for (let j = -1; j < 16; j++) {
          c.fillStyle = 'hsl(220 19% ' + (28 + rand() * 12) + '%)'
          c.beginPath()
          c.roundRect(j * 64 + (row % 2) * 32 + 1, row * 32 + 1, 62, 30, 4)
          c.fill()
        }
    const pixels = c.getImageData(0, 0, 1024, 1024)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const offset = (rand() - 0.5) * 34
      for (let j = 0; j < 3; j++) pixels.data[i + j] += offset
    }
    c.putImageData(pixels, 0, 0)
    for (let i = 0; i < 19000; i++) {
      c.fillStyle = rand() < 0.5 ? '#bfa59a49' : '#39364452'
      c.fillRect(rand() * 1024, rand() * 1024, rand() * 3 + 1, rand() * 1.7)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2, 15)
  return new T.MeshPhongMaterial({ map, specular: rain ? 0x8585ae : 0x151515, shininess: rain ? 13 : 8 })
}
function windows(rain: boolean) {
  const rand = random(11)
  const map = canvas(256, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    g.addColorStop(0, rain ? '#302746' : '#193042')
    g.addColorStop(0.8, rain ? '#e59253' : '#665451')
    g.addColorStop(1, '#291f31')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 30; i++) {
      c.fillStyle = '#1f223558'
      c.fillRect(rand() * 256, rand() * 74 + 241, rand() * 32, 145)
    }
    c.fillStyle = '#fffded18'
    for (const n of [45, 73, 262]) {
      c.beginPath()
      c.moveTo(n, 0)
      c.lineTo(n + 21, 0)
      c.lineTo(n - 143, 384)
      c.lineTo(n - 164, 384)
      c.fill()
    }
    c.fillStyle = '#ffe594'
    c.fillRect(125, 0, 3, 121)
    c.beginPath()
    c.arc(126, 127, 11, 0, tau)
    c.fill()
  })
  return new T.MeshBasicMaterial({ map })
}
function bricks() {
  const rand = random(332)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#c2a494'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 16; y++)
      for (let x = -1; x < 8; x++) {
        c.fillStyle = 'hsl(' + (10 + rand() * 12) + ' 42% ' + (47 + rand() * 12) + '%)'
        c.fillRect(x * 64 + (y % 2) * 32, y * 32, 62, 30)
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2, 3)
  return new T.MeshLambertMaterial({ map })
}
function planter(p: Obj, x: number, y: number, z: number, rand: () => number, large = false) {
  const q = group(p, x, y, z)
  const k = large ? 1.5 : 1
  q.scale.setScalar(k)
  cylinder(q, 0xad5438, 0.207, 0.35, 0, 0.175, 0)
  cylinder(q, 0xde8351, 0.235, 0.085, 0, 0.353, 0)
  for (let i = 0; i < 10; i++) {
    const a = rand() * tau,
      r = rand() * 0.21
    sphere(
      q,
      i % 3 ? 0x587a33 : 0x8aa33a,
      0.134,
      0.18 + rand() * 0.11,
      0.128,
      r * Math.sin(a),
      0.48,
      r * Math.cos(a),
      true,
    )
    if (i % 2)
      sphere(
        q,
        i % 3 ? 0xff5943 : 0xffdd65,
        0.074,
        0.071,
        0.074,
        r * Math.sin(a),
        0.69 + rand() * 0.09,
        r * Math.cos(a),
        true,
      )
  }
}
function tree(p: Obj, x: number, z: number, rand: () => number) {
  const q = group(p, x, 0.15, z)
  shadow(q, 0, 0.007, 0, 2.4, 2.3)
  box(q, 0x645148, 0.91, 0.022, 0.91, 0, 0.01, 0)
  cylinder(q, 0x69402c, 0.16, 2.8, 0, 1.4, 0)
  for (const d of [-1, 1]) rod(q, 0x6a4832, 0.104, V(0, 1.8, 0), V(0.42 * d, 3.2, d * 0.74))
  for (let i = 0; i < 49; i++) {
    const a = i * 2.39,
      b = rand() * 1.67,
      r = 0.49 + rand() * 0.6
    const y = 3.18 + rand() * 1.27 + (1.5 - b) * 0.7
    const col = [0x47692d, 0x759732, 0xa7b83a, 0x66892e, 0x315e3b]
    sphere(
      q,
      col[y < 3.92 ? (i % 2 ? 4 : 0) : i % 4],
      r,
      r * 0.89,
      r,
      b * Math.cos(a) * 0.87,
      y,
      b * Math.sin(a),
      true,
    ).rotation.y = a
  }
}
function lamp(p: Obj, x: number, z: number, rain: boolean) {
  const q = group(p, x, 0.15, z)
  cylinder(q, iron, 0.074, 3.53, 0, 1.75, 0)
  cylinder(q, iron, 0.144, 0.86, 0, 0.43, 0)
  for (const y of [0.11, 0.83, 3.04, 3.34]) cylinder(q, iron, 0.18, 0.11, 0, y, 0)
  cylinder(q, brass, 0.112, 0.065, 0, 1, 0)
  const glass = lit(rain ? 0xffefad : 0xffdf96)
  box(q, glass, 0.38, 0.55, 0.38, 0, 3.66, 0)
  for (const i of [-1, 1]) for (const j of [-1, 1]) box(q, iron, 0.037, 0.6, 0.037, 0.19 * i, 3.66, 0.19 * j)
  box(q, iron, 0.49, 0.078, 0.49, 0, 3.36, 0)
  box(q, iron, 0.585, 0.075, 0.585, 0, 3.971, 0)
  mesh(q, new T.ConeGeometry(0.42, 0.29, 4), iron, 0, 4.14, 0).rotation.y = PI / 4
  sphere(q, brass, 0.075, 0.116, 0.075, 0, 4.31, 0)
}
function cafeTable(p: Obj, z: number) {
  const q = group(p, 2.6, 0.15, z)
  shadow(q, 0, 0.006, 0, 2, 2)
  cylinder(q, iron, 0.096, 0.76, 0, 0.38, 0)
  cylinder(q, iron, 0.291, 0.055, 0, 0.027, 0)
  cylinder(q, 0x9a4f30, 0.578, 0.096, 0, 0.773, 0)
  cylinder(q, cream, 0.577, 0.032, 0, 0.838, 0)
  for (const d of [-1, 1]) {
    cylinder(q, 0xedd09e, 0.134, 0.017, 0.024, 0.865, d * 0.305)
    cylinder(q, 0xfff3cd, 0.079, 0.119, 0.024, 0.92, d * 0.305)
    cylinder(q, 0x5e341f, 0.067, 0.007, 0.024, 0.98, d * 0.305)
    const cane = 0xa9602b
    box(q, cane, 0.5, 0.067, 0.465, 0, 0.476, d * 0.85)
    for (const i of [-1, 1]) {
      box(q, cane, 0.046, 0.483, 0.047, 0.21 * i, 0.24, d * 0.655)
      box(q, cane, 0.046, 0.993, 0.047, 0.21 * i, 0.495, d * 1.085)
    }
    for (let i = 0; i < 3; i++) box(q, cane, 0.475, 0.067, 0.052, 0, 0.707 + 0.116 * i, d * 1.085)
  }
}
function bistro(p: Obj, window: T.Material, rain: boolean, rand: () => number) {
  const trim = rain ? 0x183a54 : 0x13413e
  const q = group(p, 0, 0, 0.14)
  box(q, trim, 10.96, 4.16, 0.33, 0, 2.08, 0)
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.14
    plane(q, window, 1.87, 2.53, x, 1.77, 0.172)
    for (const a of [-1, 1]) box(q, brass, 0.035, 2.61, 0.045, x + a * 0.944, 1.77, 0.195)
    box(q, trim, 0.064, 2.59, 0.094, x, 1.77, 0.2)
    box(q, trim, 1.97, 0.086, 0.084, x, 2.325, 0.2)
    box(q, 0x163233, 1.96, 0.29, 0.07, x, 0.25, 0.19)
    for (const j of [-1, 1]) box(q, brass, 0.024, 0.226, 0.03, x + j * 0.892, 0.25, 0.233)
  }
  for (const h of [3.36, 4.11]) box(q, brass, 11, 0.048, 0.045, 0, h, 0.195)
  label(
    q,
    rain ? 'BRASSERIE   LUMIÈRE' : 'CAFÉ   SOLEIL',
    'bold 100px Georgia',
    '#ffdda0',
    rain ? '#173044' : '#143a35',
    6.6,
    0.626,
    0,
    3.739,
    0.19,
  )
  for (const side of [-1, 1]) {
    for (const y of [3.69, 3.79]) box(q, brass, 1.46, 0.027, 0.039, side * 4.29, y, 0.2)
    planter(q, side * 4.96, 0, 1.02, rand, true)
  }
  for (let i = 0; i < 26; i++) {
    const color = i % 2 ? 0xffefd1 : rain ? 0x247282 : 0xcc3024,
      x = (i - 12.5) * 0.417
    box(q, color, 0.418, 0.065, 1.8, x, 3.045, 1.038).rotation.x = 0.304
    box(q, color, 0.419, 0.253, 0.061, x, 2.67, 1.886)
    sphere(q, color, 0.214, 0.1, 0.036, x, 2.558, 1.887)
  }
  for (const d of [-1, 1]) rod(q, iron, 0.042, V(d * 5.34, 2, 0.22), V(5.34 * d, 2.675, 1.87))
}
function building(
  parent: Obj,
  x: number,
  z: number,
  n: number,
  level: number,
  rand: () => number,
  window: T.Material,
  brick: T.Material,
) {
  const p = group(parent, x, 0.15, z)
  p.rotation.y = x > 0 ? -PI / 2 : PI / 2
  const colors = [0xf1bc79, 0xdb8462, 0xe29d6d, 0xf5dba8, 0x99ac9e, 0xe4ae89]
  const wall = colors[Math.abs(n) % colors.length],
    height = 12.1 + Math.floor(rand() * 3) * 3.25
  const trim = 0xffdfae
  box(p, wall, 10.99, height, 4, 0, height / 2, -2)
  if (n % 3 === 1) plane(p, brick, 10.98, height, 0, height / 2, 0.006)
  for (const y of [0.39, 4.28, height - 0.17, height + 0.19]) box(p, trim, 11.06, 0.228, 0.52, 0, y, 0)
  for (let j = 0; j < 4; j++) box(p, 0x665954, 0.12, 1.8, 0.12, 2.3 * j - 4, height + 0.99, -0.25)
  for (const d of [-1, 1])
    for (let j = 0; j < 17; j++)
      box(p, trim, j % 2 ? 0.354 : 0.595, 0.579, 0.26, d * 5.191, 0.32 + 0.595 * j, 0.023)
  for (let x = -4; x < 4.2; x += 2.667) {
    for (let y = 6.13; y < height - 1.11; y += 3.27) {
      box(p, trim, 1.699, 2.42, 0.155, x, y, 0)
      plane(p, window, 1.457, 2.17, x, y, 0.095)
      box(p, cream, 0.07, 2.244, 0.098, x, y, 0.122)
      box(p, cream, 1.5, 0.063, 0.098, x, y + 0.44, 0.128)
      box(p, trim, 1.9, 0.156, 0.41, x, y + 1.184, 0.07)
      if (y < 7 || rand() < 0.29) {
        box(p, trim, 1.93, 0.155, 0.632, x, y - 1.12, 0.212)
        for (let i = -5; i <= 5; i++) box(p, iron, 0.028, 0.689, 0.032, x + i * 0.176, y - 0.748, 0.488)
        box(p, iron, 1.874, 0.052, 0.059, x, y - 0.414, 0.488)
        if (y < 7 && rand() > 0.42) planter(p, x, y - 1, 0.317, rand)
      }
    }
  }
  if (n === 0 && level !== 2) bistro(p, window, level === 1, rand)
  else {
    for (let i = -2; i <= 2; i++) {
      box(p, iron, 1.96, 3.52, 0.23, i * 2.134, 1.815, 0)
      plane(p, window, 1.71, 2.98, i * 2.134, 1.837, 0.134)
      box(p, cream, 1.85, 0.067, 0.075, i * 2.134, 2.78, 0.169)
      box(p, iron, 0.06, 3.267, 0.067, i * 2.134, 1.795, 0.16)
    }
    if (n % 2 !== 0) {
      const col = [0x98432d, 0x246061, 0x354258][Math.abs(n) % 3]
      box(p, col, 9.78, 0.09, 1.15, 0, 3.522, 0.633).rotation.x = 0.37
      box(p, col, 9.78, 0.33, 0.079, 0, 3.18, 1.155)
    }
  }
}
function wedding(root: Obj, rand: () => number, window: T.Material) {
  const p = group(root, 6.53, 0.15, 0)
  p.rotation.y = -PI / 2
  box(p, 0xe5c6a9, 14, 13, 5, 0, 6.5, -2.5)
  for (let i = 0; i < 5; i++) {
    box(p, 0xd3b298, 12, 0.182, 5.2 - i * 0.815, 0, 0.091 + 0.18 * i, (5.2 - i * 0.815) / 2)
    box(p, 0xffe6c6, 12, 0.071, 0.126, 0, 0.155 + 0.18 * i, 5.2 - i * 0.815)
    box(p, 0xbd4246, 2.35, 0.04, 0.855, 0, 0.188 + 0.18 * i, 4.81 - 0.815 * i)
    box(p, 0xa33136, 2.35, 0.177, 0.045, 0, 0.115 + 0.18 * i, 5.285 - 0.815 * i)
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.72
    box(p, cream, 2.416, 5.73, 0.207, x, 3.73, 0)
    plane(p, window, 2.08, 5.35, x, 3.624, 0.129)
    box(p, brass, 0.068, 5.49, 0.059, x, 3.64, 0.148)
    box(p, cream, 2.341, 0.14, 0.278, x, 4.395, 0.102)
    cylinder(p, 0xffebcd, 1.172, 0.198, x, 6.559, 0.064).rotation.x = PI / 2
    cylinder(p, 0x574546, 1.02, 0.224, x, 6.562, 0.071).rotation.x = PI / 2
  }
  for (const x of [-6.65, -3.96, -1.39, 1.39, 3.96, 6.65]) {
    cylinder(p, 0xf6d8b8, 0.283, 7.56, x, 4.305, 0.64)
    for (const y of [0.988, 1.33, 7.578, 7.798]) box(p, cream, 0.814, 0.177, 0.814, x, y, 0.64)
  }
  for (const y of [8.14, 9.85, 10.26]) box(p, cream, 14.4, 0.327, 2.07, 0, y, 0.145)
  label(p, 'MAISON   BELLECOUR', '87px Georgia', '#fff1da', '#957359', 7.4, 0.881, 0, 9, 0.046)
  for (let i = 0; i <= 58; i++) {
    const a = (PI * i) / 58
    const x = 2 * Math.cos(a),
      y = 1.09 + 3.45 * Math.sin(a)
    for (let j = 0; j < 3; j++)
      sphere(
        p,
        j ? 0x54743e : 0x849f59,
        0.272,
        0.256,
        0.215,
        x + rand() * 0.26 - 0.13,
        y + rand() * 0.32 - 0.16,
        2.46 + rand() * 0.21,
        true,
      )
    for (let j = 0; j < 4; j++)
      sphere(
        p,
        [0xff7882, 0xfff1de, 0xffc7ba, 0xfff4df][j],
        0.124,
        0.126,
        0.118,
        x + rand() * 0.419 - 0.2,
        y + rand() * 0.393 - 0.176,
        2.812 + rand() * 0.12,
        true,
      )
  }
  for (const x of [-5.5, -3, 3, 5.5]) planter(p, x, 0.18, 4.788, rand, true)
}
function wetReflections(p: Obj, rand: () => number) {
  const t = canvas(512, 1024, (c) => {
    for (let i = 0; i < 9000; i++) {
      const y = rand(),
        x = 0.5 + (rand() + rand() - 1) * (0.13 + 0.32 * y)
      c.fillStyle = 'rgba(255,215,154,' + 0.065 * rand() * (1 - y) + ')'
      c.fillRect(x * 512, y * 1024, rand() * 66, rand() * 6)
    }
  })
  const m = new T.MeshBasicMaterial({
    map: t,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  for (let i = -7; i <= 7; i++)
    plane(p, m, 3 + rand() * 2, 9, -4.3, 0.014, i * 2.83, true).rotation.z = PI / 2
}
export function street(scene: T.Scene, level: number) {
  const rain = level === 1,
    rand = random(122),
    p = new T.Group()
  scene.background = new T.Color(rain ? 0x5c698f : 0xffe5b3)
  scene.fog = new T.FogExp2(rain ? 0x535e86 : 0xffd69f, rain ? 0.036 : 0.021)
  const sun = new T.DirectionalLight(rain ? 0xcad3ff : 0xffe2b2, rain ? 1.31 : 2.14)
  sun.position.set(-11, 16, 9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 0.5, far: 53 })
  sun.shadow.bias = -0.00032
  sun.shadow.normalBias = 0.019
  sun.shadow.radius = 2
  scene.add(
    sun,
    new T.HemisphereLight(rain ? 0xa4baff : 0xfff2ec, rain ? 0x95769d : 0xd9b7bc, rain ? 1.15 : 1.55),
  )
  const rim = new T.DirectionalLight(rain ? 0xffa45a : 0xffcb77, rain ? 1.04 : 0.75)
  rim.position.set(6, 4, -7)
  scene.add(rim)
  plane(p, surface(rain), 11, 83, -5.5, 0, 0, true)
  const win = windows(rain),
    brick = bricks()
  const paving = [0xc4b49f, 0xcbbaa4, 0xcebfad, 0xd2c1ae, 0xc0ad9a]
  const paint = new T.MeshLambertMaterial({
    map: canvas(256, 64, (c) => {
      c.fillStyle = '#f9ebce'
      c.fillRect(0, 0, 256, 64)
      for (let i = 0; i < 520; i++) {
        c.fillStyle = '#71676565'
        c.fillRect(rand() * 256, rand() * 64, rand() * 4, rand() * 2)
      }
    }),
  })
  for (const d of [-1, 1]) {
    const x = d === 1 ? 0 : -11
    box(p, 0x82766c, 6, 0.12, 82, x + d * 3, 0.06, 0)
    for (let i = -36; i < 36; i++) {
      for (let j = 0; j < 5; j++)
        box(p, paving[Math.floor(rand() * 5)], 1.13, 0.034, 1.127, x + d * (0.86 + j * 1.14), 0.133, i * 1.14)
      box(p, 0xe9d9c2, 0.281, 0.16, 1.121, x + d * 0.141, 0.08, i * 1.14)
    }
    for (let i = -3; i <= 3; i++) {
      if (level === 2 && d > 0 && i === 0) continue
      building(
        p,
        x + 5.46 * d,
        i * 11 + (level === 2 ? Math.sign(i) * 1.5 : -4.6),
        d > 0 ? i : i + 11,
        level,
        rand,
        win,
        brick,
      )
    }
  }
  if (level === 2) wedding(p, rand, win)
  for (let i = -10; i <= 10; i++) plane(p, paint, 0.116, 1.79, -5.84, 0.009, i * 4.855, true)
  for (const d of [-1, 1])
    for (let i = 0; i < 8; i++) plane(p, paint, 0.624, 2.4, -2.778 - i * 1.026, 0.01, d * 13.85, true)
  for (const z of [-14, -6, 3, 10]) {
    box(p, 0x424149, 0.337, 0.016, 0.716, -0.217, 0.006, z)
    for (let i = 0; i < 9; i++) box(p, 0x22232b, 0.294, 0.009, 0.038, -0.215, 0.018, z - 0.28 + 0.07 * i)
  }
  for (let i = 0; i < 145; i++) {
    const z = rand() * 32 - 16
    if (rand() < 0.74 || !rain)
      box(p, rand() > 0.5 ? 0xe29230 : 0xbd6521, 0.052, 0.011, 0.133, -5 * rand() ** 3, 0.017, z).rotation.y =
        rand() * tau
  }
  for (const z of [-28, -19, -10.65, 5.58, 13.3, 20, 27]) tree(p, 0.97, z, rand)
  for (const z of [-26, -15, -6, 2, 9, 16, 24]) tree(p, -14.5, z, rand)
  const glow = rain ? glowMap() : null
  for (const z of [-21, -13, -6.18, 7.9, 17, 26]) {
    const x = 0.46
    lamp(p, x, z, rain)
    if (rain) {
      const sprite = new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          transparent: true,
          opacity: 0.8,
          color: 0xffc86c,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
      sprite.position.set(x - 0.26, 3.767, z)
      sprite.scale.set(3.35, 3.35, 1)
      scene.add(sprite)
      if (z > -15 && z < 14) {
        const light = new T.PointLight(0xffaf55, 23, 9)
        light.position.set(-0.6, 3.3, z)
        scene.add(light)
      }
    }
  }
  if (level === 0) tables.forEach((z) => cafeTable(p, z))
  if (rain) wetReflections(p, rand)
  const parked = parkingCars(level)
  const colors = rain
    ? [0x26263b, 0x838794, 0xf6f5ee, 0x263344, 0xe2ddd1]
    : [0x1f697c, 0xedc678, 0x427058, 0x706359, 0xffeed3, 0x32556e, 0xdc7446, 0xc49b78]
  for (let i = 0; i < parked.length; i++) {
    if (i % 4 > 1) {
      const car = parked[i],
        body = colors[i % colors.length]
      const q = group(p, car.x, 0, car.z)
      box(q, body, 1.81, 0.68, car.length, 0, 0.62, 0, 0.14)
      box(q, 0x263645, 1.61, 0.564, car.length - 0.95, 0, 1.16, 0.27, 0.12)
      box(q, body, 1.64, 0.11, car.length - 1.11, 0, 1.448, 0.27)
      for (const d of [-1, 1])
        for (const j of [-1, 1]) {
          cylinder(q, ink, 0.355, 0.23, d * 0.84, 0.355, j * 1.35).rotation.z = PI / 2
          cylinder(q, cream, 0.19, 0.25, d * 0.85, 0.355, j * 1.35).rotation.z = PI / 2
          box(q, 0xc93232, 0.362, 0.172, 0.042, d * 0.578, 0.715, (j * car.length) / 2)
        }
      shadow(q, 0, 0.01, 0, 3.54, 6.11)
      continue
    }
    const car = automobile(p, parked[i], colors[i % colors.length], rain ? 'luxury' : 'compact')
    car.p.rotation.y = i > 3 ? PI : 0
  }
  for (const d of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      box(p, [0xab7961, 0x8e8380, 0xeab77f][Math.abs(i) % 3], 6, 13 + Math.abs(i) * 2, 6, i * 6, 5, d * 41)
      for (let j = 0; j < 4; j++)
        for (const a of [-1, 1]) box(p, iron, 1.42, 1.7, 0.3, i * 6 + a * 1.38, 1.5 + j * 3, d * 38)
    }
  const stat = batch(p)
  scene.add(stat)
  if (!rain) return () => {}
  const drops = new Float32Array(2200 * 6)
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = rand() * 19 - 14
    drops[i + 1] = rand() * 14
    drops[i + 2] = rand() * 39 - 18
    drops[i + 3] = drops[i] - 0.034
    drops[i + 4] = drops[i + 1] + 0.28
    drops[i + 5] = drops[i + 2]
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(drops, 3))
  const streaks = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color: 0xbadfff, transparent: true, opacity: 0.34, depthWrite: false }),
  )
  scene.add(streaks)
  return (dt: number) => {
    for (let i = 1; i < drops.length; i += 6) {
      drops[i] = (drops[i] + 14 - dt * 10) % 14
      drops[i + 3] = drops[i] + 0.28
    }
    geo.attributes.position.needsUpdate = true
  }
}
