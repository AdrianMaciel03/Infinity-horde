'use strict';
/* Hitboxes e magias dos inimigos. Tecla H mostra as áreas de colisão. */
let showHit = false;
/* ===== Hitboxes ===== */
const LOW = { bat: 1, spider: 1, frostSpider: 1 };
/** Quanto o corpo sobe e desce a partir do centro (corpos em pé são cápsulas, os rasteiros são círculos). */
const bodySpan = e => LOW[e.type] || e.boss?.spr === 'spiderQueen' ? [0, 0] : e.spr.low ? [-e.r * .3, e.r * .25] : e.r >= 28 ? [-e.r * .4, e.r * .2] : [-e.r * 1.1, e.r * .3];
/** O círculo toca o inimigo? tall = usa o corpo inteiro (projéteis); sem tall, só a base (explosões e áreas). */
function touches(e, x, y, r, tall) {
  if (e.spr.beast) return beastParts(e).some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < (r + p[2]) ** 2);
  let dy = y - e.y; if (tall) { const s = bodySpan(e); dy -= clamp(dy, s[0], s[1]); }
  return (e.x - x) ** 2 + dy * dy < (r + e.r) ** 2;
}
/** Contato corpo a corpo, medido no chão em perspectiva. */
function bodyTouch(e) {
  if (e.spr.beast) return beastParts(e).some(p => p[5] && Math.hypot(p[3] - P.x, (p[4] - P.y - 22) * 1.5) < p[5] + 11);
  return Math.hypot(e.x - P.x, (e.y - P.y) * 1.2) < e.r + 11;
}
/** Magia no herói: cápsula do tamanho do corpo desenhado. */
const HERO_BOX = [-10, 6, 13];
const heroHit = (x, y) => { const d = y - P.y; return Math.hypot(x - P.x, d - clamp(d, HERO_BOX[0], HERO_BOX[1])) < HERO_BOX[2]; };
/** Confere também o caminho entre dois quadros, para tiros rápidos não atravessarem ninguém. */
function shotHits(s, dt) {
  const n = Math.min(5, Math.ceil(Math.hypot(s.vx, s.vy) * dt / 12)); if (n <= 1) return near(s.x, s.y, s.r, true);
  const out = new Set(); for (let i = n - 1; i >= 0; i--) for (const e of near(s.x - s.vx * dt * i / n, s.y - s.vy * dt * i / n, s.r, true)) out.add(e); return out;
}
function drawHitboxes() {
  g.save(); g.lineWidth = 1.5; const cap = (x, y, a, b, r) => { g.beginPath(); g.arc(x, y + a, r, Math.PI, 0); g.arc(x, y + b, r, 0, Math.PI); g.closePath(); g.stroke(); };
  for (const e of enemies) if (e.hp > 0) { g.strokeStyle = '#ffe14a'; if (e.spr.beast) for (const p of beastParts(e)) { g.strokeStyle = '#ffe14a'; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.stroke(); if (p[5]) { g.strokeStyle = '#ff4a4a'; g.beginPath(); g.ellipse(p[3], p[4], p[5], p[5] / 1.5, 0, 0, TAU); g.stroke(); } } else cap(e.x, e.y, ...bodySpan(e), e.r); }
  g.strokeStyle = '#4affff'; cap(P.x, P.y, HERO_BOX[0], HERO_BOX[1], HERO_BOX[2] - 6); g.strokeStyle = '#ff4a4a'; for (const s of foeShots) { g.beginPath(); g.arc(s.x, s.y, 6, 0, TAU); g.stroke(); } g.restore();
}

/* ===== Magias dos inimigos ===== */
const FM_W = 84, FM_H = 40, FM_X = 64, FM_N = 8, FM_STYLE = { '#ff5fae': 'gosma', '#54f0a5': 'alma', '#ff62d6': 'arcano' }, foeTex = {};
/** Cometa com núcleo claro, borda escura (para enxergar sobre qualquer fundo) e cauda própria de cada magia. */
function foeSheet(c) {
  if (foeTex[c]) return foeTex[c];
  const st = FM_STYLE[c] || 'fogo', C = rgb(c), ramp = [C.map(v => v * .12), C.map(v => v * .55), C, C.map(v => v + (255 - v) * .55), [255, 255, 255]];
  const col = h => { const t = clamp(h, 0, 1) * 4, j = Math.min(3, Math.floor(t)); return ramp[j].map((v, i) => v + (ramp[j + 1][i] - v) * (t - j)); };
  return foeTex[c] = bake(FM_W * FM_N, FM_H, (X, Y) => {
    const f = Math.floor(X / FM_W), x = X % FM_W + .5, ph = f / FM_N * TAU, t = (FM_X - x) / FM_X; let y = Y + .5 - FM_H / 2;
    const d = Math.max(0, Math.hypot(x - FM_X, y) + (st === 'fogo' ? (vnoise(x / 4 + f * 8, Y / 4) - .5) * 3 : 0)); let h = 0, a = 0;
    if (t > 0 && t < 1) {
      if (st === 'alma') y += Math.sin(t * 7 + ph) * 5 * t; if (st === 'arcano') y += Math.sin(t * 13 - ph) * 2.5 * t;
      const n = fbm(x / 9 + f * 8, Y / 6 + 3, 2), w = (st === 'fogo' ? 10 : st === 'gosma' ? 7 : 7.5) * (1 - t) ** .75 * (.55 + n * .9), k = 1 - Math.abs(y) / Math.max(.1, w);
      if (k > 0) { h = k * .75 + (1 - t) * .3 - t * .25; a = sstep(0, .45, k) * (1 - t * .75) * .92; }
      if (st === 'gosma' && t > .3) { const q = ((x + f * 3) % 12) - 6, z = Math.hypot(q, y - Math.sin(Math.floor((x + f * 3) / 12) * 2.4) * 3) / (4.2 * (1 - t) + .8); if (z < 1) { h = .75 - z * .4; a = .9; } else if (a) a *= .25; }
    }
    if (d < 10) { const v = d < 7.6 ? 1.02 - (d / 7.6) ** 1.1 * .62 : 0; if (d < 7.6 || a < .9) { h = d < 7.6 ? v : 0; a = d < 7.6 ? 1 : Math.max(a, sstep(10, 8.4, d) * .85); } }
    return a > .01 ? [...col(h), a] : null;
  });
}
/** Rastro solto pelo caminho: brasas, gotas ou faíscas. */
function foeTrail(s, dt) {
  if (!onScreen(s, 20) || Math.random() > dt * 9 * quality * Math.min(1, 60 / foeShots.length)) return;
  const st = FM_STYLE[s.c] || 'fogo', b = Math.atan2(-s.vy, -s.vx), x = s.x + Math.cos(b) * 12, y = s.y + Math.sin(b) * 12;
  spark(x, y, s.c, { v: 45, dir: b, up: st === 'fogo' ? 18 : 0, t: 1.1, s: .8 });
  if (st === 'fogo' && Math.random() < .35) smoke(x, y, { r: 5, t: .55, a: .35, up: 14, c: '#4a3c38' }); else if (st === 'alma' && Math.random() < .3) smoke(x, y, { r: 5, t: .6, a: .3, up: 10, c: '#2f7a5c' });
}
/** Estouro ao acertar o herói. */
function foeBurst(s) { spark(s.x, s.y, s.c, { n: 14, v: 210 }); smoke(s.x, s.y, { n: 3, r: 11, t: .6, a: .45, c: (FM_STYLE[s.c] || 'fogo') === 'fogo' ? '#4a3c38' : '#5a4a6a' }); fx.push({ k: 'puff', x: s.x, y: s.y, t: .22, m: .22, c: s.c }); }
function drawFoeShots() {
  const L = foeShots.filter(s => onScreen(s, 80)); g.imageSmoothingEnabled = true;
  if (quality > .5) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4; for (const s of L.slice(0, 110)) lit(s.c, s.x, s.y, 25 + 3 * Math.sin(G.t * 14 + s.x * .05)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  for (const f of fx) if (f.k === 'puff') { const u = 1 - f.t / f.m; g.globalAlpha = 1 - u; g.strokeStyle = f.c; g.lineWidth = 5 * (1 - u) + 1; g.beginPath(); g.arc(f.x, f.y, 8 + 30 * u, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  L.forEach((s, i) => {
    const T = foeSheet(s.c), k = Math.min(1, .25 + (5 - s.t) * 4), f = Math.floor(G.t * 16 + i * 3) % FM_N; g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx));
    g.drawImage(T, f * FM_W, 0, FM_X, FM_H, -FM_X * k, -FM_H / 2, FM_X * k, FM_H); g.drawImage(T, f * FM_W + FM_X, 0, FM_W - FM_X, FM_H, 0, -FM_H / 2, FM_W - FM_X, FM_H);
    if (FM_STYLE[s.c] === 'arcano') { g.rotate(G.t * 7); g.fillStyle = '#fff'; g.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? 2.2 : 12, a = j * TAU / 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
    g.restore();
  });
}
