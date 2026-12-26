export const streets = [
  {
    name: 'The Sunday Cafe',
    difficulty: 'Easy',
    length: 4,
    gap: 7.4,
    wheelbase: 2.5,
    lock: 39,
    tolerance: 8,
    crowd: 10,
    bay: 2.48,
    par: 19,
  },
  {
    name: 'Rainy Rush Hour',
    difficulty: 'Medium',
    length: 4,
    gap: 6.25,
    wheelbase: 2.5,
    lock: 39,
    tolerance: 6,
    crowd: 12,
    bay: 2.35,
    par: 24,
  },
  {
    name: 'Outside the Wedding',
    difficulty: 'Hard',
    length: 4.65,
    gap: 6.15,
    wheelbase: 2.88,
    lock: 36,
    tolerance: 5,
    crowd: 20,
    bay: 2.28,
    par: 32,
  },
]
export const rad = Math.PI / 180
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
export const smooth = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))
export const approach = (a: number, b: number, s: number) => a + clamp(b - a, -s, s)
export interface Body {
  x: number
  z: number
  yaw: number
  length: number
  width: number
}
export type Control = { gas: number; steer: number; brake: boolean }
export type EventName = 'curb' | 'tap' | 'honk' | 'success' | 'fail' | 'watch'
export const corners = (p: Body) => {
  const x = Math.abs(Math.cos(p.yaw)),
    z = Math.abs(Math.sin(p.yaw))
  return { x: (x * p.width + z * p.length) / 2, z: (x * p.length + z * p.width) / 2 }
}
// Separating axis test, including the rotated vehicle axes.
export function overlaps(p: Body, b: Body) {
  const dx = p.x - b.x,
    dz = p.z - b.z
  for (const a of [p.yaw, b.yaw]) {
    const c = Math.cos(a),
      s = Math.sin(a),
      diff = p.yaw + b.yaw - 2 * a
    const u = Math.abs(Math.cos(diff)),
      v = Math.abs(Math.sin(diff))
    const [m, n] = a === p.yaw ? [p, b] : [b, p]
    if (
      Math.abs(dx * c - dz * s) * 2 >= m.width + n.width * u + n.length * v ||
      Math.abs(dx * s + dz * c) * 2 >= m.length + n.length * u + n.width * v
    )
      return false
  }
  return true
}
export function parkingCars(level: number) {
  const len = level === 1 ? 4.7 : 4.25
  const cars: Body[] = []
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++)
      cars.push({
        x: -1.15,
        z: side * (streets[level].gap / 2 + len / 2 + i * (len + 1.35)),
        length: len,
        width: 1.82,
        yaw: 0,
      })
  return cars
}
export const verdicts = {
  'S+': 'For once, the entire street is speechless.',
  A: 'Even the man with folded arms nodded.',
  B: 'The footage probably won’t go viral.',
  C: 'Technically, you have stopped moving.',
  'D-': 'The curb will remember your name.',
  'F-': 'You left. The footage stayed.',
}
export class Drive {
  spec: (typeof streets)[number]
  car: Body
  parked: Body[]
  taxi: Body = { x: -3.86, z: 16, width: 1.84, length: 4.52, yaw: 0 }
  taxiSpeed = 0
  nextHonk = 6
  flash = 0
  t = 0
  speed = 0
  steer = 0
  roll = 0
  braking = false
  reverse = false
  bumps = 0
  shame = 0
  held = 0
  cooldown = 0
  curbCooldown = 0
  bounce = 0
  shake = 0
  judging = 0
  active = false
  result: '' | 'success' | 'fail' = ''
  constructor(
    public level: number,
    public emit: (e: EventName) => void = () => {},
  ) {
    const s = (this.spec = streets[level])
    this.car = {
      x: -3.58,
      z: -(s.gap / 2 + s.length / 2 - (level === 0 ? 1.18 : 0.82)),
      length: s.length,
      width: 1.8,
      yaw: 0,
    }
    this.parked = parkingCars(level)
  }
  get angle() {
    return Math.abs(Math.atan2(Math.sin(this.car.yaw), Math.cos(this.car.yaw))) / rad
  }
  get curb() {
    return Math.max(0, -this.car.x - corners(this.car).x)
  }
  get near() {
    return Math.abs(this.car.z) < this.spec.gap + 1
  }
  get inside() {
    const p = this.car,
      b = corners({ ...p, length: this.spec.wheelbase, width: 1.76 })
    return p.x - b.x >= -this.spec.bay && p.x + b.x <= 0 && Math.abs(p.z) + b.z <= this.spec.gap / 2
  }
  get aligned() {
    return this.inside && this.angle <= this.spec.tolerance
  }
  get grade(): keyof typeof verdicts {
    if (this.result === 'fail') return 'F-'
    const cost =
      Math.max(0, this.t - this.spec.par) * 0.65 + this.curb * 38 + this.bumps * 13 + this.shame * 0.56
    return cost <= 12 ? 'S+' : cost <= 23 ? 'A' : cost <= 39 ? 'B' : cost <= 57 ? 'C' : 'D-'
  }
  get blocked() {
    return this.car.x < -1.65 && this.car.x > -6.2 && this.car.z < this.taxi.z
  }
  step(u: Control, dt: number) {
    if (this.result) return
    this.t += dt
    const s = this.spec
    this.shake *= Math.exp(-8 * dt)
    this.cooldown -= dt
    this.curbCooldown -= dt
    this.flash -= dt
    if (u.gas || u.steer || this.t > 3) this.active = true
    const target = u.steer * s.lock * rad
    this.steer = approach(this.steer, target, dt * (target ? 2.3 : 2.85))
    const brake = u.brake || u.gas * this.speed < -0.02
    this.braking = brake || (u.gas < 0 && this.speed >= 0)
    if (this.bounce > 0) {
      this.bounce -= dt
    } else {
      this.speed = approach(
        this.speed,
        brake ? 0 : u.gas * (u.gas > 0 ? 3.65 : 2.26),
        dt * (u.brake ? 13 : brake ? 8 : u.gas ? 2.45 : 4.2),
      )
    }
    this.reverse = this.speed < -0.02 || (this.speed === 0 && u.gas < 0 && !brake)
    if (this.speed) this.move(this.speed * dt)
    if (this.level) this.traffic(dt)
    this.shame += this.judging * dt * 0.057
    this.shame = clamp(this.shame, 0, 100)
    this.held = this.aligned && Math.abs(this.speed) < 0.04 ? this.held + dt : 0
    if (this.shame >= 100 || this.held >= 1) {
      this.result = this.shame >= 100 ? 'fail' : 'success'
      this.emit(this.result)
    }
  }
  move(distance: number) {
    const p = this.car,
      r = this.spec.wheelbase / 2
    // Integrate an arc about the instantaneous centre of rotation at the rear axle.
    const delta = (distance * Math.tan(this.steer)) / (2 * r)
    const next = {
      ...p,
      yaw: p.yaw + delta,
      x: p.x - distance * Math.sin(p.yaw + delta / 2) + r * (Math.sin(p.yaw) - Math.sin(p.yaw + delta)),
      z: p.z - distance * Math.cos(p.yaw + delta / 2) + r * (Math.cos(p.yaw) - Math.cos(p.yaw + delta)),
    }
    const extent = corners(next)
    const edge = next.x + extent.x
    next.x = clamp(next.x, -10.65 + extent.x, -extent.x)
    next.z = clamp(next.z, -16, 16)
    if (this.parked.some((b) => overlaps(next, b)) || (this.level && overlaps(next, this.taxi))) {
      if (this.cooldown <= 0) {
        this.bumps++
        this.shame += 15
        this.shake = 0.115
        this.emit('tap')
      }
      this.cooldown = 0.82
      this.bounce = 0.14
      this.speed = -Math.sign(distance) * clamp(Math.abs(this.speed) * 0.27, 0.45, 1.15)
      return
    }
    if (edge > 0 || next.x - extent.x <= -10.65) {
      if (this.curbCooldown <= 0) {
        this.shame += 8
        this.shake = 0.055
        this.emit('curb')
      }
      this.curbCooldown = 0.85
      this.speed *= 0.965
    }
    Object.assign(p, next)
    this.roll -= distance / 0.355
    if (Math.abs(p.z) >= 16) this.speed = 0
  }
  traffic(dt: number) {
    const taxi = this.taxi,
      car = this.car
    const clear =
      car.x + corners(car).x < taxi.x - taxi.width / 2 || car.x - corners(car).x > taxi.x + taxi.width / 2
    const wait = this.blocked ? Math.max(6.7, car.z + corners(car).z + 3.45) : clear ? -33 : taxi.z
    const target = clamp((taxi.z - wait) * 1.6, 0, 5)
    this.taxiSpeed = approach(this.taxiSpeed, target, dt * 4)
    const next = { ...taxi, z: taxi.z - this.taxiSpeed * dt }
    if (!overlaps(next, car)) Object.assign(taxi, next)
    else this.taxiSpeed = 0
    if (this.blocked && this.t > this.nextHonk && taxi.z - wait < 1) {
      this.flash = 0.7
      this.shame += 6
      this.emit('honk')
      this.nextHonk = this.t + 6
    }
  }
}
