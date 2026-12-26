import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export type Paint = T.Material | number | string
export type Parent = T.Object3D
export const PI = Math.PI
export const tau = PI * 2
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function group(p: Parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
export function canvas(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const e = document.createElement('canvas')
  e.width = w
  e.height = h
  paint(e.getContext('2d')!)
  const t = new T.CanvasTexture(e)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const mats = new Map<string | number, T.Material>()
export function mat(color: Paint) {
  if (typeof color === 'object') return color
  if (!mats.has(color)) mats.set(color, new T.MeshLambertMaterial({ color }))
  return mats.get(color)!
}
export const shiny = (color: number, shine = 45, specular = 0x555555) =>
  new T.MeshPhongMaterial({ color, specular, shininess: shine })
export const lit = (color: number) => new T.MeshBasicMaterial({ color })
export const ink = 0x192132
const cube = new T.BoxGeometry()
const cyl = new T.CylinderGeometry(1, 1, 1, 12)
const ball = new T.IcosahedronGeometry(1, 1)
const clump = new T.IcosahedronGeometry(1, 0)
const sheet = new T.PlaneGeometry()
const rounds = new Map<string, T.BufferGeometry>()
export function mesh(p: Parent, geo: T.BufferGeometry, col: Paint, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat(col))
  m.position.set(x, y, z)
  p.add(m)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
export function box(
  p: Parent,
  col: Paint,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0,
) {
  if (r) {
    const key = [w, h, d, r].join()
    if (!rounds.has(key)) rounds.set(key, new RoundedBoxGeometry(w, h, d, 1, r))
    return mesh(p, rounds.get(key)!, col, x, y, z)
  }
  const m = mesh(p, cube, col, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function sphere(
  p: Parent,
  col: Paint,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rough = false,
) {
  const m = mesh(p, rough ? clump : ball, col, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function cylinder(p: Parent, col: Paint, r: number, h: number, x: number, y: number, z: number) {
  const m = mesh(p, cyl, col, x, y, z)
  m.scale.set(r, h, r)
  return m
}
export function rod(p: Parent, col: Paint, r: number, a: T.Vector3, b: T.Vector3) {
  const v = b.clone().sub(a),
    m = cylinder(p, col, r, v.length(), 0, 0, 0)
  m.position.copy(a).lerp(b, 0.5)
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return m
}
export function plane(
  p: Parent,
  col: Paint,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  floor = false,
) {
  const m = mesh(p, sheet, col, x, y, z)
  m.castShadow = false
  if (floor) m.rotation.x = -PI / 2
  m.scale.set(w, h, 1)
  return m
}
export function quad(p: Parent, col: Paint, ...pts: number[][]) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 1, 2, 2, 3, 0])
  geo.computeVertexNormals()
  const m = mesh(p, geo, col)
  m.material.side = T.DoubleSide
  return m
}
export function label(
  p: Parent,
  text: string,
  font: string,
  fg: string,
  bg: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  const t = canvas(Math.round((128 * w) / h), 128, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, c.canvas.width, 128)
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = font
    c.fillText(text, c.canvas.width / 2, 64, c.canvas.width * 0.93)
  })
  return plane(p, new T.MeshBasicMaterial({ map: t }), w, h, x, y, z)
}
const ao = canvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 2, 64, 64, 64)
  g.addColorStop(0, 'rgba(20,12,30,.74)')
  g.addColorStop(0.54, 'rgba(24,16,30,.49)')
  g.addColorStop(1, 'rgba(25,16,28,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const shade = new T.MeshBasicMaterial({ map: ao, transparent: true, depthWrite: false })
export function shadow(p: Parent, x: number, y: number, z: number, w: number, d: number) {
  return plane(p, shade, w, d, x, y, z, true)
}
export function glowMap() {
  return canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.19, '#ffffff90')
    g.addColorStop(0.5, '#ffffff29')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
// Batch procedural parts while keeping their original transform trees for animation.
export function batch(root: Parent, dynamic = false) {
  const all = new Map<string, T.Mesh[]>()
  const unlit = lit(0xffffff)
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return
    const col =
      o.material.side === T.FrontSide && !o.material.map && o.material.color && !o.material.transparent
    const light = col && !dynamic && o.material.isMeshBasicMaterial
    const solid = col && (o.material.isMeshLambertMaterial || (!dynamic && o.material.isMeshPhongMaterial))
    const key = o.geometry.uuid + (solid ? 'solid' : light ? 'unlit' : o.material.uuid)
    if (!all.has(key)) all.set(key, [])
    all.get(key)!.push(o)
  })
  const container = new T.Group()
  const updates: (() => void)[] = []
  const inverse = new T.Matrix4().copy(root.matrixWorld).invert(),
    local = new T.Matrix4()
  for (const [key, items] of all) {
    const first = items[0],
      solid = key.endsWith('solid'),
      light = key.endsWith('unlit')
    const inst = new T.InstancedMesh(
      first.geometry,
      solid ? mat(0xffffff) : light ? unlit : first.material,
      items.length,
    )
    if (dynamic) {
      inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
      inst.frustumCulled = false
    }
    inst.castShadow = first.castShadow && !light
    inst.receiveShadow = true
    items.forEach((m, i) => {
      if (solid || light) inst.setColorAt(i, (m.material as T.MeshLambertMaterial).color)
    })
    container.add(inst)
    function refresh() {
      items.forEach((o, i) => inst.setMatrixAt(i, local.multiplyMatrices(inverse, o.matrixWorld)))
      inst.instanceMatrix.needsUpdate = true
    }
    refresh()
    if (dynamic) updates.push(refresh)
  }
  if (dynamic)
    container.userData.refresh = () => {
      root.updateMatrixWorld(true)
      updates.forEach((f) => f())
    }
  return container
}
export function dispose(root: T.Object3D) {
  const used = new Set<T.Material>(),
    builtins = new Set([cube, cyl, ball, clump, sheet, ...rounds.values()])
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose()
    if (o instanceof T.Mesh || o instanceof T.Sprite) {
      if (o instanceof T.Mesh && !builtins.has(o.geometry)) o.geometry.dispose()
      if (!used.has(o.material)) {
        used.add(o.material)
        if (o.material.map && o.material.map !== ao) o.material.map.dispose()
        if (o.material !== shade && ![...mats.values()].includes(o.material)) o.material.dispose()
      }
    }
    if (o instanceof T.DirectionalLight) o.shadow.dispose()
  })
}
