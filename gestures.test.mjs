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

const editor = new Controls(1280, 720, 0);
let time = 0;
function frame(x, y, open = false) {
  editor.update([hand(x, y, open ? 80 : 10)], (time += 40));
}
frame(80, 200);
frame(95, 225);
frame(95, 225, true);
assert.equal(editor.boxes.length, 1);
frame(80, 200);
frame(230, 340);
frame(330, 450);
frame(330, 450, true);
assert.equal(editor.boxes.length, 2);
frame(170, 280);
for (let i = 1; i <= 12; i++) frame(170 + (470 * i) / 12, 280 - (220 * i) / 12);
assert.equal(editor.boxes.length, 2);
frame(640, 60, true);
assert.equal(editor.boxes.length, 1);
assert.deepEqual(editor.boxes, new Controls(1280, 720, 0).boxes);
console.log("small pinch ignored, created and deleted only the new box");
editor.boxes[0] = [500, 0, 300, 250];
frame(640, 60);
frame(645, 62, true);
assert.equal(editor.boxes.length, 1);
