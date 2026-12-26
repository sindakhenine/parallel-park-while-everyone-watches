import * as T from 'three'
import { street } from './street'
import { crowd } from './crowd'
import { V, PI, group, plane, lit, canvas, dispose, batch, glowMap } from './art'
import { automobile } from './car'
import { Drive, clamp, smooth } from './drive'

export type Phase = 'menu' | 'drive' | 'flee' | 'report'
type Car = ReturnType<typeof automobile>
const gold = 0xffcb37
function guide(scene: T.Scene, g: Drive) {
  const { gap, bay } = g.spec
  const p = group(scene, -bay / 2, 0.022, 0)
  const c = lit(gold)
  const paint = new T.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.09, depthWrite: false })
  plane(p, paint, bay, gap, 0, 0, 0, true)
  const lines = group(p, 0, 0.005, 0)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      plane(lines, c, 0.069, gap / 14, d * (bay / 2 - 0.043), 0, ((i - 4) * gap) / 9, true)
    for (let i = 0; i < 4; i++)
      plane(lines, c, bay / 6, 0.066, ((i - 1.5) * bay) / 4, 0, d * (gap / 2 - 0.04), true)
    for (const j of [-1, 1]) {
      plane(lines, c, 0.126, 0.461, d * (bay / 2 - 0.064), 0.004, j * (gap / 2 - 0.23), true)
      plane(lines, c, 0.46, 0.126, d * (bay / 2 - 0.23), 0.004, j * (gap / 2 - 0.064), true)
    }
  }
  const tex = canvas(256, 256, (ctx) => {
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 15
    ctx.beginPath()
    ctx.roundRect(11, 11, 234, 234, 48)
    ctx.stroke()
    ctx.font = 'bold 209px Arial'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'white'
    ctx.fillText('P', 128, 204)
  })
  const pm = new T.MeshBasicMaterial({ map: tex, color: gold, transparent: true, depthWrite: false })
  plane(lines, pm, 1.04, 1.04, 0, 0.008, 0, true)
  const grouped = batch(lines, true)
  lines.removeFromParent()
  p.add(grouped)
  const color = new T.Color(gold)
  return (g: Drive, menu: boolean, dt: number, time: number) => {
    const target =
      menu || !g.active
        ? gold
        : g.aligned
          ? 0x56ff9c
          : g.inside || (g.curb < 1.42 && Math.abs(g.car.z) < gap * 0.73)
            ? 0xffba24
            : 0xff5541
    color.setHex(target)
    c.color.lerp(color, 1 - Math.exp(-dt * 8))
    pm.color.copy(c.color)
    paint.color.copy(c.color)
    paint.opacity = (g.aligned ? 0.23 : 0.092) + 0.027 * Math.sin(time * 3.1)
    p.visible = !g.result
  }
}
function animatedCar(scene: T.Scene, car: Car) {
  const start = car.p.position.clone()
  car.p.position.set(0, 0, 0)
  const view = batch(car.p, true)
  car.p.position.copy(start)
  scene.add(view)
  car.p.removeFromParent()
  return view
}
function lights(scene: T.Scene, taxi: boolean) {
  const halo = glowMap()
  const signals = group(scene)
  const lens = new T.SpriteMaterial({
    map: halo,
    color: 0xff3411,
    transparent: true,
    opacity: 0.75,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const beam = new T.MeshBasicMaterial({
    map: halo,
    color: 0xfff0a2,
    transparent: true,
    opacity: 0.75,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const headlights = group(scene)
  for (const d of [-1, 1]) {
    const lamp = new T.Sprite(lens)
    lamp.position.set(d * 0.64, 0.813, 0.086)
    lamp.scale.set(1.05, 0.81, 1)
    signals.add(lamp)
    if (taxi) plane(headlights, beam, 2.4, 4.6, d * 0.58, 0.033, -3.6, true)
  }
  return (g: Drive, active: boolean) => {
    signals.visible = active && (g.reverse || g.braking)
    signals.position.set(g.car.x, 0, g.car.z)
    signals.rotation.y = g.car.yaw
    signals.translateZ(g.car.length / 2)
    lens.color.setHex(g.braking ? 0xff2411 : 0xfff8dd)
    lens.opacity = g.braking ? 0.86 : 0.33
    headlights.position.set(g.taxi.x, 0, g.taxi.z)
    headlights.visible = active && g.flash > 0 && Math.cos(g.flash * 21) > 0
  }
}
const cameraNames = ['Street view', 'Chase camera', 'Overhead']
export class GameView {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(38, 1, 0.08, 115)
  hero!: Car
  taxi?: Car
  people!: ReturnType<typeof crowd>
  rain!: (dt: number) => void
  guide!: ReturnType<typeof guide>
  heroModel!: T.Group
  taxiModel?: T.Group
  lamps!: ReturnType<typeof lights>
  mode = 0
  game!: Drive
  time = 0
  width = 0
  height = 0
  phase: Phase = 'menu'
  since = 0
  focus = V()
  ready = false
  escapeX = 0
  escapeZ = 0
  constructor(element: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({
      canvas: element,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.resize()
  }
  get portrait() {
    return this.width / this.height < 0.94
  }
  resize() {
    this.width = innerWidth
    this.height = innerHeight
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.7 : 1.35))
    this.renderer.setSize(this.width, this.height, false)
    this.ready = false
  }
  setup(g: Drive) {
    dispose(this.scene)
    const scene = (this.scene = new T.Scene())
    this.rain = street(scene, g.level)
    this.hero = automobile(scene, g.car, 0xf32919, 'hero', g.spec.wheelbase)
    this.taxi = g.level ? automobile(scene, g.taxi, 0xffbb27, 'taxi') : undefined
    this.heroModel = animatedCar(scene, this.hero)
    this.taxiModel = this.taxi ? animatedCar(scene, this.taxi) : undefined
    this.lamps = lights(scene, !!this.taxi)
    this.people = crowd(scene, g.level)
    this.game = g
    this.guide = guide(scene, g)
    this.ready = false
    this.mode = 0
    this.escapeX = this.escapeZ = 0
  }
  reset(g: Drive) {
    this.game = g
    this.ready = false
    this.escapeX = this.escapeZ = 0
  }
  cycle() {
    this.mode = (this.mode + 1) % 3
    return cameraNames[this.mode]
  }
  enter(phase: Phase) {
    this.phase = phase
    this.since = 0
    if (phase === 'menu' || phase === 'drive') this.ready = false
  }
  draw(dt: number) {
    const game = this.game,
      car = game.car,
      hero = this.hero,
      menu = this.phase === 'menu',
      report = this.phase === 'report'
    this.time += dt
    this.since += dt
    const time = this.time
    if (!report) {
      if (this.phase === 'flee') {
        const f = clamp(this.since / 0.85)
        this.escapeX = (-3.88 - car.x) * f * f * (3 - 2 * f)
        this.escapeZ = -4.6 * Math.max(0, this.since - 0.41) ** 2
      }
      hero.p.position.set(
        menu ? -3.2 : car.x + this.escapeX,
        0,
        menu ? (game.level === 2 ? 0.41 : -0.85) : car.z + this.escapeZ,
      )
      hero.p.rotation.y =
        this.phase === 'flee'
          ? car.yaw * (1 - clamp(this.since * 2)) + 0.4 * Math.sin(clamp(this.since / 0.82) * PI)
          : car.yaw
      for (const wheel of hero.wheels) {
        wheel.pivot.rotation.y = wheel.front
          ? Math.atan(
              Math.tan(game.steer) / (1 + (wheel.dir * 0.78 * Math.tan(game.steer)) / game.spec.wheelbase),
            )
          : 0
        wheel.rim.rotation.x = game.roll + this.escapeZ * 2.7
      }
      hero.brake.color.setHex(game.braking ? 0xff7852 : 0xe32b20)
      hero.white.color.setHex(game.reverse ? 0xffffff : 0x9ca5a6)
      if (this.taxi) {
        this.taxi.p.position.z = game.taxi.z
        this.taxi.head.color.setHex(game.flash > 0 && Math.cos(game.flash * 21) > 0 ? 0xffffef : 0xc9aa6b)
        this.taxi.wheels.forEach((w) => (w.rim.rotation.x = (game.taxi.z - 16) * 2.8))
      }
      this.heroModel.userData.refresh()
      this.taxiModel?.userData.refresh()
      this.people.update(game, time, dt, menu)
      this.rain(dt)
      this.guide(game, menu, dt, time)
    }
    if (report) this.people.refresh()
    // Clear passing traffic from the line of sight during the results orbit and photo.
    if (this.taxiModel) this.taxiModel.visible = this.phase === 'drive'
    this.lamps(game, this.phase === 'drive')
    const mobile = this.portrait,
      aspect = this.width / this.height
    const cam = this.camera,
      spot = hero.p.position
    const aim = V(spot.x, 0.73, spot.z)
    let fov = 38,
      dir = -0.89,
      dist = 7.65,
      y = 3.18,
      xOffset = 0.678,
      yOffset = 0.662
    if (menu) {
      dir += 0.042 * Math.sin(time * 0.233)
      y += 0.114 * Math.sin(0.33 * time)
      if (mobile) {
        dir = -0.794
        dist = 7.9
        fov = (2 * Math.atan(2.84 / (aspect * dist)) * 180) / PI
        xOffset = 0.49
        yOffset = 0.57
        y = 3.838
      } else {
        dist = Math.max(7.95, 12.6 / aspect)
        y += 0.24 * (dist - 7.5)
      }
      if (game.level === 2) {
        dist *= 1.1
        dir -= 0.31
      }
    } else if (report) {
      dir = -1.27 - 0.61 * Math.sin(this.since * 0.37)
      xOffset = mobile ? 0.5 : 0.704
      yOffset = mobile ? 0.225 : 0.556
      dist = 8.05
      y = 5.1
      fov = mobile ? Math.max(44, (2 * Math.atan(2.95 / (dist * aspect)) * 180) / PI) : 44
    } else {
      xOffset = 0.5
      yOffset = mobile ? 0.447 : 0.556
      aim.y = 0
      if (this.mode === 0) {
        dir = -0.986
        dist = 10.4
        y = 10.6
        fov = mobile ? 61 : 46
        aim.x += clamp(-1.25 - spot.x, -3, 3) * 0.37
        aim.z += clamp(-spot.z, -5.7, 5.7) * 0.49
        if (mobile) {
          dir = -0.224
          dist = 7.4
          y = 14.85
          aim.z += 0.73
        }
      } else if (this.mode === 1) {
        dir = hero.p.rotation.y
        dist = 7.35
        y = 5.1
        fov = mobile ? 69 : 56
        if (spot.x + Math.sin(dir) * dist > -0.25 || spot.x + Math.sin(dir) * dist < -10.5) {
          dist = 4.2
          y = 7.8
        }
        aim.y = 0.65
      } else {
        dir = 0
        dist = 0.02
        y = 16
        fov = mobile ? 59 : 51
        aim.z += clamp(-spot.z, -5.3, 5.3) * 0.65
        aim.x += clamp(-2.44 - spot.x, -2, 2) * 0.6
      }
      if (this.phase === 'flee') {
        aim.z = car.z + this.escapeZ * 0.52
        dir = -0.943
        dist = 10
        y = 7.7
      }
    }
    const end = aim.clone().add(V(Math.sin(dir) * dist, y - aim.y, Math.cos(dir) * dist))
    if (!menu && !report && end.x < -13) {
      end.y += -13 - end.x
      end.x = -13
    }
    const k = this.ready ? 1 - Math.exp(-dt * (report ? 3.5 : 9)) : 1
    this.focus.lerp(aim, k)
    cam.position.lerp(end, k)
    cam.lookAt(this.focus)
    cam.fov = smooth(cam.fov, fov, 10, this.ready ? dt : 2)
    const shake = report ? 0 : game.shake
    cam.setViewOffset(
      this.width,
      this.height,
      (0.5 - xOffset + (Math.random() - 0.5) * shake * 0.114) * this.width,
      (0.5 - yOffset + (Math.random() - 0.5) * shake * 0.135) * this.height,
      this.width,
      this.height,
    )
    this.ready = true
    this.renderer.render(this.scene, cam)
  }
  project(v: T.Vector3) {
    const a = v.clone().project(this.camera)
    return { x: ((1 + a.x) * this.width) / 2, y: ((1 - a.y) * this.height) / 2, visible: Math.abs(a.z) < 1 }
  }
}
