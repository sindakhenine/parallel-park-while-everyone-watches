import lines from './lines.json'
import cast from './cast.json'
import { ShuffleBags, browserStore, type Category } from './shuffle'
import type { Drive, EventName } from './drive'
import type { GameView } from './view'
import type { Effects } from './audio'

// A line number is shared by the caption, local MP3, tests and capture tooling.
const category = {
  tap: 'bad',
  curb: 'bad',
  stall: 'bad',
  honk: 'taxi',
  aligned: 'good',
  success: 'good',
  fail: 'flee',
} satisfies Record<string, Category>
type Reason = keyof typeof category
type Cue = { reason: Reason; expires: number }
type Caption = { id: number; speaker: number; start: number; end: number; hide: number }
const cooldown = 3.5
export class Speech {
  private buffers = new Map<number, AudioBuffer>()
  private active?: Caption
  private pending?: Cue
  private source?: AudioBufferSourceNode
  private requested = false
  private allowedAt = 0
  private nextIdle = 0
  private bags = new ShuffleBags(cast.parts, browserStore())
  private recentSpeakers: number[] = []
  private aligned = false
  constructor(
    private audio: Effects,
    private view: GameView,
    private bubble: HTMLElement,
  ) {}
  load() {
    const ctx = this.audio.ctx
    if (!ctx || this.requested) return
    this.requested = true
    // Decode once, after audio has been unlocked by the player's gesture.
    void Promise.all(
      lines.map(async (_, i) => {
        const filename = String(i + 1).padStart(2, '0') + '.mp3'
        const res = await fetch(import.meta.env.BASE_URL + 'audio/voices/' + filename + '?v=cast32')
        if (!res.ok) throw Error('Voice asset unavailable: ' + filename)
        this.buffers.set(i + 1, await ctx.decodeAudioData(await res.arrayBuffer()))
      }),
    )
      .then(() => {
        this.bubble.dataset.loaded = String(this.buffers.size)
      })
      .catch(() => {
        this.bubble.dataset.loaded = 'incomplete'
        this.requested = false
      })
  }
  reset(level: number) {
    this.source?.stop()
    this.source = undefined
    this.audio.duckUntil = 0
    this.pending = this.active = undefined
    this.bubble.hidden = true
    this.view.people.gesture(-1, 0)
    this.nextIdle = [3.45, 2.1, 1.66][level]
    this.aligned = false
  }
  private queue(reason: Reason) {
    const t = this.audio.ctx?.currentTime ?? 0
    const terminal = reason === 'success' || reason === 'fail'
    if (!terminal && this.pending && reason === 'stall') return
    this.pending = { reason, expires: terminal ? Infinity : t + (reason === 'aligned' ? 1 : 2.4) }
  }
  react(event: EventName) {
    if (event === 'watch') return
    this.queue(event)
    this.nextIdle = this.view.game.t + 6.4
  }
  update(game: Drive) {
    const ctx = this.audio.ctx
    if (!ctx || this.view.phase === 'menu') return
    const now = ctx.currentTime
    if (!game.result && game.active) {
      if (
        game.aligned &&
        !this.aligned &&
        Math.abs(game.speed) > 0.5 &&
        !game.bumps &&
        now >= this.allowedAt
      ) {
        this.queue('aligned')
      }
      this.aligned = game.aligned
      if (!game.aligned && game.t >= this.nextIdle) {
        this.queue('stall')
        this.nextIdle = game.t + 7.25
      }
    }
    const cue = this.pending
    if (
      cue &&
      (now > cue.expires ||
        (cue.reason === 'aligned' && !game.aligned) ||
        (game.aligned && (category[cue.reason] === 'bad' || category[cue.reason] === 'taxi')))
    )
      this.pending = undefined
    if (this.pending && now >= this.allowedAt) {
      const { reason } = this.pending
      this.bags.play(category[reason], (id) => {
        const buffer = this.buffers.get(id)
        if (!buffer) return false
        const speaker = this.chooseSpeaker(id)
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.connect(this.audio.master)
        source.start(now)
        this.source = source
        const end = now + buffer.duration
        this.allowedAt = Math.max(now + cooldown, end + 0.14)
        this.audio.duckUntil = end
        this.active = { id, speaker, start: now, end, hide: Math.max(now + 2.55, end + 0.18) }
        this.recentSpeakers = [speaker, ...this.recentSpeakers.filter((i) => i !== speaker)].slice(0, 4)
        this.pending = undefined
        this.bubble.textContent = lines[id - 1]
        this.bubble.dataset.line = String(id)
        this.bubble.dataset.reason = reason
        this.bubble.dataset.speaker = String(speaker)
        this.bubble.hidden = false
        return true
      })
    }
    const a = this.active
    if (a && now >= a.hide) {
      this.bubble.hidden = true
      this.active = undefined
    } else if (a) this.bubble.hidden = false
    this.view.people.gesture(a && now < a.end ? a.speaker : -1, a ? now - a.start : 0)
  }
  private chooseSpeaker(id: number) {
    const { width, height, people, portrait } = this.view
    const female = cast.female.includes(cast.parts[id - 1])
    const ranked = people.people.map((w) => {
      const { x, y, visible } = this.view.project(w.pos)
      const inFrame = visible && x > 90 && x < width - 75 && y > height * 0.17 && y < height * 0.7
      const last = this.recentSpeakers.indexOf(w.i)
      const recency = last < 0 ? 0 : [1000, 12, 8, 4][last]
      const score =
        (inFrame ? 20 : 0) +
        (w.weight > 0.25 ? 4 : 0) +
        (w.lady === female ? 6 : 0) -
        recency +
        (id === 6 && w.i % 4 === 0 ? 2 : 0) -
        Math.abs(x / width - (portrait ? 0.72 : 0.69)) * 4
      return { i: w.i, score }
    })
    return ranked.sort((a, b) => b.score - a.score)[0].i
  }
  position() {
    const a = this.active
    if (!a) return
    const { width, height, portrait, phase, people } = this.view
    const pt = this.view.project(people.people[a.speaker].pos)
    const report = phase === 'report'
    const minY = report ? 10 : height < 540 ? 88 : width < 900 ? 151 : Math.min(height * 0.14, 134)
    const maxY = report && portrait ? height * 0.22 : height * 0.7
    const half = this.bubble.offsetWidth / 2 + 10
    const h = this.bubble.offsetHeight + 6
    const minX = report && !portrait ? Math.max(half, width * 0.49) : half
    const x = Math.max(minX, Math.min(width - half, pt.visible ? pt.x : width * 0.7))
    let y = Math.max(minY + h, Math.min(maxY, pt.y - 15))
    if (report && portrait) y = h + 9
    if (!pt.visible || pt.x < 0 || pt.x > width || pt.y < 0 || pt.y > height) y = minY + h
    this.bubble.style.left = x + 'px'
    this.bubble.style.top = y + 'px'
    this.bubble.style.setProperty(
      '--tail',
      Math.min(76, Math.max(12, 44 + ((pt.x - x) * 100) / (2 * half))) + '%',
    )
  }
}
