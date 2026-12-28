'use strict';
/* Ember and the falling stars: fly the little dragon, eat starlight, dodge storms. */
{
const $ = s => document.querySelector(s), cv = $('#play'), g = cv.getContext('2d'), body = document.body;
const TIME = 45, KEY = 'ember-best'; let best = 0; try { best = +localStorage.getItem(KEY) || 0; } catch (e) {}
let W = 1000, H = 525, S = 1, state = 'ready', score = 0, left = TIME, lives = 3, t = 0, last = 0, items = [], puffs = [], words = [], next = 0, nextStorm = 3, nextComet = 5, safe = 0, shake = 0, chain = 0, chainT = 0, on = true, vis = false, keys = {};
const me = { x: 260, y: 260, tx: 260, ty: 260, a: 0, eat: 0, tail: [] };
$('#gBest').textContent = best;

const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) return; cv.width = r.width * d; cv.height = r.height * d; H = r.width < 600 ? 700 : 525; W = H * r.width / r.height; S = cv.height / H; me.x = Math.min(me.x, W - 40); };
const hearts = () => { $('#gLives').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3 5 7 7 7 12a7 7 0 0 1-14 0c0-3 2-4 3-6 1 2 2 2 2 2 1-3 0-5 2-8Z" fill="${i < lives ? '#ff9a4a' : '#0004'}" stroke="#ffd98f" stroke-width="1.4"/></svg>`).join(''); $('#gLives').setAttribute('aria-label', `${lives} lives`); };
hearts();

/* sounds are tiny synth notes, made on the spot */
let ac = null; const note = (f, d = .16, type = 'triangle', v = .1, slide = 1) => { if (!on || !ac) return; const o = ac.createOscillator(), k = ac.createGain(), n = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * slide, n + d); k.gain.setValueAtTime(v, n); k.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(k).connect(ac.destination); o.start(n); o.stop(n + d); };

const reset = () => { score = 0; left = TIME; lives = 3; items = []; puffs = []; words = []; next = 0; nextStorm = 3.5; nextComet = 4; safe = 0; chain = 0; me.x = me.tx = W * .25; me.y = me.ty = H * .5; hud(); hearts(); };
const hud = () => { $('#gScore').textContent = score; $('#gTime').textContent = Math.max(0, Math.ceil(left)); };
const start = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} if (state !== 'pause') reset(); state = 'play'; body.classList.add('playing'); cv.focus({ preventScroll: true }); [523, 659, 784].forEach((f, i) => setTimeout(() => note(f, .2), i * 90)); };
const cover = (h, p, b) => { body.classList.remove('playing'); $('#gTitle').textContent = h; $('#gText').textContent = p; $('#gStart').textContent = b; };
const pause = () => { if (state !== 'play') return; state = 'pause'; cover('Resting on a cloud', 'Your flight is paused.', 'Keep flying'); };
const over = () => {
  state = 'over'; const rec = score > best; if (rec) { best = score; try { localStorage.setItem(KEY, best); } catch (e) {} $('#gBest').textContent = best; }
  const rank = score >= 160 ? 'Keeper of the night sky' : score >= 90 ? 'Comet chaser' : score >= 40 ? 'Cloud hopper' : 'Fresh hatchling';
  cover(rank, `${score} points${rec ? ', a new best' : ''}. ${lives ? 'Ember is full and very sleepy.' : 'Ember got a bit too stormy.'}`, 'Fly again'); [784, 659, 988].forEach((f, i) => setTimeout(() => note(f, .3), i * 130));
};
$('#gStart').addEventListener('click', start);
$('#gSound').addEventListener('click', e => { on = !on; e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', on); });

const aim = e => { const r = cv.getBoundingClientRect(); me.tx = (e.clientX - r.left) / r.width * W; me.ty = (e.clientY - r.top) / r.height * H - (e.pointerType === 'touch' ? 46 : 0); };
cv.addEventListener('pointermove', aim); cv.addEventListener('pointerdown', aim);
const ARROWS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r' };
addEventListener('keydown', e => { if (state !== 'play') return; if (e.code === 'Escape' || e.code === 'KeyP') return pause(); const k = ARROWS[e.code]; if (k) { keys[k] = 1; e.preventDefault(); } });
addEventListener('keyup', e => { const k = ARROWS[e.code]; if (k) keys[k] = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- drawing ---------- */
const cloud = (x, y, k, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 34 * k, 0, 7); g.arc(x + 40 * k, y - 18 * k, 42 * k, 0, 7); g.arc(x + 88 * k, y - 4 * k, 36 * k, 0, 7); g.arc(x + 122 * k, y + 8 * k, 24 * k, 0, 7); g.rect(x, y + 4 * k, 122 * k, 30 * k); g.fill(); };
const starPath = (r, n = 5, q = .48) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, k = i % 2 ? r * q : r; g.lineTo(Math.sin(a) * k, -Math.cos(a) * k); } g.closePath(); };
const specks = Array.from({ length: 70 }, () => [Math.random(), Math.random() * .7, .6 + Math.random() * 1.6]);
let sky = null;
function back() {
  if (!sky || sky.h !== H) { sky = g.createLinearGradient(0, 0, 0, H); sky.h = H; sky.addColorStop(0, '#15324f'); sky.addColorStop(.5, '#3c6f80'); sky.addColorStop(.8, '#d98d6c'); sky.addColorStop(1, '#f2c283'); }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff4d0'; for (const [x, y, r] of specks) { g.globalAlpha = .4 + .5 * Math.sin(t * 2 + x * 40) ** 2; g.beginPath(); g.arc(x * W, y * H, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#f9edc9'; g.beginPath(); g.arc(W * .78, H * .24, 54, 0, 7); g.fill(); g.fillStyle = '#e5d3a3'; for (const [x, y, r] of [[-14, -12, 13], [18, 10, 9], [-6, 22, 7]]) { g.beginPath(); g.arc(W * .78 + x, H * .24 + y, r, 0, 7); g.fill(); }
  const loop = (v, gap, fn) => { const o = t * v % gap; for (let x = -gap - o, i = Math.floor(t * v / gap); x < W + gap; x += gap, i++) fn(x, ((i % 7) + 7) % 7); };
  loop(9, 330, (x, i) => cloud(x + 60, H * (.2 + i % 3 * .11), .8 + i % 2 * .3, '#7fa3a433'));
  /* far towers with lit windows, then rolling cloud banks */
  loop(18, 250, (x, i) => { const h = 90 + i * 17, w = 38 + i % 3 * 8, y = H - h; g.fillStyle = '#7d5668'; g.fillRect(x, y, w, h); g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + w / 2, y - 58 - i * 4); g.lineTo(x + w + 9, y); g.fill(); g.fillStyle = '#ffd98f'; for (let k = 0; k < 3; k++) g.fillRect(x + w / 2 - 4, y + 16 + k * 25, 8, 12); });
  loop(34, 210, (x, i) => cloud(x, H - 20 + i % 2 * 10, 1.5, '#e9b08c')); loop(66, 190, (x, i) => cloud(x, H + 18 + i % 3 * 5, 1.4, '#fbe0b8'));
}
function dragon() {
  const b = Math.sin(t * 13), hurt = safe > 0 && Math.sin(t * 34) > 0; g.save(); g.translate(me.x, me.y); g.rotate(me.a); if (hurt) g.globalAlpha = .4;
  /* tail follows with a lag */
  g.strokeStyle = '#d5553f'; g.lineCap = 'round'; const n = 9; let px = -20, py = 8; for (let i = 0; i < n; i++) { const x = -20 - i * 7.5, y = 8 + Math.sin(t * 7 - i * .7) * i * 1.5; g.lineWidth = 17 - i * 1.6; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); px = x; py = y; }
  g.fillStyle = '#ffc45e'; g.beginPath(); g.moveTo(px + 3, py - 3); g.quadraticCurveTo(px - 14, py - 16, px - 24, py - 4 + b * 3); g.quadraticCurveTo(px - 14, py + 12, px + 3, py + 4); g.fill();
  const wing = (c, d, k) => { g.save(); g.translate(-4 + k, -8); g.scale(1, b * .75 + .3); g.fillStyle = c; g.beginPath(); g.moveTo(8, 0); g.quadraticCurveTo(-4, -56, -46, -62); g.quadraticCurveTo(-36, -44, -42, -32); g.quadraticCurveTo(-30, -32, -30, -16); g.quadraticCurveTo(-18, -18, -14, 2); g.fill(); g.strokeStyle = d; g.lineWidth = 2.6; g.beginPath(); g.moveTo(2, 0); g.lineTo(-42, -58); g.moveTo(0, 0); g.lineTo(-38, -32); g.stroke(); g.restore(); };
  wing('#a63d45', '#7f2a38', 8);
  g.fillStyle = '#e2664a'; g.beginPath(); g.ellipse(-2, 6, 30, 23, 0, 0, 7); g.fill(); g.fillStyle = '#ffd98f'; g.beginPath(); g.ellipse(4, 13, 20, 14, .1, 0, 7); g.fill();
  g.strokeStyle = '#eab565'; g.lineWidth = 1.8; for (const y of [9, 15, 21]) { g.beginPath(); g.moveTo(-8, y); g.quadraticCurveTo(4, y + 4, 17, y); g.stroke(); }
  g.fillStyle = '#c94c3c'; for (const x of [-14, -2]) { g.beginPath(); g.ellipse(x, 28 + b, 7, 5, 0, 0, 7); g.fill(); }
  /* head: big ears, small horns, bigger mouth when eating */
  g.fillStyle = '#c94c3c'; g.beginPath(); g.moveTo(14, -26); g.quadraticCurveTo(-10, -48, -14, -28); g.quadraticCurveTo(-4, -16, 12, -14); g.fill();
  g.fillStyle = '#ffe9b8'; for (const x of [18, 32]) { g.beginPath(); g.moveTo(x - 4, -30); g.quadraticCurveTo(x - 6, -42, x - 12, -46); g.quadraticCurveTo(x + 4, -44, x + 5, -29); g.fill(); }
  g.fillStyle = '#ea7453'; g.beginPath(); g.ellipse(26, -12, 23, 20, .1, 0, 7); g.fill(); g.beginPath(); g.ellipse(43, -5, 13, 10.5, .1, 0, 7); g.fill();
  if (me.eat > 0) { g.fillStyle = '#6d1f2c'; g.beginPath(); g.ellipse(44, 1, 9, 8 * Math.min(1, me.eat * 5), 0, 0, 7); g.fill(); } else { g.strokeStyle = '#7f2a38'; g.lineWidth = 2.4; g.beginPath(); g.arc(41, -3, 8, .35, 1.9); g.stroke(); }
  g.fillStyle = '#7f2a38'; g.beginPath(); g.arc(50, -9, 1.8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(29, -16, 7.5, 9, 0, 0, 7); g.fill(); g.fillStyle = '#1c2a33'; const bl = t % 3.4 < .12 ? .15 : 1; g.beginPath(); g.ellipse(31, -15, 4.6, 6.4 * bl, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(32.6, -18, 1.9 * bl, 0, 7); g.fill();
  g.fillStyle = '#ff9d7a'; g.beginPath(); g.ellipse(21, -3, 5, 3.2, 0, 0, 7); g.fill(); wing('#c94c3c', '#8f3040', -2); g.restore();
}
function item(o) {
  g.save(); g.translate(o.x, o.y);
  if (o.k === 'star') { g.fillStyle = '#ffe9a833'; g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill(); g.rotate(Math.sin(t * 2 + o.o) * .4); starPath(18); g.fillStyle = '#ffd35c'; g.lineJoin = 'round'; g.strokeStyle = '#fff3c9'; g.lineWidth = 4; g.stroke(); g.fill(); }
  if (o.k === 'comet') { g.rotate(Math.atan2(o.vy, o.vx)); for (let i = 0; i < 3; i++) { g.fillStyle = ['#7ff0dd44', '#7ff0dd77', '#dffff5'][i]; const w = 19 - i * 5, l = 100 - i * 26; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(-l * .5, -w * .5, -l, Math.sin(t * 14 + i) * 5); g.quadraticCurveTo(-l * .5, w * .5, 0, w); g.arc(0, 0, w, 1.57, -1.57, true); g.fill(); } g.rotate(t * 5); starPath(17, 4, .4); g.fillStyle = '#fff'; g.fill(); }
  if (o.k === 'storm') { const f = Math.sin(t * 5 + o.o) > .55; cloud(-58, 6, .95, '#241f3d'); cloud(-52, -3, .8, f ? '#7a6fae' : '#463c68'); g.fillStyle = '#ffd35c'; if (f) { g.beginPath(); g.moveTo(4, 32); g.lineTo(-14, 58); g.lineTo(-2, 58); g.lineTo(-12, 84); g.lineTo(18, 50); g.lineTo(6, 50); g.lineTo(16, 32); g.fill(); } g.fillStyle = '#ffe9b8'; for (const k of [-14, 12]) { g.beginPath(); g.ellipse(k, -6, 6, 7, 0, 0, 7); g.fill(); } g.fillStyle = '#1b1730'; for (const k of [-16, 10]) { g.beginPath(); g.arc(k, -4, 3, 0, 7); g.fill(); } g.strokeStyle = '#1b1730'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-23, -19); g.lineTo(-7, -13); g.moveTo(21, -19); g.lineTo(5, -13); g.moveTo(-8, 14); g.quadraticCurveTo(-1, 6, 7, 14); g.stroke(); }
  g.restore();
}
const burst = (x, y, c, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 50 + Math.random() * 190; puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, r: 3 + Math.random() * 6, c }); } };

/* ---------- play ---------- */
function step(dt) {
  left -= dt; const pace = 1 + (TIME - left) / TIME * .55;
  const kx = (keys.r || 0) - (keys.l || 0), ky = (keys.d || 0) - (keys.u || 0); if (kx || ky) { me.tx = me.x + kx * 110; me.ty = me.y + ky * 110; }
  me.tx = Math.max(40, Math.min(W - 40, me.tx)); me.ty = Math.max(40, Math.min(H - 40, me.ty)); const f = 1 - Math.exp(-dt * 7), dy = (me.ty - me.y) * f; me.x += (me.tx - me.x) * f; me.y += dy; me.a += (Math.max(-.5, Math.min(.5, dy * .07)) - me.a) * .16; me.eat -= dt; safe -= dt; chainT -= dt; if (chainT < 0) chain = 0;
  if ((next -= dt) < 0) { next = 1.25 / pace; const y = 70 + Math.random() * (H - 170), n = 2 + Math.random() * 3 | 0, c = (Math.random() - .5) * 1.4; for (let i = 0; i < n; i++) items.push({ k: 'star', x: W + 40 + i * 56, y: Math.max(40, Math.min(H - 60, y + Math.sin(i * c) * 60)), vx: -200 * pace, vy: 0, r: 22, o: i }); }
  if ((nextStorm -= dt) < 0) { nextStorm = (3.1 + Math.random() * 1.4) / pace; items.push({ k: 'storm', x: W + 90, y: 80 + Math.random() * (H - 190), vx: -175 * pace, vy: 0, r: 40, o: Math.random() * 6 }); }
  if ((nextComet -= dt) < 0) { nextComet = 4.6; items.push({ k: 'comet', x: W + 40, y: 40 + Math.random() * H * .4, vx: -310, vy: 60 + Math.random() * 60, r: 28, o: 0 }); note(1400, .5, 'sine', .04, .5); }
  for (const o of items) {
    o.x += o.vx * dt; o.y += o.vy * dt; if (o.k === 'storm') o.y += Math.sin(t * 1.6 + o.o) * 34 * dt;
    const d = Math.hypot(o.x - me.x - 14, o.y - me.y); if (o.k !== 'storm' && d < 120) { o.x += (me.x + 14 - o.x) * dt * 3; o.y += (me.y - o.y) * dt * 3; } /* a little help */
    if (d < o.r + (o.k === 'storm' ? 6 : 30)) {
      if (o.k === 'storm') { if (safe > 0) continue; o.gone = 1; lives--; safe = 1.6; shake = .4; chain = 0; hearts(); burst(o.x, o.y, '#7a6fae', 18); note(150, .4, 'sawtooth', .1, .4); if (!lives) return over(); }
      else { o.gone = 1; chain++; chainT = 1.6; me.eat = .22; const p = o.k === 'comet' ? 10 : 2; score += p; words.push({ x: o.x, y: o.y - 16, l: 1, s: `+${p}` }); burst(o.x, o.y, o.k === 'comet' ? '#7ff0dd' : '#ffd35c', o.k === 'comet' ? 26 : 9); note(520 * 1.06 ** Math.min(chain * 2, 18), .15); if (p > 2) note(1040, .35, 'sine', .1, 1.5); }
    }
  }
  items = items.filter(o => !o.gone && o.x > -160 && o.y < H + 120); hud(); if (left <= 0) over();
}
function draw(dt) {
  g.setTransform(S, 0, 0, S, 0, 0); if (shake > 0) { shake -= dt; g.translate(Math.sin(t * 90) * 9 * shake, Math.cos(t * 70) * 9 * shake); } back(); items.forEach(item); dragon();
  for (const p of puffs) { p.l -= dt * 1.8; p.x += p.vx * dt; p.y += p.vy * dt; g.save(); g.globalAlpha = Math.max(0, p.l); g.translate(p.x, p.y); g.fillStyle = p.c; starPath(Math.max(.1, p.r * p.l), 4, .35); g.fill(); g.restore(); } puffs = puffs.filter(p => p.l > 0);
  g.textAlign = 'center'; g.font = '700 25px "Cinzel Decorative",Georgia,serif'; for (const w of words) { w.l -= dt * 1.2; w.y -= 46 * dt; g.globalAlpha = Math.max(0, w.l); g.fillStyle = '#fffbe8'; g.strokeStyle = '#15324f'; g.lineWidth = 5; g.strokeText(w.s, w.x, w.y); g.fillText(w.s, w.x, w.y); } g.globalAlpha = 1; words = words.filter(w => w.l > 0);
}
function loop(now) {
  if (!vis) return; const dt = Math.min(.04, (now - last) / 1000 || .016); last = now; t += dt;
  if (state === 'play') step(dt); else { me.x += (W * .24 - me.x) * .05; me.y += (H * .5 + Math.sin(t * 1.5) * 26 - me.y) * .06; me.a *= .9; if (state === 'ready' && !items.length) items = [['star', .44, .16], ['star', .52, .2], ['comet', .66, .22], ['storm', .86, .66], ['star', .36, .8]].map(([k, x, y], i) => ({ k, x: W * x, y: H * y, vx: -1, vy: .3, r: 20, o: i })); }
  draw(dt); requestAnimationFrame(loop);
}
size(); const ro = new ResizeObserver(() => { size(); if (!vis) draw(0); }); ro.observe(cv);
const io = new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !vis) { vis = true; last = performance.now(); requestAnimationFrame(loop); } if (!v) { vis = false; pause(); } }, { threshold: .05 }); io.observe(cv);
}
