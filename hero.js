'use strict';
/* Herói em 8 direções. O tronco mira no inimigo; as pernas seguem o caminho (frente, lados ou de costas).
   Folha: para cada direção, 8 linhas de 64 px: pernas paradas, frente, esquerda, direita, costas; tronco parado, andando, atacando. */
const HERO_PUSH = { arqueira: -1.2, cavaleiro: 2.4, maga: 1.4 }; // em pixels da folha
const AIM_HOLD = .5, ATK_TIME = .42;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Vira aos poucos: para o alvo enquanto luta, para onde anda no resto do tempo. */
function turnHero(dt, moving) {
  P.aimT -= dt; let want = moving ? Math.atan2(P.fy, P.fx) : P.face;
  if (P.aimT > 0) { const e = nearest(P.x, P.y); if (e) want = Math.atan2(e.y - P.y, e.x - P.x); }
  const d = wrapA(want - P.face), max = (P.aimT > 0 ? 30 : 14) * dt; P.face = wrapA(P.face + clamp(d, -max, max)); P.side = Math.cos(P.face) < 0 ? -1 : 1;
}
/** Quadros atuais: [direção, linha das pernas, quadro, linha do tronco, quadro, balanço]. */
function heroPose() {
  const dir = Math.round(P.face / (Math.PI / 4)) & 7, step = Math.floor(P.walk / 7 * 8) & 7; let legs = 0, lf = 0;
  if (Math.hypot(P.vx, P.vy) > 25) { const r = wrapA(Math.atan2(P.vy, P.vx) - P.face), a = Math.abs(r); legs = a < 1.05 ? 1 : a > 2.1 ? 4 : r < 0 ? 2 : 3; lf = step; }
  const up = P.atkT > 0 ? [7, Math.min(7, Math.floor((1 - P.atkT / ATK_TIME) * 8))] : P.aimT > 0 ? [7, 7] : legs ? [6, step] : [5, Math.floor(G.t * 6) % 6];
  // o tronco avança no golpe (na arqueira, recua com o coice do arco)
  const push = P.atkT > 0 ? Math.sin(Math.min(1, (1 - P.atkT / ATK_TIME) * 2.2) * Math.PI) * HERO_PUSH[save.hero] : 0;
  const bob = legs ? (step & 3) === 1 ? 1 : 0 : Math.sin(G.t * 3) > .3 ? 1 : 0;
  return [dir, legs, lf, ...up, bob, Math.cos(P.face) * push, Math.sin(P.face) * push * .5];
}
/** Cópia branca do herói, usada ao levar dano e na esquiva. Só a do herói atual fica na memória. */
let whiteOf = null, whiteImg = null;
function heroWhite(s) {
  if (whiteOf !== s) { whiteOf = s; whiteImg = document.createElement('canvas'); whiteImg.width = s.sheet.width; whiteImg.height = s.sheet.height; const q = whiteImg.getContext('2d'); q.drawImage(s.sheet, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#fff'; q.fillRect(0, 0, whiteImg.width, whiteImg.height); }
  return whiteImg;
}
function drawHero(s, x, y, pose, white) {
  const [dir, legs, lf, row, uf, bob, px = 0, py = 0] = pose, img = white ? heroWhite(s) : s.sheet, u = s.px;
  g.save(); g.imageSmoothingEnabled = false; g.translate(x, y + s.foot); g.scale(u, u);
  g.drawImage(img, lf * 64, (dir * 8 + legs) * 64, 64, 64, -32, -45, 64, 64);
  g.drawImage(img, uf * 64, (dir * 8 + row) * 64, 64, 64, -32 + px, -45 - bob + py, 64, 64); g.restore();
}
/** Retrato do menu: de frente, levemente virado. */
function heroPortrait(q, id) { if (ART.faces) q.drawImage(ART.faces, FACES.indexOf(id) * 36, 0, 36, 36, 0, 0, 128, 128); }
/** Só a folha do herói escolhido fica na memória. Enquanto ela chega, ele não é desenhado; se falhar, vale o desenho simples. */
let heroNow = '';
function needHero(id) {
  if (heroNow === id) return; if (HERO_SPR[heroNow]?.plain) HERO_SPR[heroNow] = HERO_SPR[heroNow].plain;
  const s = SHEETS[id + '8'], plain = HERO_SPR[id] || SPR.orc; heroNow = id; HERO_SPR[id] = { ...s, plain };
  return loadImage(`assets/${id}8.png`).then(img => { if (heroNow === id) { HERO_SPR[id] = img ? { ...s, plain, sheet: img } : plain; if (!img) heroNow = ''; } });
}
/** Ponta da arma, de onde sai o raio. Só visual. */
const muzzle = () => [P.x + Math.cos(P.face) * 34, P.y - 20 + Math.sin(P.face) * 20];
