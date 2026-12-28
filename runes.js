'use strict';
/* Reads a hand-drawn stroke and decides which rune it is. No library, no network. */
{
const TAU = Math.PI * 2, N = 64;
const arc = (turns, a0 = -Math.PI / 2, grow = false) => Array.from({ length: 72 }, (_, i) => { const u = i / 71, a = a0 + u * turns * TAU, r = grow ? .08 + .92 * u : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
const SHAPES = {
  dawn: { closed: true, pts: arc(1) },
  frost: { closed: true, pts: [[0, -1], [1, .8], [-1, .8], [0, -1]] },
  storm: { pts: [[-1, -1], [1, -1], [-1, 1], [1, 1]] },
  unmake: { pts: arc(2.5, 0, true) },
  starfall: { closed: true, pts: [0, 2, 4, 1, 3, 0].map(k => { const a = -Math.PI / 2 + k * TAU / 5; return [Math.cos(a), Math.sin(a)]; }) },
  lift: { pts: [[-1, 1], [0, -1], [1, 1]] }
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = p => p.reduce((s, q, i) => i ? s + dist(p[i - 1], q) : 0, 0);
const resample = (p, n = N) => {
  const step = length(p) / (n - 1), out = [p[0].slice()]; let acc = 0, prev = p[0];
  for (let i = 1; i < p.length; i++) { let d = dist(prev, p[i]); while (acc + d >= step && out.length < n && d > 0) { const t = (step - acc) / d, q = [prev[0] + t * (p[i][0] - prev[0]), prev[1] + t * (p[i][1] - prev[1])]; out.push(q); prev = q; d = dist(prev, p[i]); acc = 0; } acc += d; prev = p[i]; }
  while (out.length < n) out.push(p[p.length - 1].slice()); return out;
};
const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x: a, y: b, w: c - a || 1, h: d - b || 1 }; };
const norm = p => { const b = box(p), q = p.map(([x, y]) => [(x - b.x) / b.w - .5, (y - b.y) / b.h - .5]), cx = q.reduce((s, v) => s + v[0], 0) / q.length, cy = q.reduce((s, v) => s + v[1], 0) / q.length; return q.map(([x, y]) => [x - cx, y - cy]); };
const turn = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const gap = (a, b, o = 0) => { let s = 0; for (let i = 0; i < N; i++) s += dist(a[(i + o) % N], b[i]); return s / N; };

const bank = [];
const learn = (id, pts, closed) => { for (const dir of [pts, [...pts].reverse()]) bank.push({ id, closed, p: norm(resample(dir)) }); };
for (const [id, s] of Object.entries(SHAPES)) {
  if (id === 'unmake') { for (const k of [1.7, 2.1, 2.6, 3.2]) for (let a = 0; a < 12; a++) for (const m of [1, -1]) learn(id, arc(k, a / 12 * TAU, true).map(([x, y]) => [x * m, y])); }
  else for (const d of [-20, -10, 0, 10, 20]) learn(id, turn(s.pts, d / 57.3), s.closed);
}
/* total turning, to keep one loop apart from many */
const winding = p => { let s = 0; for (let i = 2; i < p.length; i++) { let d = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) - Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]); while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; s += d; } return Math.abs(s) / TAU; };

window.Runes = {
  SHAPES, length, box, resample, winding: p => winding(resample(p, 40)),
  read(raw) {
    if (raw.length < 6 || length(raw) < 90) return { id: null, score: 0 };
    const b = box(raw), size = Math.max(b.w, b.h); if (Math.min(b.w, b.h) < size * .16) return { id: null, score: 0 };
    const rs = resample(raw), p = norm(rs), shut = dist(raw[0], raw[raw.length - 1]) < size * .42, loops = winding(resample(raw, 40)), best = {};
    for (const t of bank) {
      if (t.closed && !shut) continue;
      let d = 9; if (t.closed) for (let o = 0; o < N; o += 2) d = Math.min(d, gap(p, t.p, o)); else d = gap(p, t.p);
      let s = 1 - d / .7; if (t.id === 'unmake' && loops < 1.3) s -= .25; if ((t.id === 'dawn' || t.id === 'frost') && loops > 1.5) s -= .25;
      if (s > (best[t.id] || 0)) best[t.id] = s;
    }
    const [id, score] = Object.entries(best).sort((a, b) => b[1] - a[1])[0] || [null, 0];
    return { id: score > (id === "starfall" ? .74 : .8) ? id : null, score };
  }
};
}
