'use strict';
/* Inimigos comuns esculpidos em 3D, em 5 lados (os outros 3 são espelhados).
   Por lado: linha 1 = andar; linha 2 = golpe (preparar 0 a 2, acertar 3 e 4, voltar 5 a 7). A última linha é a morte.
   É só desenho: contato, dano e alcance continuam em foes.js e game.js. */
const FOE_HITS = .58; // momento do golpe em que a arma chega
/** Vira aos poucos para o herói e solta poeira ou faíscas na hora do golpe. */
function turnFoe(e, dt, dx, dy, d, sp) {
  const want = Math.atan2(dy, dx); e.face ??= want; e.face = wrapA(e.face + clamp(wrapA(want - e.face), -(e.type === 'escudeiro' ? 2.4 : 9) * dt, (e.type === 'escudeiro' ? 2.4 : 9) * dt));
  e.still = !sp; e.aims = e.shoot && d < 430;
  if (!(sp && e.slow > 0)) e.gait = (e.gait ?? e.ph) + dt; else e.gait += dt * .45;
  const u = e.atkT > 0 ? 1 - e.atkT / .55 : 0, was = e.atkU || 0; e.atkU = u;
  if (e.aims && e.st < .28 && Math.random() < dt * 30 * quality && onScreen(e, 20)) spark(e.x + Math.cos(e.face) * 8, e.y - 34 * e.size, '#ff62d6', { v: 30, up: 20, s: .8 });
  if (e.shoot || was >= FOE_HITS || u < FOE_HITS || !onScreen(e, 20)) return;
  const x = e.x + Math.cos(e.face) * e.r * 1.4, y = e.y + e.r + Math.sin(e.face) * e.r;
  if (e.type === 'golem') { smoke(x, y, { n: 5, r: 13, t: .7, a: .5, up: 8, v: 60, c: '#8d8378' }); debris(x, y, '#8d8790', 4, 130, true); }
  else if (e.type === 'orc') smoke(x, y, { n: 2, r: 9, t: .5, a: .4, up: 6, c: '#9a8f7d' });
  else if (e.type === 'demon') spark(x, y - 14, '#ff7a2e', { n: 5, v: 130 });
  else if (e.type === 'frostSpider') spark(x, y - 8, '#9fe6ff', { n: 3, v: 90 });
}
/** [linha, coluna, espelho] do quadro atual. O mago ergue o cajado antes de atirar. */
function foeFrame(e) {
  const [side, m] = BST_SIDE[beastDir(e)]; let u = -1;
  if (e.shoot) u = e.atkT > 0 ? .5 + (1 - e.atkT / .55) * .5 : e.aims && e.st < .28 ? (1 - e.st / .28) * .5 : -1;
  else if (e.atkT > 0) u = 1 - e.atkT / .55;
  if (e.pose >= 0) u = e.pose; // golpes de novos.js
  if (u >= 0) return [side * 2 + 1, Math.min(7, Math.floor(u * 8)), m];
  return [side * 2, e.still ? 0 : Math.floor((e.gait ?? 0) * e.spd * .16 + e.ph) & 7, m];
}
function foeCell(s, x, y, k, r, f, m, white) {
  const [w, h, ax, ay] = s.foe, u = s.px * k; g.save(); g.imageSmoothingEnabled = false; g.translate(x, y + s.foot * k); g.scale(u * m, u);
  g.drawImage(s.sheet, f * w, r * h, w, h, -ax, -ay, w, h);
  if (white) { g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .75; g.drawImage(s.sheet, f * w, r * h, w, h, -ax, -ay, w, h); }
  g.restore();
}
function drawFoe(e) { const [r, f, m] = foeFrame(e); foeCell(e.spr, e.x, e.y - (e.z || 0), e.size, r, f, m, e.hit > 0); }
function drawFoeBody(b) { const u = 1 - b.t / b.m; foeCell(b.spr, b.x, b.y - b.z, b.k, 10, Math.min(7, Math.floor(u * 15)), b.flip ? -1 : 1, b.m - b.t < .06); }
