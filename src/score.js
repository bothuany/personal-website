// The film, measured in screens of scrolling.
export const HOLD = [1.3, 1.2, 1.3, 1.4, 1.9, 1.1]
export const CUT = 1.15 // every change of scene
export const LENGTH = HOLD.map((h, i) => h + (i < HOLD.length - 1 ? CUT : 0))
export const TOTAL = LENGTH.reduce((a, b) => a + b)

const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

// Where the film is at a scroll position.
// i scene, k its progress 0..1, flat 0 scene .. 1 only the shape, enter: the scene is opening,
// c the cut in progress or -1, mid 0..1 progress through the part of the cut where only the shape is left
export function at(pos) {
  let start = 0
  for (let n = 0; n < HOLD.length; n++) {
    const end = start + HOLD[n], next = end + CUT, half = CUT / 2
    const from = n ? start - half : 0, to = n < HOLD.length - 1 ? end + half : end
    const last = n === HOLD.length - 1
    if (pos <= end || last) return { i: n, k: Math.min(1, (pos - from) / (to - from)), flat: 0, enter: false, c: -1, mid: 0 }
    if (pos < next) {
      const t = (pos - end) / CUT // 0..1 through the cut
      const mid = Math.min(1, Math.max(0, (t - 0.36) / 0.28))
      const c = n
      if (t < 0.5) return { i: n, k: (pos - from) / (to - from), flat: smooth(t / 0.36), enter: false, c, mid }
      const nFrom = end + half, nTo = n + 1 < HOLD.length - 1 ? next + HOLD[n + 1] + half : next + HOLD[n + 1]
      return { i: n + 1, k: (pos - nFrom) / (nTo - nFrom), flat: smooth((1 - t) / 0.36), enter: true, c, mid }
    }
    start = next
  }
}
