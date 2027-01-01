const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class Controls {
  constructor(W, H, mode) {
    this.W = W;
    this.H = H;
    this.unit = Math.min(W, H);
    this.tracks = [];
    this.pointer = null;
    const w = Math.min(0.39 * W, 0.68 * H),
      h = 0.69 * H,
      X = 0.565 * W,
      Y = 0.48 * H;
    this.boxes = [
      [[X - w / 2, Y - h / 2, w, h]],
      [
        [X - w * 0.96, Y - h / 2, w * 0.92, h],
        [X + w * 0.04, Y - h / 2, w * 0.92, h],
      ],
      [-1, 0, 1].map((i) => [
        X - W * 0.38,
        Y + h * (i * 0.34 - 0.14),
        W * 0.76,
        h * 0.28,
      ]),
      [[0, 0, W, H]],
    ][mode];
    this.full = mode === 3;
  }
  hit(p, r = 0.065 * this.unit) {
    if (this.full) return;
    let best = r,
      hit;
    for (const box of this.boxes) {
      const [x, y, w, h] = box;
      for (const i of [0, 1])
        for (const j of [0, 1]) {
          const d = Math.hypot(p.x - x - i * w, p.y - y - j * h);
          if (d < best) {
            best = d;
            hit = { box, corner: [i, j] };
          }
        }
      if (!hit?.corner && p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h)
        hit = { box };
    }
    return hit;
  }
  begin(p, r) {
    if (this.full) return;
    return this.hit(p, r) ?? { start: { x: p.x, y: p.y } };
  }
  get bin() {
    return [
      this.W / 2 - this.unit * 0.17,
      this.unit * 0.035,
      this.unit * 0.34,
      this.unit * 0.12,
    ];
  }
  deleting(c) {
    const [x, y, w, h] = this.bin;
    return c.x >= x && c.x <= x + w && c.y >= y && c.y <= y + h;
  }
  finish(c) {
    const g = c?.grab;
    if (!g) return;
    if (g.start) {
      if (g.valid) this.boxes.push(g.preview);
    } else if (g.moving && this.deleting(c)) {
      this.boxes = this.boxes.filter((box) => box !== g.box);
    }
  }
  apply(cursors) {
    for (const c of cursors) {
      const g = c.grab;
      if (!g?.start) continue;
      const x = clamp(c.x, 0, this.W),
        y = clamp(c.y, 0, this.H);
      const w = Math.abs(x - g.start.x),
        h = Math.abs(y - g.start.y);
      g.preview = [Math.min(x, g.start.x), Math.min(y, g.start.y), w, h];
      g.valid = Math.min(w, h) >= this.unit * 0.145;
    }

    for (const box of this.boxes) {
      const owners = cursors.filter((c) => c.grab?.box === box);
      const [a, b] = owners;
      if (!a) continue;
      for (const c of owners) {
        const g = c.grab;
        if (b || !g.origin) g.origin = { x: c.x, y: c.y };
        g.moving =
          !b &&
          !g.corner &&
          (g.moving || distance(g.origin, c) > this.unit * 0.055);
      }

      const [x, y, w, h] = box,
        min = this.unit * 0.145;
      let left = x,
        top = y,
        width = w,
        height = h;
      if (b) {
        // Scale around the moving midpoint, retaining the initial grip offsets.
        const prev = distance(a.prev, b.prev);
        const ratio = prev > this.unit * 0.06 ? distance(a, b) / prev : 1;
        const scale = clamp(
          ratio,
          Math.max(min / w, min / h),
          Math.min(this.W / w, this.H / h),
        );
        width = w * scale;
        height = h * scale;
        left = (a.x + b.x) / 2 + (x - (a.prev.x + b.prev.x) / 2) * scale;
        top = (a.y + b.y) / 2 + (y - (a.prev.y + b.prev.y) / 2) * scale;
      } else {
        const dx = a.x - a.prev.x,
          dy = a.y - a.prev.y;
        if (a.grab.corner) {
          const [i, j] = a.grab.corner;
          width = i
            ? clamp(w + dx, min, this.W - x)
            : clamp(w - dx, min, x + w);
          height = j
            ? clamp(h + dy, min, this.H - y)
            : clamp(h - dy, min, y + h);
          if (!i) left = x + w - width;
          if (!j) top = y + h - height;
        } else {
          left += dx;
          top += dy;
        }
      }
      box.splice(
        0,
        4,
        clamp(left, 0, this.W - width),
        clamp(top, 0, this.H - height),
        width,
        height,
      );
    }
  }
  update(hands, now) {
    if (this.pointer || this.full) return;
    const available = this.tracks.filter((t) => now - t.time < 220);
    const samples = hands.map((h) => ({
      wrist: h[0],
      x: (h[4].x + h[8].x) / 2,
      y: (h[4].y + h[8].y) / 2,
      gap:
        distance(h[4], h[8]) /
        Math.max(1, distance(h[0], h[9]), distance(h[5], h[17])),
    }));
    // Match by wrist proximity even when the detector changes its output order.
    const pairs = samples.flatMap((s) =>
      available.map((t) => ({ s, t, d: distance(s.wrist, t.wrist) })),
    );
    for (const { s, t, d } of pairs.sort((a, b) => a.d - b.d)) {
      if (s.old || !available.includes(t) || d > this.unit * 0.36) continue;
      s.old = t;
      available.splice(available.indexOf(t), 1);
    }
    const active = samples.map(({ old, wrist, x, y, gap }) => {
      const closed = gap < (old?.closed ? 0.52 : 0.32);
      const prev = old ? { x: old.x, y: old.y } : { x, y };
      if (old && closed === old.closed) {
        x = prev.x + 0.55 * (x - prev.x);
        y = prev.y + 0.55 * (y - prev.y);
      }
      const hover = this.hit({ x, y });
      if (!closed && old?.closed) this.finish(old);
      const grab = closed
        ? old?.closed
          ? old.grab
          : this.begin({ x, y })
        : null;
      return {
        x,
        y,
        wrist,
        closed,
        grab,
        hover,
        time: now,
        prev: old?.closed ? prev : { x, y },
      };
    });
    this.apply(active);
    this.tracks = active.concat(available).slice(0, 2);
  }
}
