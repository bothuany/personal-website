export type Span = { top: number; height: number };

const DRIFT = 0.1;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Scroll position to story position. Section i rests around i while it is pinned (drifting by ±DRIFT),
 * and the scroll between two pinned stretches carries the story from one to the next.
 */
export function storyAt(scroll: number, spans: Span[], viewport: number): number {
  const last = spans.length - 1;
  const points = spans.flatMap(({ top, height }, i) => {
    const end = top + height - viewport;
    if (end - top < 1) return [{ y: top, p: i }];
    return [
      { y: top, p: i === 0 ? 0 : i - DRIFT },
      { y: end, p: i === last ? i : i + DRIFT },
    ];
  });
  if (!points.length || scroll <= points[0].y) return 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (scroll <= b.y) return a.p + ((scroll - a.y) / (b.y - a.y)) * (b.p - a.p);
  }
  return last;
}

/** Blend between keyframes (sorted by `at`) with an ease on each leg. */
export function sample<T extends { at: number } & Record<string, number>>(frames: T[], p: number): T {
  const next = frames.findIndex((f) => f.at >= p);
  if (next === 0) return frames[0];
  if (next === -1) return frames[frames.length - 1];
  const a = frames[next - 1], b = frames[next];
  const t = clamp((p - a.at) / (b.at - a.at), 0, 1);
  const e = t * t * (3 - 2 * t);
  return Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * e])) as T;
}
