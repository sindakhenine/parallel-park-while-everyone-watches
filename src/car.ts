import * as T from 'three'
import {
  box,
  group,
  ink,
  shiny,
  lit,
  shadow,
  rod,
  V,
  cylinder,
  sphere,
  quad,
  label,
  PI,
  tau,
  mesh,
  canvas,
  plane,
} from './art'
import type { Body } from './drive'

export function automobile(
  root: T.Object3D,
  b: Body,
  color: number,
  kind: 'hero' | 'taxi' | 'luxury' | 'compact',
  wheelbase = b.length * 0.62,
) {
  const hero = kind === 'hero',
    taxi = kind === 'taxi',
    sedan = kind === 'luxury' || taxi
  const p = group(root, b.x, 0, b.z),
    w = b.width / 2,
    l = b.length / 2
  const body = shiny(color, 42, 0x444444),
    dark = 0x141d2a,
    trim = 0x31394a,
    silver = 0xccd4db
  const top = sedan ? 1.39 : 1.55,
    back = sedan ? l - 0.93 : l - 0.38,
    front = -l + 1.47
  const glass = shiny(0x243b51, 23, 0x354858)
  const paneSide = hero
    ? new T.MeshPhongMaterial({
        map: canvas(512, 128, (c) => {
          const g = c.createLinearGradient(0, 0, 0, 128)
          g.addColorStop(0, '#42647e')
          g.addColorStop(0.59, '#22364b')
          g.addColorStop(1, '#131d30')
          c.fillStyle = g
          c.fillRect(0, 0, 512, 128)
          c.fillStyle = '#ffeed81a'
          for (const x of [67, 114, 383]) {
            c.beginPath()
            c.moveTo(x, 0)
            c.lineTo(x + 31, 0)
            c.lineTo(x + 115, 128)
            c.lineTo(x + 84, 128)
            c.fill()
          }
        }),
        specular: 0x718496,
        shininess: 54,
      })
    : glass
  const brake = lit(0xe92c1f),
    white = lit(0xadb8ba),
    head = lit(0xffefd0)
  shadow(p, 0, 0.013, 0, 3.55, b.length * 1.52)
  shadow(p, 0, 0.016, 0.03, 2.7, b.length * 1.3)
  box(p, dark, b.width - 0.1, 0.24, b.length - 0.05, 0, 0.33, 0, 0.1)
  box(p, body, b.width, 0.67, b.length, 0, 0.648, 0, 0.145)
  box(p, body, b.width - 0.07, 0.24, b.length - 0.17, 0, 0.888, 0, 0.115)
  box(p, body, b.width - 0.24, 0.085, 1.05, 0, 0.988, -l + 0.66, 0.042)
  box(p, body, b.width - 0.12, 0.2, 0.17, 0, 0.42, l - 0.076, 0.07)
  box(p, dark, b.width - 0.14, 0.13, 0.2, 0, 0.298, l - 0.078, 0.056)
  box(p, trim, b.width - 0.54, 0.045, 0.02, 0, 0.325, l + 0.025)
  const rearEnd = sedan ? l - 0.38 : l - 0.12
  const pane = hero
    ? new T.MeshPhongMaterial({
        map: canvas(512, 256, (c) => {
          const g = c.createLinearGradient(0, 0, 0, 256)
          g.addColorStop(0, '#527489')
          g.addColorStop(0.52, '#30445b')
          g.addColorStop(1, '#111d31')
          c.fillStyle = g
          c.fillRect(0, 0, 512, 256)
          for (let i = 0; i < 8; i++) {
            c.fillStyle = '#192e4433'
            c.fillRect(0, 78 + i * 19, 512, 2)
          }
          c.fillStyle = '#b9e8fc16'
          for (const x of [100, 350, 380]) {
            c.beginPath()
            c.moveTo(x, 0)
            c.lineTo(x + 65, 0)
            c.lineTo(x - 70, 256)
            c.lineTo(x - 135, 256)
            c.fill()
          }
        }),
        shininess: 54,
        specular: 0x555555,
      })
    : glass
  quad(p, pane, [-0.78, 0.975, rearEnd], [0.78, 0.975, rearEnd], [0.69, top, back], [-0.69, top, back])
  quad(p, glass, [0.78, 0.975, -l + 0.85], [-0.78, 0.975, -l + 0.85], [-0.69, top, front], [0.69, top, front])
  box(p, body, 1.49, 0.117, back - front + 0.15, 0, top, (back + front) / 2, 0.057)
  if (!sedan) {
    box(p, body, 1.54, 0.077, 0.23, 0, top + 0.015, back + 0.063, 0.036)
    box(p, brake, 0.64, 0.04, 0.025, 0, top - 0.029, back + 0.144)
    rod(p, dark, 0.018, V(-0.22, 1.045, rearEnd - 0.018), V(0.42, 1.063, rearEnd - 0.025))
    rod(p, dark, 0.014, V(0, top, back - 0.32), V(0, top + 0.268, back - 0.09))
  }
  if (hero && l > 2.2)
    for (const d of [-1, 1])
      box(p, trim, 0.06, 0.085, back - front - 0.18, d * 0.634, top + 0.06, (back + front) / 2, 0.028)
  if (taxi) {
    box(p, ink, 0.68, 0.225, 0.21, 0, top + 0.138, 0.18, 0.04)
    for (const d of [-1, 1])
      label(
        p,
        'TAXI',
        'bold 103px Arial',
        '#222',
        '#ffda4b',
        0.59,
        0.17,
        0,
        top + 0.141,
        0.18 + d * 0.11,
      ).rotation.y = d < 0 ? PI : 0
  }
  const wheels: { pivot: T.Group; rim: T.Group; dir: number; front: boolean }[] = []
  for (const d of [-1, 1]) {
    const a = V(0.837 * d, 0.975, -l + 0.85),
      e = V(0.837 * d, 0.975, rearEnd)
    const f = V(0.702 * d, top - 0.02, front),
      g = V(0.702 * d, top - 0.02, back)
    const side = quad(p, paneSide, a.toArray(), e.toArray(), g.toArray(), f.toArray())
    side.geometry.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        [0, 0, 1, 0, (g.z - a.z) / (e.z - a.z), 1, (f.z - a.z) / (e.z - a.z), 1],
        2,
      ),
    )
    rod(p, body, 0.054, a, f)
    rod(p, body, 0.091, e, g)
    sphere(p, body, 0.086, 0.073, 0.105, e.x, 0.977, e.z)
    sphere(p, body, 0.067, 0.057, 0.091, a.x, 0.966, a.z)
    rod(p, dark, 0.026, a, e)
    rod(p, sedan ? silver : body, 0.034, f, g)
    const mid = front + (back - front) * 0.46
    rod(p, dark, 0.057, V(d * 0.84, 0.98, mid), V(d * 0.703, top, mid + 0.045))
    box(p, dark, 0.025, 0.095, b.length - 0.68, d * w, 0.37, 0)
    if (hero || taxi) {
      for (const z of [mid, mid + 0.87]) {
        box(p, 0x86231f, 0.009, 0.46, 0.009, (w + 0.001) * d, 0.648, z)
        box(p, body, 0.047, 0.045, 0.2, w * d, 0.824, z - 0.13, 0.022)
        box(p, dark, 0.033, 0.014, 0.162, w * d, 0.799, z - 0.13)
      }
      if (taxi)
        for (let j = 0; j < 10; j++)
          box(p, dark, 0.01, 0.1, 0.1, w * d, 0.68 + 0.094 * (j % 2), -0.45 + 0.1 * j)
    }
    box(p, dark, 0.155, 0.066, 0.12, 0.87 * d, 0.99, -l + 1.092)
    box(p, body, 0.218, 0.14, 0.164, 0.99 * d, 1.055, -l + 1.055, 0.055)
    box(p, glass, 0.17, 0.1, 0.02, 0.99 * d, 1.06, -l + 1.138, 0.009)
    if (hero) {
      box(p, 0x9e201a, 0.023, 0.042, 2.44, w * d, 0.456, 0)
      box(p, 0xff6242, 0.018, 0.014, 2.55, w * d, 0.746, 0)
      box(p, 0x192132, 0.102, 0.069, b.length - 0.45, 0.85 * d, 0.323, 0)
    }
    // Rear combination lights, independent white reversing strip and brake lenses.
    box(p, dark, 0.434, 0.25, 0.188, d * 0.643, 0.799, l - 0.068, 0.067)
    box(p, brake, 0.378, 0.199, 0.124, d * 0.643, 0.8, l - 0.017, 0.051)
    box(p, white, 0.23, 0.048, 0.045, d * 0.612, 0.78, l + 0.036, 0.02)
    box(p, lit(0xff6850), 0.345, 0.035, 0.038, d * 0.64, 0.854, l + 0.031, 0.016)
    box(p, brake, 0.18, 0.038, 0.025, d * 0.65, 0.425, l + 0.012, 0.012)
    box(p, dark, 0.46, 0.184, 0.198, d * 0.599, 0.778, -l + 0.085, 0.07)
    box(p, head, 0.407, 0.132, 0.132, d * 0.599, 0.786, -l + 0.03, 0.045)
    box(p, head, 0.17, 0.059, 0.046, d * 0.635, 0.446, -l + 0.006, 0.021)
    for (const z of [-wheelbase / 2, wheelbase / 2]) {
      const pivot = group(p, d * (w - 0.094), 0.357, z),
        rim = group(pivot)
      wheels.push({ pivot, rim, dir: d, front: z < 0 })
      const tire = (r: number, h: number, x: number, col: number) => {
        const m = hero
          ? mesh(rim, new T.CylinderGeometry(r, r, h, 32), col, x * d, 0, 0)
          : cylinder(rim, col, r, h, x * d, 0, 0)
        m.rotation.z = PI / 2
      }
      const arch = cylinder(p, 0x1a1b24, 0.398, 0.04, w * d, 0.352, z)
      arch.rotation.z = PI / 2
      if (hero) {
        const flare = mesh(p, new T.TorusGeometry(0.396, 0.029, 5, 24, Math.PI), trim, w * d, 0.356, z)
        flare.rotation.y = (d * PI) / 2
      }
      tire(0.356, 0.252, 0, 0x181a21)
      tire(0.276, 0.255, 0.003, 0x252731)
      tire(0.231, 0.263, 0.005, silver)
      tire(0.203, 0.266, 0.007, 0x2a3040)
      tire(0.081, 0.28, 0.009, silver)
      if (hero || taxi) {
        for (let i = 0; i < 10; i++) {
          const a = (i * tau) / 10
          box(
            rim,
            silver,
            0.03,
            0.164,
            0.04,
            0.134 * d,
            Math.cos(a) * 0.143,
            Math.sin(a) * 0.143,
          ).rotation.x = a + 0.18
        }
        tire(0.045, 0.309, 0, dark)
      }
      shadow(p, d * 0.785, 0.018, z, 0.73, 1.13)
    }
  }
  box(p, dark, 1.06, 0.165, 0.082, 0, 0.472, -l + 0.013, 0.039)
  box(p, dark, 0.734, 0.111, 0.063, 0, 0.786, -l + 0.011, 0.031)
  for (const d of [-1, 1]) {
    box(p, dark, 0.651, 0.194, 0.03, 0, 0.633, (l + 0.009) * d, 0.014)
    const plate = label(
      p,
      hero ? 'PARK  ME' : taxi ? 'CAB  42' : 'BA  341',
      'bold 98px "Barlow Condensed"',
      '#19212a',
      '#fff3c9',
      0.585,
      0.146,
      0,
      0.64,
      (l + 0.028) * d,
    )
    if (d === -1) plate.rotation.y = PI
    sphere(p, silver, 0.079, 0.059, 0.024, 0, 0.869, l * d)
    sphere(p, dark, 0.053, 0.034, 0.022, 0, 0.869, (l + 0.008) * d)
  }
  if (hero) {
    const pipe = cylinder(p, silver, 0.071, 0.18, -0.529, 0.243, l - 0.032)
    pipe.rotation.x = PI / 2
    cylinder(p, dark, 0.054, 0.184, -0.529, 0.243, l - 0.031).rotation.x = PI / 2
  }
  return { p, wheels, brake, white, head }
}
