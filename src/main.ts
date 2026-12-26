import './style.css'
import { Drive, streets, clamp, verdicts } from './drive'
import type { Control, EventName } from './drive'
import { GameView } from './view'
import { Effects } from './audio'
import { Speech } from './speech'
import { stats, elapsed, download, gradeColor, id, outcome } from './card'

const $ = (id: string) => document.getElementById(id)!
const show = (id: string, visible: boolean) => ($(id).hidden = !visible)
const txt = (id: string, s: string) => {
  if ($(id).textContent !== s) $(id).textContent = s
}
const view = new GameView($('street') as HTMLCanvasElement)
const audio = new Effects()
const speech = new Speech(audio, view, $('bubble'))
const instructions = $('instructions') as HTMLDialogElement
const pressed = new Set<string>()
let game: Drive
let note = '',
  noteEnds = 0,
  level = 0
let last = performance.now(),
  accumulator = 0
const controls = (): Control => ({
  gas: +(pressed.has('KeyW') || pressed.has('ArrowUp')) - +(pressed.has('KeyS') || pressed.has('ArrowDown')),
  steer:
    +(pressed.has('KeyA') || pressed.has('ArrowLeft')) - +(pressed.has('KeyD') || pressed.has('ArrowRight')),
  brake: pressed.has('Space'),
})
function notice(s: string, duration = 1.5) {
  note = s
  noteEnds = game.t + duration
}
function onEvent(e: EventName) {
  audio.play(e)
  speech.react(e)
  switch (e) {
    case 'tap':
      notice('Bumper tap   +15%')
      break
    case 'curb':
      notice('Curb scrape   +8%')
      break
    case 'honk':
      notice('Taxi honk   +6%')
      break
    case 'fail':
      release()
      show('fled', true)
      show('hud', false)
      show('bubble', false)
      show('utilities', false)
      view.enter('flee')
      break
    case 'success':
      report()
      break
  }
}
function release() {
  pressed.clear()
  document.querySelectorAll('.down').forEach((el) => el.classList.remove('down'))
}
function screen(menu: boolean) {
  release()
  game = new Drive(level, onEvent)
  if (view.game?.level === level) view.reset(game)
  else view.setup(game)
  view.enter(menu ? 'menu' : 'drive')
  speech.reset(level)
  noteEnds = 0
  accumulator = 0
  document.body.classList.toggle('playing', !menu)
  show('menu', menu)
  show('hud', !menu)
  show('report', false)
  show('fled', false)
  show('bubble', false)
  show('utilities', true)
  show('camera', !menu)
  show('reset', !menu)
  txt('street-idx', id(game))
  txt('street-no', 'Street 0' + (level + 1))
  txt('level', game.spec.name)
  txt('street-title', game.spec.name)
  txt('difficulty', game.spec.difficulty)
  $('difficulty').style.color = ['#75e7aa', '#ffcb30', '#ff8674'][level]
  if (!menu) {
    audio.start()
    speech.load()
    hud()
  }
  view.draw(0)
  last = performance.now()
}
function report() {
  release()
  view.enter('report')
  for (const name of ['fled', 'hud', 'utilities', 'bubble']) show(name, false)
  show('report', true)
  txt('outcome', outcome(game))
  txt('grade', game.grade)
  txt('card-id', id(game))
  txt('card-place', game.spec.name)
  $('grade').style.color = gradeColor(game)
  $('stats').replaceChildren(
    ...stats(game).map(([k, v]) => {
      const row = document.createElement('div'),
        b = document.createElement('b')
      b.textContent = v
      row.append(k, b)
      return row
    }),
  )
  txt('verdict', verdicts[game.grade])
  $('report').scrollTop = 0
}
function hud() {
  txt('timer', elapsed(game.t))
  txt('distance', game.near ? Math.round(game.curb * 100) + ' cm' : '-- cm')
  txt('percent', Math.floor(game.shame) + '%')
  $('fill').style.transform = 'scaleX(' + game.shame / 100 + ')'
  $('fill').style.background = game.shame > 70 ? '#ff5744' : '#ffcb30'
  show('hold', game.held > 0)
  $('progress').style.transform = 'scaleX(' + game.held + ')'
  const guidance = game.aligned
    ? 'Hold still for one second'
    : game.inside
      ? 'Straighten the car'
      : game.t < 5
        ? 'Reverse into the painted bay'
        : ''
  txt('status', noteEnds > game.t ? note : guidance)
}
function playFrame(now: number) {
  const dt = clamp((now - last) / 1000, 0, 0.1)
  last = now
  if (!instructions.open && !document.hidden) {
    if (view.phase === 'drive') {
      accumulator += dt
      const u = controls()
      while (accumulator >= 1 / 120 && !game.result) {
        game.step(u, 1 / 120)
        accumulator -= 1 / 120
      }
      hud()
    }
    if (view.phase === 'flee' && view.since > 1.92) report()
    speech.update(game)
    audio.update(game, view.phase === 'drive')
    view.draw(dt)
    speech.position()
  }
  requestAnimationFrame(playFrame)
}
function select(delta: number) {
  level = (level + delta + streets.length) % streets.length
  screen(true)
}
$('prev').onclick = () => select(-1)
$('next').onclick = () => select(1)
$('start').onclick = () => screen(false)
$('continue').onclick = () => {
  level = (level + 1) % 3
  screen(false)
}
$('reset').onclick = $('retry').onclick = () => screen(false)
$('camera').onclick = () => notice(view.cycle(), 1.1)
$('download').onclick = () => download(view)
$('mute').onclick = () => {
  audio.mute()
  $('mute').classList.toggle('muted', audio.muted)
  $('mute').setAttribute('aria-label', audio.muted ? 'Enable sound' : 'Mute sound')
}
$('help').onclick = () => {
  release()
  audio.update(game, false)
  instructions.querySelector<HTMLElement>('.home')!.hidden = view.phase === 'menu'
  if (audio.ctx?.state === 'running') void audio.ctx.suspend()
  instructions.showModal()
}
instructions.onclose = () => {
  if (audio.ctx?.state === 'suspended' && !document.hidden) void audio.ctx.resume()
  last = performance.now()
}
document.querySelectorAll('.home').forEach((el) =>
  el.addEventListener('click', () => {
    instructions.close()
    screen(true)
  }),
)
for (const el of [instructions.querySelector('.close')!, $('resume')])
  el.addEventListener('click', () => instructions.close())
document.addEventListener('keydown', (e) => {
  if (instructions.open || e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.code
  if (view.phase === 'menu') {
    if (k === 'ArrowLeft' || k === 'ArrowRight') select(k === 'ArrowLeft' ? -1 : 1)
    if (k === 'Enter' && document.activeElement === document.body) screen(false)
    return
  }
  if (k === 'KeyR' && !e.repeat) {
    screen(false)
    return
  }
  if (view.phase !== 'drive') return
  if (k === 'KeyC' && !e.repeat) $('camera').click()
  if (k === 'Escape') $('help').click()
  if (k.startsWith('Arrow') || k === 'Space' || ['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(k)) {
    e.preventDefault()
    pressed.add(k)
  }
})
document.addEventListener('keyup', (e) => pressed.delete(e.code))
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
  b.onpointerdown = (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    pressed.add(b.dataset.key!)
    b.classList.add('down')
  }
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      () => {
        pressed.delete(b.dataset.key!)
        b.classList.remove('down')
      }
  b.oncontextmenu = (e) => e.preventDefault()
}
window.addEventListener('blur', release)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    release()
    audio.update(game, false)
    if (audio.ctx?.state === 'running') void audio.ctx.suspend()
  } else if (!instructions.open && audio.ctx?.state === 'suspended') void audio.ctx.resume()
  last = performance.now()
})
window.addEventListener('resize', () => {
  view.resize()
  view.draw(0)
})
await Promise.all([
  document.fonts.load('bold 96px "Barlow Condensed"'),
  document.fonts.load('96px Anton'),
  document.fonts.load('42px Yellowtail'),
])
screen(true)
if (import.meta.env.DEV && location.search === '?test')
  Object.assign(window, {
    simulation: {
      view,
      get game() {
        return game
      },
      controls,
      audio,
      speech,
    },
  })
requestAnimationFrame(playFrame)
