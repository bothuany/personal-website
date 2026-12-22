import assert from "node:assert/strict";
import { test } from "node:test";
import { sample, storyAt } from "./track.ts";

const spans = [{ top: 0, height: 1500 }, { top: 1500, height: 2000 }, { top: 3500, height: 1000 }];

test("the story starts at 0, ends on the last section and never runs backwards", () => {
  assert.equal(storyAt(-50, spans, 1000), 0);
  assert.equal(storyAt(3500, spans, 1000), 2);
  assert.equal(storyAt(9999, spans, 1000), 2);
  let prev = 0;
  for (let y = 0; y <= 3500; y += 25) {
    const p = storyAt(y, spans, 1000);
    assert.ok(p >= prev, `${y}: ${p} < ${prev}`);
    prev = p;
  }
});

test("a pinned section stays near its own index", () => {
  assert.equal(storyAt(2000, spans, 1000), 1);
  assert.ok(Math.abs(storyAt(1500, spans, 1000) - 1) <= 0.1001);
});

test("sections shorter than the viewport do not break the order", () => {
  assert.equal(storyAt(100, [{ top: 0, height: 100 }, { top: 100, height: 100 }], 1000), 1);
});

test("sample clamps at both ends and passes through keyframes", () => {
  const f = [{ at: 0, x: 1 }, { at: 1, x: 3 }, { at: 2, x: 0 }];
  assert.equal(sample(f, -1).x, 1);
  assert.equal(sample(f, 0.5).x, 2);
  assert.equal(sample(f, 1).x, 3);
  assert.equal(sample(f, 5).x, 0);
});
