import '@fontsource-variable/jost'
import { createStage } from './gl.js'
import { createAudio } from './audio.js'
import { LENGTH, TOTAL, at } from './score.js'
import lamp from './scenes/lamp.glsl?raw'
import road from './scenes/road.glsl?raw'
import town from './scenes/town.glsl?raw'
import sail from './scenes/sail.glsl?raw'
import mount from './scenes/mount.glsl?raw'
import dawn from './scenes/dawn.glsl?raw'

const $ = (s) => document.querySelector(s)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

const YEARS = [2020, 2023, 2024, 2025, 2026, 2026]
// where the shape ends in each scene, and what it looks like when nothing else is left
const BASE = [-0.21, -1.6, -0.235, -0.19, -0.3, -1.6]
const CUTS = [
  { in: '#f4efe6', out: '#050505' },
  { in: '#f4efe6', out: '#050505', back: { in: '#0b0d12', out: '#dfe2e8' } }, // turns over like a card
  { in: '#e9edf2', out: '#0c1018', wind: 1 },
  { in: '#f3f2f3', out: '#d3221a', from: [0.165, 0.035, 1] }, // the moon floods the frame
  { in: '#46608f', out: '#efc4b2' },
]
for (const c of [...CUTS, CUTS[1].back]) { c.in = rgb(c.in); c.out = rgb(c.out) }

const canvas = $('canvas')
const stage = createStage(canvas)
if (!stage) document.body.classList.add('plain')
else film()

function film() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch = matchMedia('(pointer: coarse)').matches
  const sections = [...document.querySelectorAll('section')]
  const caps = [...document.querySelectorAll('.cap')]
  const stops = [...document.querySelectorAll('.stops a')]
  const progs = [lamp, road, town, sail, mount, dawn].map(stage.scene)

  sections.forEach((s, i) => { s.style.height = `${(LENGTH[i] + (i === 5 ? 1 : 0)) * 100}svh` })

  // ---- size and quality
  let W, H, unit, lift
  let scale = touch ? 0.62 : 0.85
  const resize = () => {
    W = innerWidth
    H = canvas.clientHeight
    const dpr = Math.min(devicePixelRatio, touch ? 2 : 1.5)
    stage.resize(Math.round(W * dpr), Math.round(H * dpr), scale)
    unit = Math.min(H, W * 1.15)
    lift = H > W ? 0.12 : 0.02
    const x = W / 2 + 0.026 * unit, y = H / 2 - (0.2 + lift) * unit
    $('.cord').style.transform = `translate(${x}px,${y}px)`
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  resize()
  let sized = W + 'x' + H
  addEventListener('resize', () => {
    if (sized !== innerWidth + 'x' + canvas.clientHeight) { resize(); sized = W + 'x' + H }
  })

  // ---- light and sound
  let lit = 0, litAt = 0, audio, sound = false
  const setSound = (v) => {
    if (v) audio ??= createAudio()
    sound = v
    audio?.toggle(v)
    $('.sound').textContent = v ? 'Sound on' : 'Sound off'
    $('.sound').setAttribute('aria-pressed', v)
  }
  const light = () => {
    if (lit) return
    lit = 1
    litAt = time
    pull = 0.02
    swingV += 0.35
    document.body.classList.add('lit')
  }
  const pullCord = () => { if (!lit) { setSound(true); audio.click(); light() } }
  $('.cord').addEventListener('click', pullCord)
  canvas.addEventListener('click', pullCord) // a tap, never the start of a swipe
  $('.sound').addEventListener('click', () => setSound(!sound))

  // ---- hands: move, drag, press and hold
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, down: false, from: 0, vx: 0 }
  const place = (e) => {
    const x = (e.clientX - W / 2) / unit
    if (ptr.down) ptr.vx += (x - ptr.x) * 0.9
    ptr.x = x
    ptr.y = (H / 2 - e.clientY) / unit - lift
  }
  let holdTimer, holding = false
  const release = () => { clearTimeout(holdTimer); ptr.down = holding = false }
  canvas.addEventListener('pointermove', place)
  canvas.addEventListener('pointerdown', (e) => {
    place(e)
    ptr.down = true
    ptr.from = ptr.x
    holdTimer = setTimeout(() => { holding = true }, 160)
  })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, release)
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  // tabbing to a link that belongs to another moment travels there
  document.addEventListener('focusin', (e) => {
    const s = e.target.closest('section')
    if (s && !e.target.closest('.on, .cord')) s.scrollIntoView()
  })

  // ---- state that keeps moving between frames
  let time = 0, last = 0, pos = null, scene = -1, cut = -1
  let swing = 0, swingV = 0, pull = 0, hold = 0, dist = 0, turn = 0, turnV = 0, clouds = 40
  let slow = 0, frames = 0

  const inputs = [
    (k, f) => {
      const t = time - litAt
      // a cheap bulb: two false starts, then steady
      const on = lit ? (still ? 1 : t < 0.07 ? 0.8 : t < 0.16 ? 0.05 : t < 0.24 ? 0.5 : t < 0.4 ? 0.12 : 1 - 0.25 * Math.exp(-(t - 0.4) * 5)) : 0
      return { uSwing: swing * (1 - f), uOn: on * (1 + 0.35 * hold + 1.4 * f), uPull: pull }
    },
    () => ({ uDist: dist }),
    (k) => ({ uTurn: turn, uLit: ramp(0.14, 0.6, k) * (1 - ramp(0.84, 0.94, k)) }),
    (k) => ({ uDisc: [0.165, mix(-0.3, 0.035, ramp(0.1, 0.55, k)), 0.175 + 0.5 * ramp(0.86, 1, k) ** 2] }),
    (k) => ({ uTurn: turn, uNew: mix(-0.06, 1, ramp(0.2, 0.78, k)) }),
    () => ({ uC: clouds }),
  ]

  function frame(now) {
    requestAnimationFrame(frame)
    const raw = (now - last) / 1000
    last = now
    const dt = Math.min(raw, 0.05)
    time += dt

    // shortcut: quality only ever steps down; add a way back up if people report a soft picture after a hiccup
    if (raw < 0.12 && !document.hidden) {
      slow += raw
      if (++frames === 24) {
        const avg = slow / 24
        if (avg > 0.021 && scale > 0.34) { scale = Math.max(0.34, scale * clamp(Math.sqrt(0.015 / avg), 0.6, 0.9)); resize() }
        slow = frames = 0
      }
    }

    const target = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * TOTAL
    const before = pos ?? target
    pos = still ? target : before + (target - before) * (1 - Math.exp(-dt * 6.5))
    if (Math.abs(target - pos) < 1e-4) pos = target
    const speed = (pos - before) / Math.max(dt, 1e-3)
    if (pos > 0.12) light()

    const now_ = at(pos)
    let { i, k, flat, enter, mid, c } = now_
    if (!progs[i].ready()) { // the shape waits on screen until the next scene can draw
      flat = 1
      if (c < 0) [c, mid, enter] = i ? [i - 1, 1, true] : [0, 0, false]
    }

    // hands and physics
    const ease = (r) => 1 - Math.exp(-dt * r)
    ptr.sx += (ptr.x - ptr.sx) * ease(4)
    ptr.sy += (ptr.y - ptr.sy) * ease(9)
    hold += ((holding ? 1 : 0) - hold) * ease(holding ? 3 : 2)
    pull += (0 - pull) * ease(9)
    const want = ptr.down && i === 0 ? clamp((ptr.x - ptr.from) * 0.6, -0.2, 0.2) : 0
    swingV += (-(swing - want) * (ptr.down ? 60 : 9) - swingV * (ptr.down ? 9 : 0.55) + clamp(speed, -2, 2) * 0.12) * dt
    if (still) swingV = 0
    swing = clamp(swing + swingV * dt, -0.24, 0.24)
    dist += dt * (still ? 1.2 : 7 + 17 * hold + 16 * (i === 1 ? ramp(0.78, 1, k) : 0))
    turnV += ptr.vx * 0.55
    ptr.vx = 0
    turnV *= Math.exp(-dt * 2.2)
    turn += (turnV + (still ? 0 : 0.006) + 0.05 * hold) * dt
    clouds += dt * (still ? 0 : 1 + 26 * hold)

    // the shape between scenes
    let shape = {}
    if (flat > 0) {
      const cutNow = CUTS[c], angle = cutNow.back ? mid * Math.PI : 0
      const face = Math.cos(angle) < 0 ? cutNow.back : cutNow
      shape = {
        uF: flat, uEnter: enter ? 1 : 0, uIn: face.in, uOut: face.out, uFrom: cutNow.from ?? [0, 0, 0],
        uBase: mix(BASE[c], BASE[c + 1], ramp(0.1, 0.9, mid)),
        uTurnX: Math.cos(angle),
        uRip: cutNow.wind && !still ? 0.016 * ramp(0, 0.5, mid) * (enter ? flat : 1) : 0,
      }
    }
    stage.draw(flat < 1 ? progs[i] : null, {
      uT: time, uLift: lift, uK: k, uHold: hold, uPtr: [ptr.sx, ptr.sy], ...inputs[i](k, flat),
    }, shape)

    // words
    const quiet = flat > 0.02
    for (const el of caps) {
      const mine = +el.parentElement.dataset.scene === i && !quiet
      const which = el.dataset.cap
      const ok = which === 'off' ? !lit : which === 'on' ? lit && time - litAt > 0.7 : true
      el.classList.toggle('on', mine && !!ok)
    }
    const y = String(Math.round(c >= 0 && flat > 0 ? mix(YEARS[c], YEARS[c + 1], mid) : YEARS[i]))
    if ($('.year').textContent !== y) $('.year').textContent = y
    const bright = shape.uOut && shape.uOut[1] > 0.6
    document.body.classList.toggle('ink', flat > 0.6 ? bright : i === 5)
    document.body.classList.toggle('summit', i === 5 && flat < 0.3)
    $('.hint').classList.toggle('on', !!lit && time - litAt > 3.2 && pos < 0.35)
    if (i !== scene) {
      stops.forEach((a, n) => (n === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')))
      audio?.scene(i)
      if (scene >= 0) audio?.drum(true)
      scene = i
    }
    const now2 = flat >= 1 ? c : -1
    if (now2 !== cut) { if (now2 >= 0) audio?.drum(false); cut = now2 }
    audio?.bed(i, (i === 0 && !lit ? 0 : 1) * (1 - flat), hold)
  }
  requestAnimationFrame((t) => { last = t; frame(t) })
}
