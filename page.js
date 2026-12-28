'use strict';
/* Content lists first (edit these), then the scroll engine. */
{
const SKILLS = [
  { name: 'HTML & CSS', color: '#ff8a4c', fill: .9, text: 'The base of every brew. Clean structure, fluid layouts and styles that hold up on any screen.' },
  { name: 'JavaScript', color: '#ffd24a', fill: .84, text: 'Makes the page think. Interactions, data, and small games like the one further down.' },
  { name: 'React', color: '#58d6e8', fill: .78, text: 'For larger apps built from small reusable parts that stay easy to change.' },
  { name: 'Three.js', color: '#b48cf2', fill: .7, text: 'Real 3D in the browser. The castle, the library and the glass worlds on this page are made with it.' },
  { name: 'Node.js', color: '#7fd46a', fill: .66, text: 'The quiet work behind the curtain: servers, APIs and forms that reach the right inbox.' },
  { name: 'UI design', color: '#ff7f9f', fill: .8, text: 'Layout, colour and type decided on paper first, so the build has a clear shape.' },
  { name: 'Motion', color: '#5fe0b0', fill: .88, text: 'Movement with a reason. It guides the eye, explains a change and then gets out of the way.' },
  { name: 'Git', color: '#f05a4a', fill: .74, text: 'Every change recorded and every mistake reversible, with no magic needed.' }
];

const cloud = (x, y, s, o) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0c-22 0-24-28-3-30C2-54 40-56 48-34c22-8 40 8 34 22 14 0 14 12 2 12Z" fill="#fff" opacity="${o}"/>`;
const twice = s => `<g>${s}</g><g transform="translate(400)">${s}</g>`;
const crane = (x, y, s, f) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 46-14 92 0 46 16Z" fill="${f}"/><path d="M92 0 122-26 112 2Z" fill="#d8c08e"/><path d="M0 0-34-24-6 8Z" fill="#fff4d6"/><path class="flapw" d="M28-5 60-66 70-6Z" fill="#fff9e8"/><path class="flapw late" d="M40-5 88-50 74-4Z" fill="#cdb583"/></g>`;
const WORK = [
  { name: 'Burrowbook', what: 'A notes app where every note grows into a plant.', tags: 'My own app for Mac, PC and Android', app: true,
    more: 'Type “kal Neha ko birthday wish karna hai” and it offers a reminder for the right day. Tuck, the mole who lives under the garden, delivers it as a joke. No account, no ads, and your notes stay on your device.',
    pics: [['img/burrowbook-mac.jpg', 'Burrowbook on a Mac: note list, garden and editor'], ['img/burrowbook-garden.jpg', 'The garden and notes on a phone'], ['img/burrowbook-jokes.jpg', 'Reminders written as jokes in Hinglish'], ['img/burrowbook-remind.jpg', 'A reminder offered while typing a note']] },
  { name: 'Paper bird post', what: 'A chat app where messages arrive the moment they are sent.', sample: true, tags: 'Messaging, Node.js, live updates', more: 'Conversations open instantly, messages land the moment they are sent, and nothing gets lost when the connection drops.', art: `
    <rect width="400" height="400" fill="#e2835c"/><circle cx="200" cy="214" r="112" fill="#f7c97b"/><circle cx="200" cy="214" r="76" fill="#fce3a4"/>
    <g class="pass slow">${twice(cloud(20, 120, 1.1, .5) + cloud(250, 90, .8, .4) + cloud(150, 330, 1.5, .45))}</g>
    <path d="M0 330 70 288l60 26 80-52 70 44 60-30 60 36v90H0Z" fill="#8d3d44"/><path d="M0 366 90 326l90 34 100-40 120 44v60H0Z" fill="#5a2338"/>
    <g class="bob">${crane(140, 196, 1.25, '#fff1cc')}</g><g class="bob late">${crane(60, 118, .6, '#ffe7b6')}</g><g class="bob slow">${crane(262, 128, .5, '#ffe7b6')}</g>` },
  { name: 'The sky ferry', what: 'A travel site for finding routes and booking a seat.', sample: true, tags: 'Booking, maps, UI design', more: 'Search a route, compare times on a map and hold a seat. The whole booking fits on one screen, even on a small phone.', art: `
    <rect width="400" height="400" fill="#57a7a8"/><rect y="230" width="400" height="170" fill="#8ec9b5"/><g class="pass slow">${twice(cloud(10, 110, 1, .75) + cloud(220, 70, 1.3, .6))}</g>
    <g class="pass" style="animation-duration:20s">${twice('<path d="M0 400V320L80 250l70 70 70-90 80 90 100-60v140Z" fill="#3b8078"/>')}</g>
    <g class="hop"><path d="M96 158C96 82 304 82 304 158s-60 62-104 62S96 214 96 158Z" fill="#cf4b40"/><path d="M160 104c-24 40-18 90 16 114M240 104c24 40 18 90-16 114" fill="none" stroke="#f6d58f" stroke-width="9"/><path d="M130 210l20 54M270 210l-20 54M200 220v44" stroke="#3b2418" stroke-width="3"/><path d="M116 262h168c0 40-34 62-84 62s-84-22-84-62Z" fill="#7a4526"/><path d="M106 256h188v12H106Z" fill="#a86a3a"/>${[146, 182, 218, 254].map(x => `<circle cx="${x}" cy="287" r="9" fill="#ffd98f"/>`).join('')}<path d="M296 172l44-22-8 34 10 26Z" fill="#8f2d2f"/></g>
    <g class="pass">${twice(cloud(60, 380, 1.6, .9) + cloud(270, 396, 1.4, .8))}</g>` },
  { name: 'The weather glass', what: 'A dashboard that turns live numbers into a clear forecast.', sample: true, tags: 'Dashboard, charts, data', more: 'Numbers arrive live and turn into plain charts, so a busy person can see in five seconds what changed and why.', art: `
    <rect width="400" height="400" fill="#1c2350"/><g class="swirl" style="transform-origin:200px 200px"><path d="M200 30c120 0 176 110 150 190-24 76-130 104-190 54-44-38-30-110 26-122 40-8 70 26 56 56" fill="none" stroke="#5b6fc0" stroke-width="30" stroke-linecap="round" opacity=".7"/><path d="M200 372C70 372 26 262 58 178 86 104 180 84 236 122" fill="none" stroke="#8e9be0" stroke-width="16" stroke-linecap="round" opacity=".6"/></g>
    <path class="zap" d="m214 96-54 92h38l-24 88 82-114h-42l30-66Z" fill="#ffe27a"/>
    <g>${[70, 118, 166, 214, 262, 310].map((x, i) => `<rect class="grow" style="animation-delay:-${i * .6}s;transform-origin:${x}px 360px" x="${x - 15}" y="${[300, 276, 290, 250, 268, 236][i]}" width="30" height="130" rx="5" fill="${i === 5 ? '#ff9c5a' : '#7fe0c8'}"/>`).join('')}</g><rect y="358" width="400" height="50" fill="#101634"/>` }
];

/* Milestones for the star chart: { em, h, p, art }. The chart and its menu link stay hidden while this is empty. */
const STOPS = [];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))), ease = t => t * t * (3 - 2 * t);

/* ---------- fill the sections ---------- */
const nm = $('#name'); let n = 0;
nm.innerHTML = nm.textContent.split(' ').map(w => `<span aria-hidden="true">${[...w].map(c => `<i style="--i:${n++}">${c}</i>`).join('')}</span>`).join(' ');

const SHAPES = [
  ['M40 8h20v38c24 8 36 26 36 48 0 28-20 44-46 44S4 122 4 94c0-22 12-40 36-48Z', 52, 138],
  ['M38 8h24v40l32 74c4 10-2 16-10 16H16c-8 0-14-6-10-16l32-74Z', 50, 138],
  ['M34 8h32v18c8 4 12 10 12 18v80c0 8-6 14-14 14H36c-8 0-14-6-14-14V44c0-8 4-14 12-18Z', 36, 138],
  ['M36 8h28v26l26 24c6 6 6 12 2 18L64 130c-6 10-22 10-28 0L8 76c-4-6-4-12 2-18l26-24Z', 40, 138]
];
const bottle = (s, i) => {
  const [d, top, bot] = SHAPES[[0, 2, 1, 3, 3, 0, 2, 1][i]], y = bot - (bot - top) * s.fill;
  return `<button type="button" id="b${i}" aria-pressed="${!i}"><svg viewBox="0 0 100 144" aria-hidden="true"><defs><clipPath id="c${i}"><path d="${d}"/></clipPath></defs>
    <path d="${d}" fill="#d9fff01f"/><g clip-path="url(#c${i})"><g class="liq" data-drop="${bot - y + 8}"><path class="wave" style="animation-duration:${2.6 + i * .3}s" d="M-50 ${y}q12.5-7 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V150H-50Z" fill="${s.color}"/><path d="M0 ${y + 16}h100V150H0Z" fill="#000" opacity=".12"/><circle cx="38" cy="${y + 26}" r="4" fill="#fff" opacity=".5"/><circle cx="58" cy="${y + 40}" r="2.6" fill="#fff" opacity=".5"/><circle cx="47" cy="${y + 54}" r="3" fill="#fff" opacity=".4"/></g></g>
    <path d="${d}" fill="none" stroke="#d3f0e4" stroke-width="3" opacity=".85"/><path d="M${SHAPES[[0, 2, 1, 3, 3, 0, 2, 1][i]] === SHAPES[2] ? '31 52v58' : '26 84c-4 14 0 26 8 34'}" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/><rect x="34" y="-4" width="32" height="15" rx="4" fill="#a9713d"/></svg><span class="lab">${s.name.replace('&', '&amp;')}</span></button>`;
};
$('#shelves').innerHTML = [0, 4].map(o => `<div class="shelf">${SKILLS.slice(o, o + 4).map((s, i) => bottle(s, i + o)).join('')}</div>`).join('');
$('#bubbles').innerHTML = Array.from({ length: 13 }, (_, i) => `<circle cx="${98 + i * 19}" cy="${88 + (i * 7) % 14}" r="${5 + (i * 5) % 9}" style="--d:${1.8 + (i * 7) % 5 * .4}s;--w:-${i * .6}s;--r:-${50 + (i * 23) % 70}px;transform-origin:${98 + i * 19}px 92px"/>`).join('');
const pour = i => { const s = SKILLS[i]; root.style.setProperty('--brew', s.color); $('#recipe').innerHTML = '<h3></h3><p></p>'; $('#recipe h3').textContent = s.name; $('#recipe p').textContent = s.text; $$('#shelves button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
$$('#shelves button').forEach((b, i) => b.addEventListener('click', () => pour(i))); pour(0);

/* Inside claude.ai the page cannot hand out files or open windows, so only the live preview is offered there. */
const framed = self !== top, GET = `<div class="get"><button class="btn tryit" type="button">Try it here</button>${framed ? '' : `<a class="btn ghost" href="https://github.com/DBcooperMe/burrowbook/raw/main/download/Burrowbook-Mac.zip">Mac app</a><a class="btn ghost" href="https://dbcooperme.github.io/burrowbook/" target="_blank" rel="noopener">PC app</a></div><p class="how">On a PC, press Install in Edge or Chrome. On a Mac, allow it once in Privacy &amp; Security.</p><div hidden>`}</div>`;
const plain = calm || !window.World; if (plain) root.classList.add('plain');
$('#worlds').innerHTML = WORK.map((w, i) => `<article class="world ${i % 2 ? 'right' : ''}">${!plain ? '' : w.pics ? `<img class="art" src="${w.pics[1][0]}" alt="${w.pics[1][1]}">` : `<svg class="art" viewBox="0 0 400 400" aria-hidden="true">${w.art}</svg>`}<h3>${w.name}</h3><p>${plain ? w.more : w.what}</p><small>${w.sample ? 'Sample project' : w.tags}</small>${plain && w.app ? GET : ''}${plain ? '' : `<button class="btn" type="button" id="in${i}">Step inside</button>`}</article>`).join('');
const charted = STOPS.length > 0; $('#journey').hidden = $('#bar a[href="#journey"]').hidden = !charted;
$('#stops').innerHTML = STOPS.map(s => `<article class="stop"><div><em>${s.em}</em><h3>${s.h}</h3><p>${s.p}</p></div><svg class="draw" viewBox="0 0 320 216" aria-hidden="true">${s.art.replace(/<(path|circle|ellipse)/g, '<$1 pathLength="1"')}</svg></article>`).join('');

/* ---------- measure ---------- */
const top0 = $('#top'), about = $('#about'), skills = $('#skills'), work = $('#work'), journey = $(charted ? '#journey' : '#game'), contact = $('#contact'), sheet = $('.sheet'), chart = $('#chart');
let vh = 1, vw = 1, box = {}, len = 0, marks = [];
const measure = () => {
  vh = innerHeight; vw = innerWidth;
  for (const [k, e] of Object.entries({ top0, about, skills, work, journey, contact })) { const r = e.getBoundingClientRect(); box[k] = { y: r.top + scrollY, h: r.height }; }
  if (!charted) return;
  const s = sheet.getBoundingClientRect(), pts = $$('.stop').map((e, i) => { const r = e.getBoundingClientRect(); return [vw <= 760 ? 34 : s.width / 2 + (i % 2 ? 34 : -34) * (vw < 1000 ? .5 : 1), r.top - s.top + (vw <= 760 ? 30 : r.height * .5)]; });
  box.sheet = { y: s.top + scrollY, h: s.height };
  const all = [[vw <= 760 ? 34 : s.width / 2, pts[0][1] - 120], ...pts, [vw <= 760 ? 34 : s.width / 2, s.height - 44]];
  const d = all.map((p, i) => { if (!i) return `M${p}`; const q = all[i - 1], m = (p[1] - q[1]) * .45, w = vw <= 760 ? 14 : 60; return `C${q[0] + (i % 2 ? w : -w)} ${q[1] + m} ${p[0] + (i % 2 ? w : -w)} ${p[1] - m} ${p}`; }).join('');
  const star = (x, y, r) => `<path class="node" d="M${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * .48 : r; return `${(x + Math.sin(a) * q).toFixed(1)} ${(y - Math.cos(a) * q).toFixed(1)}`; }).join('L')}Z"/>`;
  chart.innerHTML = `<path class="guide" d="${d}"/><path class="done" d="${d}"/>${pts.map(p => star(p[0], p[1], 19)).join('')}<path class="comet" d="M0-11C9-11 13-5 13 0S9 11 0 11C-14 9-34 3-58 0-34-3-14-9 0-11Z"/>`;
  const done = chart.querySelector('.done'); len = done.getTotalLength(); done.style.strokeDasharray = len;
  marks = pts.map(p => { let best = 0, bd = 1e9; for (let k = 0; k <= 200; k++) { const q = done.getPointAtLength(len * k / 200), z = Math.hypot(q.x - p[0], q.y - p[1]); if (z < bd) { bd = z; best = k / 200; } } return best; });
};

/* ---------- scroll engine ---------- */
const beats = $$('.act .beat').map(e => ({ e, act: e.closest('.act').id, t: e.dataset.beat.split(',').map(Number), letter: e.classList.contains('letter') }));
const chars = $$('#name i'), panels = $$('.world'), bottles = $$('#shelves button'), liqs = $$('.liq'), draws = $$('.draw'), stops = $$('.stop'), links = $$('#bar nav a');
let sy = scrollY, mx = 0, my = 0, tx = 0, ty = 0, last = 0, inside = -1, insideAt = 0;
addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (e.pointerType === 'mouse') sprinkle(e.clientX, e.clientY, 2); }, { passive: true });
addEventListener('pointerdown', e => sprinkle(e.clientX, e.clientY, 16), { passive: true });

/* wand sparks */
const sc = $('#sparks'), sg = sc.getContext('2d'); let bits = [], dirty = false;
const fit = () => { sc.width = innerWidth; sc.height = innerHeight; };
function sprinkle(x, y, k) { if (calm || document.body.classList.contains('playing') || bits.length > 160) return; for (let i = 0; i < k; i++) { const a = Math.random() * 6.28, v = Math.random() * (k > 4 ? 170 : 34); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, l: 1, r: 2 + Math.random() * 5, c: ['#ffcf87', '#fff3d6', '#7fe8d2', '#ff9a6a'][Math.random() * 4 | 0] }); } }
function sparks(dt) {
  const S = window.Spells; if (!bits.length && !dirty && !(S && S.busy)) return; sg.clearRect(0, 0, sc.width, sc.height); if (S) S.paint(sg, dt, sc.width, sc.height, last / 1000); dirty = bits.length > 0 || !!(S && S.busy);
  for (const b of bits) { b.l -= dt * 1.5; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 90 * dt; const r = b.r * Math.max(0, b.l); sg.fillStyle = b.c; sg.globalAlpha = Math.max(0, b.l); sg.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .785, q = i % 2 ? r * .3 : r * 1.5; sg.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); } sg.fill(); }
  sg.globalAlpha = 1; bits = bits.filter(b => b.l > 0);
}

const show = (e, v) => { if (e._v !== v) { e._v = v; e.style.visibility = v ? 'visible' : 'hidden'; } };
function html(p1, p2) {
  for (const b of beats) {
    const p = b.act === 'top' ? p1 : p2, [a, c, d, f] = b.t, i = ease(seg(p, a, c)), o = ease(seg(p, d, f)), v = i * (1 - o); show(b.e, v > .004); if (v <= .004) continue;
    b.e.style.opacity = v;
    b.e.style.transform = b.letter ? `perspective(1300px) translate3d(0,${(1 - i) * 46 - o * 24}vh,${-o * -260}px) rotateX(${(1 - i) * -48 + o * 22}deg) rotateZ(${(1 - i) * 7 - o * 5 + Math.sin(last * .0011) * .5}deg)` : b.e.classList.contains('hero') ? '' : `translate3d(0,${(1 - i) * 44 - o * 60}px,0) scale(${1 + o * .16})`;
    if (b.e.classList.contains('hero')) chars.forEach((c, k) => { const q = ease(seg(p, .06 + k * .006, .2 + k * .006)); c.style.translate = q ? `${(k - 4) * q * 34}px ${-q * (60 + k % 3 * 70)}px` : ''; c.style.rotate = q ? `${(k % 2 ? 1 : -1) * q * 40}deg` : ''; });
  }
  /* bottles settle on the shelf and fill up */
  const k = calm ? 1 : seg(sy, box.skills.y - vh * .85, box.skills.y - vh * .06);
  bottles.forEach((b, i) => { const q = ease(seg(k, .25 + i * .055, .6 + i * .055)); b.style.transform = q < 1 ? `translateY(${(1 - q) * -70}px) rotate(${(1 - q) * (i % 2 ? 11 : -11)}deg)` : ''; liqs[i].style.transform = `translateY(${(1 - ease(seg(k, .4 + i * .05, .65 + i * .05))) * liqs[i].dataset.drop}px)`; });
  /* flying between the glass worlds: each one holds still for half of its share of the scroll */
  if (!plain) { const k = tour(); panels.forEach((e, i) => { const v = i ? ease(seg(k, i - .42, i - .06)) * (1 - ease(seg(k, i + .06, i + .4))) : ease(seg(sy, box.work.y - vh * .7, box.work.y - vh * .15)) * (1 - ease(seg(k, .06, .4))), a = inside < 0 ? v : 0; if (e._a !== a) { e._a = a; show(e, a > .01); e.classList.toggle('on', a > .5); e.style.opacity = a; e.style.setProperty('--dy', `${(1 - a) * (k < i ? 60 : -60)}px`); } }); }
  /* star chart unfolds, then the comet runs */
  if (!charted) return;
  const open = calm ? 1 : .12 + .88 * ease(seg(sy, box.journey.y - vh * .8, box.journey.y + vh * .05)), half = open * 50; sheet.style.setProperty('--open', open);
  $$('.flap').forEach(f => { f.style.setProperty('--open', open); f.style.setProperty('--fw', `${Math.min(half, 50 - half) * .5}%`); });
  const run = seg(sy + vh * .62, box.sheet.y + box.sheet.h * .12, box.sheet.y + box.sheet.h * .97), done = chart.querySelector('.done'), comet = chart.querySelector('.comet');
  done.style.strokeDashoffset = len * (1 - run); const a = done.getPointAtLength(len * run), b = done.getPointAtLength(Math.max(0, len * run - 6)), z = run > 0 ? Math.atan2(a.y - b.y, a.x - b.x) * 57.3 : 90;
  comet.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${z})`); chart.querySelectorAll('.node').forEach((e, i) => e.classList.toggle('on', run >= marks[i] - .004)); draws.forEach((e, i) => e.style.setProperty('--ink-p', ease(seg(run, marks[i] - .16, marks[i] + .03))));
}

const tour = () => { const n = WORK.length, u = seg(sy, box.work.y, box.work.y + box.work.h - vh) * (n + .3), i = Math.min(n, Math.floor(u)); return i >= n ? n : i + ease(seg(u - i, 0, .56)); };
/* the real app, running in a window of its own on this page */
let trying = false; const endTry = () => { if (!trying) return; trying = false; $('#tryout').hidden = true; $('#tryout iframe').remove(); document.documentElement.style.overflow = ''; const b = document.querySelector('.tryit'); if (b) b.focus({ preventScroll: true }); };
addEventListener('click', e => { if (!e.target.closest('.tryit')) return; trying = true; const f = document.createElement('iframe'); f.src = location.hostname === 'dbcooperme.github.io' ? '/burrowbook/index.html#try' : 'app/index.html#try'; f.title = 'Burrowbook, live'; f.allow = 'autoplay; clipboard-write'; $('#tryout').append(f); $('#tryout').hidden = false; document.documentElement.style.overflow = 'hidden'; f.addEventListener('load', () => f.focus()); });
$('#tryX').addEventListener('click', endTry);
const step = i => { inside = i; insideAt = scrollY; const W = window.World, w = WORK[i]; W.enter(i); $('#wName').textContent = w.name; $('#wText').textContent = w.more; $('#wTags').textContent = w.sample ? 'Sample project' : w.tags; $('#wGet').innerHTML = w.app ? GET : ''; $('#wPics').innerHTML = (w.pics || []).map(([src, alt], k) => `<button type="button" id="pic${k}"><img src="${src}" alt="${alt}"></button>`).join(''); (w.pics || []).forEach(([src, alt], k) => $('#pic' + k).addEventListener('click', () => { $('#big img').src = src; $('#big img').alt = alt; $('#big').hidden = false; $('#bigX').dataset.back = 'pic' + k; $('#bigX').focus({ preventScroll: true }); })); $('#within').hidden = false; requestAnimationFrame(() => $('#within').classList.add('on')); $('#wOut').focus({ preventScroll: true }); };
const out = () => { if (inside < 0) return; $('#big').hidden = true; const b = $('#in' + inside); inside = -1; window.World.leave(); $('#within').classList.remove('on'); setTimeout(() => { if (inside < 0) $('#within').hidden = true; }, 500); if (b) setTimeout(() => b.focus({ preventScroll: true }), 60); };
WORK.forEach((_, i) => { const b = $('#in' + i); if (b) b.addEventListener('click', () => step(i)); }); $('#wOut').addEventListener('click', out); const shut = () => { $('#big').hidden = true; const b = $('#' + $('#bigX').dataset.back); if (b) b.focus({ preventScroll: true }); }; $('#big').addEventListener('click', shut); addEventListener('keydown', e => { if (e.key === 'Escape') trying ? endTry() : $('#big').hidden ? out() : shut(); }); addEventListener('scroll', () => { if (inside >= 0 && Math.abs(scrollY - insideAt) > 90) out(); }, { passive: true });

let cur = '';
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const goal = scrollY; sy += (goal - sy) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - sy) < .4) sy = goal;
  mx += (tx - mx) * dt * 2.6; my += (ty - my) * dt * 2.6;
  const p1 = seg(sy, 0, box.top0.h - vh), p2 = seg(sy, box.about.y, box.about.y + box.about.h - vh);
  if (!calm) html(p1, p2); sparks(dt);
  root.style.setProperty('--burn', seg(sy, 0, root.scrollHeight - vh).toFixed(3));
  const W = window.World;
  if (W && !document.hidden && !trying) {
    const T = now / 1000, far = Math.max(goal, sy), post = far > box.contact.y - vh, hid = Math.min(goal, sy) > box.journey.y && !post, dusk = sy > box.about.y + box.about.h - vh;
    if (post) W.render('post', calm ? 1 : seg(sy, box.contact.y - vh, box.contact.y + box.contact.h - vh), T, dt, mx, my);
    else if (hid) { /* the paper chart and the game cover everything */ }
    else if (dusk && !plain) W.render('dusk', tour() / WORK.length, T, dt, mx, my, seg(sy, box.about.y + box.about.h - vh, box.work.y - vh * .1));
    else p1 < 1 ? W.render('lake', calm ? 0 : p1, T, dt, mx, my) : W.render('hall', calm ? .3 : p2, T, dt, mx, my);
  }
  const mid = goal + vh * .5, id = ['contact', 'game', 'journey', 'work', 'skills', 'about'].find(i => { const e = document.getElementById(i); return !e.hidden && e.offsetTop <= mid; }) || '';
  if (id !== cur) { cur = id; links.forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  if (!calm || !frame.done) requestAnimationFrame(frame);
}
const start = () => { fit(); measure(); };
start(); addEventListener('resize', start); const ro = new ResizeObserver(measure); ro.observe(document.querySelector('main')); if (document.fonts) document.fonts.ready.then(measure);
if (calm) html(0, 0), beats.forEach(b => { show(b.e, true); b.e.style.opacity = 1; b.e.style.transform = ''; });
requestAnimationFrame(frame);

/* ---------- contact ---------- */
$('#copy').addEventListener('click', async e => {
  const b = e.currentTarget; let ok = true;
  try { await navigator.clipboard.writeText($('#mail').textContent.trim()); } catch (x) { ok = false; }
  if (!ok) { const r = document.createRange(); r.selectNodeContents($('#mail')); getSelection().removeAllRanges(); getSelection().addRange(r); }
  b.textContent = ok ? 'Copied, off it flies' : 'Email selected, press copy'; if (window.World) window.World.bird(); setTimeout(() => { b.textContent = 'Copy my email'; }, 3200);
});
}
