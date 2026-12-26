'use strict';
/* Efeitos realistas: texturas geradas por ruído ao abrir o jogo (fogo, fumaça, gelo, líquido, raios).
   Só desenho: nada aqui altera dano, alcance ou dificuldade. */
const LAT = new Float32Array(4096).map(() => Math.random());
/** Ruído suave que se repete a cada 64 unidades. */
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
  const x0 = xi & 63, x1 = xi + 1 & 63, y0 = (yi & 63) << 6, y1 = (yi + 1 & 63) << 6, a = LAT[y0 + x0], b = LAT[y0 + x1], c = LAT[y1 + x0], d = LAT[y1 + x1];
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}
const fbm = (x, y, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * vnoise(x, y); t += a; a *= .5; x = x * 2 + 11; y = y * 2 + 7; } return s / t; };
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const bake = (w, h, fn) => bakeJob(w, h, fn).passo(1e9);
/** Textura que pode ser feita aos poucos: passo(n) calcula mais n linhas e devolve a imagem quando termina. */
function bakeJob(w, h, fn, fim) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), im = q.createImageData(w, h), d = im.data;
  let y = 0, i = 0, out = null;
  return { passo(n) {
    if (out) return out;
    for (; n-- > 0 && y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = fn(x, y); if (p) { d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = clamp(p[3], 0, 1) * 255; } }
    if (y >= h) { q.putImageData(im, 0, 0); fim?.(c); out = c; } return out;
  } };
}
/** Do frio ao quente. Cada elemento queima com a sua cor. */
const HEAT = {
  fogo: ['#241d1a', '#6a1505', '#e04a0a', '#ffb23a', '#fffbe0'], gelo: ['#6d8fa6', '#86b9d6', '#b4e2f7', '#e2f7ff', '#ffffff'],
  veneno: ['#1c2a12', '#2f5a14', '#5fa81e', '#a9e84a', '#f2ffc4'], sombra: ['#0e0716', '#2b0f4a', '#6a2bb8', '#b06cff', '#f1dcff'],
  sangue: ['#1c0507', '#4a0710', '#98101f', '#e03a48', '#ffd0d0'], raio: ['#1b2036', '#2d4a9c', '#5c9dff', '#bfe4ff', '#ffffff'],
  vento: ['#8fa8a0', '#a9c8be', '#c8e6dc', '#e6fff7', '#ffffff'], luz: ['#6b5a2c', '#b98a2a', '#ffd257', '#fff0ae', '#ffffff'],
};
const RAMP = {};
for (const k in HEAT) { const s = HEAT[k].map(rgb), r = RAMP[k] = []; for (let i = 0; i < 256; i++) { const t = i / 255 * 4, j = Math.min(3, Math.floor(t)), f = t - j; r.push(s[j].map((v, n) => v + (s[j + 1][n] - v) * f)); } }
const heatAt = (el, h) => RAMP[el][clamp(h * 255 | 0, 0, 255)];

/* ===== Texturas ===== */
const EXP_N = 16, EXP_S = 112, FLM_N = 12, FLM_W = 56, FLM_H = 84, TEX = { exp: {}, flame: {}, tint: {} };
function bakeFields() {
  const ex = [], fl = [];
  for (let f = 0; f < EXP_N; f++) {
    const u = f / (EXP_N - 1), R = .16 + .3 * (1 - (1 - u) ** 3), a = new Float32Array(EXP_S * EXP_S * 2);
    for (let y = 0, i = 0; y < EXP_S; y++) for (let x = 0; x < EXP_S; x++, i += 2) {
      const px = (x / EXP_S - .5) / R, py = (y / EXP_S - .5) / R, d = Math.hypot(px, py); if (d > 1.5) continue;
      const w = fbm(px * 1.6 + 20, py * 1.6 + 9 + u, 3), n = fbm(px * 2.6 + w * 2.2 + 5, py * 2.6 + w * 2.2 + u * 1.6, 4), den = sstep(1.12, .5, d + (.5 - n) * 1.5);
      const edge = sstep(.5, .42, Math.hypot(x / EXP_S - .5, y / EXP_S - .5));
      a[i] = clamp(1.28 - u * 1.5 - d * .38 + (n - .5) * 1.7, 0, 1); a[i + 1] = den * edge * (1 - u ** 2.2);
    } ex.push(a);
  }
  for (let f = 0; f < FLM_N; f++) {
    const a = new Float32Array(FLM_W * FLM_H * 2);
    for (let y = 0, i = 0; y < FLM_H; y++) for (let x = 0; x < FLM_W; x++, i += 2) {
      const up = 1 - y / FLM_H, m = f / FLM_N, yy = m * 4.5 - up * 3.4; // sobe 4,5 unidades e funde com o início: repete sem emenda
      const sway = Math.sin(up * 4 - m * TAU) * .09 * up, px = (x / FLM_W - .5 + sway) * 2, wid = Math.max(.02, .8 * (1 - up) ** .75 * sstep(-.02, .2, up) + .05);
      const n = fbm(px * 1.9 + 13, yy + 20, 3) * (1 - m) + fbm(px * 1.9 + 13, yy + 15.5, 3) * m, body = 1 - Math.abs(px) / wid + (n - .5) * 1.5;
      a[i] = clamp(body * .85 * (1.15 - up * .8), 0, 1); a[i + 1] = sstep(.02, .5, body) * sstep(1, .8, up) * sstep(1, .82, Math.abs(px));
    } fl.push(a);
  }
  TEX.exF = ex; TEX.flF = fl;
}
function colorSheet(fields, w, h, el) {
  const n = fields.length;
  return bake(w * n, h, (x, y) => { const F = fields[x / w | 0], i = (y * w + x % w) * 2; if (F[i + 1] < .01) return null; const c = heatAt(el, F[i]); return [c[0], c[1], c[2], F[i + 1]]; });
}
/** Volume da fumaça com luz vinda de cima à esquerda. */
function bakeSmoke() {
  TEX.smoke = [0, 1, 2, 3].map(v => {
    const N = 96, den = (x, y) => { const d = Math.hypot(x / N - .5, y / N - .5) * 2, n = fbm(x / 19 + v * 13, y / 19 + v * 7, 4); return sstep(1, .15, d + (.5 - n) * 1.15) * sstep(1, .8, d); };
    const a = new Float32Array(N * N * 2); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 2) { const p = den(x, y); if (p < .004) continue; a[i] = clamp(.82 + (p - den(x - 5, y - 6)) * 1.1, .45, 1.3); a[i + 1] = p * .85; } return a;
  });
}
const smokeCache = {};
function smokeTex(color, v = 0) {
  const k = color + v; if (smokeCache[k]) return smokeCache[k];
  const F = TEX.smoke[v], c = rgb(color); return smokeCache[k] = bake(96, 96, (x, y) => { const i = (y * 96 + x) * 2, l = F[i]; return F[i + 1] ? [Math.min(255, c[0] * l), Math.min(255, c[1] * l), Math.min(255, c[2] * l), F[i + 1]] : null; });
}
/** Mancha irregular no chão: queimado, sangue ou geada. */
function splatTex(color) {
  const c = rgb(color), o = rand(60); return bake(96, 96, (x, y) => { const dx = x / 48 - 1, dy = y / 48 - 1, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), n = fbm(x / 13 + o, y / 13, 4), ray = vnoise(Math.cos(a) * 4 + 20 + o, Math.sin(a) * 4 + 20), v = sstep(.98, .3, d + (.5 - n) * .9 + (.5 - ray) * .7) * sstep(1, .85, d); if (v < .01) return null; const l = .75 + n * .5; return [c[0] * l, c[1] * l, c[2] * l, v]; });
}
function bakeShapes() {
  // golpe: fio claro na ponta e riscos de movimento para dentro
  TEX.slashF = (x, y) => { const dx = x / 128 - 1, dy = y / 128 - 1, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r > 1 || r < .42 || Math.abs(a) > 1.3) return 0; const along = sstep(-1.3, 1, a) * sstep(1.3, 1.12, a), edge = sstep(1, .97, r) * sstep(.5 + (1 - along) * .4, .97, r) ** 2.2, line = .35 + .65 * fbm(r * 34, a * 1.1 + 9, 2); return clamp(along * edge * line * 1.25 + along * sstep(.93, .97, r) * sstep(1, .975, r) * .8, 0, 1); };
  TEX.ringF = (x, y) => { const dx = x / 128 - 1, dy = y / 128 - 1, r = Math.hypot(dx, dy); if (r > 1 || r < .45) return 0; const a = Math.atan2(dy, dx), n = fbm(Math.cos(a) * 5 + 20, Math.sin(a) * 5 + 20 + r * 3, 4); return clamp(sstep(1, .9, r + (n - .5) * .12) * sstep(.52 + n * .3, .94, r) ** 1.6 * sstep(.22, .75, n) * 1.15, 0, 1); };
  TEX.vortex = bake(192, 192, (x, y) => { const dx = x / 96 - 1, dy = y / 96 - 1, r = Math.hypot(dx, dy); if (r > 1) return null; const a = Math.atan2(dy, dx) + 3.2 * Math.log(r + .08), n = fbm(Math.cos(a) * 3 + 20, Math.sin(a) * 3 + 20 + r, 4), core = sstep(.34, .2, r), c = heatAt('sombra', (1 - core) * clamp(n * 1.5 - .3 + sstep(.55, .3, r) * .45, 0, 1)); return [c[0], c[1], c[2], Math.max(core, sstep(1, .45, r) * sstep(.3, .62, n + .16))]; });
  TEX.pool = [0, 1].map(v => bake(160, 160, (x, y) => { const dx = x / 80 - 1, dy = y / 80 - 1, d = Math.hypot(dx, dy), n = fbm(x / 26 + v * 9, y / 26, 4), e = d + (.5 - n) * .55, m = sstep(.95, .82, e); if (m < .01) return null; const s = fbm(x / 9 + 30, y / 12 + v * 20, 3), hi = sstep(.62, .74, s), rim = sstep(.7, .9, e), c = heatAt('veneno', .22 + n * .3 + hi * .5 - rim * .16); return [c[0], c[1], c[2], m * .86]; }));
  TEX.ice = bake(160, 160, (x, y) => { const dx = x / 80 - 1, dy = y / 80 - 1, d = Math.hypot(dx, dy), n = fbm(x / 22, y / 22 + 40, 4), m = sstep(.98, .8, d + (.5 - n) * .5); if (m < .01) return null; const cr = Math.abs(vnoise(x / 17 + 3, y / 17 + 50) - .5), crack = sstep(.035, .0, cr), c = heatAt('gelo', .3 + n * .35 + crack * .5); return [c[0], c[1], c[2], m * (.5 + crack * .4)]; });
}
function tinted(shape, color) { const k = shape + color; if (TEX.tint[k]) return TEX.tint[k]; const c = rgb(color), F = TEX[shape + 'F']; return TEX.tint[k] = bake(256, 256, (x, y) => { const v = F(x, y); const h = v * (shape === 'slash' ? .7 : .25); return v > .004 ? [c[0] + (255 - c[0]) * h, c[1] + (255 - c[1]) * h, c[2] + (255 - c[2]) * h, v] : null; }); }
function setupRealFx() {
  bakeFields(); bakeSmoke(); bakeShapes();
  for (const el in HEAT) { TEX.exp[el] = colorSheet(TEX.exF, EXP_S, EXP_S, el); TEX.flame[el] = colorSheet(TEX.flF, FLM_W, FLM_H, el); }
  tinted('slash', '#eaf6ff'); tinted('slash', '#ffb35c'); tinted('ring', '#ffe0a0');
  delete TEX.exF; delete TEX.flF;
}

/* ===== Desenho ===== */
/** Chama com a base em (x, y). a = direção da ponta (para cima por padrão). */
function flame(el, x, y, h, seed = 0, a = 0) {
  const f = ((Math.floor(G.t * 15 + seed * 5.3) % FLM_N) + FLM_N) % FLM_N, w = h * FLM_W / FLM_H;
  if (a) { g.save(); g.translate(x, y); g.rotate(a); x = y = 0; }
  g.drawImage(TEX.flame[el], f * FLM_W, 0, FLM_W, FLM_H, x - w / 2, y - h * .94, w, h); if (a) g.restore();
}
function rng(s) { return () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; }; }
function boltPath(x1, y1, x2, y2, off, depth, r, out) {
  if (!depth) { out.push(x2, y2); return; }
  const o = (r() - .5) * off, l = Math.hypot(x2 - x1, y2 - y1) || 1, mx = (x1 + x2) / 2 - (y2 - y1) / l * o, my = (y1 + y2) / 2 + (x2 - x1) / l * o;
  boltPath(x1, y1, mx, my, off * .55, depth - 1, r, out); boltPath(mx, my, x2, y2, off * .55, depth - 1, r, out);
}
const strokePts = p => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const REAL = {
  boom(f, k, u) {
    const el = HEAT[f.el] ? f.el : 'fogo', fr = Math.min(EXP_N - 1, Math.floor(u * EXP_N)), R = f.r * 1.45;
    const crowd = Math.min(1, 2 / fx.reduce((n, o) => n + (o.k === 'boom'), 0)), dim = crowd * (Math.hypot(f.x - P.x, f.y - P.y) < f.r + 50 ? .45 : 1); // nunca esconde o herói
    g.globalAlpha = .5 * k * k * dim; lit(HEAT[el][2], f.x, f.y, f.r * 2.3);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = .8 * (.35 + .65 * dim); g.save(); g.translate(f.x, f.y); g.rotate(f.x * 7 + f.y); g.drawImage(TEX.exp[el], fr * EXP_S, 0, EXP_S, EXP_S, -R, -R, R * 2, R * 2); g.restore();
    g.globalCompositeOperation = 'lighter'; if (u < .3) { g.globalAlpha = (1 - u / .3) * dim; lit(HEAT[el][3], f.x, f.y, f.r * (.6 + u)); }
    if (u < .4) { g.globalAlpha = (.4 - u) * .45; const q = f.r * (.5 + u * 1.7); g.drawImage(tinted('ring', '#ffe0a0'), f.x - q, f.y - q, q * 2, q * 2); }
  },
  bolt(f, k) {
    const r = rng(f.seed * 991 + Math.floor(f.t * 26) * 7919 | 0), l = Math.hypot(f.x2 - f.x, f.y2 - f.y), p = [f.x, f.y], low = quality < .6, W0 = [[11, .16, f.c], [4.5, .5, f.c], [1.6, 1, '#fff']];
    boltPath(f.x, f.y, f.x2, f.y2, Math.min(110, l * .42), low ? 4 : 5, r, p); g.lineCap = g.lineJoin = 'round';
    const arms = []; if (!low) for (let i = 0; i < 3; i++) { const j = 2 * (3 + Math.floor(r() * 24)), a = Math.atan2(f.y2 - f.y, f.x2 - f.x) + (r() - .5) * 2, q = l * (.12 + r() * .2), b = [p[j], p[j + 1]]; boltPath(b[0], b[1], b[0] + Math.cos(a) * q, b[1] + Math.sin(a) * q, q * .5, 3, r, b); arms.push(b); }
    const fl = Math.min(1, k * 1.5) * (.7 + r() * .3);
    for (const [w, a, c] of W0) { g.strokeStyle = c; g.globalAlpha = a * fl; g.lineWidth = w; strokePts(p); if (w < 6) { g.lineWidth = w * .5; g.globalAlpha = a * fl * .7; for (const b of arms) strokePts(b); } }
    g.globalAlpha = .75 * fl; lit(f.c, f.x2, f.y2, 34); g.globalAlpha = .6 * fl; lit(f.c, f.x, f.y, 22); if (!low) { g.globalAlpha = fl; starburst(f.x2, f.y2, 26 * k + 6, f.seed, f.c, 5); }
  },
  slash(f, k) {
    if (f.c === '#ffb35c') { const d = tinted('slash', '#3a0f2a'), q = f.r * .97; g.save(); g.globalCompositeOperation = 'source-over'; g.translate(P.x, P.y); g.rotate(f.a - .62 + (1 - k ** 3) * .95); g.globalAlpha = Math.min(.8, k * 1.3); g.drawImage(d, -q, -q, q * 2, q * 2); g.restore(); } // eclipse: sombra por trás do fogo
    g.save(); g.translate(P.x, P.y); g.rotate(f.a - .5 + (1 - k ** 3) * .95); const t = tinted('slash', f.c), R = f.r * 1.02; g.globalAlpha = Math.min(1, k * 1.6); g.drawImage(t, -R, -R, R * 2, R * 2); if (quality > .5) { g.rotate(-.16); g.globalAlpha *= .4; g.drawImage(t, -R, -R, R * 2, R * 2); } g.restore(); drawBladeGhost(f, k);
  },
  ring(f, k) { const r = f.r * (1 - k ** 3) * 1.05, t = tinted('ring', f.c); g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(.8, k * 1.2); g.save(); g.translate(P.x, P.y + 14); g.scale(1, .86); g.rotate(f.r); g.drawImage(t, -r, -r, r * 2, r * 2); g.restore(); g.globalCompositeOperation = 'lighter'; if (f.ham) drawHammer(f, k); },
};
/** Meteoro: rocha escura em brasa com cauda de fogo. */
function drawMeteor(f) {
  const k = f.t / f.m, x = f.x + k * 130, y = f.y - k * 400, z = clamp(f.r * .28, 12, 26), el = HEAT[f.el] ? f.el : 'fogo', a = .314;
  g.globalAlpha = .7; lit(HEAT[el][2], x, y, z * 3); g.globalAlpha = 1; flame(el, x, y + z * .9, z * 7.5, 1, a); flame(el, x, y + z, z * 5, 3, a);
  g.globalCompositeOperation = 'source-over'; g.save(); g.translate(x, y); g.rotate(G.t * 9 + f.x); g.fillStyle = HEAT[el][0]; g.beginPath(); for (let i = 0; i < 8; i++) { const r = z * (.72 + .26 * cellHash(i, 4)); g.lineTo(Math.cos(i * .785) * r, Math.sin(i * .785) * r); } g.closePath(); g.fill();
  g.strokeStyle = HEAT[el][3]; g.lineWidth = 2; g.beginPath(); g.moveTo(-z * .5, -z * .1); g.lineTo(-z * .05, z * .1); g.lineTo(z * .45, -z * .25); g.moveTo(-z * .05, z * .1); g.lineTo(z * .1, z * .55); g.stroke(); g.restore(); g.globalCompositeOperation = 'lighter';
}
function drawZone(z) {
  if (z.wind) return drawTornado(z);
  const a = Math.min(1, z.t * 2, (z.m - z.t) * 5 + .15), r = z.r * 1.04;
  g.save(); g.translate(z.x, z.y);
  if (z.pull) { g.rotate(-G.t * 3.2); g.globalAlpha = a * .7; g.drawImage(TEX.vortex, -r, -r, r * 2, r * 2); }
  else if (z.el === 'gelo') { g.globalAlpha = a; g.drawImage(TEX.ice, -r, -r, r * 2, r * 2); }
  else if (z.el === 'veneno' || !z.el) { g.globalAlpha = a * .62; g.rotate(G.t * .12); g.drawImage(TEX.pool[0], -r, -r, r * 2, r * 2); g.rotate(-G.t * .3); g.globalAlpha = a * .28; g.drawImage(TEX.pool[1], -r * .9, -r * .9, r * 1.8, r * 1.8); }
  else { g.globalAlpha = a * .75; g.drawImage(blot(HEAT[z.el] ? HEAT[z.el][z.el === 'fogo' ? 0 : 1] : z.c), -r, -r, r * 2, r * 2); }
  g.restore();
  g.globalAlpha = a * .32; g.strokeStyle = z.c; g.lineWidth = 2; g.beginPath(); g.arc(z.x, z.y, z.r, 0, TAU); g.stroke(); // borda: mostra o alcance real
  if (z.pull || z.el === 'gelo') { g.globalAlpha = 1; return; }
  if (z.el === 'veneno' || !z.el) for (let i = 0; i < 7 * quality; i++) { // bolhas que crescem e estouram
    const t = (G.t * .9 + i * .37) % 1, s = Math.floor(G.t * .9 + i * .37), q = cellHash(i, s) * z.r * .75, b = cellHash(s, i) * TAU, x = z.x + Math.cos(b) * q, y = z.y + Math.sin(b) * q, w = 2 + t * 6;
    g.globalAlpha = a * (t > .88 ? .3 : .75); g.strokeStyle = '#d9ff8a'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, w, 0, TAU); g.stroke(); g.fillStyle = '#f4ffd6'; g.beginPath(); g.arc(x - w * .35, y - w * .35, w * .22, 0, TAU); g.fill();
  } else { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .85; const n = Math.round(clamp(z.r / 7, 5, 14) * quality); for (let i = 0; i < n; i++) { const b = i * 2.4, q = Math.sqrt((i + .5) / n) * z.r * .82; flame(HEAT[z.el] ? z.el : 'fogo', z.x + Math.cos(b) * q, z.y + Math.sin(b) * q + 8, 30 + cellHash(i, 2) * 26, i + z.x); } g.globalCompositeOperation = 'source-over'; }
  g.globalAlpha = 1;
}
/** Inimigo em chamas, envenenado ou congelado. */
function drawStatus(e) {
  if (e.slow > 0) { g.globalAlpha = .42; lit('#8fdcff', e.x, e.y, e.r * 1.5); }
  if (e.dotT > 0) { const el = e.dotC === ELEM.fogo.c ? 'fogo' : 'veneno'; g.globalAlpha = (el === 'fogo' ? .85 : .5) * Math.min(1, e.dotT * 2); flame(el, e.x - e.r * .35, e.y + e.r * 1.2, e.r * 2.5, e.ph); if (quality > .5) flame(el, e.x + e.r * .4, e.y + e.r * 1.25, e.r * 1.9, e.ph + 2); }
  g.globalAlpha = 1;
}
/** Projétil elemental: núcleo quente e cauda de chama ou vapor. */
function drawOrb(s) {
  const el = HEAT[s.el] ? s.el : 'raio', a = Math.atan2(s.vy, s.vx) - Math.PI / 2, h = s.r * 5.2;
  g.globalAlpha = .95; flame(el, s.x + Math.cos(a + Math.PI / 2) * s.r * .9, s.y + Math.sin(a + Math.PI / 2) * s.r * .9, h, s.r + s.life, a); g.globalAlpha = 1; lit(HEAT[el][3], s.x, s.y, s.r * 1.5);
}
/** Estilhaço irregular, com um lado iluminado. Cada cor é desenhada uma vez só e depois copiada. */
const bitTex = {}, BIT_S = 20;
function drawBits() {
  const m = g.getTransform(), z = BIT_S * 1.2; g.save(); g.imageSmoothingEnabled = true;
  for (const o of bits) if (onScreen(o)) {
    const ice = o.c === '#d5f1ff', t = bitTex[o.c] ??= makeBit(o.c, ice), k = o.s * (ice ? .95 : .72) / BIT_S, c = Math.cos(o.w) * k * m.a, s = Math.sin(o.w) * k * m.a;
    g.globalAlpha = Math.min(1, o.t * 3) * (ice ? .8 : 1); g.setTransform(c, s, -s, c, o.x * m.a + m.e, (o.y - o.z) * m.d + m.f); g.drawImage(t, -z, -z);
  }
  g.restore();
}
function makeBit(cor, ice) {
  const c = document.createElement('canvas'), s = BIT_S; c.width = c.height = s * 2.4; const g = c.getContext('2d'); g.translate(s * 1.2, s * 1.2);
  g.fillStyle = cor; g.beginPath(); g.moveTo(-s, -s * .3); g.lineTo(-s * .1, -s * .8); g.lineTo(s * 1.05, -s * .15); g.lineTo(s * .3, s * .75); g.lineTo(-s * .6, s * .5); g.fill();
  g.fillStyle = ice ? '#ffffffb0' : '#ffffff38'; g.beginPath(); g.moveTo(-s, -s * .3); g.lineTo(-s * .1, -s * .8); g.lineTo(s * .1, 0); g.fill(); return c;
}
/** Faísca: risco fino na direção do movimento, que esfria ao apagar. */
function drawSpark(s) {
  const k = s.t / s.m, l = .045; g.globalAlpha = Math.min(1, k * 1.6); g.lineCap = 'round'; g.strokeStyle = s.c; g.lineWidth = s.r * .55 * (.4 + k * .6); g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * l, s.y - s.vy * l - .1); g.stroke();
  if (quality > .5) { g.strokeStyle = '#fff'; g.lineWidth *= .4; g.stroke(); }
}
