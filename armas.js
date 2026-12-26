'use strict';
/* Desenho das armas: corrente com elos de verdade, falcões, serpentes, laser, martelo, estrela, gelo...
   Só visual: dano, alcance e ritmo ficam em WEAPONS (game.js). As peças são desenhadas uma vez, ao abrir o jogo. */
const WPX = 1.5, WS = {}; let hitFx = [];
/** Desenha em volta de (0, 0) e guarda em pixel art com contorno escuro. */
function bakeW(id, w, h, draw, line = [23, 16, 31]) {
  const c = document.createElement('canvas'), W = c.width = Math.ceil(w / WPX) + 4, H = c.height = Math.ceil(h / WPX) + 4, q = c.getContext('2d', { willReadFrequently: true });
  q.translate(W / 2, H / 2); q.scale(1 / WPX, 1 / WPX); q.lineJoin = q.lineCap = 'round'; draw(q);
  const im = q.getImageData(0, 0, W, H), d = im.data, on = new Uint8Array(W * H);
  for (let i = 0; i < on.length; i++) { on[i] = d[i * 4 + 3] > 100 ? 1 : 0; d[i * 4 + 3] = on[i] * 255; }
  if (line) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!on[i] && (x && on[i - 1] || x < W - 1 && on[i + 1] || y && on[i - W] || y < H - 1 && on[i + W])) d.set([...line, 255], i * 4); }
  q.putImageData(im, 0, 0); WS[id] = c;
}
function ws(id, x, y, a = 0, k = 1, ky = k) { const s = WS[id]; g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.rotate(a); g.scale(k * WPX, ky * WPX); g.drawImage(s, -s.width / 2, -s.height / 2); g.restore(); }
const grad = (q, x0, y0, x1, y1, ...s) => { const l = q.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => l.addColorStop(i / (s.length - 1), c)); return l; };
const shape = (q, pts, fill) => { q.beginPath(); pts.forEach((p, i) => p.length > 2 ? q.quadraticCurveTo(...p) : i ? q.lineTo(...p) : q.moveTo(...p)); q.closePath(); q.fillStyle = fill; q.fill(); };
const dot2 = (q, x, y, r, c, ry = r) => { q.beginPath(); q.ellipse(x, y, r, ry, 0, 0, TAU); q.fillStyle = c; q.fill(); };
const wline = (q, c, w, ...p) => { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); for (let i = 0; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.stroke(); };

function setupArmas() {
  /* corrente: elo de frente, elo de lado e a lâmina do carrasco (v = versão evoluída) */
  for (const [v, m, gem] of [['', ['#f2f0fb', '#a7a3c0', '#5d5878'], '#c79bff'], ['V', ['#d9b8ff', '#7a4fc0', '#2e1a52'], '#ff8af2']]) {
    bakeW('elo' + v, 20, 14, q => { q.strokeStyle = grad(q, 0, -6, 0, 6, ...m); q.lineWidth = 3.6; q.beginPath(); q.ellipse(0, 0, 7.6, 4.6, 0, 0, TAU); q.stroke(); wline(q, m[0], 1.5, -4, -4.6, 3, -4.6); });
    bakeW('lado' + v, 18, 7, q => { q.fillStyle = grad(q, 0, -3, 0, 3, ...m); q.beginPath(); q.roundRect(-7.5, -2.3, 15, 4.6, 2.3); q.fill(); });
    bakeW('carrasco' + v, 92, 84, q => { // x = para fora, y = sentido do giro
      const met = grad(q, 0, -4, 0, 34, m[2], m[1], m[0], '#ffffff');
      q.beginPath(); q.arc(0, 0, 34, -.3, Math.PI * .93); q.quadraticCurveTo(-14, 14, -4, 9); q.quadraticCurveTo(14, 11, 32.5, -10); q.closePath(); q.fillStyle = met; q.fill();
      q.strokeStyle = '#ffffff'; q.lineWidth = 2; q.beginPath(); q.arc(0, 0, 32.4, .02, Math.PI * .86); q.stroke();
      q.strokeStyle = m[2]; q.lineWidth = 1.8; q.beginPath(); q.arc(0, 0, 25, .3, Math.PI * .74); q.stroke();
      for (const a of [.62, 1.2, 1.78]) { const c = Math.cos(a), s = Math.sin(a); wline(q, gem, 2.4, c * 17, s * 17, c * 22, s * 22); }
      shape(q, [[6, -6], [42, 0], [6, 6]], grad(q, 6, 0, 42, 0, m[1], '#ffffff')); // ponta de lança
      shape(q, [[-8, -4], [-4, -14], [-16, -28], [4, -20], [8, -5]], grad(q, 0, -28, 0, -4, m[0], m[2])); // gancho de trás
      dot2(q, 0, 0, 10, m[2]); dot2(q, 0, 0, 7.6, m[1]); dot2(q, 0, 0, 5, gem); dot2(q, -1.5, -1.8, 1.8, '#ffffff'); wline(q, m[1], 5, -10, 0, -18, 0);
    });
  }
  /* estrela lunar */
  for (const [v, a, b, c] of [['', '#ffffff', '#d7a6f5', '#7d3fae'], ['V', '#fff6d0', '#ffc861', '#b0561c']]) bakeW('lua' + v, 72, 72, q => {
    for (let i = 0; i < 4; i++) { q.save(); q.rotate(i * Math.PI / 2); shape(q, [[4, -10], [10, -30, 33, -16], [18, -14, 13, 5], [0, 6]], grad(q, 6, -22, 14, 4, a, b, c)); q.strokeStyle = '#fff'; q.lineWidth = 1.8; q.beginPath(); q.moveTo(8, -17); q.quadraticCurveTo(14, -27, 31, -16); q.stroke(); q.restore(); }
    dot2(q, 0, 0, 9.5, c); dot2(q, 0, 0, 7, b); dot2(q, 2.4, -1.4, 5.4, c); dot2(q, -2, 0, 1.7, '#fff');
  });
  /* falcões e penas */
  for (const [v, a, b, c] of [['falcao', '#fff8dc', '#ffcf5c', '#b9782a'], ['fenix', '#fff0b0', '#ff8a2e', '#b52a14']]) {
    for (let f = 0; f < 6; f++) bakeW(v + f, 64, 64, q => {
      const u = Math.sin(f / 6 * TAU), wing = (x, k, col) => { const y = -u * 22 * k; shape(q, [[x + 7, -1], [x + 2, y * .7 - 4, x - 5, y - 3], [x - 9, y + 3], [x - 11, y * .8 + 6], [x - 15, y * .6 + 8], [x - 14, y * .35 + 8], [x - 15, 5, x - 6, 5]], col); };
      wing(5, .82, grad(q, 0, -20, 0, 14, c, b)); shape(q, [[-8, -2], [-27, -5], [-23, 0], [-28, 4], [-8, 4]], grad(q, -28, 0, -8, 0, c, b));
      dot2(q, 0, 1, 12, b, 6.5); dot2(q, 1, 3.4, 9, a, 3.6); dot2(q, 12, -3, 6, a, 5.4); shape(q, [[16, -5], [24, -1], [16, 0]], '#e0862a'); dot2(q, 13.6, -4, 1.7, '#2a1420'); wline(q, c, 1.6, 8, -7, 14, -7);
      wing(1, 1, grad(q, 0, -22, 0, 16, a, b, c));
    });
    bakeW('pena' + (v === 'fenix' ? 'V' : ''), 34, 14, q => { shape(q, [[-13, 0], [-6, -6, 14, 0], [-6, 6, -13, 0]], grad(q, 0, -5, 0, 5, a, b)); wline(q, c, 1.6, -15, 0, 10, 0); wline(q, c, 1.4, -4, -3, -7, 0, -4, 3); });
  }
  /* cabeça da serpente */
  for (const [v, a, b, c, eye] of [['', '#e2fbff', '#5cd6ff', '#1f6fa8', '#fff36b'], ['V', '#fff0d0', '#ff8a4a', '#a83218', '#fff36b']]) bakeW('serpe' + v, 56, 44, q => {
    shape(q, [[-22, -7], [-8, -18, 4, -13], [14, -10, 25, -5], [20, -1], [4, 0], [20, 3], [24, 8], [10, 14, -2, 12], [-12, 14, -22, 7]], grad(q, 0, -15, 0, 14, a, b, c));
    for (const s of [-1, 1]) shape(q, [[-8, s * 9], [-24, s * 19], [-16, s * 6]], grad(q, -24, 0, -8, 0, a, b));
    shape(q, [[16, -3], [18, 3], [13, -2]], '#fff'); shape(q, [[14, 3], [17, -1], [18, 5]], '#fff'); dot2(q, 4, -7, 3.2, '#1a1026'); dot2(q, 4.8, -7, 2, eye); wline(q, c, 1.8, -4, -12, 9, -9);
  });
  /* martelo, pedra, gelo, prisma e lâmina espectral */
  bakeW('martelo', 84, 104, q => {
    q.fillStyle = grad(q, -4, 0, 4, 0, '#c08a52', '#8a5a34', '#5a3822'); q.fillRect(-4, -48, 8, 68); for (let y = -44; y < 0; y += 9) wline(q, '#ffd88a', 2, -4, y, 4, y + 4);
    q.fillStyle = grad(q, 0, 8, 0, 46, '#fff4d8', '#cdbb98', '#84735e'); q.beginPath(); q.roundRect(-34, 10, 68, 36, 6); q.fill(); q.fillStyle = grad(q, 0, 8, 0, 46, '#ffe7a0', '#d99a34', '#8a5418'); q.fillRect(-34, 8, 11, 40); q.fillRect(23, 8, 11, 40);
    wline(q, '#ff9d3c', 3, -10, 20, 0, 28, 10, 20); wline(q, '#ff9d3c', 3, -10, 30, 0, 38, 10, 30); dot2(q, 0, -48, 6, '#d99a34');
  });
  bakeW('pedra', 26, 36, q => { shape(q, [[-10, 16], [-7, -4], [0, -16], [7, -2], [11, 16]], grad(q, -10, 0, 10, 0, '#d8c9ae', '#94846e', '#564a40')); wline(q, '#f2e6cc', 1.6, -6, -2, 0, -14); });
  bakeW('cristal', 40, 40, q => { for (let i = 0; i < 6; i++) { q.save(); q.rotate(i * TAU / 6); shape(q, [[-4, -3], [0, i % 2 ? -13 : -18], [4, -3]], grad(q, -4, 0, 4, 0, '#ffffff', '#9be8ff', '#3f8fd0')); q.restore(); } dot2(q, 0, 0, 6.5, '#7fd4ff'); dot2(q, -1, -1, 4, '#ecfbff'); }, [30, 62, 110]);
  bakeW('lasca', 20, 48, q => { shape(q, [[-6, 20], [-5, -4], [0, -21], [6, -2], [6, 20]], grad(q, -6, 0, 6, 0, '#ffffff', '#b4ecff', '#4b9fdc')); wline(q, '#ffffff', 1.6, -3, 12, -1, -13); }, [30, 62, 110]);
  bakeW('prisma', 24, 24, q => { shape(q, [[-9, 0], [0, -9], [9, 0], [0, 9]], grad(q, -8, -8, 8, 8, '#ffffff', '#7ff6ff', '#c79bff')); shape(q, [[-9, 0], [0, -3], [9, 0], [0, 9]], '#ffffff70'); });
  for (const [v, a, b, c] of [['', '#ffffff', '#cfe6ff', '#7fa8e0'], ['V', '#fff2c8', '#ffb35c', '#a0341c']]) bakeW('lamina' + v, 132, 26, q => { shape(q, [[-40, -6], [46, -7], [64, 0], [46, 7], [-40, 6]], grad(q, 0, -7, 0, 7, a, b, c)); wline(q, '#ffffff', 1.8, -38, 0, 50, 0); q.fillStyle = '#e8bd52'; q.fillRect(-46, -12, 7, 24); q.fillStyle = '#7a4a2a'; q.fillRect(-62, -3, 17, 6); dot2(q, -62, 0, 4, '#e8bd52'); });
  /* feixe do prisma: energia correndo, emenda a cada 256 px */
  TEX.beam = {}; for (const c of ['#7ff6ff', '#ff9df0', '#ffe27a']) { const C = rgb(c); TEX.beam[c] = bake(256, 48, (x, y) => { const v = Math.abs((y + .5) / 24 - 1), n = vnoise(x / 4, y / 5 + 9) * .6 + vnoise(x / 2, y / 3 + 30) * .4, core = sstep(.27, .08, v + (n - .5) * .16), a = clamp(core + (1 - v) ** 2.4 * (.25 + n * .75), 0, 1); return a > .01 ? [C[0] + (255 - C[0]) * core, C[1] + (255 - C[1]) * core, C[2] + (255 - C[2]) * core, a] : null; }); }
  TEX.trailF = (x, y) => TEX.slashF(x, y) ** .75; tinted('trail', '#8a4dff'); tinted('trail', '#c02bff'); tinted('slash', '#3a0f2a'); runeTex('#ff7a2e');
  /* rachaduras no chão */
  TEX.crack = bake(192, 192, (x, y) => { const dx = x / 96 - 1, dy = y / 96 - 1, r = Math.hypot(dx, dy); if (r > 1) return null; const a = Math.atan2(dy, dx) + (fbm(x / 15, y / 15, 3) - .5) * 1.1, s = Math.abs(((a / TAU * 11) % 1 + 1) % 1 - .5) * r, w = .052 * (1 - r) + .006, cr = sstep(w, w * .4, s) + sstep(.03, .008, Math.abs(r - .5 - (vnoise(x / 9, y / 9) - .5) * .2)) * .5, z = sstep(1, .1, r) * .22; return [26, 18, 16, clamp(cr * sstep(1, .75, r) + z, 0, .85)]; });
}
/** Círculo mágico que marca onde o meteoro cai. */
function runeTex(c) {
  const k = 'runa' + c; if (TEX.tint[k]) return TEX.tint[k];
  const t = document.createElement('canvas'); t.width = t.height = 192; const q = t.getContext('2d'); q.translate(96, 96); q.strokeStyle = c; q.lineJoin = 'round';
  for (const [r, w] of [[92, 4], [80, 2], [48, 2]]) { q.lineWidth = w; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.stroke(); }
  q.lineWidth = 2.5; for (const o of [0, Math.PI]) { q.beginPath(); for (let i = 0; i < 3; i++) q.lineTo(Math.cos(i * TAU / 3 + o) * 79, Math.sin(i * TAU / 3 + o) * 79); q.closePath(); q.stroke(); }
  for (let i = 0; i < 16; i++) { q.save(); q.rotate(i * TAU / 16); q.beginPath(); q.moveTo(82, -3); q.lineTo(90, i % 2 ? 4 : -4); q.lineTo(82, 5); q.stroke(); q.restore(); }
  return TEX.tint[k] = t;
}

/* ===== Impactos ===== */
const HIT_STYLE = { corrente: ['clash', '#d2a6ff'], espada: ['cut', '#eaf6ff'], shuriken: ['cut', '#e58bff'], arco: ['clash', '#9dffbe'], falcao: ['clash', '#ffd980'], serpente: ['clash', '#8fe4ff'], martelo: ['clash', '#ffe0a0'] };
/** Marca visual de cada golpe. Limitada, para não poluir a tela com muitos inimigos. */
function weaponHit(e, o, crit) {
  const s = HIT_STYLE[o.src]; if (!s || hitFx.length > 10 * quality || G.t - (e.markAt ?? -1) < .3 || !onScreen(e, 20)) return;
  e.markAt = G.t; const x = o.x ?? P.x, y = o.y ?? P.y, a = Math.atan2(e.y - y, e.x - x), r = Math.min(30, e.r) * (crit ? 1.4 : 1), t = crit ? .24 : .17;
  hitFx.push({ k: s[0], x: e.x - Math.cos(a) * e.r * .4, y: e.y - Math.sin(a) * e.r * .4 - 4, a: a + rand(-.5, .5), r, t, m: t, c: s[1] });
  if (o.src === 'corrente') { spark(e.x, e.y - 4, '#ffd9a0', { n: 2, v: 210, dir: a + 1.4 }); spark(e.x, e.y - 4, s[1], { n: 1, v: 130 }); }
}
const pushHit = o => { if (hitFx.length < 22 * quality) hitFx.push({ ...o, m: o.t }); };
/** Brilho em estrela. */
function starburst(x, y, r, a, c, n = 4) {
  g.save(); g.translate(x, y); g.rotate(a); for (const [k, col] of [[1, c], [.55, '#fff']]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = (i % 2 ? .16 : i % 4 ? .62 : 1) * r * k, b = i * Math.PI / n; g.lineTo(Math.cos(b) * q, Math.sin(b) * q); } g.closePath(); g.fill(); } g.restore();
}
function drawHitFx() {
  for (const f of hitFx) {
    const k = f.t / f.m, u = 1 - k; g.globalAlpha = Math.min(1, k * 1.7);
    if (f.k === 'clash') { starburst(f.x, f.y, f.r * (.6 + u * .7), f.a, f.c); g.globalAlpha *= .5; lit(f.c, f.x, f.y, f.r * 1.1); }
    else if (f.k === 'cut') { g.save(); g.translate(f.x, f.y); g.rotate(f.a + 1.1); const l = f.r * (1 + u * .9), w = f.r * .2 * k; for (const [s, c] of [[1, f.c], [.5, '#fff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w * 2 * s, l, 0); g.quadraticCurveTo(0, w * 2 * s, -l, 0); g.fill(); } g.restore(); }
    else if (f.k === 'gelo') { g.globalCompositeOperation = 'source-over'; const n = 8, z = Math.min(1, u * 7) * (f.r / 72); g.globalAlpha *= .9; for (let i = 0; i < n; i++) { const b = i * TAU / n + f.a, q = f.r * (.58 + .22 * cellHash(i, 7)), h = (.75 + .5 * cellHash(i, 3)) * z; ws('lasca', f.x + Math.cos(b) * q, f.y + Math.sin(b) * q * .7 - 10 * h, Math.cos(b) * .75, h * .8, h); } g.globalCompositeOperation = 'lighter'; }
    else if (f.k === 'poca') { g.strokeStyle = f.c; for (let i = 0; i < 12; i++) { const b = i * TAU / 12 + f.a, q = f.r * (.25 + u * .95), z = Math.sin(u * Math.PI) * 26; g.lineWidth = 5 * k + 1; g.beginPath(); g.moveTo(f.x + Math.cos(b) * q, f.y + Math.sin(b) * q - z); g.lineTo(f.x + Math.cos(b) * q * .82, f.y + Math.sin(b) * q * .82 - z * .8); g.stroke(); } }
  }
  g.globalAlpha = 1;
}

/* ===== Armas que ficam em volta do herói ===== */
const spin = w => { const L = w.id === 'laser', k = 1 - clamp(w.cd / WEAPONS[w.id].tick, 0, 1); return (w.ang || 0) + k * (L ? -.143 : .16 * 3.6 * Math.min(2, P.haste)); };
const chainR = w => (112 + Math.min(w.lv, 30) * 4) * P.area;
/** Sombra das lâminas no chão, debaixo dos personagens. */
function drawHeldShadows() {
  for (const w of P.weapons) if (w.id === 'corrente') { const n = cnt(w, 1, 4, 8), R = chainR(w), a0 = spin(w); g.fillStyle = '#0004'; for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; g.beginPath(); g.ellipse(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R + 24, 26, 10, 0, 0, TAU); g.fill(); } }
}
function drawChain(w) {
  const n = cnt(w, 1, 4, 8), R = chainR(w), a0 = spin(w), v = stars(w) ? 'V' : '', C = v ? '#d06bff' : '#a87bff', big = 1 + Math.min(3, stars(w)) * .08, STEP = 11, t = tinted('trail', v ? '#c02bff' : '#8a4dff'), Rt = R + 30;
  // corpo da corrente: a base puxa, a ponta vem atrás, e uma onda corre pelos elos
  const at = (i, d) => { const q = d / R, m = Math.sin(q * Math.PI), b = a0 + i * TAU / n + .2 * m, o = Math.sin(d * .06 - G.t * 17 + i * 2) * 4.5 * m; return [P.x + Math.cos(b) * d - Math.sin(b) * o, P.y + Math.sin(b) * d + Math.cos(b) * o]; };
  g.save(); g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.strokeStyle = C; g.lineCap = 'round';
  const base = g.getTransform(), put = (s, x, y, a, k, al) => { const c = Math.cos(a) * k * WPX, q = Math.sin(a) * k * WPX; g.setTransform(base.a * c, base.d * q, -base.a * q, base.d * c, base.a * x + base.e, base.d * y + base.f); g.globalAlpha = al; g.drawImage(s, -s.width / 2, -s.height / 2); };
  for (let i = 0; i < n; i += n > 4 ? 2 : 1) { g.setTransform(base); g.translate(P.x, P.y); g.rotate(a0 + i * TAU / n - 1.12); g.globalAlpha = .6 / (1 + n * .1); g.drawImage(t, -Rt, -Rt, Rt * 2, Rt * 2); } // rastro do corte, na borda do alcance
  g.setTransform(base); g.lineWidth = v ? 15 : 10; g.globalAlpha = v ? .4 : .25; g.beginPath(); for (let i = 0; i < n; i++) { for (let d = 16; d < R - 14; d += 22) { const p = at(i, d); d === 16 ? g.moveTo(...p) : g.lineTo(...p); } g.lineTo(...at(i, R)); } g.stroke();
  const E = [WS['lado' + v], WS['elo' + v]], B = WS['carrasco' + v];
  for (let i = 0; i < n; i++) {
    let [x, y] = at(i, 15), odd = 0; const a = a0 + i * TAU / n;
    for (let d = 15 + STEP; d < R - 13; d += STEP) { const [x2, y2] = at(i, d); put(E[odd ^= 1], (x + x2) / 2, (y + y2) / 2, Math.atan2(y2 - y, x2 - x), 1, 1); x = x2; y = y2; }
    if (quality > .5) for (let j = n > 5 ? 1 : 3; j; j--) { const b = a - j * .11; put(B, P.x + Math.cos(b) * R, P.y + Math.sin(b) * R, b, big, .26 - j * .06); }
    put(B, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, a + Math.sin(G.t * 9 + i) * .06, big, 1);
  }
  g.restore(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = a0 + i * TAU / n, hx = P.x + Math.cos(a) * R, hy = P.y + Math.sin(a) * R, b = a + .95;
    if (v) { g.globalAlpha = .8; flame('sombra', hx - Math.cos(a + Math.PI / 2) * 4, hy - Math.sin(a + Math.PI / 2) * 4, 58, i * 2, a + Math.PI); } // fogo do vazio fica para trás
    g.globalAlpha = .55; lit(C, hx, hy, 30); const p = (G.t * 1.7 + i * .37) % 1; g.globalAlpha = .9 * Math.sin(p * Math.PI); lit(v ? '#ff9df5' : '#d9c2ff', ...at(i, 16 + p * (R - 30)), 15); // energia correndo até a lâmina
    g.globalAlpha = .5 + .5 * Math.sin(G.t * 23 + i); starburst(hx + Math.cos(b) * 30 * big, hy + Math.sin(b) * 30 * big, 11, G.t * 3, '#fff');
  }
  g.globalAlpha = 1;
}
function drawLaser(w) {
  const n = cnt(w, 1, 4, 8), a0 = spin(w), R = (230 + Math.min(w.lv, 25) * 9) * P.area, v = stars(w), C = '#7ff6ff', off = G.t * 520 % 256, pulse = 1 + .12 * Math.sin(G.t * 31), H = (v ? 40 : 34) * pulse;
  const beam = (c, y, h) => { const T = TEX.beam[c]; for (let x = 18, sx = 256 - off; x < R;) { const l = Math.min(256 - sx, R - x); if (l > .5) g.drawImage(T, sx, 0, l, 48, x, y - h / 2, l + .5, h); x += Math.max(1, l); sx = 0; } };
  g.save(); g.translate(P.x, P.y); g.rotate(a0); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) { if (quality > .5) { g.globalAlpha = .4; beam(i % 2 ? '#ffe27a' : '#ff9df0', i % 2 ? 5 : -5, 26); } g.globalAlpha = .95; beam(v && i % 2 ? '#ff9df0' : C, 0, H); g.drawImage(WS.prisma, 4, -18, 36, 36); g.rotate(TAU / n); }
  g.globalCompositeOperation = 'lighter'; g.fillStyle = v ? '#ff9df0' : C; g.globalAlpha = .06; for (let j = 1; j < 3; j++) { g.beginPath(); for (let i = 0; i < n; i++) { const b = i * TAU / n; g.moveTo(0, 0); g.arc(0, 0, R, b, b + j * .13); g.lineTo(0, 0); } g.fill(); } g.restore(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R; g.globalAlpha = .9; lit(C, x, y, 30 * pulse); g.globalAlpha = 1; starburst(x, y, 24 * pulse, G.t * 5 + i, C, 6); }
  g.globalAlpha = 1;
}
function drawFalcons(w) {
  const n = cnt(w, 1, 4, 8), v = stars(w), c = v ? '#ff7a2e' : '#ffcf5c', id = v ? 'fenix' : 'falcao';
  for (let i = 0; i < n; i++) {
    const [x, y] = falconPos(i, n), [px, py] = falconPos(i, n, .04), left = x < px ? -1 : 1, f = Math.floor(G.t * 13 + i * 2) % 6, tr = []; for (let j = 9; j > 0; j--) tr.push(...falconPos(i, n, j * .045));
    drawTrail(tr, x, y, c, v ? 8 : 5); g.globalAlpha = .7; lit(c, x, y, 26); if (v) { g.globalAlpha = .9; flame('fogo', x - left * 8, y + 2, 40, i, left > 0 ? -1.75 : 1.75); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.save(); g.translate(x, y); g.scale(left, 1); ws(id + f, 0, 0, clamp((y - py) * .06, -.4, .4), .92); g.restore(); g.globalCompositeOperation = 'lighter';
  }
}
/** Tela cheia: um efeito novo só é desenhado se ainda couber na área reservada aos poderes. O dano é o mesmo, e o que já apareceu termina normalmente. */
let fxFull = 0;
function fxRoom() {
  const all = VW * VH, max = all * (TOUCH ? .9 : 1.7) * (.35 + quality * .65), area = f => f.k === 'bolt' ? 9e3 : f.k === 'snake' ? f.r * 40 : f.k === 'estocada' ? f.r * 60 : Math.min(3.4 * (f.r || 40) ** 2, all); let used = 0;
  for (const f of fx) if (f.see && f.k !== 'mark') used += area(f) * Math.min(1, f.t / f.m * 1.4);
  for (const f of fx) if (f.see === undefined) { const c = area(f); f.see = f.k === 'mark' || f.k === 'warn' || f.k === 'puff' || f.k === 'cura' || !used || used + c <= max; if (f.see) used += c; }
  fxFull = Math.min(1.4, used / all);
}
/* Camada dos poderes: tudo o que brilha é somado à parte e entra na tela com transparência.
   Assim os brilhos não estouram em branco nem escondem os inimigos. Quanto mais armas e poderes, mais suave. */
const layer = document.createElement('canvas'), lg = layer.getContext('2d'); let mainG = null;
function fxBegin() {
  const k = TOUCH ? .62 : 1, w = Math.ceil(cv.width * k), h = Math.ceil(cv.height * k); // no celular os brilhos são pintados em tamanho menor: pesam menos da metade
  if (layer.width !== w || layer.height !== h) { layer.width = w; layer.height = h; }
  mainG = g; lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, layer.width, layer.height); const m = g.getTransform(); lg.setTransform(m.a * k, 0, 0, m.d * k, m.e * k, m.f * k); lg.globalAlpha = 1; lg.globalCompositeOperation = 'lighter'; g = lg;
}
function fxEnd(k = 1) {
  if (g === lg) g = mainG; const [, base] = GLOW[save.glow] || GLOW.suave, load = P.weapons.length + P.powers.length, a = (base === 1 ? 1 : base - Math.min(.22, Math.max(0, load - 3) * .014)) * (1 - Math.min(.3, fxFull * .22)); // quanto mais cheia a tela, mais suave
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a * k; g.drawImage(layer, 0, 0, cv.width, cv.height); g.restore();
}
function drawHeld(chain) { for (const w of P.weapons) if (w.id === 'corrente') { if (chain) drawChain(w); } else if (chain) continue; else if (w.id === 'laser') drawLaser(w); else if (w.id === 'falcao') drawFalcons(w); g.globalCompositeOperation = 'lighter'; }

/* ===== Projéteis ===== */
function drawShot(s) {
  const a = Math.atan2(s.vy, s.vx), over = f => { g.globalCompositeOperation = 'source-over'; f(); g.globalCompositeOperation = 'lighter'; }, w = P.weapons.find(o => o.id === s.src), v = w && stars(w) ? 'V' : '';
  if (s.tr) drawTrail(s.tr, s.x, s.y, s.c, s.k === 'disc' ? s.r * .32 : s.k === 'orb' ? s.r * .8 : 6);
  if (SHOT2[s.k]) return SHOT2[s.k](s, a, v, over);
  if (s.k === 'orb') { drawOrb(s); if (s.el === 'gelo') over(() => ws('cristal', s.x, s.y, G.t * 6 + s.life, s.r / 12)); return; }
  if (s.k === 'disc') {
    g.globalAlpha = .4; lit(s.c, s.x, s.y, s.r * 1.4); g.strokeStyle = s.c; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const b = G.t * 18 + i * Math.PI / 2; g.globalAlpha = .55; g.lineWidth = s.r * .16; g.beginPath(); g.arc(s.x, s.y, s.r * 1.08, b - .8, b); g.stroke(); }
    g.globalAlpha = 1; over(() => ws(w ? 'lua' + v : 'lua', s.x, s.y, G.t * 18, s.r / 30)); return;
  }
  if (s.k === 'arrow' && s.src === 'arco') {
    if (quality > .5) { g.save(); g.translate(s.x, s.y); g.rotate(a); g.strokeStyle = v ? '#d8ff9a' : s.c; for (const m of [-1, 1]) { g.globalAlpha = .75; g.lineWidth = 2; g.beginPath(); for (let j = 0; j < 9; j++) g.lineTo(6 - j * 7, m * Math.sin(j * .85 + s.life * 34) * (2.5 + j * .75)); g.stroke(); } g.restore(); } // vento em espiral
    g.globalAlpha = .9; lit(s.c, s.x + Math.cos(a) * 14, s.y + Math.sin(a) * 14, v ? 22 : 15); g.globalAlpha = 1;
    if (ART.arrow) { over(() => { g.save(); g.imageSmoothingEnabled = false; g.translate(s.x, s.y); g.rotate(s.a); g.drawImage(ART.arrow, -34, -32, 64, 64); g.restore(); }); starburst(s.x + Math.cos(a) * 16, s.y + Math.sin(a) * 16, v ? 13 : 8, a, s.c); return; }
  }
  if (s.k === 'feather' && w) { g.globalAlpha = .7; lit(s.c, s.x, s.y, 15); g.globalAlpha = 1; over(() => ws('pena' + v, s.x, s.y, a)); return; }
  g.save(); g.translate(s.x, s.y); g.rotate(s.a); lit(s.c, 4, 0, 13); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(13, 0); g.lineTo(-6, -4); g.lineTo(-6, 4); g.fill(); g.restore();
}

/* ===== Golpes ===== */
/** Serpente com escamas, que sai do herói e morde na ponta do alcance. */
function drawSnake(f, k, u) {
  const v = f.c !== WEAPONS.serpente.c, al = Math.min(1, k * 2.6), R = f.r * Math.min(1, u * 4), c = Math.cos(f.a), s = Math.sin(f.a), at = d => { const o = Math.sin(d * .045 + f.ph - f.t * 14) * d * .05; return [P.x + c * d - s * o, P.y + s * d + c * o]; };
  const from = 14 + Math.max(0, u - .55) * f.r * 1.6; if (from > R - 12) return; const pts = []; for (let d = from; d < R; d += 9) pts.push(at(d)); pts.push(at(R));
  const line = (i0, w, col, dash) => { g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); for (let i = i0; i < pts.length; i++) g.lineTo(...pts[i]); g.stroke(); if (dash) g.setLineDash([]); };
  g.lineJoin = 'round'; g.lineCap = 'round'; g.globalAlpha = .3 * al; line(0, 26, f.c);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = al; const q = pts.length >> 2, D = v ? '#7a1f12' : '#144a78', B = v ? '#ff8a4a' : '#4cc4f2', L = v ? '#ffe0a8' : '#d5f7ff';
  line(0, 9, D); line(q, 14, D); line(q * 2, 17, D); line(0, 5, B); line(q, 10, B); line(q * 2, 13, B); g.lineCap = 'butt'; line(0, 3, D, [2, 6]); line(q * 2, 9, D, [2, 6]); line(q, 3, L, [5, 3]); g.lineCap = 'round';
  const [hx, hy] = pts[pts.length - 1], [bx, by] = at(Math.max(from, R - 12)); ws('serpe' + (v ? 'V' : ''), hx, hy, Math.atan2(hy - by, hx - bx), 1.05); g.globalCompositeOperation = 'lighter';
  g.globalAlpha = .5 * al; lit(f.c, hx, hy, 34); if (u > .2 && u < .42) { g.globalAlpha = 1 - (u - .2) / .22; starburst(hx + c * 16, hy + s * 16, 30, f.a, f.c); }
}
/** Martelo gigante que bate no chão e ergue pedras na borda da onda. */
function drawHammer(f, k) {
  const u = 1 - k, sw = Math.min(1, u / .16), x = P.x + P.side * 34, y = P.y + 2; g.globalCompositeOperation = 'source-over';
  const r = f.r * (1 - k ** 3), n = 16; for (let i = 0; i < n; i++) { const b = i * TAU / n + f.r, z = Math.sin(Math.min(1, u * 1.15) * Math.PI) * (.7 + .5 * cellHash(i, 5)); if (z > .08) ws('pedra', P.x + Math.cos(b) * r * .93, P.y + 14 + Math.sin(b) * r * .8 - 12 * z, Math.cos(b) * .5, z, z); }
  g.globalAlpha = Math.min(1, k * 2.4) * .95; ws('martelo', x - P.side * (1 - sw) * 46, y - 22 - (1 - sw) * 52, -P.side * (1 - sw) * 1.5, 1); g.globalCompositeOperation = 'lighter';
  if (sw === 1) { g.globalAlpha = k * .9; lit('#ffb24a', x, y + 20, 62); g.globalAlpha = Math.max(0, 1 - u * 2.6); starburst(x, y + 18, 58, .4, '#ffe0a0', 6); } g.globalAlpha = 1;
}
/** Lâmina espectral na frente do corte da espada. */
function drawBladeGhost(f, k) { const v = f.c === '#ffb35c' ? 'V' : '', a = f.a + .62 + (1 - k ** 3) * .95; g.globalAlpha = Math.min(1, k * 1.8) * .85; ws('lamina' + v, P.x + Math.cos(a) * f.r * .62, P.y + Math.sin(a) * f.r * .62, a, f.r / 150); g.globalAlpha = Math.min(1, k * 2); starburst(P.x + Math.cos(a) * f.r * .98, P.y + Math.sin(a) * f.r * .98, 20, a, f.c); }
/** Rachadura que fica no chão por alguns segundos. */
const crack = (x, y, r, t = 5) => { if (decals.length > 70 * quality * VFX) decals.shift(); decals.push({ x, y, r, img: TEX.crack, a: .8, t, w: rand(TAU) }); };
