'use strict';
/* Efeitos visuais: fumaça, faíscas, destroços com física, corpos, marcas no chão e rastros.
   Nada aqui altera dano, vida ou dificuldade. Os limites acompanham `quality` (game.js). */
let smokes = [], sparks = [], bits = [], bodies = [], decals = [], ghosts = [];
const GRAVITY = 640;
const VFX = TOUCH ? .6 : 1; // no celular cabem menos fumaça, faíscas e marcas ao mesmo tempo
const SMOKE_C = { fogo: '#5a4a44', gelo: '#d5f1ff', veneno: '#86c24a', sombra: '#5b3a86', sangue: '#8e2b3c', vento: '#dcf7ee', luz: '#fff0c4', raio: '#8d93b8' };
const SCORCH_C = { fogo: '#1c1310', gelo: '#e2f7ff', veneno: '#4c8a20', sombra: '#26103c', sangue: '#6e1420', vento: null, luz: null, raio: '#20202c' };
const GORE = { goblin: '#7a1f25', orc: '#7a1f25', demon: '#3a1016', bat: '#6b1c3e', mage: '#5b2a86', spider: '#8fae2a', frostSpider: '#7fd0ea', skeleton: '#e6e0cd', golem: '#7b7785', escudeiro: '#7a1f25', bomba: '#7a1f25', xama: '#3f6b4a', fera: '#5a1624', boss: '#7a1f25' };
const HARD = { skeleton: 1, golem: 1 };

function clearVfx() { smokes = []; sparks = []; bits = []; bodies = []; decals = []; ghosts = []; drops = []; stains = []; hitFx = []; }

/* ===== Texturas prontas ===== */
const blotCache = {};
function blot(color) {
  const list = blotCache[color] || (blotCache[color] = []);
  if (list.length < 3) {
    const c = splatTex(color); list.push(c); return c;
  }
  return pick(list);
}

/* ===== Criação ===== */
function smoke(x, y, o = {}) {
  for (let i = 0; i < (o.n || 1); i++) {
    if (smokes.length > 36 * quality * VFX) return;
    const a = rand(TAU), v = rand(o.v ?? 30), m = rand(.7, 1.2) * (o.t || 1);
    smokes.push({ x: x + Math.cos(a) * rand(o.off || 0), y: y + Math.sin(a) * rand(o.off || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - (o.up ?? 22), r: rand(.7, 1.2) * (o.r || 16), g: o.g || 26, a: (o.a || .75) * .45, t: m, m, w: rand(TAU), vw: rand(-.7, .7), v: Math.floor(rand(4)), c: o.c || '#77706a' });
  }
}
function spark(x, y, c, o = {}) {
  for (let i = 0; i < (o.n || 1); i++) {
    if (sparks.length > 110 * quality * VFX) return;
    const a = o.dir === undefined ? rand(TAU) : o.dir + rand(-.5, .5), v = rand(.35, 1) * (o.v || 90), m = rand(.25, .7) * (o.t || 1);
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), t: m, m, r: rand(3, 7) * (o.s || 1), c });
  }
}
function debris(x, y, c, n, v, hard) {
  for (let i = 0; i < n; i++) {
    if (bits.length > 230 * quality * VFX) return;
    const a = rand(TAU), s = rand(.3, 1) * v;
    bits.push({ x, y, z: rand(8, 24), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(90, 250), w: rand(TAU), vw: rand(-14, 14), s: rand(2.5, hard ? 8 : 5), c, t: rand(.8, 1.5) });
  }
}
function decal(x, y, r, c, a = .45, t = 7) {
  if (!c) return; if (decals.length > 70 * quality * VFX) decals.shift();
  decals.push({ x, y, r, img: blot(c), a, t, w: rand(TAU) });
}
/** O corpo voa na direção do golpe, quica e desaparece. */
function throwBody(e) {
  const c = e.spr.gore || GORE[e.type] || '#7a1f25', hard = HARD[e.type] && !e.spr.gore, big = e.boss ? 3 : e.elite ? 1.6 : 1;
  debris(e.x, e.y, c, e.boss ? 40 : hard ? 6 : 4, 150 * big, hard);
  bloodDeath(e);
  if (bodies.length > 26 * quality * VFX) bodies.shift();
  const a = Math.atan2(e.y - P.y, e.x - P.x), v = e.boss ? 25 : rand(70, 150);
  bodies.push({ spr: e.spr, k: e.size, flip: e.left, r: e.r, x: e.x, y: e.y, z: 0, vx: Math.cos(a) * v + e.kx * .7, vy: Math.sin(a) * v + e.ky * .7, vz: e.boss ? 110 : rand(120, 230), w: 0, vw: (e.left ? 1 : -1) * rand(3, 8) / big, t: e.boss ? 1.8 : rand(.6, .95) });
  const b = bodies[bodies.length - 1]; if (b.spr.sheet) { b.vw = 0; b.t += .25; } b.m = b.t;
}
function explosionVfx(x, y, r, el, c) {
  smoke(x, y, { n: r > 55 ? 3 : 1, c: SMOKE_C[el] || '#6b625c', r: r * .34, g: r * .55, off: r * .5, v: r * .8, t: 1.1 });
  spark(x, y, c, { n: r > 55 ? 6 : 3, v: r * 4 });
  decal(x, y, r * .75, el ? SCORCH_C[el] : '#1c1310', .4, 6);
  if (el === 'fogo' || el === 'gelo' || !el) debris(x, y, el === 'gelo' ? '#d5f1ff' : '#4a3a30', r > 55 ? 4 : 2, 170);
}

/* ===== Simulação ===== */
function age(list, dt) { let n = 0; for (const o of list) if ((o.t -= dt) > 0) list[n++] = o; list.length = n; }
function updateVfx(dt) {
  const slow = .93 ** (dt * 60);
  for (const l of [smokes, sparks, bits, bodies, decals, ghosts, hitFx]) age(l, dt);
  for (const s of smokes) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= slow; s.vy *= slow; s.r += s.g * dt; s.w += s.vw * dt; }
  for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= slow; s.vy *= slow; }
  for (const o of bits) fall(o, dt, .45);
  for (const o of bodies) if (fall(o, dt, .4) && o.k > 0) smoke(o.x, o.y + o.r, { n: 1, r: 9, t: .5, a: .35, up: 6, c: '#9a8f7d' });
  updateBlood(dt); emitters(dt);
}
/** Gravidade, quique e atrito. Devolve true no instante do impacto forte com o chão. */
function fall(o, dt, bounce) {
  o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.vz -= GRAVITY * dt; o.w += o.vw * dt;
  if (o.z > 0) return false;
  const strong = o.vz < -110; o.z = 0; o.vz = strong ? -o.vz * bounce : 0; o.vx *= strong ? .6 : .85; o.vy *= strong ? .6 : .85; o.vw *= .5;
  return strong;
}
const chance = (perSec, dt) => Math.random() < perSec * dt * quality;
function emitters(dt) {
  for (const s of shots) {
    s.trT = (s.trT || 0) - dt;
    if (s.trT <= 0) { s.trT = 1 / 60; (s.tr || (s.tr = [])).push(s.x, s.y); if (s.tr.length > (s.k === 'disc' ? 24 : 18)) s.tr.splice(0, 2); }
    if (s.el === 'fogo' && chance(16, dt)) smoke(s.x, s.y, { c: SMOKE_C.fogo, r: 7, t: .6, a: .4 });
    else if ((s.el === 'gelo' || s.el === 'veneno' || s.el === 'sombra') && chance(9, dt)) smoke(s.x, s.y, { c: SMOKE_C[s.el], r: 7, t: .6, a: .35 });
    if (chance(s.k === 'disc' ? 8 : 4, dt)) spark(s.x, s.y, s.c, { v: 40, s: .8 });
  }
  for (const f of fx) if (f.k === 'mark' && Math.random() < dt * 45 * quality) { const k = f.t / f.m; smoke(f.x + k * 130, f.y - k * 400, { c: SMOKE_C.fogo, r: 10, g: 20, t: .7, up: 0 }); }
  for (const z of zones) {
    const a = rand(TAU), x = z.x + Math.cos(a) * z.r, y = z.y + Math.sin(a) * z.r;
    if (z.pull) { if (chance(34, dt)) spark(x, y, z.c, { dir: a + 2.5, v: z.r * 3.4, s: 1.2 }); if (chance(7, dt)) smoke(z.x, z.y, { c: SMOKE_C[z.el] || '#5b3a86', off: z.r * .5, r: 16 }); }
    else { if (chance(12, dt)) smoke(z.x, z.y, { c: SMOKE_C[z.el] || '#86c24a', off: z.r * .8, r: 13, a: .4 }); if (chance(9, dt)) spark(z.x + Math.cos(a) * rand(z.r), z.y + Math.sin(a) * rand(z.r), z.c, { v: 10, up: 45 }); }
  }
  for (const e of enemies) if (e.dotT > 0 && e.dotC === ELEM.fogo.c && chance(5, dt)) { spark(e.x + rand(-e.r, e.r), e.y, e.dotC, { v: 15, up: 60 }); if (Math.random() < .4) smoke(e.x, e.y - e.r, { c: SMOKE_C.fogo, r: 7, t: .7, a: .4 }); }
  P.dustT = (P.dustT || 0) - dt;
  if (P.dash > 0 && P.dustT <= 0) { P.dustT = .022; ghosts.push({ x: P.x, y: P.y, side: P.side, pose: heroPose(), t: .28 }); smoke(P.x, P.y + 20, { r: 9, t: .5, a: .4, up: 5, c: '#b8ab95' }); }
  else if (P.dustT <= 0 && Math.hypot(P.vx, P.vy) > 60) { P.dustT = .17; snd('step'); smoke(P.x, P.y + 22, { r: 5, g: 14, t: .45, a: .35, up: 5, c: '#b8ab95' }); }
}

/* ===== Desenho ===== */
const onScreen = (o, m = 70) => Math.abs(o.x - cam.x) < VW / 2 + m && Math.abs(o.y - cam.y) < VH / 2 + m;
const drawDecals = () => { drawStains(); drawMarks(); }; // aqui só as recentes: as antigas já estão pintadas na camada do chão (cenario.js)
function drawMarks(id, dentro) {
  for (const d of decals) if (id ? dentro(d, d.r) : !(d.id <= chaoA.id) && onScreen(d, d.r)) { if (id) d.id ??= id; g.globalAlpha = d.a * Math.min(1, d.t / 2); g.save(); g.translate(d.x, d.y); g.scale(1, .62); g.rotate(d.w); g.drawImage(d.img, -d.r, -d.r, d.r * 2, d.r * 2); g.restore(); }
  g.globalAlpha = 1;
}
function drawBodies() {
  for (const b of bodies) if (onScreen(b, b.spr.beast ? 220 : 100)) {
    const z = b.spr.size * b.k; g.globalAlpha = Math.min(b.spr.beast ? 1 : .6, b.t * 3.5); shadow(b.x, b.y + b.r * 1.3, b.r * .9);
    if (b.spr.beast) { drawBeastBody(b); continue; }
    if (b.spr.foe) { drawFoeBody(b); continue; }
    if (b.spr.sheet) { drawAnim(b.spr, b.x, b.y - b.z, b.k, b.flip, b.m - b.t < .06, ['death', (1 - b.t / b.m) * 2.2]); continue; }
    g.save(); g.imageSmoothingEnabled = false; g.translate(b.x, b.y - b.z); g.rotate(b.w); g.scale(b.flip ? -1 : 1, 1); g.drawImage(b.spr.img, -z / 2, -z / 2, z, z); g.restore();
  }
  drawBits();
  g.globalAlpha = 1;
  for (const o of ghosts) { g.globalAlpha = o.t * 1.8; const s = HERO_SPR[save.hero]; if (s.sheet) drawHero(s, o.x, o.y, o.pose, true); else if (s.img) drawSprite(s, o.x, o.y, 1, o.side < 0, true); }
  g.globalAlpha = 1;
}
function drawSmoke() {
  for (const s of smokes) if (onScreen(s)) { const k = s.t / s.m; g.globalAlpha = s.a * Math.min(1, k * 1.6) * Math.min(1, (1 - k) * 8 + .2); g.save(); g.translate(s.x, s.y); g.rotate(s.w); g.drawImage(smokeTex(s.c, s.v), -s.r, -s.r, s.r * 2, s.r * 2); g.restore(); }
  g.globalAlpha = 1;
}
function drawSparks() {
  for (const s of sparks) if (onScreen(s)) { drawSpark(s); }
  g.globalAlpha = 1;
}
/** Fita que afina até a cauda. pts = [x0, y0, x1, y1, ...], do mais antigo ao mais novo. */
function drawTrail(pts, hx, hy, c, w) {
  const n = pts.length / 2; if (n < 2) return;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const x = pts[i * 2], y = pts[i * 2 + 1], nx = i + 1 < n ? pts[i * 2 + 2] : hx, ny = i + 1 < n ? pts[i * 2 + 3] : hy, dx = nx - x, dy = ny - y, l = Math.hypot(dx, dy);
    if (l < .01) continue; const h = w * (i + 1) / n / l; L.push(x - dy * h, y + dx * h); R.push(x + dy * h, y - dx * h);
  }
  const fill = k => {
    g.beginPath(); for (let i = 0; i < L.length; i += 2) g.lineTo(L[i] * k + R[i] * (1 - k), L[i + 1] * k + R[i + 1] * (1 - k));
    g.lineTo(hx, hy); for (let i = R.length - 2; i >= 0; i -= 2) g.lineTo(R[i] * k + L[i] * (1 - k), R[i + 1] * k + L[i + 1] * (1 - k)); g.fill();
  };
  g.fillStyle = c; g.globalAlpha = .42; fill(1);
  if (quality > .5) { g.fillStyle = '#fff'; g.globalAlpha = .18; fill(.62); }
  g.globalAlpha = 1;
}
