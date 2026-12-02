/**
 * Synthesised ambient soundscape (no audio files): a slow evolving pad plus sparse glassy chimes,
 * routed through a low-pass filter. Starts muted; toggling fades in/out. muffle() closes the filter.
 */
class Ambient {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private lp!: BiquadFilterNode
  private chimeTimer = 0
  private playing = false
  private muffled = false

  get isPlaying() { return this.playing }

  private build() {
    const AC = window.AudioContext || (window as any).webkitAudioContext
    const ctx: AudioContext = new AC()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.lp = ctx.createBiquadFilter()
    this.lp.type = "lowpass"
    this.lp.frequency.value = 2400
    this.lp.Q.value = 0.4

    // feedback delay as a cheap reverb
    const delay = ctx.createDelay(1.5)
    delay.delayTime.value = 0.43
    const fb = ctx.createGain()
    fb.gain.value = 0.42
    const wet = ctx.createGain()
    wet.gain.value = 0.5
    delay.connect(fb).connect(delay)
    this.lp.connect(this.master)
    this.lp.connect(delay)
    delay.connect(wet).connect(this.master)
    this.master.connect(ctx.destination)

    // pad: Amaj9-ish stack of detuned sines with slow tremolo
    const notes = [55, 110, 164.81, 220, 277.18, 329.63, 415.3, 493.88]
    notes.forEach((f, i) => {
      for (const det of [-6, 5]) {
        const o = ctx.createOscillator()
        o.type = i % 3 === 0 ? "triangle" : "sine"
        o.frequency.value = f
        o.detune.value = det
        const g = ctx.createGain()
        g.gain.value = 0.028 / (1 + i * 0.25)
        const lfo = ctx.createOscillator()
        lfo.frequency.value = 0.05 + Math.random() * 0.12
        const lg = ctx.createGain()
        lg.gain.value = g.gain.value * 0.7
        lfo.connect(lg).connect(g.gain)
        o.connect(g).connect(this.lp)
        o.start()
        lfo.start()
      }
    })
  }

  private chime() {
    if (!this.ctx || !this.playing) return
    const ctx = this.ctx
    const scale = [659.25, 739.99, 880, 987.77, 1108.73, 1318.51, 1479.98]
    const f = scale[Math.floor(Math.random() * scale.length)]
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = "sine"
    o.frequency.value = f
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2)
    o.connect(g).connect(this.lp)
    o.start(t)
    o.stop(t + 3.4)
    this.chimeTimer = window.setTimeout(() => this.chime(), 2200 + Math.random() * 4200)
  }

  /** returns true if now playing */
  async toggle(): Promise<boolean> {
    if (!this.ctx) this.build()
    const ctx = this.ctx!
    if (ctx.state === "suspended") await ctx.resume()
    this.playing = !this.playing
    const t = ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setValueAtTime(this.master.gain.value, t)
    this.master.gain.linearRampToValueAtTime(this.playing ? 0.9 : 0, t + (this.playing ? 2.2 : 0.8))
    clearTimeout(this.chimeTimer)
    if (this.playing) this.chimeTimer = window.setTimeout(() => this.chime(), 900)
    return this.playing
  }

  muffle(on: boolean) {
    this.muffled = on
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.lp.frequency.cancelScheduledValues(t)
    this.lp.frequency.setValueAtTime(this.lp.frequency.value, t)
    this.lp.frequency.linearRampToValueAtTime(this.muffled ? 260 : 2400, t + 1.2)
  }
}

export const ambient = new Ambient()
