// Everything is synthesised: beds of filtered noise, plucked strings, one drum.
const midi = (n) => 440 * 2 ** ((n - 69) / 12)
const NIGHT = [50, 57, 58, 62, 63, 67, 69, 70, 74] // hirajoshi on D
const DAWN = [50, 57, 59, 62, 64, 66, 69, 71, 74]

// one bed per scene: filter type, frequency, q, gain, swell rate, swell depth
const BEDS = [
  ['bandpass', 118, 9, 0.35, 0.05, 0.1], // lamp hum
  ['lowpass', 210, 0.7, 0.62, 0.3, 0.25], // tyres
  ['bandpass', 520, 0.8, 0.13, 0.11, 0.6], // wind over snow
  ['lowpass', 620, 0.5, 0.34, 0.19, 0.75], // water
  ['bandpass', 260, 1.4, 0.34, 0.08, 0.7], // high wind
  ['bandpass', 900, 0.4, 0.07, 0.06, 0.5], // open air
]

export function createAudio() {
  const ctx = new AudioContext()
  const rate = ctx.sampleRate
  const out = ctx.createGain()
  out.gain.value = 0
  const limit = ctx.createDynamicsCompressor()
  out.connect(limit).connect(ctx.destination)

  const buffer = (sec, ch, fill) => {
    const b = ctx.createBuffer(ch, sec * rate, rate)
    for (let c = 0; c < ch; c++) fill(b.getChannelData(c))
    return b
  }
  const noise = buffer(5, 2, (d) => { let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = l * 0.6 + (Math.random() * 2 - 1) * 0.4 })
  const hall = ctx.createConvolver()
  hall.buffer = buffer(4.5, 2, (d) => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2 })
  const wet = ctx.createGain()
  wet.gain.value = 0.5
  hall.connect(wet).connect(out)

  const beds = BEDS.map(([type, f, q, , swell, depth]) => {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = f
    filter.Q.value = q
    const breath = ctx.createGain()
    breath.gain.value = 1 - depth / 2
    const lfo = ctx.createOscillator(), amt = ctx.createGain()
    lfo.frequency.value = swell
    amt.gain.value = depth / 2
    lfo.connect(amt).connect(breath.gain)
    const level = ctx.createGain()
    level.gain.value = 0
    src.connect(filter).connect(breath).connect(level).connect(out)
    src.start(0, Math.random() * 4)
    lfo.start()
    return { level, filter, f }
  })

  // a plucked string (Karplus-Strong), one buffer per pitch
  const strings = {}
  const string = (n) => (strings[n] ??= buffer(3.2, 1, (d) => {
    const p = Math.round(rate / midi(n))
    let last = 0
    for (let i = 0; i < p; i++) d[i] = last = last * 0.55 + (Math.random() * 2 - 1) * 0.45
    for (let i = p; i < d.length; i++) d[i] = (d[i - p] * 0.5 + d[i - p + 1] * 0.5) * 0.9965
  }))
  const pluck = (n, gain, when = 0) => {
    const s = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner()
    s.buffer = string(n)
    g.gain.value = gain
    pan.pan.value = Math.random() * 0.9 - 0.45
    s.connect(g).connect(pan)
    pan.connect(out)
    pan.connect(hall)
    s.start(ctx.currentTime + when)
  }

  let scene = 0, on = false, step = 4, timer
  const play = () => {
    timer = setTimeout(play, 1900 + Math.random() * 3600)
    if (!on || document.hidden) return
    const scale = scene === 5 ? DAWN : NIGHT
    step = Math.max(0, Math.min(scale.length - 1, step + Math.round(Math.random() * 5 - 2.5)))
    pluck(scale[step], 0.34)
    if (Math.random() < 0.35) pluck(scale[Math.max(0, step - 3)] - 12, 0.3, 0.02 + Math.random() * 0.5)
  }

  return {
    toggle(v) {
      on = v
      ctx.resume()
      out.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, v ? 0.6 : 0.15)
      if (v && !timer) timer = setTimeout(play, 1200)
    },
    scene(i) { scene = i },
    bed(i, amount, push) {
      beds.forEach((b, k) => {
        b.level.gain.setTargetAtTime(k === i ? BEDS[k][3] * amount * (1 + push * 0.8) : 0, ctx.currentTime, 0.25)
        b.filter.frequency.setTargetAtTime(b.f * (1 + (k === i ? push * 0.6 : 0)), ctx.currentTime, 0.2)
      })
    },
    click() {
      const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter()
      s.buffer = noise
      f.type = 'bandpass'
      f.frequency.value = 2300
      f.Q.value = 5
      g.gain.setValueAtTime(1.4, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05)
      s.connect(f).connect(g)
      g.connect(out)
      g.connect(hall)
      s.start(ctx.currentTime, Math.random() * 3, 0.06)
    },
    drum(deep) {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.setValueAtTime(deep ? 96 : 150, t)
      o.frequency.exponentialRampToValueAtTime(deep ? 38 : 62, t + 0.22)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(deep ? 0.95 : 0.5, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.001, t + (deep ? 1.5 : 0.7))
      o.connect(g)
      g.connect(out)
      g.connect(hall)
      o.start(t)
      o.stop(t + 1.6)
    },
  }
}
