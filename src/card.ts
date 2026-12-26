import * as T from 'three'
import { Drive, verdicts } from './drive'
import type { GameView } from './view'
export function elapsed(t: number) {
  const tenths = Math.floor(t * 10)
  return (
    Math.floor(tenths / 600) +
    ':' +
    String(Math.floor(tenths / 10) % 60).padStart(2, '0') +
    '.' +
    (tenths % 10)
  )
}
export function stats(g: Drive) {
  return [
    ['Time', elapsed(g.t)],
    ['Curb distance', Math.round(g.curb * 100) + ' cm'],
    ['Bumper taps', String(g.bumps)],
    ['Witnesses judging you', String(g.judging)],
    ['Peak shame', Math.floor(g.shame) + '%'],
  ]
}
export const outcome = (g: Drive) => (g.result === 'fail' ? 'FLED THE SCENE' : 'PARKING COMPLETE')
export const id = (g: Drive) => 'STREET 0' + (g.level + 1) + ' / 03'
export const gradeColor = (g: Drive) =>
  g.result === 'fail' ? '#c33028' : g.grade === 'D-' || g.grade === 'C' ? '#af6118' : '#14725b'
export function download(view: GameView) {
  const g = view.game
  const paper = document.createElement('canvas')
  paper.width = 1080
  paper.height = 1350
  const ctx = paper.getContext('2d')!
  const ink = '#121b29',
    white = '#fff7e6'
  ctx.fillStyle = white
  ctx.fillRect(0, 0, 1080, 1350)
  const { renderer } = view,
    cam = new T.PerspectiveCamera(36, 1080 / 494, 0.08, 110)
  const pos = view.hero.p.position
  cam.position.copy(pos).add(new T.Vector3(-5.66, 3.55, 4.27))
  cam.lookAt(pos.x, 0.858, pos.z)
  const ratio = renderer.getPixelRatio()
  renderer.setPixelRatio(1)
  renderer.setSize(1080, 494, false)
  renderer.render(view.scene, cam)
  ctx.drawImage(renderer.domElement, 0, 0)
  renderer.setPixelRatio(ratio)
  renderer.setSize(view.width, view.height, false)
  renderer.render(view.scene, view.camera)
  function write(
    txt: string,
    x: number,
    y: number,
    font: string,
    col = ink,
    align: CanvasTextAlign = 'left',
    max = 964,
  ) {
    ctx.fillStyle = col
    ctx.font = font
    ctx.textAlign = align
    ctx.fillText(txt, x, y, max)
  }
  ctx.fillStyle = '#ffcb30'
  ctx.fillRect(0, 494, 1080, 69)
  write(outcome(g), 58, 539, '800 31px Barlow')
  write(id(g), 1022, 539, '800 31px Barlow', ink, 'right')
  write('PUBLIC PARKING', 54, 673, '89px Anton')
  write('REPORT CARD', 54, 771, '89px Anton')
  ctx.save()
  ctx.translate(884, 694)
  ctx.rotate(0.12)
  ctx.strokeStyle = gradeColor(g)
  ctx.lineWidth = 7
  ctx.strokeRect(-106, -91, 212, 182)
  write(g.grade, 0, 55, '132px Anton', gradeColor(g), 'center')
  ctx.restore()
  write(g.spec.name, 58, 837, '800 44px Barlow')
  const rows = stats(g)
  for (const [i, [k, v]] of rows.entries()) {
    const y = 860 + i * 63
    ctx.fillStyle = ink
    ctx.fillRect(58, y, 964, i ? 1 : 4)
    write(k, 58, y + 45, '500 37px Barlow')
    write(v, 1022, y + 45, '800 37px Barlow', ink, 'right')
  }
  ctx.fillStyle = ink
  ctx.fillRect(58, 1175, 964, 4)
  write(verdicts[g.grade], 58, 1234, '800 42px Barlow')
  ctx.fillStyle = ink
  ctx.fillRect(0, 1256, 1080, 94)
  write('PARALLEL PARK WHILE EVERYONE WATCHES', 540, 1297, '800 35px "Barlow Condensed"', '#ffcb30', 'center')
  write('Built by Sinda | fistbump.world', 540, 1330, '500 25px Barlow', white, 'center')
  const a = document.createElement('a')
  a.href = paper.toDataURL('image/png')
  a.download = 'parking-report-' + (g.level + 1) + '.png'
  a.click()
}
