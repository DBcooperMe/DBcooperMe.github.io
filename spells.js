'use strict';
/* Draw a shape anywhere and the world answers. runes.js reads the shape,
   scene.js changes the 3D world, and this file handles light, weather and sound. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, W = window.World, TAU = Math.PI * 2;
const SPELLS = [
  { id: 'dawn', name: 'Daybreak', shape: 'circle', does: 'Turns night into morning. Draw it again to bring the night back.', color: '#ffcf87' },
  { id: 'frost', name: 'Deepfrost', shape: 'triangle', does: 'Freezes the lake and covers the towers in snow.', color: '#a9e6f5' },
  { id: 'storm', name: 'Stormcall', shape: 'letter Z', does: 'Calls rain, wind and lightning.', color: '#b9a8ff' },
  { id: 'unmake', name: 'Unmake', shape: 'spiral', does: 'Takes the castle apart, then puts it back together.', color: '#ff9d7a' },
  { id: 'starfall', name: 'Starfall', shape: 'five-point star', does: 'Shakes a shower of stars out of the sky.', color: '#ffe27a' },
  { id: 'lift', name: 'Featherlift', shape: 'arrow tip, like ^', does: 'Switches gravity off for a moment.', color: '#8ff0c8' }
].filter(s => !calm || s.id === 'dawn' || s.id === 'frost'); /* visitors who ask for less motion get the two quiet spells */
const by = Object.fromEntries(SPELLS.map(s => [s.id, s])), found = new Map();
const rand = (a, b) => a + Math.random() * (b - a), ease = t => t * t * (3 - 2 * t), clamp = t => Math.min(1, Math.max(0, t));

/* ---------- sound, made from plain oscillators and noise ---------- */
let ac = null, loud = true;
const wakeAudio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } };
const tone = (f, at = 0, d = 1.2, v = .06, type = 'sine') => { if (!ac || !loud) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .05); };
const rumble = (d = 1.8, v = .3, cut = 180, at = 0) => { if (!ac || !loud) return; const n = ac.currentTime + at, b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); let q = 0; for (let i = 0; i < a.length; i++) { q = q * .97 + (Math.random() * 2 - 1) * .03; a[i] = q * 9 * (1 - i / a.length) ** 2; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = v; s.connect(f).connect(g).connect(ac.destination); s.start(n); };
const CHORD = { dawn: [262, 330, 392, 523, 659], frost: [784, 988, 1175, 1568, 1976], storm: [147, 175, 220, 294], unmake: [196, 233, 294, 349, 466], starfall: [659, 784, 988, 1319, 1568], lift: [294, 370, 440, 587, 740] };
const sing = id => { CHORD[id].forEach((f, i) => { tone(f, i * .075, 1.7, .055); tone(f * 2.003, i * .075 + .02, .9, .016, 'triangle'); }); if (id === 'unmake') rumble(2.6, .22, 140); };

/* ---------- weather and light, painted over the whole page ---------- */
let flakes = [], drops = [], falls = [], rings = [], bolts = [], ghosts = [], motes = [], live = null, white = 0, now = 0, stormEnd = 0, nextBolt = 0, frostOn = false, frostAt = 0, busy = false;
const glowLine = (g, p, color, a = 1, w = 1) => {
  if (p.length < 2) return; g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  const go = () => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(p[p.length - 1][0], p[p.length - 1][1]); g.stroke(); };
  g.strokeStyle = color; g.globalAlpha = a * .1; g.lineWidth = 34 * w; go(); g.globalAlpha = a * .22; g.lineWidth = 16 * w; go(); g.globalAlpha = a * .7; g.lineWidth = 6 * w; go(); g.strokeStyle = '#fff'; g.globalAlpha = a; g.lineWidth = 2.6 * w; go(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
};
const mote = (x, y, color, k = 1, v = 60) => { if (!calm && motes.length < 420) for (let i = 0; i < k; i++) { const a = Math.random() * TAU, s = Math.random() * v; motes.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, r: rand(1.4, 4.6), c: Math.random() < .3 ? '#fff' : color }); } };
const crack = (x, y, h, w) => { const p = [[x, y]]; while (y < h) { y += rand(18, 52); x += rand(-w, w); p.push([x, y]); } return p; };
const strike = (w, h) => { const x = rand(w * .1, w * .9), main = crack(x, -10, h * rand(.45, .8), 34), kids = main.filter(() => Math.random() < .22).map(p => crack(p[0], p[1], p[1] + rand(60, 190), 40)); bolts.push({ l: 1, p: [main, ...kids] }); white = .42; if (W) W.strike(); rumble(2.4, .42, rand(120, 260), rand(.05, .4)); };

const Spells = {
  /* page.js calls this once a frame with the overlay canvas already cleared */
  paint(g, dt, w, h, t) {
    now = t; const f = Math.min(w, h) / 760;
    if (white > .01) { g.fillStyle = '#dfe6ff'; g.globalAlpha = white; g.fillRect(0, 0, w, h); g.globalAlpha = 1; white *= Math.exp(-dt * 9); }
    if (frostOn && !calm) { const want = t - frostAt < 9 ? 190 : 70; if (flakes.length < want) for (let i = 0; i < 4; i++) flakes.push({ x: rand(-40, w + 40), y: rand(-60, -5), r: rand(1.2, 5) ** 1.1, o: rand(0, 6), v: rand(.7, 1.3) }); }
    if (flakes.length) { g.fillStyle = '#f4fbff'; for (const p of flakes) { p.y += (24 + p.r * 17) * p.v * dt; p.x += Math.sin(t * .9 + p.o) * 16 * dt + 9 * dt; g.globalAlpha = Math.min(.92, .3 + p.r * .13); g.beginPath(); g.arc(p.x, p.y, p.r * .72, 0, 7); g.fill(); } g.globalAlpha = 1; flakes = flakes.filter(p => p.y < h + 10); }
    if (t < stormEnd) { while (drops.length < 190) drops.push({ x: rand(-60, w + 200), y: rand(-h, 0), v: rand(900, 1500) }); if (t > nextBolt) { nextBolt = t + rand(.7, 2.3); strike(w, h); } }
    if (drops.length) { g.strokeStyle = '#cfe0ff'; g.lineWidth = 1.3; g.globalAlpha = .4; g.beginPath(); for (const p of drops) { p.y += p.v * dt; p.x -= p.v * .2 * dt; g.moveTo(p.x, p.y); g.lineTo(p.x + p.v * .0056, p.y - p.v * .028); } g.stroke(); g.globalAlpha = 1; drops = drops.filter(p => p.y < h + 40); }
    for (const b of bolts) { b.l -= dt * 2.6; const a = Math.max(0, b.l) * (Math.random() < .25 ? .3 : 1); b.p.forEach((p, i) => glowLine(g, p, '#a996ff', a, i ? .5 : 1)); } bolts = bolts.filter(b => b.l > 0);
    for (const s of falls) { s.d -= dt; if (s.d > 0) continue; s.x += s.vx * dt; s.y += s.vy * dt; const n = Math.hypot(s.vx, s.vy), ux = s.vx / n, uy = s.vy / n, l = g.createLinearGradient(s.x, s.y, s.x - ux * s.n, s.y - uy * s.n); l.addColorStop(0, '#fffbe0'); l.addColorStop(.12, s.c); l.addColorStop(1, '#ffe27a00'); g.strokeStyle = l; g.lineWidth = s.r; g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - ux * s.n, s.y - uy * s.n); g.stroke(); g.globalCompositeOperation = 'source-over'; if (Math.random() < .5) mote(s.x, s.y, s.c, 1, 30); if (s.y > s.end) { s.gone = 1; mote(s.x, s.y, s.c, 13, 210); if (Math.random() < .4) tone(rand(900, 2200), 0, .5, .02); } } falls = falls.filter(s => !s.gone && s.x < w + 300);
    for (const r of rings) { r.l -= dt * 1.15; const k = 1 - r.l; g.globalCompositeOperation = 'lighter'; g.strokeStyle = r.c; g.globalAlpha = Math.max(0, r.l) * .8; g.lineWidth = 3 + 26 * r.l; g.beginPath(); g.arc(r.x, r.y, 20 + ease(clamp(k)) * Math.max(w, h) * .85, 0, 7); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } rings = rings.filter(r => r.l > 0);
    /* a recognised stroke snaps to its perfect shape, then blooms away */
    for (const o of ghosts) { o.t += dt; const k = ease(clamp(o.t / .34)), z = clamp((o.t - .62) / .7), s = 1 + ease(z) * .55; glowLine(g, o.from.map(([x, y], i) => { const a = x + (o.to[i][0] - x) * k, b = y + (o.to[i][1] - y) * k; return [o.cx + (a - o.cx) * s, o.cy + (b - o.cy) * s]; }), o.c, 1 - z, 1.25 * Math.max(.8, f)); } ghosts = ghosts.filter(o => o.t < 1.32);
    if (live) glowLine(g, live.pts, live.color || '#ffcf87', 1, Math.max(.8, f));
    g.globalCompositeOperation = 'lighter'; for (const m of motes) { m.l -= dt * 1.25; m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 66 * dt; m.vx *= 1 - dt; g.fillStyle = m.c; g.globalAlpha = Math.max(0, m.l); const r = m.r * m.l; if (r > 0) { g.beginPath(); g.moveTo(m.x, m.y - r * 2); g.quadraticCurveTo(m.x, m.y, m.x + r * 2, m.y); g.quadraticCurveTo(m.x, m.y, m.x, m.y + r * 2); g.quadraticCurveTo(m.x, m.y, m.x - r * 2, m.y); g.quadraticCurveTo(m.x, m.y, m.x, m.y - r * 2); g.fill(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; motes = motes.filter(m => m.l > 0);
    busy = !!(live || motes.length || ghosts.length || rings.length || falls.length || bolts.length || drops.length || flakes.length || frostOn || white > .01 || now < stormEnd);
  },
  get busy() { return busy || !!live; }
};
window.Spells = Spells;

/* ---------- the page itself also obeys ---------- */
const loosen = id => {
  if (calm || !Element.prototype.animate) return;
  const els = $$('h2,.btn,.letter,.shelf button,.world.on>*,.stop>div,.draw,.plate,.brew>p,#pot,.ghead p,.post>p,.hero p,#name i').filter(e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; });
  els.forEach((e, i) => { const x = rand(-60, 60), y = id === 'lift' ? rand(-170, -60) : rand(-120, 120), r = rand(-22, 22); e.animate([{ transform: 'translate(0,0) rotate(0deg)' }, { transform: `translate(${x * .8}px,${y}px) rotate(${r}deg)`, offset: .3 }, { transform: `translate(${x}px,${y - 18}px) rotate(${r * -.4}deg)`, offset: .62 }, { transform: 'translate(0,0) rotate(0deg)' }], { duration: 5200 + i % 5 * 180, easing: 'cubic-bezier(.45,.05,.3,1)', composite: 'add' }); });
};

/* ---------- casting ---------- */
const toast = $('#toast'); let tt = 0;
const say = (h, p, c) => { toast.innerHTML = '<b></b><span></span>'; toast.firstChild.textContent = h; toast.lastChild.textContent = p; toast.style.setProperty('--c', c || '#ffcf87'); toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3400); };
const ideal = (id, pts) => { /* the perfect rune, laid over what was drawn, in the same direction */
  const b = Runes.box(pts), n = 64, from = Runes.resample(pts, n), S = Runes.SHAPES[id], cx = b.x + b.w / 2, cy = b.y + b.h / 2, k = Math.max(b.w, b.h) / 2; let best = null, bd = 1e9;
  for (const src of [S.pts, [...S.pts].reverse()]) { const r = Runes.resample(src, n), q = Runes.box(r), fit = r.map(([x, y]) => [cx + (x - q.x - q.w / 2) / Math.max(q.w, q.h) * 2 * k, cy + (y - q.y - q.h / 2) / Math.max(q.w, q.h) * 2 * k]); for (let o = 0; o < (S.closed ? n : 1); o += 3) { const c = fit.map((_, i) => fit[(i + o) % n]), d = c.reduce((s, p, i) => s + Math.hypot(p[0] - from[i][0], p[1] - from[i][1]), 0); if (d < bd) { bd = d; best = c; } } }
  return { from, to: best, cx, cy };
};
const cast = (id, pts) => {
  const s = by[id]; now = performance.now() / 1000; busy = true; wakeAudio(); sing(id);
  if (!pts) { const k = Math.min(innerWidth, innerHeight) * .2; pts = Runes.resample(Runes.SHAPES[id].pts, 64).map(([x, y]) => [innerWidth / 2 + x * k, innerHeight * .44 + y * k]); }
  const g = ideal(id, pts); ghosts.push({ ...g, c: s.color, t: 0 }); if (!calm) rings.push({ x: g.cx, y: g.cy, l: 1, c: s.color }); g.to.forEach((p, i) => i % 2 || mote(p[0], p[1], s.color, 2, 130));
  const on = W ? W.cast(id) : true, w = innerWidth, h = innerHeight;
  if (id === 'frost') { frostOn = W ? on : !frostOn; frostAt = now; root.classList.toggle('frozen', frostOn); }
  if (id === 'dawn') root.classList.toggle('daylit', on);
  if (id === 'storm') { stormEnd = now + 8; nextBolt = now + .35; }
  if (id === 'starfall') for (let i = 0; i < 46; i++) { const v = rand(480, 940); falls.push({ x: rand(-w * .45, w * .85), y: rand(-160, -20), vx: v * .62, vy: v * .8, n: rand(90, 230), r: rand(1.6, 4.4), d: rand(0, 4.6), end: rand(h * .4, h * .96), c: ['#ffe27a', '#ffcf87', '#9ff0e0'][i % 3] }); }
  if (id === 'unmake' || id === 'lift') loosen(id);
  if (!found.has(id)) { const b = Runes.box(g.from), k = Math.max(b.w, b.h) / 2; found.set(id, { pts: g.from.map(([x, y]) => [(x - g.cx) / k, (y - g.cy) / k]), color: s.color }); if (W) W.stars([...found.values()]); tally(); }
  const off = (id === 'dawn' || id === 'frost') && !on; say(off ? (id === 'dawn' ? 'Nightfall' : 'Thaw') : s.name, off ? (id === 'dawn' ? 'The night is back.' : 'The ice lets go.') : found.size === SPELLS.length ? 'Every spell found. Look up at the end of the page.' : s.does, s.color);
};
const fizzle = pts => { pts.forEach((p, i) => i % 2 || mote(p[0], p[1], '#c8b48a', 2, 40)); tone(180, 0, .3, .05, 'triangle'); say('Almost', 'The shape was not clear. Draw it in one stroke, a little bigger.', '#e6d2a0'); };

/* ---------- drawing ---------- */
const pad = $('#pad'), book = $('#book'), wand = $('#wand'); let gate = null;
const open = v => { document.body.classList.toggle('casting', v); wand.setAttribute('aria-expanded', v); book.hidden = pad.hidden = !v; };
const begin = e => { live = { pts: [[e.clientX, e.clientY]], id: e.pointerId }; wakeAudio(); };
const move = e => { if (!live || live.id !== e.pointerId) return; const p = live.pts, q = p[p.length - 1]; if (Math.hypot(e.clientX - q[0], e.clientY - q[1]) > 4) { p.push([e.clientX, e.clientY]); if (p.length % 2) mote(e.clientX, e.clientY, '#ffcf87', 1, 40); } };
const end = e => {
  if (!live || live.id !== e.pointerId) return; const pts = live.pts; live = null; if (Runes.length(pts) < 90) return;
  if (gate) return gate.try(pts); const r = Runes.read(pts); by[r.id] ? cast(r.id, pts) : fizzle(pts);
};
/* with a mouse: press and draw on any empty part of the page. With a finger: open the spellbook first. */
addEventListener('pointerdown', e => { if (gate || e.button || document.body.classList.contains('playing')) return; if (e.target === pad) { begin(e); pad.setPointerCapture(e.pointerId); return; } if (e.pointerType === 'mouse' && !e.target.closest('a,button,input,#pitch,#mail,#book,.letter,.sheet,.plain')) begin(e); });
addEventListener('mousedown', e => { if (live) e.preventDefault(); });
addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', () => { live = null; });
wand.addEventListener('click', () => { wakeAudio(); open(book.hidden); }); $('#shut').addEventListener('click', () => { open(false); wand.focus(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !book.hidden) open(false); });
$('#hush').addEventListener('click', e => { loud = !loud; e.currentTarget.textContent = loud ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', loud); });

const glyph = id => { const p = Runes.SHAPES[id].pts; return `<svg viewBox="-1.35 -1.35 2.7 2.7" aria-hidden="true"><path pathLength="1" d="M${p.map(q => q.map(v => v.toFixed(3)).join(' ')).join('L')}"/></svg>`; };
$('#runes').innerHTML = SPELLS.map(s => `<button type="button" id="rune-${s.id}" style="--c:${s.color}">${glyph(s.id)}<b>${s.name}</b><span>${s.shape}</span></button>`).join('');
SPELLS.forEach(s => $('#rune-' + s.id).addEventListener('click', () => cast(s.id)));
const tally = () => { $('#count').textContent = `${found.size} of ${SPELLS.length}`; SPELLS.forEach(s => $('#rune-' + s.id).classList.toggle('found', found.has(s.id))); const n = $('#mystars'); n.hidden = !found.size; n.textContent = found.size === SPELLS.length ? 'The constellations up there are your own spells. This sky belongs to you.' : `The ${found.size === 1 ? 'constellation' : found.size + ' constellations'} up there ${found.size === 1 ? 'is the spell' : 'are the spells'} you drew. ${SPELLS.length - found.size} still missing.`; };
tally();

/* ---------- opening scene: the visitor wakes the castle with a circle ---------- */
const g0 = $('#gate');
if (W && !calm && scrollY < 40 && !(location.hash.length > 1)) {
  root.classList.add('asleep'); g0.hidden = false; W.sleep(); let misses = 0, timer = 0, auto = 0;
  const wake = pts => { if (!gate) return; gate = null; clearTimeout(timer); clearInterval(auto); live = null; g0.classList.add('gone'); setTimeout(() => { g0.hidden = true; }, 900); root.classList.remove('asleep'); root.classList.add('woke'); W.wake(); if (pts) { busy = true; const g = ideal('dawn', pts); ghosts.push({ ...g, c: '#ffcf87', t: 0 }); rings.push({ x: g.cx, y: g.cy, l: 1, c: '#ffcf87' }); g.to.forEach(p => mote(p[0], p[1], '#ffcf87', 4, 220)); [196, 262, 330, 392, 523, 784].forEach((f, i) => tone(f, i * .16, 2.6, .05)); rumble(3.4, .2, 120); } };
  /* nobody drawing? the light draws the circle by itself */
  const self = () => { if (!root.classList.contains('lit')) { timer = setTimeout(self, 1000); return; } const r = Math.min(innerWidth, innerHeight) * .2, cx = innerWidth / 2, cy = innerHeight * .42; let i = 0; live = { pts: [], id: -1 }; auto = setInterval(() => { if (!live) return clearInterval(auto); const a = -Math.PI / 2 + i / 60 * TAU; live.pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); mote(cx + Math.cos(a) * r, cy + Math.sin(a) * r, '#ffcf87', 1, 30); if (++i > 61) { const p = live.pts; clearInterval(auto); wake(p); } }, 24); };
  gate = { try(pts) { const b = Runes.box(pts), size = Math.max(b.w, b.h), shut = Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < size * .5; if ((shut && Runes.winding(pts) > .6 && Math.min(b.w, b.h) > size * .35) || ++misses > 2) wake(pts); else { fizzle(pts); $('#gate p').textContent = 'Almost. Bring the end of the circle back to where it began.'; toast.classList.remove('on'); timer = setTimeout(self, 9000); } } };
  g0.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; clearTimeout(timer); clearInterval(auto); begin(e); g0.setPointerCapture(e.pointerId); });
  $('#skip').addEventListener('click', () => wake()); addEventListener('scroll', () => { if (gate && scrollY > 40) wake(); }); addEventListener('keydown', e => { if (gate && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); wake(); } });
  timer = setTimeout(self, 11000);
} else root.classList.add('woke');
}
