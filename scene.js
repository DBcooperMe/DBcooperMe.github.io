'use strict';
/* The 3D world behind the page: a lantern lake and star tower, a flying library,
   then an endless dusk where every project lives in its own glass world. Spells change all of it.
   page.js tells it which act is on screen and how far through it we are. */
{
const T = window.THREE, root = document.documentElement;
const canvas = document.getElementById('world');
let R = null;
if (T) { try { R = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); } catch (e) { R = null; } }
if (!R) root.classList.add('flat');
else {
  const small = innerWidth < 760;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mix = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const ease = t => t * t * (3 - 2 * t);
  const hot = (r, g, b) => new T.Color().setRGB(r, g, b);

  const paint = (w, h, fn) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const glowTex = paint(128, 128, (g, w) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, '#fff'); r.addColorStop(.18, '#ffffff99'); r.addColorStop(.5, '#ffffff22'); r.addColorStop(1, '#fff0');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  const glow = (color, size, opacity = 1, add = true) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, fog: false, blending: add ? T.AdditiveBlending : T.NormalBlending }));
    s.scale.setScalar(size); return s;
  };

  const NOISE = `
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return noise(p)*.5+noise(p*2.1+3.)*.27+noise(p*4.3+7.)*.15+noise(p*8.7)*.08;}`;

  /* ---------- shared pieces ---------- */
  const clock = { value: 0 };
  const sky = (top, midc, low, cloud) => new T.Mesh(new T.SphereGeometry(900, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { t: clock, top: { value: new T.Color(top) }, midc: { value: new T.Color(midc) }, low: { value: new T.Color(low) }, cloud: { value: new T.Color(cloud) } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform float t;uniform vec3 top,midc,low,cloud;${NOISE}
      void main(){vec3 d=normalize(v);float h=max(d.y,0.);
        vec3 c=mix(low,midc,smoothstep(0.,.2,h));c=mix(c,top,smoothstep(.14,.7,h));
        float f=fbm(d.xz/(d.y+.22)*1.7+vec2(t*.012,0.));
        c=mix(c,cloud,smoothstep(.46,.78,f)*.55*smoothstep(.02,.2,h));
        gl_FragColor=vec4(c,1.);}`
  }));
  const stars = (n, minY) => {
    const p = [], c = [];
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, y = minY + (1 - minY) * rnd(), r = Math.sqrt(1 - y * y), b = .25 + rnd() ** 3 * 1.6;
      p.push(Math.sin(a) * r * 800, y * 800, Math.cos(a) * r * 800); c.push(b, b, b * .94);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return new T.Points(g, new T.PointsMaterial({ size: small ? 2.4 : 2.1, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  };
  /* A mirror at y = 0: rippled for the lake, polished for the hall floor. */
  const mirrorTex = { value: null }, iceU = { value: 0 };
  const mirror = (w, d, deep, fog, dens, amp, tile, strength) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.ShaderMaterial({
      uniforms: { t: clock, ice: iceU, tex: mirrorTex, deep: { value: new T.Color(deep) }, fogc: { value: new T.Color(fog) }, dens: { value: dens }, amp: { value: amp }, tile: { value: tile }, strength: { value: strength } },
      vertexShader: 'varying vec3 w;varying vec4 c;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;c=projectionMatrix*viewMatrix*p;gl_Position=c;}',
      fragmentShader: `varying vec3 w;varying vec4 c;uniform float t,dens,amp,tile,strength,ice;uniform sampler2D tex;uniform vec3 deep,fogc;${NOISE}
        void main(){vec2 uv=c.xy/c.w*.5+.5;uv.y=1.-uv.y;float d=distance(cameraPosition,w);
          float a=noise(w.xz*vec2(.16,.5)+vec2(t*.25,t*.5)),b=noise(w.xz*vec2(.5,1.5)-vec2(t*.4,t*.2));
          vec2 o=vec2(a-.5+(b-.5)*.6,(b-.5)+(a-.5)*.8)*amp*(1.-ice*.86);
          vec3 r=vec3(0.);for(int i=0;i<5;i++){float k=float(i)-2.;r+=texture2D(tex,clamp(uv+o+vec2(0.,k*amp*.36),.001,.999)).rgb;}r*=.2;
          float f=pow(1.-clamp(normalize(cameraPosition-w).y,0.,1.),2.2);
          vec3 col=mix(deep,r,mix(.3,1.,f)*strength);
          if(ice>.001){float k1=abs(noise(w.xz*.085+3.)-.5),k2=abs(noise(w.xz*.21+9.)-.5);float cr=(1.-smoothstep(.0,.016,k1))+.6*(1.-smoothstep(.0,.014,k2));col=mix(col,vec3(.1,.2,.25)+r*.55+vec3(.4,.52,.56)*cr+vec3(.08,.1,.11)*fbm(w.xz*.5),ice*.85);}
          if(tile>0.){vec2 g=abs(fract(w.xz/tile)-.5);col*=1.-.45*smoothstep(.485,.5,max(g.x,g.y));col+=deep*hash(floor(w.xz/tile))*.7;}
          col=mix(col,fogc,1.-exp(-d*d*dens*dens));gl_FragColor=vec4(col,1.);}`
    }));
    m.rotation.x = -Math.PI / 2; return m;
  };

  /* A letter folded into a bird. */
  const makeBird = (light, shade) => {
    const o = new T.Group(), tri = (pts, color) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return new T.Mesh(g, new T.MeshLambertMaterial({ color, side: T.DoubleSide, flatShading: true, emissive: color, emissiveIntensity: .22 })); };
    o.add(tri([[0, .5, -1], [.34, -.1, .2], [0, .1, 1.3], [0, .5, -1], [0, .1, 1.3], [-.34, -.1, .2]], light));
    o.add(tri([[0, .4, -.8], [0, 1.25, -2.1], [.16, .1, -.5], [0, .4, -.8], [-.16, .1, -.5], [0, 1.25, -2.1], [0, 1.25, -2.1], [0, .98, -2.75], [0, .95, -2]], light));
    o.add(tri([[0, .1, .9], [.2, 1.1, 2.5], [-.2, 1.1, 2.5]], shade));
    const wing = k => { const g = new T.Group(); g.add(tri([[0, .3, -.8], [k * 3.1, .5, -.1], [0, .1, .9]], k > 0 ? light : shade)); const tip = new T.Group(); tip.position.set(k * 1.5, .3, 0); tip.add(tri([[0, 0, -.45], [k * 2.6, .2, .7], [0, 0, .5]], shade)); g.add(tip); g.userData.tip = tip; o.add(g); return g; };
    const r = wing(1), l = wing(-1);
    o.userData.flap = t => { const f = Math.sin(t) * .6 + .15; r.rotation.z = f; l.rotation.z = -f; r.userData.tip.rotation.z = Math.sin(t - .8) * .4; l.userData.tip.rotation.z = -r.userData.tip.rotation.z; };
    return o;
  };

  /* ---------- outside: lake, castle, floating islands ---------- */
  const ext = new T.Scene(); ext.fog = new T.FogExp2('#1c444d', .0026);
  const skyExt = sky('#061420', '#17495a', '#a5695a', '#3d6b72'), starExt = stars(small ? 500 : 900, .1); ext.add(skyExt, starExt);
  const hemi = new T.HemisphereLight('#6fa3ad', '#0b171b', 1.5); ext.add(hemi);
  const key = new T.DirectionalLight('#cfe3df', 4.2); key.position.set(-120, 150, -160); ext.add(key);
  const fill = new T.DirectionalLight('#7fb0ba', 1.5); fill.position.set(-90, 60, 160); ext.add(fill);

  const moon = new T.Mesh(new T.CircleGeometry(62, 64), new T.MeshBasicMaterial({ fog: false, map: paint(512, 512, g => {
    const r = g.createRadialGradient(210, 200, 20, 256, 256, 260); r.addColorStop(0, '#fffdf0'); r.addColorStop(1, '#d9dcc6'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
    g.globalAlpha = .42; g.fillStyle = '#8d9a92';
    [[170, 180, 70], [300, 140, 44], [340, 290, 84], [190, 340, 50], [250, 240, 30], [400, 190, 26], [120, 270, 22]].forEach(([x, y, q]) => { g.beginPath(); g.ellipse(x, y, q, q * .82, .5, 0, 7); g.fill(); });
  }) }));
  moon.material.color = hot(.86, .84, .76); moon.position.set(-96, 262, -430); ext.add(moon);
  const halo = glow('#d9e6cf', 430, .34); halo.position.copy(moon.position).z += 4; ext.add(halo);

  const ridges = [];
  const ridge = (z, y, h, color, step) => {
    const s = new T.Shape(); s.moveTo(-900, 0); let x = -900;
    while (x < 900) { const k = Math.min(1, Math.abs(x) / 280 + .35); s.lineTo(x, (y + rnd() * h) * k); x += step * (.5 + rnd()); s.lineTo(x, (y * .5 + rnd() * h * .4) * k); x += step * (.4 + rnd() * .6); }
    s.lineTo(900, 0);
    const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color, fog: false })); m.position.z = z; ext.add(m); ridges.push(m.material);
  };
  ridge(-400, 70, 90, '#4f6468', 60); ridge(-300, 44, 70, '#2f535a', 46); ridge(-200, 20, 44, '#1b3e46', 34);

  const lam = (color, flat = true) => new T.MeshLambertMaterial({ color, flatShading: flat });
  const stone = lam('#5b686a'), pale = lam('#79857f'), slate = lam('#23444c'), rock = lam('#2c3f42'), dark = lam('#152327'), metal = lam('#c9a154');
  const castle = [], warm = []; let building = false;
  const put = (geo, mat, x, y, z, ry = 0, to = ext) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; to.add(m); if (building) castle.push(m); return m; };
  const wins = [], teeth = [], BASE = 16;
  const tower = (x, z, r, h, roof, y = BASE) => {
    put(new T.CylinderGeometry(r, r * 1.1, h, 14), stone, x, y + h / 2, z);
    put(new T.CylinderGeometry(r * 1.24, r, r * .6, 14), pale, x, y + h, z);
    put(new T.CylinderGeometry(r * 1.07, r * 1.07, .7, 14), pale, x, y + h * .56, z);
    if (roof) {
      put(new T.LatheGeometry([[r * 1.38, 0], [r * 1.02, roof * .16], [r * .52, roof * .56], [.06, roof]].map(p => new T.Vector2(...p)), 14), slate, x, y + h + r * .3, z);
      put(new T.SphereGeometry(r * .11 + .1, 6, 6), metal, x, y + h + r * .3 + roof, z);
    } else for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; teeth.push([x + Math.sin(a) * r * 1.12, y + h + r * .3 + .7, z + Math.cos(a) * r * 1.12, a]); }
    for (let k = y + 5; k < y + h - 2; k += 5.2) for (const a of [-1.05, -.35, .35, 1.05]) if (rnd() < .56) wins.push([x + Math.sin(a) * (r * 1.06 + .1), k, z + Math.cos(a) * (r * 1.06 + .1), a, .8 + rnd() * .4]);
  };
  const block = (x, z, w, d, h, roof, tall) => {
    put(new T.BoxGeometry(w, h, d), stone, x, BASE + h / 2, z);
    put(new T.BoxGeometry(w + 1, .9, d + 1), pale, x, BASE + h, z);
    if (roof) {
      const s = new T.Shape(); s.moveTo(-d / 2 - 1, 0); s.lineTo(0, roof); s.lineTo(d / 2 + 1, 0);
      const g = new T.ExtrudeGeometry(s, { depth: w + 1.4, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2 - .7, 0, 0); put(g, slate, x, BASE + h, z);
    } else for (let i = -w / 2 + 1; i < w / 2; i += 2.6) teeth.push([x + i, BASE + h + 1.1, z + d / 2, 0]);
    if (tall) for (let i = -w / 2 + 3; i < w / 2 - 1; i += 4) wins.push([x + i, BASE + h * .55, z + d / 2 + .12, 0, 2.6]);
    else for (let k = BASE + 5; k < BASE + h - 2; k += 6) for (let i = -w / 2 + 2.5; i < w / 2 - 1; i += 3.6) if (rnd() < .5) wins.push([x + i, k, z + d / 2 + .12, 0, 1]);
  };
  /* the castle */
  building = true;
  block(-25, 6, 38, 17, 22, 13, true); block(12, -4, 24, 20, 36, 10); block(40, 4, 20, 14, 18, 9, true);
  [[1, 7], [23, 7], [1, -14], [23, -14]].forEach(([x, z]) => tower(x, z, 2.9, 43, 13));
  tower(27, -20, 7, 64, 0); tower(35, -17, 2.3, 20, 10, BASE + 36); tower(-8, -24, 5, 60, 19); tower(-31, -20, 5.4, 50, 18);
  tower(-37, -16, 2, 16, 8, BASE + 30); tower(-48, -8, 6.2, 38, 17); tower(8, -34, 7.6, 52, 0); tower(47, -10, 5, 38, 15); tower(59, 2, 4.2, 26, 12); tower(-63, 6, 4.4, 24, 13);
  for (const k of [-1, 1]) {
    tower(k * 10.5, 35, 4, 25, 14); tower(k * 49, 28, 5.2, 21, 13);
    put(new T.BoxGeometry(34, 13, 3), stone, k * 31, BASE + 6.5, 32);
    for (let i = 15; i < 47; i += 2.6) teeth.push([k * i, BASE + 13.7, 33.2, 0]);
    for (let i = 19; i < 45; i += 6) wins.push([k * i, BASE + 7, 33.65, 0, .8]);
  }
  put(new T.BoxGeometry(17, 2.4, 3), stone, -22, BASE + 40, -22);
  /* gate */
  const arch = (w, h) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w * .62); s.quadraticCurveTo(-w / 2, h - w * .1, 0, h); s.quadraticCurveTo(w / 2, h - w * .1, w / 2, h - w * .62); s.lineTo(w / 2, 0); s.closePath(); return s; };
  const gate = new T.Shape(); gate.moveTo(-8, 0); gate.lineTo(-8, 24); gate.lineTo(8, 24); gate.lineTo(8, 0); gate.closePath(); gate.holes.push(new T.Path(arch(9, 14).getPoints(12)));
  put(new T.ExtrudeGeometry(gate, { depth: 6, bevelEnabled: false }), stone, 0, BASE, 31);
  for (let i = -7; i < 8; i += 2.6) teeth.push([i, BASE + 24.8, 36, 0]);
  [-3, 0, 3].forEach(x => wins.push([x, BASE + 18.4, 37.15, 0, 1.2]));
  const planks = paint(256, 512, (g, w, h) => {
    for (let i = 0; i < 6; i++) { g.fillStyle = ['#5a3518', '#4b2b13', '#633c1c'][i % 3]; g.fillRect(i * 43, 0, 42, h); }
    g.fillStyle = '#1d1a17'; [70, 250, 430].forEach(y => g.fillRect(0, y, w, 26)); g.fillStyle = '#c9a154'; [70, 250, 430].forEach(y => { for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(21 + i * 43, y + 13, 6, 0, 7); g.fill(); } });
  });
  const doors = [-1, 1].map(k => {
    const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0, 8.42); s.quadraticCurveTo(0, 13.1, -k * 4.5, 14); s.lineTo(-k * 4.5, 0); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 4.5, u.getY(i) / 14);
    planks.wrapS = T.RepeatWrapping;
    return put(g, new T.MeshLambertMaterial({ map: planks, emissive: '#3a1c08', emissiveIntensity: .5 }), k * 4.5, BASE, 35);
  });
  const inside = put(new T.ShapeGeometry(arch(9, 14), 12), new T.MeshBasicMaterial({ color: hot(2.6, 1.5, .55), fog: false }), 0, BASE, 32);
  const gateGlow = glow('#ffb35c', 46, 0); gateGlow.position.set(0, BASE + 7, 38); ext.add(gateGlow);
  /* stairs with lanterns */
  for (let i = 0; i < 18; i++) put(new T.BoxGeometry(13 - i * .12, 1.1, 2.4), pale, 0, .4 + i * .9, 76 - i * 2.1);
  for (let i = 0; i < 6; i++) for (const k of [-1, 1]) {
    const y = 1 + i * 3, z = 75 - i * 7; put(new T.CylinderGeometry(.16, .22, 4, 6), dark, k * 7.4, y + 1.6, z);
    put(new T.SphereGeometry(.42, 8, 8), new T.MeshBasicMaterial({ color: hot(3.4, 2, .8) }), k * 7.4, y + 3.9, z); const g = glow('#ffab52', 9, .6); g.position.set(k * 7.4, y + 3.9, z); ext.add(g); warm.push([g, .6]);
  }
  building = false;
  /* cliff */
  const cg = new T.CylinderGeometry(76, 104, 17.5, 64, 5), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.atan2(z, x), side = Math.abs(y) < 8.7 ? 1 : .35;
    const n = Math.sin(a * 9 + y * .4) * 3 + Math.sin(a * 23 + y) * 2.4 + Math.sin(a * 41) * 1.6, k = 1 + n * side / 90; cp.setX(i, x * k); cp.setZ(i, z * k * .56);
  }
  cg.computeVertexNormals(); put(cg, rock, 0, 7.9, -2);
  /* trees */
  const trees = [];
  for (let i = 0; i < 230; i++) { const a = rnd() * 6.283, q = rnd(), r = mix(100, 80, q); const x = Math.cos(a) * r, z = Math.sin(a) * r * .56 - 2; if (Math.abs(x) < 17 && z > 0) continue; trees.push([x, q * 14, z, 4 + rnd() * 6]); }
  for (const [hx, hz, rx, hy, rz] of [[-210, -60, 120, 34, 70], [230, -90, 130, 26, 60], [-170, 40, 50, 10, 34], [190, 30, 60, 12, 36]]) {
    const g = new T.SphereGeometry(1, 24, 10, 0, 6.283, 0, 1.571); const m = put(g, rock, hx, 0, hz); m.scale.set(rx, hy, rz);
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()); const y = Math.sqrt(1 - q * q) * hy; trees.push([hx + Math.cos(a) * q * rx, y - 1, hz + Math.sin(a) * q * rz, 5 + rnd() * 8]); }
  }
  const pine = new T.InstancedMesh(new T.ConeGeometry(.32, 1, 6), lam('#17363a'), trees.length), M = new T.Object3D();
  trees.forEach(([x, y, z, h], i) => { M.position.set(x, y + h / 2, z); M.scale.set(h, h, h); M.rotation.set(0, i, 0); M.updateMatrix(); pine.setMatrixAt(i, M.matrix); }); ext.add(pine);
  const merl = new T.InstancedMesh(new T.BoxGeometry(1.3, 1.5, .9), pale, teeth.length);
  teeth.forEach(([x, y, z, a], i) => { M.position.set(x, y, z); M.scale.setScalar(1); M.rotation.set(0, a, 0); M.updateMatrix(); merl.setMatrixAt(i, M.matrix); }); ext.add(merl);
  const wg = new T.ShapeGeometry(arch(1.05, 2.2), 5), lights = new T.InstancedMesh(wg, new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide }), wins.length);
  wins.forEach(([x, y, z, a, k], i) => { M.position.set(x, y, z); M.scale.set(Math.min(k, 1.7), k, 1); M.rotation.set(0, a, 0); M.updateMatrix(); lights.setMatrixAt(i, M.matrix); const b = .7 + rnd() * 1.1; lights.setColorAt(i, hot(2.5 * b, 1.35 * b, .46 * b)); }); ext.add(lights);
  [[-25, 27, 16, 44], [12, 34, 10, 40], [40, 25, 14, 30], [27, 60, -10, 34], [-31, 48, -12, 26]].forEach(([x, y, z, s]) => { const g = glow('#ff9d48', s, .2); g.position.set(x, y, z); ext.add(g); warm.push([g, .2]); });
  /* the castle can come apart and put itself back: 0 is whole, 1 is scattered */
  const parts = castle.map(m => ({ m, p: m.position.clone(), s: rnd(), ax: rnd() * 7 - 3.5, az: rnd() * 7 - 3.5 }));
  const loose = [[merl, teeth.map(([x, y, z, a]) => [x, y, z, a, 1, 1])], [lights, wins.map(([x, y, z, a, k]) => [x, y, z, a, Math.min(k, 1.7), k])]].map(([o, l]) => [o, l.map(v => [...v, rnd()])]);
  const fling = (x, y, z, s, e, t, out) => {
    const k = ease(Math.min(1, Math.max(0, e * 1.75 - s * .75))), a = k * (1.5 + s * 2.4), c = Math.cos(a), n = Math.sin(a), g = 1 + k * (.35 + s * 1.15), zz = z + 6;
    out.set((x * c - zz * n) * g, y + k * (14 + s * 74 - y * .35) + Math.sin(t * .8 + s * 40) * 2.2 * k, (x * n + zz * c) * g - 6); return k;
  };
  let torn = -1;
  const tear = (e, t) => {
    if (e === 0 && torn === 0) return; torn = e;
    for (const b of parts) { const k = fling(b.p.x, b.p.y, b.p.z, b.s, e, t, b.m.position); b.m.rotation.x = b.ax * k; b.m.rotation.z = b.az * k; }
    for (const [o, l] of loose) { l.forEach(([x, y, z, a, sx, sy, s], i) => { const k = fling(x, y, z, s, e, t, M.position); M.rotation.set(k * 5 * s, a + k * 4, k * 3); M.scale.set(sx, sy, 1); M.updateMatrix(); o.setMatrixAt(i, M.matrix); }); o.instanceMatrix.needsUpdate = true; o.frustumCulled = false; }
  };
  /* the star engine turning above the tallest tower */
  const engine = new T.Group(); engine.position.set(27, BASE + 80, -20); ext.add(engine);
  const brass = new T.MeshLambertMaterial({ color: '#c08a45', emissive: '#6b3d12', emissiveIntensity: .8 }), dimBrass = new T.MeshLambertMaterial({ color: '#8a5c28', emissive: '#4a2a0c', emissiveIntensity: .7 });
  const rings = [[13, .55], [10.4, .45], [7.8, .4]].map(([r, w], i) => { const g = new T.Group(); g.add(new T.Mesh(new T.TorusGeometry(r, w, 8, 72), brass)); const b = new T.Mesh(new T.SphereGeometry(1.1 - i * .15, 12, 10), new T.MeshBasicMaterial({ color: [hot(1, 2.6, 2.4), hot(3.2, 1.2, .8), hot(2.8, 2.2, 1)][i] })); b.position.x = r; g.add(b); engine.add(g); return g; });
  engine.add(new T.Mesh(new T.IcosahedronGeometry(3.6, 1), new T.MeshBasicMaterial({ color: hot(1.5, 3.4, 3.1) }))); const beacon = glow('#7ff0dd', 74, .55); engine.add(beacon);
  put(new T.CylinderGeometry(.5, 1.6, 12, 8), brass, 27, BASE + 70, -20);
  /* islands that never learned to sink */
  const isles = [[92, 62, -30, 12], [128, 92, -90, 17], [-92, 66, -34, 9], [70, 104, -110, 10], [-128, 40, 4, 8]].map(([x, y, z, r], n) => {
    const g = new T.Group(); g.position.set(x, y, z); ext.add(g);
    const c = new T.ConeGeometry(r, r * 1.7, 11, 4), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(i * 7.3 + n) * .13; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } c.rotateX(Math.PI); c.computeVertexNormals();
    put(c, rock, 0, -r * .85, 0, 0, g); put(new T.CylinderGeometry(r * .98, r * .9, 1.2, 11), lam('#2c5a4c'), 0, .2, 0, 0, g);
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, q = rnd() * r * .75, t = 3 + rnd() * 5; put(new T.ConeGeometry(t * .3, t, 6), lam('#1d4640'), Math.cos(a) * q, t / 2 + .6, Math.sin(a) * q, 0, g); }
    put(new T.CylinderGeometry(1.5, 1.7, 5, 8), pale, 0, 3, r * .3, 0, g); put(new T.ConeGeometry(2.3, 3.6, 8), slate, 0, 7.2, r * .3, 0, g); put(new T.PlaneGeometry(.9, 1.4), new T.MeshBasicMaterial({ color: hot(3, 1.7, .6) }), 0, 3.4, r * .3 + 1.68, 0, g); const l = glow('#ffab52', 9, .5); l.position.set(0, 3.4, r * .3 + 2.4); g.add(l);
    g.userData = { y, o: n * 1.7 }; return g;
  });
  /* paper lanterns: some drift on the water, some climb the sky */
  const paper = new T.MeshBasicMaterial({ color: hot(2.5, 1.25, .5) }), paper2 = new T.MeshBasicMaterial({ color: hot(2.3, .75, .6) });
  const boats = Array.from({ length: small ? 16 : 30 }, (_, i) => {
    const b = new T.Group(), up = i % 3 === 0; put(new T.CylinderGeometry(up ? 1.1 : .8, up ? .75 : .8, up ? 2.2 : 1.5, 6), i % 4 ? paper : paper2, 0, up ? 0 : 1, 0, 0, b); if (!up) put(new T.CylinderGeometry(1.35, 1.1, .3, 6), dark, 0, .12, 0, 0, b);
    const g = glow(i % 4 ? '#ffab52' : '#ff7d5c', up ? 9 : 8, .6); g.position.y = up ? 0 : 1; b.add(g);
    b.userData = { up, x: (rnd() - .5) * (up ? 190 : 120), z: 74 + rnd() * 92, y: rnd() * 90, o: rnd() * 6.28 }; if (!up && Math.abs(b.userData.x) < 9) b.userData.x += 18; ext.add(b); return b;
  });
  const fogs = Array.from({ length: 9 }, (_, i) => { const s = glow(i % 2 ? '#87a7a6' : '#c08f7c', 1, .13, false); s.scale.set(150 + rnd() * 90, 16 + rnd() * 12, 1); s.position.set(-180 + i * 45, 4 + rnd() * 6, 92 - rnd() * 130); ext.add(s); return s; });
  const water = mirror(1900, 1300, '#06181d', '#4b565a', .0021, .02, 0, .94); water.position.z = -250; ext.add(water); ext.userData.mirror = water;
  const birds = Array.from({ length: 5 }, (_, i) => { const o = makeBird('#cfd8cf', '#93a5a2'); o.scale.setScalar(1.3 + i * .12); ext.add(o); return o; });
  const hero = makeBird('#fbf1d8', '#d9c39a'); hero.scale.setScalar(2.4); ext.add(hero);

  /* ---------- inside: the library where books fly ---------- */
  const hall = new T.Scene(); hall.fog = new T.FogExp2('#12262b', .0088);
  hall.add(new T.HemisphereLight('#bfe0d6', '#3a2416', 2.4));
  const torch = new T.PointLight('#ffc27a', 420, 80, 1.7); hall.add(torch);
  const oak = lam('#6a4226', false), hs = lam('#6f5a48'), BAY = 17.5, spines = ['#8c2f39', '#1f5a57', '#c98a3c', '#3c3f7a', '#d8c69c', '#5b2b4e', '#2f7466', '#a5532d'];
  /* one bay of shelving, painted book by book */
  const bays = [0, 1, 2].map(v => paint(1024, 2048, (g, w, h) => {
    g.fillStyle = '#2a170c'; g.fillRect(0, 0, w, h);
    for (let y = 60, r = 0; y < h - 60; y += 132, r++) {
      g.fillStyle = '#150b06'; g.fillRect(30, y, w - 60, 114);
      for (let x = 36; x < w - 60;) { const bw = 14 + rnd() * 26, bh = 66 + rnd() * 40; if (rnd() < .07) { x += 34; continue; } g.fillStyle = spines[rnd() * 8 | 0]; g.fillRect(x, y + 114 - bh, bw, bh); g.fillStyle = '#0005'; g.fillRect(x + bw - 5, y + 114 - bh, 5, bh); g.fillStyle = '#f0d79a88'; g.fillRect(x + 3, y + 114 - bh + 12, bw - 8, 4); g.fillRect(x + 3, y + 96, bw - 8, 3); x += bw + 2; }
      g.fillStyle = '#7a4d2b'; g.fillRect(20, y + 114, w - 40, 18); g.fillStyle = '#a8723f'; g.fillRect(20, y + 114, w - 40, 4);
    }
    g.fillStyle = '#5a3519'; g.fillRect(0, 0, 30, h); g.fillRect(w - 30, 0, 30, h);
    if (v === 1) { /* a tall round-headed window between the shelves */
      const p = k => { g.beginPath(); g.moveTo(330 - k, 1290 + k); g.lineTo(330 - k, 560); g.arc(512, 560, 182 + k, Math.PI, 0); g.lineTo(694 + k, 1290 + k); g.closePath(); };
      g.fillStyle = '#7a4d2b'; p(46); g.fill(); g.fillStyle = '#c69a55'; p(16); g.fill(); const s = g.createLinearGradient(0, 380, 0, 1290); s.addColorStop(0, '#d2f4e4'); s.addColorStop(.5, '#58a9a6'); s.addColorStop(1, '#23586a'); g.fillStyle = s; p(0); g.fill();
      g.strokeStyle = '#3a2413'; g.lineWidth = 12; g.beginPath(); g.arc(512, 560, 92, 0, 7); g.moveTo(512, 380); g.lineTo(512, 1290); [760, 940, 1120].forEach(y => { g.moveTo(330, y); g.lineTo(694, y); }); g.stroke();
    }
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#040d12dd'); l.addColorStop(.45, '#040d1255'); l.addColorStop(1, '#ffb25a22'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  })).map(map => new T.MeshBasicMaterial({ map }));
  for (let i = 0; i < 9; i++) for (const k of [-1, 1]) {
    const z = 78 - i * BAY; put(new T.PlaneGeometry(BAY, 34), bays[(i + (k > 0 ? 1 : 0)) % 2 ? 1 : (i % 4 ? 0 : 2)], k * 16, 17, z, -k * Math.PI / 2, hall);
    put(new T.BoxGeometry(1.5, 34, 1.5), oak, k * 15.4, 17, z - BAY / 2, 0, hall); put(new T.BoxGeometry(1.8, .5, BAY), oak, k * 15.2, 17, z, 0, hall);
  }
  /* round vault painted with an invented sky */
  const vault = paint(1024, 1024, (g, w) => {
    g.fillStyle = '#0d3540'; g.fillRect(0, 0, w, w); g.strokeStyle = '#d6a75a88'; g.lineWidth = 3;
    for (let c = 0; c < 11; c++) { let x = rnd() * w, y = rnd() * w; g.beginPath(); g.moveTo(x, y); const pts = [[x, y]]; for (let i = 0; i < 4; i++) { x += (rnd() - .5) * 230; y += (rnd() - .5) * 230; g.lineTo(x, y); pts.push([x, y]); } g.stroke(); g.fillStyle = '#ffe3a3'; pts.forEach(p => { g.beginPath(); g.arc(p[0], p[1], 5 + rnd() * 6, 0, 7); g.fill(); }); }
    g.fillStyle = '#f2dca8'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * w, .8 + rnd() * 2, 0, 7); g.fill(); }
  }); vault.wrapS = vault.wrapT = T.RepeatWrapping; vault.repeat.set(1, 3);
  const vg = new T.CylinderGeometry(16, 16, 160, 32, 1, true, -Math.PI / 2, Math.PI); vg.rotateX(-Math.PI / 2); put(vg, new T.MeshBasicMaterial({ map: vault, side: T.DoubleSide, color: '#b9c9c4' }), 0, 34, 6, 0, hall);
  for (let i = 0; i < 9; i++) put(new T.TorusGeometry(15.7, .45, 6, 40, Math.PI), oak, 0, 34, 78 - BAY / 2 - i * BAY, 0, hall);
  /* reading desks with lamps */
  const fp = [], fs = [];
  for (const k of [-1, 1]) for (let z = -52; z < 60; z += 12) { put(new T.BoxGeometry(5, .4, 7), oak, k * 10, 3, z, 0, hall); put(new T.BoxGeometry(4, 2.8, 5.4), lam('#3a2113'), k * 10, 1.4, z, 0, hall); put(new T.CylinderGeometry(.08, .3, 1.5, 6), metal, k * 9.4, 3.9, z, 0, hall); fp.push(k * 9.4, 5, z); fs.push(z, 0); for (let b = 0; b < 3; b++) put(new T.BoxGeometry(1.4, .3, 1.9), lam(spines[(b + z + 60) % 8 | 0]), k * 11, 3.35 + b * .3, z + 1.6, b * .3, hall); }
  /* star lamps hanging in the air */
  const N = small ? 90 : 170; for (let i = 0; i < N; i++) { const x = (rnd() - .5) * 27, y = 11 + rnd() * 24; if (Math.abs(x) < 3 && y < 16) continue; fp.push(x, y, -64 + rnd() * 136); fs.push(rnd() * 6.28, 1); }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('s', new T.Float32BufferAttribute(fs, 2));
  const flames = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: clock, k: { value: 800 } },
    vertexShader: 'attribute vec2 s;uniform float t,k;varying float f;varying vec3 c;void main(){vec3 p=position;p.y+=sin(t*.6+s.x)*.4*s.y;f=.82+.18*sin(t*2.+s.x*7.);c=mix(vec3(1.,.62,.24),vec3(.42,.95,.85),step(.6,fract(s.x*3.7))*s.y);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=min(2.9*k/-m.z,420.);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float f;varying vec3 c;void main(){vec2 p=abs(gl_PointCoord*2.-1.);float r=length(p);float star=1.-smoothstep(.0,.05,p.x*p.y*9.+r*.32-.085);float h=pow(max(0.,1.-r),2.8);gl_FragColor=vec4((c*2.2+.9)*star*f+c*h*.42*f,1.);}' }));
  flames.frustumCulled = false; hall.add(flames);
  /* flying books: two instanced halves that flap */
  const B0 = small ? 40 : 80, books = Array.from({ length: B0 }, () => ({ r: 4.6 + rnd() * 8, y: 6 + rnd() * 20, z: -62 + rnd() * 130, o: rnd() * 6.28, v: (.12 + rnd() * .2) * (rnd() < .5 ? -1 : 1), k: .7 + rnd() * .7 }));
  const half = k => { const g = new T.BoxGeometry(1.15, .1, 1.7); g.translate(k * .575, 0, 0); return g; }, leaf = k => { const g = new T.BoxGeometry(1.02, .14, 1.55); g.translate(k * .53, .11, 0); return g; };
  const wings = [-1, 1].flatMap(k => [[half(k), lam('#fff')], [leaf(k), new T.MeshLambertMaterial({ color: '#f3e4be', emissive: '#6b5328', emissiveIntensity: .7 })]].map(([g, m], n) => { const o = new T.InstancedMesh(g, m, B0); o.frustumCulled = false; if (!n) books.forEach((_, i) => o.setColorAt(i, new T.Color(spines[i % 8]))); hall.add(o); return [o, k]; }));
  /* brass rings of the great orrery: the camera flies through them */
  const hoops = [[26, 9.6, 8.2], [2, 9, 7.6], [-24, 8.6, 7]].map(([z, y, r], n) => {
    const g = new T.Group(); g.position.set(0, y, z); hall.add(g); g.add(new T.Mesh(new T.TorusGeometry(r, .22, 8, 80), dimBrass)); const inner = new T.Group(); inner.add(new T.Mesh(new T.TorusGeometry(r * .9, .12, 8, 72), dimBrass)); g.add(inner);
    const c = [['#e8875b', 1.1], ['#5fc1b4', .85], ['#ecd08a', .7]]; c.forEach(([q, s], i) => { const a = i * 2.1 + n; const m = new T.Mesh(new T.SphereGeometry(s, 18, 14), new T.MeshLambertMaterial({ color: q, emissive: q, emissiveIntensity: .35 })); m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); g.add(m); if (!i) { const t = new T.Mesh(new T.TorusGeometry(s * 1.7, .09, 4, 32), dimBrass); t.position.copy(m.position); t.rotation.x = 1.2; g.add(t); } }); g.userData = { inner, v: n % 2 ? -.16 : .2 }; return g;
  });
  /* end wall and the star door */
  put(new T.PlaneGeometry(32, 52), new T.MeshBasicMaterial({ map: bays[0].map, color: '#8aa09a' }), 0, 26, -70, 0, hall);
  put(new T.CircleGeometry(8.4, 48), new T.MeshBasicMaterial({ color: '#04110c' }), 0, 7.4, -69.7, 0, hall); put(new T.TorusGeometry(8.4, .8, 10, 64), brass, 0, 7.4, -69.4, 0, hall);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; put(new T.OctahedronGeometry(.6), new T.MeshBasicMaterial({ color: hot(3, 2, .8) }), Math.sin(a) * 9.8, 7.4 + Math.cos(a) * 9.8, -69, 0, hall); }
  put(new T.CircleGeometry(8.1, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: clock }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t;${NOISE}void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);float n=fbm(vec2(a*1.6+r*5.-t*.7,r*4.-t*.6))*.6+fbm(vec2(sin(a)*2.+r*6.-t,cos(a)*2.))*.6;float f=smoothstep(.3,.95,n+(.75-r)*.55);gl_FragColor=vec4((mix(vec3(.02,.34,.27),vec3(.8,2.5,1.8),f)*f+vec3(.02,.16,.12))*(1.-smoothstep(.9,1.,r)),1.);}` }), 0, 7.4, -69.5, 0, hall);
  const hearth = glow('#4fdcae', 46, .6); hearth.position.set(0, 7.4, -66); hall.add(hearth);
  const floor = mirror(32, 160, '#23160e', '#12262b', .0088, .006, 3.2, .62); hall.add(floor); hall.userData.mirror = floor;

  /* ---------- the endless dusk: four glass worlds, one for each project ---------- */
  const dusk = new T.Scene(); dusk.fog = new T.FogExp2('#4a2740', .0036);
  dusk.add(sky('#070b1c', '#2b1e49', '#b4545c', '#3d6a8a'), stars(small ? 500 : 1000, .04), new T.HemisphereLight('#d5dcff', '#5a3040', 2.3));
  const sunny = new T.DirectionalLight('#ffd6a4', 3.6); sunny.position.set(50, 70, 60); dusk.add(sunny); const cool = new T.DirectionalLight('#6fd6d0', 2); cool.position.set(-60, 20, -30); dusk.add(cool);
  const giant = put(new T.SphereGeometry(74, 48, 32), new T.MeshLambertMaterial({ fog: false, map: paint(64, 512, (g, w, h) => { for (let y = 0; y < h;) { const b = 10 + rnd() * 44; g.fillStyle = ['#e58a66', '#c9605c', '#f0b483', '#a8475a', '#dd7a60'][rnd() * 5 | 0]; g.fillRect(0, y, w, b); y += b; } }) }), 160, 128, -520, 0, dusk); giant.rotation.z = .35;
  const belt = put(new T.RingGeometry(96, 148, 96), new T.MeshBasicMaterial({ color: '#d9b08c', transparent: true, opacity: .5, side: T.DoubleSide, fog: false }), 160, 128, -520, 0, dusk); belt.rotation.set(1.25, .3, 0);
  const shards = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), lam('#6a5578'), 90); for (let i = 0; i < 90; i++) { const k = rnd() < .5 ? -1 : 1; M.position.set(k * (30 + rnd() * 130), 4 + rnd() * 70, 60 - rnd() * 340); M.scale.set(1 + rnd() * 4, 1 + rnd() * 6, 1 + rnd() * 4); M.rotation.set(rnd() * 6, rnd() * 6, 0); M.updateMatrix(); shards.setMatrixAt(i, M.matrix); } dusk.add(shards);
  const pool = mirror(1700, 1500, '#160c22', '#8a4654', .0021, .014, 0, .96); pool.position.z = -300; dusk.add(pool); dusk.userData.mirror = pool;
  const glass = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 n,v;void main(){vec3 a=normalize(n),b=normalize(v);float f=pow(1.-abs(dot(a,b)),3.8);vec3 r=reflect(-b,a);float s=smoothstep(.955,.985,dot(r,normalize(vec3(-.6,.66,.46))))*.2+smoothstep(.985,.994,dot(r,normalize(vec3(.66,-.3,.68))))*.1;gl_FragColor=vec4(mix(vec3(.45,.85,.9),vec3(1.5,1.15,.95),f)+s,clamp(f*.8+s,0.,1.));}' });
  const SPOTS = [[12, 0], [-12, -50], [12, -100], [-12, -150]], OY = 12.4, moving = [], up = [1, 1, 1, 1];
  const lit = (r, g, b) => new T.MeshBasicMaterial({ color: hot(r, g, b) });
  const worlds = SPOTS.map(([x, z], i) => {
    const g = new T.Group(); g.position.set(x, OY, z); dusk.add(g);
    const [hi, lo, soil] = [['#231a5c', '#e8824e', '#6b4632'], ['#e98a5c', '#ffd994', '#f1c9a4'], ['#3f9fae', '#c9efd6', '#4a9a86'], ['#141a44', '#6a5bb0', '#2b2f5e']][i];
    put(new T.SphereGeometry(8.8, 40, 28), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, map: paint(8, 256, (c, w, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(.1, hi); if (!i) l.addColorStop(.42, '#8f3a78'); l.addColorStop(i ? .62 : .72, lo); c.fillStyle = l; c.fillRect(0, 0, w, h); }) }), 0, 0, 0, 0, g);
    if (i) { put(new T.SphereGeometry(8.5, 36, 10, 0, 6.284, 1.99, 1.152), lam(soil), 0, 0, 0, 0, g); const top = put(new T.CircleGeometry(7.76, 40), lam(soil), 0, -3.46, 0, 0, g); top.rotation.x = -Math.PI / 2; }
    put(new T.SphereGeometry(9, 48, 32), glass, 0, 0, 0, 0, g).renderOrder = 5;
    for (const [r, y, w] of [[5.4, -7.6, .42], [6.7, -6.3, .16]]) { const m = put(new T.TorusGeometry(r, w, 8, 64), brass, 0, y, 0, 0, g); m.rotation.x = Math.PI / 2; } const hoop = put(new T.TorusGeometry(9.6, .16, 8, 90), brass, 0, 0, 0, 0, g); moving.push(t => { hoop.rotation.set(Math.sin(t * .2 + i) * .5, t * .25 + i, 0); g.position.y = OY + Math.sin(t * .5 + i * 1.6) * .5 - 25 * (1 - up[i]); g.visible = up[i] > .01; });
    return g;
  });
  const puff = (g, x, y, z, k, mat) => { const c = new T.Group(); [[0, 0, 0, 1], [.95, -.1, .1, .75], [-.95, -.12, 0, .7], [.35, .45, -.1, .7]].forEach(([a, b, d, r]) => put(new T.SphereGeometry(r, 14, 10), mat, a, b, d, 0, c)); c.position.set(x, y, z); c.scale.setScalar(k); g.add(c); return c; };
  const BASEY = -3.46;
  let trip = 0;
  { /* 1: Burrowbook, the notes app. This is the app's own island, baked from its block models into burrow.js */
    const B = window.BURROW, g = worlds[0], home = new T.Group(), pal = B.pal.map(([h, e, m]) => [new T.Color(h), e, m]), sunD = new T.Vector3(-.42, .72, .55).normalize(), mat = new T.MeshBasicMaterial({ vertexColors: true });
    const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], U = [[0, 1, 0], [0, 0, 1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [0, 1, 0]], V = [[0, 0, 1], [0, 1, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], [1, 0, 0]], Q = [[0, 0], [1, 0], [1, 1], [0, 1]], made = {};
    const block = (id, sky = 1, lamp = 0) => {
      const key = id + sky + lamp; if (made[key]) return made[key]; const s = atob(B.m[id]), n = s.length / 8, pos = new Float32Array(n * 12), col = new Float32Array(n * 12), idx = new Uint32Array(n * 6);
      for (let f = 0; f < n; f++) {
        const at = k => s.charCodeAt(f * 8 + k), d = at(4) & 7, [c, e, m] = pal[at(3) | (at(4) >> 3) << 8], a = [at(5) >> 4, at(5) & 15, at(6) >> 4, at(6) & 15], la = (at(7) >> 4) / 15 + lamp, co = (at(7) & 15) / 15, nd = Math.max(0, N[d][0] * sunD.x + N[d][1] * sunD.y + N[d][2] * sunD.z), j = e || m ? 1 : .93 + rnd() * .14;
        for (let v = 0; v < 4; v++) {
          const o = (f * 4 + v) * 3, l = a[v] / 15 * sky; for (let k = 0; k < 3; k++) pos[o + k] = at(k) - 128 + Math.max(0, N[d][k]) + Q[v][0] * U[d][k] + Q[v][1] * V[d][k];
          col[o] = c.r * j * (l * (.3 + nd * .86) + la * 1.05 + co * .06 + e * 1.15); col[o + 1] = c.g * j * (l * (.27 + nd * .62) + la * .6 + co * .55 + e * 1.1); col[o + 2] = c.b * j * (l * (.42 + nd * .44) + la * .26 + co * .6 + e * 1.1);
        }
        const q = f * 4; idx.set(a[0] + a[2] >= a[1] + a[3] ? [q, q + 1, q + 2, q, q + 2, q + 3] : [q + 1, q + 2, q + 3, q + 1, q + 3, q], f * 6);
      }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.setIndex(new T.BufferAttribute(idx, 1)); return made[key] = G;
    };
    const add = (to, id, x = 0, y = 0, z = 0, k = 1, sky, lamp) => { const o = new T.Mesh(block(id, sky, lamp), mat); o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.order = 'YXZ'; to.add(o); return o; };
    add(home, 'ground'); add(home, 'decor', 0, 0, 0, .5); home.updateMatrixWorld(true); const box = new T.Box3().setFromObject(home), mid = box.getCenter(new T.Vector3()); let far = 0;
    home.children.forEach(o => { const a = o.geometry.attributes.position, v = new T.Vector3(); for (let i = 0; i < a.count; i += 4) far = Math.max(far, v.fromBufferAttribute(a, i).multiplyScalar(o.scale.x).distanceTo(mid)); });
    const K = 8.35 / far; home.scale.setScalar(K); home.position.copy(mid).multiplyScalar(-K); g.add(home); g.userData.room = [home.position.x - 9 * K, home.position.y - 8 * K];
    B.glows.forEach(([x, y, z, r, a, b, c, k]) => { const s = glow(new T.Color(a, b, c), r * 1.15, k * .55); s.position.set(x, y, z + .6); home.add(s); });
    /* a plant for every note: they grow as you fly in */
    const plants = B.plants.map(([id, x, y, z, sky]) => add(home, id, x, y, z, B.ps, sky));
    /* Tuck keeps the burrow. He writes, and waves when somebody steps inside. */
    const [ts, tl] = B.tuck, bit = (to, id, x, y, z) => add(to, 'tuck_' + id, x, y, z, 1, ts + .2, tl * .8), joint = (to, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); o.rotation.order = 'YXZ'; to.add(o); return o; };
    const tuck = joint(home, -9.2, -12, 3.2), body = joint(tuck, 0, 1, 0), head = joint(body, 0, 8.6, .3), armL = joint(body, 5, 7.6, .4), armR = joint(body, -5, 7.6, .4); tuck.scale.setScalar(.3);
    bit(tuck, 'footL', 2.8, 0, 0); bit(tuck, 'footL', -2.8, 0, 0); bit(body, 'body', 0, 0, 0); bit(head, 'head', 0, 0, 0); bit(armL, 'armL', 0, 0, 0); bit(armR, 'armL', 0, 0, 0); const eyes = [-3.2, 3.2].map(x => bit(head, 'eyeL', x, 5.4, 4.75)), quill = bit(armR, 'quill', 0, -6, 1.4); quill.rotation.set(1.1, 0, .2);
    const pip = joint(home, 0, 6, 2); pip.scale.setScalar(.26); add(pip, 'pip_body'); const wings = [1, -1].map(k => { const w = add(pip, 'pip_wing', k * 1.2, 2, 0); if (k < 0) w.rotation.y = Math.PI; return w; });
    const dob = joint(home, ...B.dob); dob.scale.setScalar(.27); dob.rotation.y = .9; add(dob, 'dob_body'); const shell = add(dob, 'dob_shell', 0, 0, -1.5), stalk = [-1, 1].map(k => add(dob, 'dob_eye', k * 1.3 - .5, 6, 6.2));
    const pink = new T.MeshBasicMaterial({ vertexColors: true, color: '#ff8fc0' }), sky3 = [['cloud0', -13, 13, -17, .8], ['cloud1', 15, 11, -15, .7], ['cloud0', 3, 17, -17, .6]].map(([id, x, y, z, k]) => { const c = add(home, id, x, y, z, k); c.material = pink; return c; });
    const drops = new T.InstancedMesh(new T.BoxGeometry(.5, .8, .5), new T.MeshBasicMaterial({ color: hot(.75, 1.25, 1.5) }), 34), seed = Array.from({ length: 34 }, () => [rnd(), rnd() * 2.8 - 1.4, 1.1 + rnd()]); drops.frustumCulled = false; home.add(drops);
    const leaves = new T.InstancedMesh(new T.BoxGeometry(.5, .12, .5), new T.MeshBasicMaterial({ color: '#ff9a72' }), 14), fall = Array.from({ length: 14 }, () => [rnd(), rnd() * 10 - 5, rnd() * 6 - 3, rnd() * 6]); leaves.frustumCulled = false; home.add(leaves);
    const pop = k => k <= 0 ? .001 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; let hi = 0;
    moving.push(t => {
      if (!g.visible || trip > 2) return; const here = inI === 0 && inT ? 1 : 0; hi += (here - hi) * .07; const w = 1 - hi, hop = Math.abs(Math.sin(t * 5)) * 1.3 * hi;
      plants.forEach((o, i) => { const k = pop(seg(trip, .22 + i * .05, .5 + i * .05)); o.scale.setScalar(B.ps * k); o.rotation.z = Math.sin(t * 1.3 + i) * .035; });
      tuck.rotation.y = -.72 * w + .32 * hi; body.position.y = 1 + hop + Math.sin(t * 2.4) * .12; body.rotation.x = .06 * w; head.rotation.set(.1 * w + Math.sin(t * 5) * .03 * w, .05 * hi, 0);
      armR.rotation.set((-1.25 + Math.sin(t * 21) * .14) * w - 2.6 * hi, 0, (.25 + Math.sin(t * 13) * .12) * w + (-.5 + Math.sin(t * 11) * .42) * hi); armL.rotation.set(-1 * w, 0, .14); quill.scale.setScalar(Math.max(.001, w)); const lid = t % 3.7 < .13 ? .1 : 1; eyes.forEach(e => { e.scale.set(1, lid, .7); e.position.y = 5.4 + (1 - lid) * 1.2; });
      pip.position.set(Math.sin(t * .42) * 10, 6.4 + Math.sin(t * 1.3) * 1.1, 1.5 + Math.cos(t * .42) * 3); pip.rotation.y = t * .42 + 1.57; wings[0].rotation.z = wings[1].rotation.z = .35 + Math.sin(t * 26) * .7;
      shell.rotation.z = Math.sin(t * 2) * .03; stalk.forEach((e, i) => { e.rotation.set(.2 + Math.sin(t * 1.6) * .1, 0, (i ? -.28 : .28) + Math.sin(t * 1.6) * .16); }); sky3.forEach((c, i) => { c.position.x += Math.sin(t * .1 + i * 2) * .004; });
      seed.forEach(([o, x, v], i) => { const u = (o + t * .42 * v) % 1; M.position.set(16.5 + x, -.6 - u * u * 24, 7.5 + u * .8); M.rotation.set(0, 0, 0); M.scale.setScalar(1 - u * .5); M.updateMatrix(); drops.setMatrixAt(i, M.matrix); }); drops.instanceMatrix.needsUpdate = true;
      fall.forEach(([o, x, z, r], i) => { const u = (o + t * .06) % 1; M.position.set((i % 3 ? -14.5 : 13.5) + x + u * 6 + Math.sin(t + r), 12 - u * 12, -5 + z + u * 5); M.rotation.set(t * 1.3 + r, t + r, 0); M.scale.setScalar(Math.sin(u * 3.14)); M.updateMatrix(); leaves.setMatrixAt(i, M.matrix); }); leaves.instanceMatrix.needsUpdate = true;
    });
  }
  { /* 2: paper bird post */
    const g = worlds[1], white = lam('#fff3e0', false), red = lam('#cf5a4c'), c = [[-4, -2.7, 2, 1.5], [3.6, -3, 3, 1.3], [5, -1.4, -2, 1.4], [-5, .6, -3.4, 1], [0, -3.2, 4.6, 1], [2, 3.8, -5, 1.1]].map(([x, y, z, k]) => puff(g, x, y, z, k, white));
    put(new T.CylinderGeometry(1.25, 1.7, 5.4, 10), lam('#f6dfb4'), 0, BASEY + 2.7, -1, 0, g); put(new T.CylinderGeometry(2.1, 1.7, .35, 10), red, 0, BASEY + 5.5, -1, 0, g); put(new T.CylinderGeometry(1.15, 1.15, 1.2, 10), lam('#f6dfb4'), 0, BASEY + 6.2, -1, 0, g); put(new T.ConeGeometry(1.8, 2, 10), red, 0, BASEY + 7.8, -1, 0, g);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const a = -1 + i * .5, y = BASEY + 1.6 + r * 1.2, q = 1.72 - r * .1 - .06; const m = put(new T.CircleGeometry(.24, 14), (r + i) % 3 ? lam('#5a2e3a') : lit(2.4, 1.4, .5), Math.sin(a) * q, y, -1 + Math.cos(a) * q, a, g); m.scale.y = 1.2; }
    put(new T.BoxGeometry(.8, 1, .7), red, 2.9, BASEY + .9, 1.9, -.3, g); put(new T.CylinderGeometry(.1, .1, .6, 6), lam('#5a2e3a'), 2.9, BASEY + .2, 1.9, 0, g); put(new T.BoxGeometry(.5, .07, .06), lam('#3a1f28'), 2.8, BASEY + 1.1, 2.27, -.3, g);
    const flock = Array.from({ length: 8 }, (_, i) => { const b = makeBird(i % 3 ? '#fffaf0' : '#ffd9a0', '#e0b98c'); b.scale.setScalar(.3 + i % 3 * .06); g.add(b); return b; });
    moving.push(t => { flock.forEach((b, i) => { const a = -t * (.5 + i % 3 * .1) + i * .785, r = 3.6 + i % 4 * .75; b.position.set(Math.cos(a) * r, .4 + i % 5 * .75 + Math.sin(a * 2 + i) * .5, Math.sin(a) * r - .6); b.rotation.set(0, -a, .25, 'YXZ'); b.userData.flap(t * 8 + i); }); c.forEach((p, i) => { p.position.y += Math.sin(t * .6 + i) * .0015; }); });
  }
  { /* 3: the sky ferry */
    const g = worlds[2], white = lam('#ffffff', false), green = lam('#2f7f74'), snow = lam('#e9f7ef'); [[-4.6, -3.6, 4.4], [-1.6, -5.4, 5.6], [3.4, -4.6, 4.8], [5.8, -1.8, 2.8]].forEach(([x, z, h]) => { put(new T.ConeGeometry(h * .52, h, 7), green, x, BASEY + h / 2, z, x, g); put(new T.ConeGeometry(h * .17, h * .33, 7), snow, x, BASEY + h * .84, z, x, g); });
    for (let i = 0; i < 14; i++) { const a = i * .45, r = 5.4 + i % 3 * .6; put(new T.ConeGeometry(.3, 1, 6), lam('#246a5e'), Math.cos(a) * r, BASEY + .5, Math.abs(Math.sin(a)) * r * .9, 0, g); }
    const ship = new T.Group(); g.add(ship); const cv = lam('#d8493f', false), stripe = lam('#fbdc9a', false), oak2 = lam('#8a5632');
    for (let i = 0; i < 12; i++) { const m = put(new T.SphereGeometry(2, 6, 18, i / 12 * 6.2832, .5237), i % 2 ? cv : stripe, 0, 1.9, 0, 0, ship); m.rotation.z = Math.PI / 2; m.scale.set(.82, 1.65, .82); }
    const hull = put(new T.SphereGeometry(1, 18, 8, 0, 6.284, 1.571, 1.571), oak2, 0, -.55, 0, 0, ship); hull.scale.set(2, 1.05, .8); put(new T.BoxGeometry(4.1, .16, 1.75), lam('#b97b46'), 0, -.52, 0, 0, ship); for (const x of [-1.3, 0, 1.3]) for (const z of [-.6, .6]) put(new T.CylinderGeometry(.03, .03, 1.5, 4), oak2, x, .2, z, 0, ship); for (let i = 0; i < 5; i++) put(new T.CircleGeometry(.14, 12), lit(2.6, 1.7, .6), -1 + i * .5, -.95, .7 - Math.abs(i - 2) * .05, 0, ship);
    put(new T.BoxGeometry(1, 1.5, .1), cv, -3.2, 1.9, 0, 0, ship); put(new T.BoxGeometry(1, .1, 1.5), cv, -3.2, 1.9, 0, 0, ship); const fan = new T.Group(); fan.position.set(-2.2, -.7, 0); ship.add(fan); for (let i = 0; i < 3; i++) { const b = put(new T.BoxGeometry(.06, 1.2, .24), stripe, 0, 0, 0, 0, fan); b.rotation.x = i * 1.047; }
    const drift = [[-3, -1.6, 3.6, .7], [2, 3.6, -3, .8], [4, -2, 1.5, .6], [-2, .8, -3.6, .7], [0, -2.6, 4, .75]].map(([x, y, z, k]) => puff(g, x, y, z, k, white));
    moving.push(t => { const a = t * .3; ship.position.set(Math.cos(a) * 1.7, .5 + Math.sin(t * 1.1) * .28, Math.sin(a) * 1.3 + .5); ship.rotation.set(Math.sin(t * .8) * .05, -a + Math.PI / 2 + Math.PI, Math.sin(t * 1.1) * .06); fan.rotation.x = t * 14; drift.forEach((p, i) => { const l = 4.8 - Math.abs(p.position.y) * .4; p.position.x = ((t * (.35 + i * .06) + i * 2.3) % (l * 2)) - l; const e = 1 - Math.abs(p.position.x) / l; p.scale.setScalar(.8 * Math.min(1, e * 4) + .001); }); });
  }
  { /* 4: the weather glass */
    const g = worlds[3], grey = lam('#7a78a8', false), deep = lam('#4a4880', false), bars = [], ringC = new T.Group(); g.add(ringC); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; puff(ringC, Math.cos(a) * 4.5, 4 + i % 2 * .6, Math.sin(a) * 4.5, 1.1 + i % 3 * .2, i % 2 ? grey : deep); }
    for (let i = 0; i < 11; i++) { const a = -1.25 + i * .25, m = put(new T.BoxGeometry(.62, 1, .62), new T.MeshLambertMaterial({ color: i === 8 ? '#ff9c5a' : '#6fe0c8', emissive: i === 8 ? '#c8501c' : '#1f8f80', emissiveIntensity: .8 }), Math.sin(a) * 4.6, BASEY, -Math.cos(a) * 4.6 + 1.6, -a, g); bars.push(m); }
    const sun = put(new T.IcosahedronGeometry(1.05, 2), lit(3, 1.9, .6), 0, .6, 0, 0, g), sg = glow('#ffb35c', 9, .55); g.add(sg); const orb = [2.1, 2.9].map((r, i) => { const m = put(new T.TorusGeometry(r, .05, 6, 60), brass, 0, .6, 0, 0, g); const b = put(new T.SphereGeometry(.24 + i * .08, 12, 10), lam(i ? '#6fe0c8' : '#ff9c8a'), r, 0, 0, 0, m); return [m, b]; });
    const bolt = [-2.8, 3].map(x => { const s = new T.Shape(); [[0, 0], [-.55, -1.7], [-.1, -1.6], [-.7, -3.6], [.55, -1.2], [.1, -1.3], [.5, 0]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return put(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: hot(3.4, 3, 1.6), side: T.DoubleSide }), x, 3.4, -2.6, 0, g); });
    const rp = []; for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, r = 3.4 + rnd() * 2.4, y = rnd() * 7; rp.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * r, y - .5, Math.sin(a) * r); } const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); const rainy = [0, 7].map(o => { const l = new T.LineSegments(rg, new T.LineBasicMaterial({ color: '#a9c8ff', transparent: true, opacity: .55 })); l.userData.o = o; g.add(l); return l; });
    moving.push(t => { ringC.rotation.y = t * .22; bars.forEach((b, i) => { const h = 1.2 + (Math.sin(t * .9 + i * .8) * .5 + .5) * 2.1 + i * .12; b.scale.y = h; b.position.y = BASEY + h / 2; }); sg.position.copy(sun.position); orb[0][0].rotation.set(1.2, 0, t * .8); orb[1][0].rotation.set(1.9, .4, -t * .55); bolt.forEach((b, i) => { const f = (t * .8 + i * .43) % 1.9; b.visible = f < .09 || (f > .15 && f < .21); }); rainy.forEach(l => { const y = (l.userData.o + t * -6) % 14; l.position.y = (y < 0 ? y + 14 : y) - 10.2; l.visible = l.position.y < 1; }); });
  }

  /* ---------- the visitor's own constellation ---------- */
  const mine = new T.Group(); ext.add(mine); let hung = '';
  const place = list => {
    while (mine.children.length) mine.remove(mine.children[0]); hung = '';
    list.forEach(({ pts, color }) => {
      const every = Math.max(1, Math.floor(pts.length / 13)), v = pts.filter((_, k) => k % every === 0 || k === pts.length - 1).map(([a, b]) => new T.Vector3(a, -b, 0)), g = new T.BufferGeometry().setFromPoints(v), o = new T.Group();
      o.add(new T.Line(g, new T.LineBasicMaterial({ color, transparent: true, opacity: .5, fog: false, depthWrite: false })), new T.Points(g, new T.PointsMaterial({ map: glowTex, color: new T.Color(color).multiplyScalar(2.4), size: 13 * q, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false, blending: T.AdditiveBlending }))); mine.add(o);
    });
  };
  /* pinned to the piece of sky that is free at the end of the page, whatever the screen shape */
  const hang = (P, L, w, h, tall, shift) => {
    const key = w + 'x' + h; if (hung === key || !mine.children.length) return; hung = key;
    const c = cam.clone(), v = new T.Vector3(); c.position.copy(P); c.lookAt(L); if (shift) c.setViewOffset(w, h, shift * w, 0, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const spot = tall ? [[-.74, -.33], [.74, -.33], [-.74, -.48], [.74, -.48], [-.74, -.63], [.74, -.63]] : [[.43, .69], [.64, .72], [.85, .69], [.46, .4], [.66, .43], [.87, .4]], r = Math.min(.1, (tall ? .135 : .19) * w / h) * 400 * Math.tan(c.fov * Math.PI / 360);
    mine.children.forEach((o, i) => { v.set(spot[i][0], spot[i][1], .5).unproject(c).sub(P).normalize(); o.position.copy(P).addScaledVector(v, 400); o.quaternion.copy(c.quaternion); o.scale.setScalar(r); o.children[1].material.size = (tall ? 7 : 13) * q; });
  };

  /* ---------- moods that spells push around ---------- */
  const lerpers = { dawn: [], frost: [] }, tint = (k, c, to) => lerpers[k].push([c, c.clone(), new T.Color(to)]), su = skyExt.material.uniforms, wu = water.material.uniforms;
  tint('dawn', su.top.value, '#2c6a96'); tint('dawn', su.midc.value, '#d1806f'); tint('dawn', su.low.value, '#f7bd78'); tint('dawn', su.cloud.value, '#ffe0c4'); tint('dawn', ext.fog.color, '#8d6468'); tint('dawn', hemi.color, '#ffdcc0'); tint('dawn', key.color, '#ffb877'); tint('dawn', fill.color, '#ffcfa6'); tint('dawn', wu.deep.value, '#3c5a68'); tint('dawn', wu.fogc.value, '#b98078');
  ['#d39a86', '#a5757a', '#6d5f70'].forEach((c, i) => tint('dawn', ridges[i].color, c)); tint('dawn', moon.material.color, '#fff'); lerpers.dawn[lerpers.dawn.length - 1][2].setRGB(1.7, 1.25, .8);
  [[slate, '#e4edf1'], [rock, '#cddce2'], [pine.material, '#c4d8dc'], [pale, '#f1f6f7'], [stone, '#8b9ba1']].forEach(([m, c]) => tint('frost', m.color, c));
  const mood = { dawn: 0, frost: 0 }, want = { dawn: 0, frost: 0 }, done = { dawn: -1, frost: -1 }, at = { unmake: -99, lift: -99, wake: -99 }; let sleeping = false, spin = 0, flare = 0, inI = 0, inT = 0, ins = 0, fov0 = 42;
  const swell = (s, a, b, c, d) => ease(seg(s, a, b)) * (1 - ease(seg(s, c, d)));

  /* ---------- camera ---------- */
  const cam = new T.PerspectiveCamera(42, 1, .3, 2400), under = new T.PerspectiveCamera(42, 1, .3, 2400);
  const path = rows => {
    const pos = new T.CatmullRomCurve3(rows.map(r => new T.Vector3(...r[1]))), look = new T.CatmullRomCurve3(rows.map(r => new T.Vector3(...r[2]))), n = rows.length - 1;
    return (p, a, b) => { let i = 0; while (i < n - 1 && p > rows[i + 1][0]) i++; const u = (i + seg(p, rows[i][0], rows[i + 1][0])) / n; pos.getPoint(u, a); look.getPoint(u, b); };
  };
  const paths = {
    lake: path([[0, [0, 7, 198], [0, 42, 0]], [.28, [-16, 9, 146], [2, 40, 0]], [.55, [-9, 15, 102], [1, 32, 10]], [.8, [0, 23, 68], [0, 24.5, 20]], [1, [0, 23, 33], [0, 23, 0]]]),
    hall: path([[0, [0, 17, 70], [0, 14, 0]], [.28, [3.4, 11, 38], [-1, 11, -20]], [.55, [-3.2, 8.2, 4], [1, 9, -50]], [.8, [0, 6.4, -34], [0, 7, -80]], [1, [0, 7.2, -66], [0, 7.2, -90]]]),
    post: path([[0, [70, 34, 150], [-10, 66, -60]], [.5, [30, 60, 132], [-30, 98, -120]], [1, [-6, 74, 118], [-34, 122, -160]]]),
    dusk: path([[0, [0, 21, 76], [0, 12, -40]], ...SPOTS.map(([x, z], i) => [(i + 1) / 4, [x * .38, 13.6, z + 25], [x, OY - .6, z]])])
  };

  /* ---------- picture finishing: bloom, grade, vignette ---------- */
  const opt = { type: T.HalfFloatType }, main = new T.WebGLRenderTarget(4, 4, { ...opt, samples: small ? 0 : 4 });
  const A = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), B = A.clone(), D = A.clone(), E = A.clone(), refl = new T.WebGLRenderTarget(4, 4, opt); mirrorTex.value = refl.texture;
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const shader = (uniforms, frag) => new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + frag });
  const bright = shader({ x: { value: null } }, 'uniform sampler2D x;void main(){vec3 c=min(texture2D(x,u).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.62,1.5,l),1.);}');
  const blur = shader({ x: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D x;uniform vec2 d;void main(){vec3 c=texture2D(x,u).rgb*.2;c+=(texture2D(x,u+d*1.4).rgb+texture2D(x,u-d*1.4).rgb)*.18;c+=(texture2D(x,u+d*3.3).rgb+texture2D(x,u-d*3.3).rgb)*.13;c+=(texture2D(x,u+d*5.2).rgb+texture2D(x,u-d*5.2).rgb)*.09;gl_FragColor=vec4(c,1.);}');
  const last = shader({ x: { value: null }, b: { value: null }, w: { value: null }, flash: { value: new T.Vector4() }, grade: { value: new T.Vector3(1, 1, 1) }, flare: { value: 0 }, t: clock }, `uniform sampler2D x,b,w;uniform vec4 flash;uniform vec3 grade;uniform float t,flare;
    void main(){vec3 c=texture2D(x,u).rgb+texture2D(b,u).rgb*.55+texture2D(w,u).rgb*.6;vec2 q=u-.5;c*=1.-dot(q,q)*.75;c=c*grade*(1.+flare*2.2)+vec3(.1,.13,.2)*flare;
      c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
      c+=(fract(sin(dot(u*911.+t,vec2(12.9898,78.233)))*43758.5)-.5)*.022;
      gl_FragColor=vec4(mix(c,flash.rgb,flash.a),1.);}`);
  const pass = (mat, to) => { quad.material = mat; R.setRenderTarget(to); R.render(qs, qc); };
  const smear = (from, to, tmp, s) => { blur.uniforms.x.value = from.texture; blur.uniforms.d.value.set(s / from.width, 0); pass(blur, tmp); blur.uniforms.x.value = tmp.texture; blur.uniforms.d.value.set(0, s / tmp.height); pass(blur, to); };

  let w = 0, h = 0, q = Math.min(devicePixelRatio || 1, small ? 1.4 : 1.5), slow = 0, seen = 0;
  const size = () => {
    w = innerWidth; h = innerHeight; if (!w || !h) return; R.setPixelRatio(q); R.setSize(w, h, false); const a = Math.round(w * q), b = Math.round(h * q);
    main.setSize(a, b); refl.setSize(a >> 1, b >> 1); A.setSize(a >> 2, b >> 2); B.setSize(a >> 2, b >> 2); D.setSize(a >> 4, b >> 4); E.setSize(a >> 4, b >> 4); flames.material.uniforms.k.value = b;
    cam.aspect = w / h; fov0 = cam.aspect < 1 ? 62 : 42;
  };
  size(); addEventListener('resize', size);

  const P = new T.Vector3(), L = new T.Vector3(), IP = new T.Vector3(), IL = new T.Vector3(), flash = last.uniforms.flash.value; let swoop = -99, born = null, frames = 0;
  window.World = {
    bird() { swoop = clock.value; }, sleep() { sleeping = true; }, wake() { sleeping = false; born = at.wake = clock.value; },
    cast(id) { if (id === 'dawn' || id === 'frost') { want[id] = want[id] ? 0 : 1; return !!want[id]; } if (id in at) at[id] = clock.value; return true; },
    strike() { flare = 1; }, stars: place, enter(i) { inI = i; inT = 1; }, leave() { inT = 0; },
    /* act: which scene. p: how far through it. x: how far the dusk has opened. */
    render(act, p, t, dt, mx, my, x = 1) {
      if (!w || !h) return;
      if (born === null) born = t;
      clock.value = t; const inn = sleeping ? 0 : ease(seg(t - born, 0, 3.4)), tall = cam.aspect < 1, scene = act === 'hall' ? hall : act === 'dusk' ? dusk : ext;
      for (const k in mood) { mood[k] += (want[k] - mood[k]) * (1 - Math.exp(-dt * 1.5)); if (Math.abs(want[k] - mood[k]) < .002) mood[k] = want[k]; if (done[k] !== mood[k]) { done[k] = mood[k]; lerpers[k].forEach(([c, a, b]) => c.lerpColors(a, b, mood[k])); } }
      iceU.value = mood.frost; hemi.intensity = 1.5 + mood.dawn * (.7 - mood.frost * .7); key.intensity = 4.2 + mood.dawn * (1.2 - mood.frost * 2.4); fill.intensity = 1.5 + mood.dawn * (1.1 - mood.frost * 1.3); starExt.material.opacity = 1 - mood.dawn * .92; flare *= Math.exp(-dt * 6); last.uniforms.flare.value = flare;
      const away = ext === scene ? 0 : mood.dawn; last.uniforms.grade.value.set(1 + away * .3 - mood.frost * .12, 1 + away * .1, 1 - away * .16 + mood.frost * .16);
      const un = t - at.unmake, broken = swell(un, 0, 1.5, 3.2, 5.8), li = t - at.lift, lift = swell(li, 0, 1.8, 3.8, 6);
      paths[act](p, P, L); let shift = 0; flash.w = 0; cam.fov = fov0;
      if (act === 'lake') {
        P.z += (1 - inn) * 46; P.y += (1 - inn) * 26; const s = 1 - ease(seg(p, .06, .42)); shift = tall ? 0 : -.17 * s * inn; if (tall) L.y += 44 * s;
        const o = ease(seg(p, .66, .93)); doors[0].rotation.y = -o * 1.75; doors[1].rotation.y = o * 1.75; gateGlow.material.opacity = o * .85; inside.material.color.setRGB(2.6 * (.25 + o), 1.5 * (.25 + o), .55 * (.25 + o));
        flash.set(1, .87, .62, ease(seg(p, .92, .995)));
      } else if (act === 'hall') {
        if (p < .08) flash.set(1, .87, .62, 1 - ease(seg(p, 0, .08))); else flash.set(11 / 255, 42 / 255, 34 / 255, ease(seg(p, .91, .99)));
      } else if (act === 'dusk') {
        P.z += (1 - x) * 74 + (tall ? 13 * Math.min(1, p * 4) : 0); P.y += (1 - x) * 12; const k = p * 4, side = [0, -.19, .19, -.19, .19], a = Math.min(3, Math.floor(k)); shift = tall ? 0 : mix(side[a], side[a + 1], k - a); if (tall) L.y -= 6.2 * Math.min(1, k);
        ins += (inT - ins) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(inT - ins) < .001) ins = inT;
        if (ins > 0) { const e = ease(ins), c = worlds[inI].position, own = !inI, r = own ? Math.sin(t * .16) * .16 - mx * .5 : t * .07 - mx * 1.1, R0 = own ? 7 : 6.1, side0 = own ? -.9 : 0; IP.set(c.x + side0 + Math.sin(r) * R0, c.y + 1.5 - my * 1.6, c.z + Math.cos(r) * R0); IL.set(c.x + side0, c.y - (own ? .1 : .5) - (tall ? 1.6 : 0), c.z); P.lerp(IP, e); L.lerp(IL, e); cam.fov = mix(fov0, tall ? 84 : 66, e); shift = mix(shift, tall ? 0 : -.15, e); }
        flash.set(11 / 255, 42 / 255, 34 / 255, 1 - ease(seg(x, .02, .4)));
      } else { shift = tall ? 0 : -.14; if (tall) { L.y += 137; L.x -= 16; } }
      const k = (act === 'hall' ? 1 : act === 'dusk' ? 1.6 : 3.4) * (1 - ins * (act === 'dusk' ? 1 : 0)); P.x += mx * k; P.y += -my * k * .45 + lift * (act === 'hall' ? 6 : act === 'dusk' ? 7 * (1 - ins) : 30); if (P.y < 2) P.y = 2;
      cam.position.copy(P); cam.lookAt(L); if (Math.abs(shift) > .0005) cam.setViewOffset(w, h, shift * w, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix();

      if (scene === dusk) { /* globes rise out of the water as you fly towards them */
        const first = ease(seg(x, .7, 1)), k4 = p * 4; trip = k4; for (let i = 0; i < 4; i++) up[i] = i ? Math.max(first * (1 - ease(seg(k4, .12, .6))), ease(seg(k4, i + .22, i + .82))) : first;
        moving.forEach(f => f(t)); worlds.forEach((g, i) => { g.rotation.y = Math.sin(t * .15 + i) * .16 * (1 - ins); if (broken || lift) { g.position.y += lift * (6 + i * 2); g.rotation.y += broken * 6.283; } }); }
      if (scene === ext) {
        const whole = sleeping ? 0 : seg(t - at.wake, .2, 4.2), apart = Math.max(1 - whole, broken), glowing = at.wake < -90 && !sleeping ? 1 : ease(seg(t - at.wake, 3.1, 4.6)), power = glowing * (1 - broken * .8);
        tear(at.wake < -90 && !sleeping ? broken : apart, t); lights.material.color.setScalar(power); warm.forEach(([g, o]) => { g.material.opacity = o * power; }); engine.scale.setScalar(.001 + glowing * (1 + broken * .5)); mine.visible = act === 'post'; if (mine.visible && mine.children.length) { paths.post(1, IP, IL); if (tall) { IL.y += 137; IL.x -= 16; } hang(IP, IL, w, h, tall, tall ? 0 : -.14); }
        boats.forEach(b => { const u = b.userData; if (u.up) { const y = (u.y + t * 1.6) % 110; b.position.set(u.x + Math.sin(t * .3 + u.o) * 4, 8 + y, u.z - y * .5); } else { b.position.set(u.x + Math.sin(t * .2 + u.o) * 2, Math.sin(t * 1.2 + u.o) * .12, 62 + (u.z - 62 + 200 - t * .9 % 100) % 100); b.rotation.set(Math.sin(t + u.o) * .06, u.o + t * .05, Math.sin(t * .9 + u.o) * .06); } if (lift) b.position.y += lift * (16 + u.o * 9); });
        rings.forEach((g, i) => g.rotation.set(t * (.22 + i * .09) + i, t * (.16 - i * .1) + i * 2, 0)); beacon.material.opacity = .5 + Math.sin(t * 1.7) * .1;
        isles.forEach(g => { g.position.y = g.userData.y + Math.sin(t * .4 + g.userData.o) * 1.8; g.rotation.y = Math.sin(t * .1 + g.userData.o) * .3; });
        fogs.forEach((s, i) => { s.position.x += Math.sin(t * .06 + i) * .03; });
        birds.forEach((o, i) => { const a = t * (.13 + i * .02) + i * 1.9, r = 40 + i * 13; o.position.set(Math.cos(a) * r + 6, 74 + i * 9 + Math.sin(a * 3) * 4, Math.sin(a) * r * .7 + 22); o.rotation.set(0, -a + Math.PI, Math.sin(a * 2) * .2, 'YXZ'); o.userData.flap(t * 7 + i * 2); });
        const s = t - swoop; hero.visible = act === 'post';
        if (hero.visible) {
          if (s < 4) { const e = s / 4; hero.position.set(mix(-46, 70, e) + P.x * .4, P.y + 16 - Math.sin(e * 3.14) * 21, P.z - 46 - e * 30); hero.rotation.set(0, -1.35, -.3 * Math.sin(e * 6), 'YXZ'); hero.userData.flap(t * 11); }
          else { const a = t * .34; hero.position.set(P.x - 24 + Math.sin(a) * 30, P.y + 15 + Math.sin(a * 2.3) * 5, P.z - 74 + Math.cos(a) * 12); hero.rotation.set(0, Math.cos(a) > 0 ? -1.3 : 1.3, Math.cos(a) * -.18, 'YXZ'); hero.userData.flap(t * 6.4); }
        }
      } else if (scene === hall) {
        spin += dt * broken * 3.4; if (!broken) spin %= 6.2832;
        books.forEach((b, i) => { const a = t * b.v + b.o + spin, f = .35 + Math.sin(t * 5 * b.k + b.o) * .55; const rr = mix(b.r, 2.4 + b.y * .2, broken); b.x = Math.cos(a) * rr; b.yy = b.y + Math.sin(t * .7 + b.o) * .8 + lift * (5 + b.o); b.zz = mix(b.z + Math.sin(a) * 7, P.z - 17 + Math.sin(a) * rr, broken); b.a = -a + (b.v > 0 ? Math.PI : 0); b.f = f; });
        wings.forEach(([o, k]) => { books.forEach((b, i) => { M.position.set(b.x, b.yy, b.zz); M.scale.setScalar(b.k); M.rotation.set(0, b.a, k * b.f, 'YXZ'); M.updateMatrix(); o.setMatrixAt(i, M.matrix); }); o.instanceMatrix.needsUpdate = true; });
        hoops.forEach(g => { g.rotation.z = t * g.userData.v; g.userData.inner.rotation.set(t * .5, t * .3, 0); });
        torch.position.set(P.x * .3, 13, P.z - 14); torch.intensity = 420; hearth.material.opacity = .52 + Math.sin(t * 2) * .08;
      }
      if (flash.w < .999) {
        const m = scene.userData.mirror; under.position.set(P.x, -P.y, P.z); under.lookAt(L.x, -L.y, L.z); under.projectionMatrix.copy(cam.projectionMatrix); under.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
        m.visible = false; const wet = scene === dusk ? worlds.filter((g, i) => g.visible && up[i] < .8) : []; wet.forEach(g => { g.visible = false; }); R.setRenderTarget(refl); R.render(scene, under); m.visible = true; wet.forEach(g => { g.visible = true; });
        R.setRenderTarget(main); R.render(scene, cam);
        bright.uniforms.x.value = main.texture; pass(bright, A); smear(A, A, B, .8); smear(A, A, B, 1.5); bright.uniforms.x.value = A.texture; smear(A, D, E, 2.2); smear(D, D, E, 1.4);
        last.uniforms.x.value = main.texture; last.uniforms.b.value = A.texture; last.uniforms.w.value = D.texture;
      }
      pass(last, null);
      if (++seen === 2) root.classList.add('lit');
      if (++frames === 40) R.compile(hall, cam); if (frames === 70) R.compile(dusk, cam); /* warm up the next scenes early */
      /* keep it smooth on slower machines */
      slow = mix(slow, dt, .05); if (seen > 90 && slow > .032 && q > .85) { q = Math.max(.85, q * .8); seen = 3; slow = .016; size(); }
    }
  };
}
}
