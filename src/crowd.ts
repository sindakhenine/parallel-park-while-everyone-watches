import * as T from 'three'
import { group, box, cylinder, sphere, rod, V, ink, PI, lit, shadow, mesh, batch } from './art'
import { tables } from './street'
import { Drive, clamp, smooth, streets } from './drive'

const skin = [0xf4b080, 0xb96c47, 0xffc7a2, 0x854633, 0xd58455]
const hair = [0x30202a, 0x844732, 0x4c2921, 0x281e24, 0xefaf50, 0xede1cb]
const clothes = [0x1f8795, 0xe44934, 0xffb52e, 0x6a66b2, 0x268466, 0xf38779, 0x375bb0, 0xfff0cc]
const screen = lit(0x9fefff)
const turn = (x: number) => Math.atan2(Math.sin(x), Math.cos(x))
class Witness {
  p: T.Group
  torso: T.Group
  head: T.Group
  upper: T.Group
  mouth: T.Mesh
  lady: boolean
  arms: T.Group[] = []
  legs: T.Group[] = []
  filming!: T.Group
  umbrella?: T.Group
  seated = false
  base = 0
  z0 = 0
  weight = 0
  pos = V()
  constructor(
    parent: T.Group,
    public i: number,
    public level: number,
  ) {
    const formal = level === 2,
      rain = level === 1
    this.seated = level === 0 && i < 6
    const seated = this.seated,
      lady = (this.lady = i % 3 === 0 || i % 4 === 1)
    let x = 0,
      y = 0.15,
      z = 0
    if (seated) {
      x = 2.6
      z = tables[i >> 1] + (i % 2 ? 0.85 : -0.85)
      this.base = i % 2 ? -2.64 : -0.53
    } else if (formal) {
      const row = Math.floor(i / 7),
        j = i % 7
      x = 1.81 + row * 0.817
      z = (j - 3) * 1.23 + (row % 2 ? 0.47 : 0)
      y += 0.18 * (row + 1)
      this.base = -PI / 2 + ((i % 3) - 1) * 0.49
    } else if (rain) {
      x = 0.85 + (i % 2) * 1.49
      z = (i - 6) * 1.68
      this.base = i % 2 ? PI : 0
    } else {
      x = [1.11, 1.12, 1, 1.04][i - 6]
      z = [-7, -3.9, 0.05, 2.52][i - 6]
      this.base = i % 2 ? PI : 0
    }
    this.z0 = z
    const p = (this.p = group(parent, x, y, z))
    p.rotation.y = this.base
    p.scale.setScalar(0.955 + ((i * 3) % 7) * 0.016)
    shadow(p, 0, 0.031, 0, 0.97, 0.8)
    const face = skin[(i * 3 + 2) % 5],
      cut = hair[(i * 5 + 2) % 6]
    const jacket = formal
      ? lady
        ? [0xc85060, 0x357277, 0xac6499, 0x8580bb][i % 4]
        : [0x1b253e, 0x364059, 0x32353a][i % 3]
      : clothes[(i * 3 + 1) % 8]
    const trouser = formal ? jacket : i % 2 ? 0x393856 : 0x224365
    this.upper = group(p)
    const t = (this.torso = group(this.upper, 0, seated ? 0.58 : 0.849, 0))
    box(t, jacket, 0.424, 0.485, 0.268, 0, 0.271, 0)
    sphere(t, jacket, 0.239, 0.123, 0.144, 0, 0.484, 0)
    if (formal && lady) mesh(t, new T.CylinderGeometry(0.194, 0.339, 0.648, 8), jacket, 0, -0.153, 0)
    if (formal && !lady) {
      box(t, 0xfff7ee, 0.131, 0.4, 0.022, 0, 0.352, 0.136)
      box(t, 0x9a2c39, 0.064, 0.216, 0.026, 0, 0.397, 0.16)
      box(t, 0x9a2c39, 0.13, 0.06, 0.026, 0, 0.496, 0.16)
    }
    cylinder(t, face, 0.093, 0.194, 0, 0.582, 0)
    const h = (this.head = group(t, 0, 0.775, 0))
    sphere(h, face, 0.173, 0.216, 0.178, 0, 0, 0)
    sphere(h, cut, 0.19, 0.143, 0.199, 0, 0.125, -0.021)
    sphere(h, cut, 0.184, 0.17, 0.108, 0, 0.034, -0.09)
    if (lady) {
      sphere(h, cut, 0.197, 0.238, 0.116, 0, -0.035, -0.113)
      sphere(h, cut, 0.116, 0.123, 0.133, 0, 0.186, -0.154)
    }
    for (const d of [-1, 1]) {
      sphere(h, face, 0.041, 0.067, 0.051, d * 0.164, -0.024, -0.006)
      sphere(h, ink, 0.019, 0.027, 0.016, d * 0.066, 0.017, 0.155)
      box(h, cut, 0.068, 0.017, 0.022, d * 0.067, 0.065, 0.152).rotation.z = d * 0.18
      if (i % 5 === 1) box(h, ink, 0.129, 0.072, 0.036, d * 0.071, 0.02, 0.169)
    }
    sphere(h, face, 0.032, 0.037, 0.049, 0, -0.029, 0.17)
    this.mouth = box(h, 0x7d3931, 0.071, 0.013, 0.024, 0, -0.087, 0.151)
    if (!level && (i === 6 || i === 2)) {
      cylinder(h, 0xe9bc70, 0.269, 0.032, 0, 0.136, 0)
      cylinder(h, 0xe9bc70, 0.182, 0.169, 0, 0.216, 0)
      cylinder(h, ink, 0.189, 0.043, 0, 0.177, 0)
    }
    for (const d of [-1, 1]) {
      const leg = group(p, d * 0.113, seated ? 0.593 : 0.87, 0)
      this.legs.push(leg)
      cylinder(leg, trouser, 0.098, 0.456, 0, -0.21, 0)
      const shin = group(leg, 0, -0.41, 0)
      cylinder(shin, trouser, 0.087, 0.424, 0, -0.2, 0)
      box(shin, 0x392937, 0.165, 0.129, 0.287, 0, -0.399, 0.047)
      if (seated) {
        leg.rotation.x = -1.38
        shin.rotation.x = 1.38
      }
      const arm = group(t, d * 0.244, 0.47, 0)
      this.arms.push(arm)
      sphere(arm, jacket, 0.094, 0.108, 0.107, 0, 0, 0)
      cylinder(arm, jacket, 0.078, 0.304, 0, -0.143, 0)
      const fore = group(arm, 0, -0.28, 0)
      cylinder(fore, formal ? jacket : face, 0.062, 0.27, 0, -0.118, 0)
      sphere(fore, face, 0.078, 0.097, 0.077, 0, -0.268, 0)
      if (d === 1) {
        const phone = (this.filming = group(fore, 0, -0.325, 0))
        box(phone, ink, 0.138, 0.226, 0.036, 0, 0, 0)
        box(phone, screen, 0.114, 0.19, 0.041, 0, 0, 0.004)
        phone.scale.setScalar(0.001)
      }
    }
    if (rain) {
      const a = (this.umbrella = group(t, -0.273, 0, 0.232))
      rod(a, ink, 0.015, V(0, 0.27, 0), V(0, 1.516, 0))
      const canopy = group(a, 0.24, 1.247, -0.13)
      canopy.rotation.z = 0.127
      mesh(canopy, new T.ConeGeometry(0.796, 0.331, 10), clothes[(i + 2) % 8], 0, 0, 0)
      cylinder(canopy, ink, 0.034, 0.105, 0, 0.194, 0)
      for (let j = 0; j < 10; j++)
        rod(
          canopy,
          ink,
          0.009,
          V(0, 0.162, 0),
          V(0.792 * Math.sin((j * PI) / 5), -0.164, 0.792 * Math.cos((j * PI) / 5)),
        )
    }
  }
  update(game: Drive, time: number, dt: number, menu: boolean) {
    const { p, head, i, seated, base, level } = this
    const car = game.car,
      angle = Math.atan2(car.x - p.position.x, (menu ? -0.85 : car.z) - p.position.z)
    const watch = menu
      ? !seated && i % 3 !== 2
      : game.active && (game.t > 0.48 + ((i * 7) % 11) * 0.87 || game.shame > 7)
    this.weight = smooth(this.weight, +watch, 4, dt)
    const k = this.weight,
      walk = !seated && level !== 2
    const phase = time * 5 + i * 4
    if (walk) {
      const pace = level ? 0.36 : 0.52
      const dest = this.z0 + Math.cos(base) * Math.sin(time * pace + i * 3.2) * (level ? 0.684 : 1.04)
      p.position.z = smooth(p.position.z, dest, 5 * (1 - k), dt)
      this.legs.forEach((leg, j) => (leg.rotation.x = (j ? 1 : -1) * 0.32 * Math.sin(phase) * (1 - k)))
    }
    const idle = base + (walk && Math.cos(time * (level ? 0.36 : 0.52) + i * 3.2) < 0 ? PI : 0)
    const turnTo = seated ? base : idle + turn(angle - idle) * k
    p.rotation.y += turn(turnTo - p.rotation.y) * (1 - Math.exp(-dt * 5))
    this.torso.rotation.y = seated ? clamp(turn(angle - base), -0.76, 0.76) * k : 0
    head.rotation.y =
      clamp(turn(angle - p.rotation.y - this.torso.rotation.y), -0.84, 0.84) * k +
      0.13 * Math.sin(time * (k > 0.7 ? 4 : 1.43) + i)
    head.rotation.x = (0.153 + 0.081 * Math.cos(time * 3 + i)) * k
    this.torso.position.y = (seated ? 0.58 : 0.849) + 0.009 * Math.sin(phase)
    this.arms.forEach((arm, j) => {
      const fore = arm.children[2],
        d = j ? 1 : -1
      let ax = seated ? -0.566 : 0.27 * d * Math.sin(phase),
        az = 0.09 * d,
        fx = seated ? -1.35 : -0.23,
        fy = 0
      const filming = i % 4 === 0
      if (level === 1 && !j) {
        ax = -0.47
        fx = -1.91
      } else if (filming && j) {
        ax += (-1.32 - ax) * k
        fx += (-1.5 - fx) * k
      } else if (i % 4 === 2 && j) {
        ax += (-1.54 - ax + 0.08 * Math.sin(phase)) * k
        fx += (-0.123 - fx) * k
      } else if (i % 4 === 3) {
        ax += (-0.694 - ax) * k
        az += -0.528 * d * k
        fx += (-1.53 - fx) * k
        fy = -1.19 * d * k
      }
      arm.rotation.set(ax, 0, az)
      fore.rotation.set(fx, fy, 0)
      if (j) {
        this.filming!.scale.setScalar(filming && k > 0.6 ? 1 : 0.001)
        this.filming!.rotation.x = -fx - ax
      }
    })
    this.pos.set(p.position.x, p.position.y + (level === 1 ? 2.54 : seated ? 1.57 : 1.87), p.position.z)
    return watch
  }
}
export function crowd(scene: T.Scene, level: number) {
  const root = new T.Group()
  const people = Array.from({ length: streets[level].crowd }, (_, i) => new Witness(root, i, level))
  const view = batch(root, true)
  scene.add(view)
  let last = -1
  return {
    people,
    gesture(speaker: number, age: number) {
      if (last === -1 && speaker === -1) return
      if (last !== speaker && last >= 0) {
        const old = people[last]
        old.upper.position.y = old.head.rotation.z = 0
        old.mouth.scale.y = 0.013
      }
      if (speaker >= 0) {
        const w = people[speaker]
        w.upper.position.y =
          0.065 * Math.abs(Math.sin(age * 12)) * Math.exp(-age * 2.7) + 0.012 * Math.sin(age * 14)
        w.head.rotation.z = 0.12 * Math.sin(age * 7.5 + 0.2)
        w.mouth.scale.y = 0.013 + 0.035 * Math.abs(Math.sin(age * 16))
      }
      last = speaker
    },
    refresh() {
      view.userData.refresh()
    },
    update(game: Drive, time: number, dt: number, menu: boolean) {
      game.judging = people.reduce((n, w) => n + Number(w.update(game, time, dt, menu)), 0)
      view.userData.refresh()
    },
  }
}
