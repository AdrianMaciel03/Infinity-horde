'use strict';
/* Dia e noite. Cada mapa dura 5 rounds e o período alterna a cada mapa.
   No fim do dia entardece; no fim da noite clareia. É só visual: os inimigos continuam visíveis. */
const DAY_CURVE = [0, 0, 0, .22, .45], NIGHT_CURVE = [1, 1, 1, .85, .6];
const mapIndex = round => Math.floor((round - 1) / 5);
const isNight = round => mapIndex(round) % 2 === 1;
const nightGoal = round => (isNight(round) ? NIGHT_CURVE : DAY_CURVE)[(round - 1) % 5];

const dark = document.createElement('canvas'), dg = dark.getContext('2d');
/** Cor do ambiente: laranja no entardecer, azul à noite. */
function ambient(n) {
  const k = clamp((n - .25) / .45, 0, 1), mix = (a, b) => Math.round(a + (b - a) * k);
  return `rgba(${mix(74, 8)},${mix(30, 12)},${mix(30, 46)},${(n * .66).toFixed(3)})`;
}
function updateNight(dt) {
  G.night += clamp(nightGoal(G.round) - G.night, -dt * .22, dt * .22);
  if (G.fade > 0) G.fade -= dt;
}
const lampAt = f => { // um poste em cada esquina visível
  const c = v => Math.round(v / BLOCK) * BLOCK;
  for (let x = c(cam.x - VW / 2) - BLOCK; x <= cam.x + VW / 2 + BLOCK; x += BLOCK) for (let y = c(cam.y - VH / 2) - BLOCK; y <= cam.y + VH / 2 + BLOCK; y += BLOCK)
    for (const [a, b] of [[-74, -74], [74, 74]]) if (Math.abs(x + a - cam.x) < VW / 2 + 170 && Math.abs(y + b - cam.y) < VH / 2 + 170) f(x + a, y + b);
};
function drawLamps() {
  if (!G.theme.city) return;
  lampAt((x, y) => { shadow(x, y + 2, 8); g.fillStyle = INK; g.fillRect(x - 4, y - 56, 8, 58); g.fillRect(x - 9, y - 66, 18, 13); g.fillStyle = '#6d7488'; g.fillRect(x - 1.5, y - 54, 3, 54); g.fillStyle = G.night > .3 ? '#ffe9a0' : '#c9d2e4'; g.fillRect(x - 6.5, y - 63.5, 13, 8); });
}
function drawNight() {
  const n = G.night; if (n < .02) return;
  const K = .25, w = Math.ceil(VW * K) + 4, h = Math.ceil(VH * K) + 4, x0 = cam.x - VW / 2 - 6, y0 = cam.y - VH / 2 - 6;
  if (dark.width !== w || dark.height !== h) { dark.width = w; dark.height = h; }
  dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.globalAlpha = 1; dg.clearRect(0, 0, w, h); dg.fillStyle = ambient(n); dg.fillRect(0, 0, w, h);
  dg.globalCompositeOperation = 'destination-out';
  let left = 70 * quality;
  const light = (x, y, r, a = 1) => { if (left-- > 0 || r > 150) { dg.globalAlpha = a; dg.drawImage(glow('#ffffff'), (x - r - x0) * K, (y - r - y0) * K, r * 2 * K, r * 2 * K); } };
  light(P.x, P.y, 270, .95);
  if (G.boss) light(G.boss.x, G.boss.y, 190, .9);
  if (G.theme.city) lampAt((x, y) => light(x, y - 25, 165, .9));
  for (const p of propsNow) if (p.prop[7] && onScreen(p)) light(p.x, p.y - 20, 85, .7);
  if (P.sp?.r) light(P.sp.x ?? P.x, P.sp.y ?? P.y, P.sp.r * 1.2, .7);
  if (G.ev?.x !== undefined) light(G.ev.x, G.ev.y - 20, 120, .85);
  for (const o of allies) light(o.x, o.y, 60, .7);
  for (const o of turrets) light(o.x, o.y, 80, .8);
  for (const z of zones) light(z.x, z.y, z.r * 1.3, .7);
  for (const f of fx) if (f.k === 'boom' || f.k === 'ring') light(f.x ?? P.x, f.y ?? P.y, f.r * 1.7, f.t / f.m); else if (f.k === 'bolt') light(f.x2, f.y2, 90, f.t / f.m);
  for (const s of shots) if (onScreen(s)) light(s.x, s.y, s.k === 'disc' ? 85 : 50, .7);
  for (const o of foeShots) light(o.x, o.y, 42, .7);
  g.imageSmoothingEnabled = true; g.drawImage(dark, x0, y0, w / K, h / K);
  g.globalCompositeOperation = 'lighter';
  if (G.theme.city) { g.globalAlpha = .5 * n; lampAt((x, y) => lit('#ffc95c', x, y - 59, 34)); }
  else for (let i = 0; i < 22 * quality; i++) { // vaga-lumes (brasas na lava, neve no gelo)
    const sx = cellHash(i, 3) * VW, sy = cellHash(i, 8) * VH, t = G.t * (.3 + cellHash(i, 5) * .4), wrap = (v, m) => ((v % m) + m) % m;
    const x = x0 + wrap(sx + Math.sin(t + i) * 60 - cam.x, VW + 12), y = y0 + wrap(sy + Math.cos(t * 1.3 + i) * 45 - cam.y, VH + 12);
    g.globalAlpha = n * (.35 + .35 * Math.sin(G.t * 2 + i * 1.9)); lit(G.theme.fly || '#d8ff7a', x, y, 8);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
/** Escurece a tela por um instante enquanto o mapa é trocado. */
function drawFade() {
  const leaving = G.rest > 0 && G.rest < .5 && G.round % 5 === 0 ? 1 - G.rest / .5 : 0, a = Math.max(leaving, clamp(G.fade / .7, 0, 1));
  if (a <= 0) return;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.fillStyle = '#05070f'; g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = 1;
}
