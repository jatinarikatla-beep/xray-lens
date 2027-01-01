import { Controls } from "./controls.mjs";
import assert from "node:assert/strict";
function hand(x, y, gap = 10) {
  const h = [];
  h[0] = { x, y: y + 120 };
  h[9] = { x, y: y + 20 };
  h[5] = h[4] = { x: x - gap / 2, y };
  h[17] = h[8] = { x: x + gap / 2, y };
  return h;
}
const c = new Controls(1280, 720, 1);
const [a, b] = c.boxes,
  initial = a.slice(),
  other = b.slice();
c.update([hand(500, 300)], 0);
c.update([hand(400, 300)], 40);
assert(a[0] < initial[0]);
assert.deepEqual(b, other);
const moved = a.slice();
c.update([hand(400, 300, 80)], 80);
assert.deepEqual(a, moved);
c.update([hand(a[0], a[1])], 400);
c.update([hand(a[0] + 60, a[1] + 40)], 430);
assert(a[2] < moved[2] && a[3] < moved[3]);
assert.equal(a[0] + a[2], moved[0] + moved[2]);
c.update([hand(850, 300), hand(1020, 300)], 800);
c.update([hand(1050, 300), hand(820, 300)], 840);
assert(b[2] > other[2] && b[3] > other[3]);
console.log("move, release, independent resize and two-hand scaling passed");
