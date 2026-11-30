let ctx: AudioContext | null = null
let enabled = true

export const setSoundEnabled = (on: boolean) => {
  enabled = on
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.08) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  const t = ctx.currentTime + start
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

function play(fn: () => void) {
  if (!enabled) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    fn()
  } catch {
    /* audio unavailable */
  }
}

export const sfx = {
  tap: () => play(() => tone(660, 0, 0.06, 'triangle', 0.05)),
  tick: () => play(() => tone(1200, 0, 0.04, 'square', 0.025)),
  correct: () =>
    play(() => {
      tone(784, 0, 0.12, 'triangle')
      tone(1047, 0.09, 0.22, 'triangle')
    }),
  wrong: () =>
    play(() => {
      tone(220, 0, 0.18, 'sawtooth', 0.05)
      tone(165, 0.12, 0.25, 'sawtooth', 0.05)
    }),
  ping: () =>
    play(() => {
      tone(880, 0, 0.1)
      tone(1320, 0.1, 0.18)
    }),
  win: () => play(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.07))),
  lose: () => play(() => [392, 330, 262].forEach((f, i) => tone(f, i * 0.15, 0.35, 'sine', 0.06))),
  go: () => play(() => tone(988, 0, 0.25, 'triangle', 0.08)),
}
