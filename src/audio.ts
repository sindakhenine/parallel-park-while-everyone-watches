import type { Drive, EventName } from './drive'
export class Effects {
  ctx?: AudioContext
  master!: GainNode
  effects!: GainNode
  duckUntil = 0
  engine!: OscillatorNode
  motor!: GainNode
  noise!: AudioBuffer
  ambience!: GainNode
  filter!: BiquadFilterNode
  muted = false
  beepAt = 0
  chatterAt = 0
  start() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    this.master = c.createGain()
    this.master.gain.value = this.muted ? 0 : 0.94
    this.master.connect(c.destination)
    this.effects = c.createGain()
    this.effects.gain.value = 0.38
    this.effects.connect(this.master)
    if (c.state === 'suspended' && !(c instanceof OfflineAudioContext)) void c.resume()
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.engine = c.createOscillator()
    this.engine.type = 'triangle'
    this.engine.frequency.value = 45
    this.motor = c.createGain()
    this.motor.gain.value = 0
    this.engine.connect(this.motor).connect(this.effects)
    this.engine.start()
    const src = c.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    this.ambience = c.createGain()
    this.ambience.gain.value = 0
    this.filter = c.createBiquadFilter()
    src.connect(this.filter).connect(this.ambience).connect(this.effects)
    src.start()
  }
  mute() {
    this.muted = !this.muted
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.94, this.ctx.currentTime, 0.009)
  }
  sound(hz: number, end: number, len: number, amp: number, type: OscillatorType | 'noise', q = 1, delay = 0) {
    const c = this.ctx
    if (!c || this.muted) return
    const t = c.currentTime + delay,
      g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(amp, t + Math.min(0.036, len * 0.18))
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    g.connect(this.effects)
    const src = type === 'noise' ? c.createBufferSource() : c.createOscillator()
    let pitch: AudioParam
    if (src instanceof AudioBufferSourceNode) {
      src.buffer = this.noise
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      src.connect(filter).connect(g)
      pitch = filter.frequency
    } else {
      src.type = type as OscillatorType
      src.connect(g)
      pitch = src.frequency
    }
    pitch.setValueAtTime(hz, t)
    pitch.exponentialRampToValueAtTime(end, t + len)
    src.start(t)
    src.stop(t + len)
  }
  play(e: EventName) {
    switch (e) {
      case 'tap':
        this.sound(142, 39, 0.33, 0.79, 'sine')
        this.sound(560, 113, 0.22, 0.71, 'noise')
        this.sound(450, 1360, 0.71, 0.29, 'noise', 3, 0.11)
        this.sound(720, 1640, 0.54, 0.24, 'noise', 6, 0.15)
        break
      case 'curb':
        this.sound(1254, 228, 0.49, 0.58, 'noise', 3)
        this.sound(303, 81, 0.32, 0.11, 'triangle')
        break
      case 'watch':
        this.sound(344, 720, 0.81, 0.21, 'noise', 7)
        break
      case 'honk':
        for (const h of [412, 513]) {
          this.sound(h * 1.03, h, 0.58, 0.128, 'sawtooth')
          this.sound(h, h - 0.8, 0.6, 0.136, 'sine')
          this.sound(h * 1.02, h, 0.28, 0.105, 'sawtooth', 1, 0.33)
        }
        break
      case 'success':
        for (const [h, a] of [
          [1210, 0.27],
          [2948, 0.088],
          [5520, 0.044],
        ])
          this.sound(h, h - 2, 1.5, a, 'sine')
        break
      case 'fail':
        this.sound(338, 53, 1.5, 0.22, 'sawtooth')
        this.sound(342, 49, 1.46, 0.13, 'triangle')
        this.sound(89, 210, 1.12, 0.25, 'noise', 1, 0.38)
    }
  }
  update(game: Drive, running: boolean) {
    const c = this.ctx
    if (!c) return
    const now = c.currentTime
    this.effects.gain.setTargetAtTime(now < this.duckUntil ? 0.24 : 0.42, now, 0.04)
    this.motor.gain.setTargetAtTime(running ? 0.072 : 0, now, 0.08)
    this.engine.frequency.setTargetAtTime(
      45 + Math.abs(game.speed) * 13 + Math.sin(now * 13) * 0.85,
      now,
      0.067,
    )
    this.filter.frequency.setTargetAtTime([443, 4300, 890][game.level], now, 0.08)
    this.ambience.gain.setTargetAtTime(running ? [0.051, 0.042, 0.043][game.level] : 0, now, 0.11)
    if (!running) return
    if (game.reverse && now > this.beepAt) {
      this.beepAt = now + 0.9
      this.sound(935, 922, 0.184, 0.073, 'sine')
    }
    if (game.level !== 1 && now > this.chatterAt) {
      this.chatterAt = now + 0.16 + Math.random() * 0.52
      this.sound(
        270 + Math.random() * 230,
        490 + Math.random() * 320,
        0.58,
        game.level ? 0.061 : 0.042,
        'noise',
        8,
      )
    }
  }
}
