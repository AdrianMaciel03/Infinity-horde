'use strict';
/* Chefes esculpidos em 3D: Dragão Carmesim, Rainha Aranha, Rei Lich e Azgaroth (os outros cinco estão em supremos.js). Folhas de 208×192 (Azgaroth: 288×272) em 5 lados (os outros 3 são espelhados).
   Por lado: linha 1 = andar; linha 2 = preparar e atacar (0 a 3) e investir (4 a 7). A última linha é a morte. */
const BST_W = 208, BST_H = 192, BST_AX = 104, BST_AY = 132, BST_FOOT = 30;
/** mouth: de onde sai a magia em cada quadro, em pixels da folha a partir do chão.
    parts: colisões [z, altura e raio do corpo, z e raio de contato no chão], em unidades de u pixels do mundo; lunge: contato da frente na investida. */
const BEAST = {
  dragon: { u: 28.5, c: '#ff7a2e', dust: '#9a8a72', air: .9, lunge: 16, wide: 58, tall: 175, parts: [[2.45, 3.15, 22, 2.1, 0], [1.35, 2.1, 25, 1.35, 0], [.6, 1.6, 31, .75, 30], [-.6, 1.35, 29, -.65, 28], [-1.9, .7, 16, -1.7, 12]] },
  spiderQueen: { u: 30, c: '#ff3b86', dust: '#8a7a80', air: 0, lunge: 26, wide: 66, tall: 110, parts: [[1.15, 1.2, 20, 1.2, 18], [.2, 1.3, 23, .2, 28], [-1.3, 1.7, 33, -1.2, 32], [-2.4, 1.7, 30, -2.2, 24]] },
  lich: { u: 33, c: '#54f0a5', dust: '#2f7a5c', air: 0, lunge: 34, wide: 34, tall: 150, float: 1, parts: [[.1, 4.1, 17, 0, 34], [0, 3, 25, 0, 0], [0, 2, 25, 0, 0], [-.1, 1, 28, 0, 0]] },
  // wind: duração da investida em si; heat: esquenta a cada fase; tall negativo: o herói já é desenhado por cima
  azgaroth: { u: 36, c: '#ff7a2e', dust: '#7a5a4a', air: 0, lunge: 48, wide: 56, tall: -20, wind: .75, heat: 1, w: 288, h: 272, ax: 144, ay: 204, parts: [[.35, 4.4, 24, 0, 44], [.05, 3.3, 40, 0, 0], [0, 2.3, 30, 0, 0], [0, 1, 30, 0, 0]] },
};
BEAST.azgaroth.mouth = [[[30,-85],[30,-86],[30,-87],[30,-86],[30,-85],[30,-86],[30,-87],[30,-86]],[[29,-86],[20,-86],[47,-67],[48,-66],[57,-73],[57,-75],[57,-73],[57,-75]],[[21,-75],[21,-76],[21,-76],[21,-76],[21,-75],[21,-76],[21,-76],[21,-76]],[[24,-75],[14,-79],[28,-53],[27,-52],[41,-54],[41,-55],[41,-54],[41,-55]],[[0,-71],[0,-72],[0,-72],[0,-72],[0,-71],[0,-72],[0,-72],[0,-72]],[[5,-69],[0,-76],[-8,-49],[-11,-48],[0,-46],[0,-47],[0,-46],[0,-47]],[[21,-95],[21,-96],[21,-97],[21,-96],[21,-95],[21,-96],[21,-97],[21,-96]],[[17,-95],[14,-93],[39,-85],[42,-84],[41,-93],[41,-94],[41,-93],[41,-94]],[[0,-99],[0,-100],[0,-101],[0,-100],[0,-99],[0,-100],[0,-101],[0,-100]],[[-5,-97],[0,-95],[8,-94],[11,-95],[0,-101],[0,-102],[0,-101],[0,-102]],[[37,-84],[50,-71],[47,-76],[61,-66],[61,-45],[52,-20],[52,-20],[52,-20]]];
BEAST.spiderQueen.mouth = [[[37,-15],[37,-16],[37,-16],[37,-16],[37,-15],[37,-16],[37,-16],[37,-16]],[[37,-25],[36,-34],[37,-15],[37,-14],[37,-10],[37,-11],[37,-10],[37,-11]],[[26,-2],[26,-3],[26,-3],[26,-3],[26,-2],[26,-3],[26,-3],[26,-3]],[[26,-13],[25,-21],[26,-2],[26,-1],[26,3],[26,2],[26,3],[26,2]],[[0,3],[0,2],[0,2],[0,2],[0,3],[0,2],[0,2],[0,2]],[[0,-7],[0,-16],[0,3],[0,4],[0,8],[0,7],[0,8],[0,7]],[[26,-27],[26,-28],[26,-28],[26,-28],[26,-27],[26,-28],[26,-28],[26,-28]],[[26,-38],[25,-46],[26,-27],[26,-26],[26,-22],[26,-23],[26,-22],[26,-23]],[[0,-33],[0,-33],[0,-34],[0,-33],[0,-33],[0,-33],[0,-34],[0,-33]],[[0,-43],[0,-51],[0,-33],[0,-31],[0,-27],[0,-28],[0,-27],[0,-28]],[[37,-15],[38,-18],[37,-9],[37,-5],[37,-2],[37,-2],[37,-2],[37,-2]]];
BEAST.lich.mouth = [[[17,-98],[17,-100],[17,-101],[17,-100],[17,-98],[17,-96],[17,-95],[17,-96]],[[13,-113],[9,-121],[64,-95],[59,-96],[73,-84],[73,-86],[73,-84],[73,-83]],[[32,-88],[32,-90],[32,-91],[32,-90],[32,-88],[32,-86],[32,-85],[32,-86]],[[29,-105],[26,-114],[57,-71],[54,-74],[69,-56],[69,-58],[69,-56],[69,-55]],[[29,-76],[29,-78],[29,-79],[29,-78],[29,-76],[29,-74],[29,-73],[29,-74]],[[29,-93],[28,-103],[17,-56],[18,-60],[25,-38],[25,-39],[25,-38],[25,-36]],[[-8,-99],[-8,-101],[-8,-102],[-8,-101],[-8,-99],[-8,-97],[-8,-97],[-8,-97]],[[-11,-113],[-13,-120],[34,-114],[29,-114],[34,-105],[34,-107],[34,-105],[34,-104]],[[-29,-92],[-29,-94],[-29,-95],[-29,-94],[-29,-92],[-29,-90],[-29,-89],[-29,-90]],[[-29,-105],[-28,-112],[-16,-118],[-18,-116],[-25,-107],[-25,-109],[-25,-107],[-25,-105]],[[17,-99],[22,-89],[30,-72],[39,-51],[41,-37],[41,-34],[41,-34],[41,-34]]];
BEAST.dragon.mouth = [[[64,-51],[64,-52],[64,-53],[64,-52],[64,-52],[64,-53],[65,-53],[65,-51]],[[62,-54],[62,-56],[65,-39],[66,-38],[68,-48],[68,-52],[68,-53],[68,-50]],[[46,-29],[47,-30],[48,-30],[48,-30],[48,-30],[47,-30],[47,-31],[46,-30]],[[46,-33],[45,-35],[48,-16],[49,-15],[47,-25],[46,-29],[46,-31],[47,-27]],[[1,-19],[2,-20],[3,-20],[3,-20],[3,-19],[2,-21],[1,-21],[0,-21]],[[2,-23],[2,-26],[3,-6],[3,-5],[-1,-16],[-3,-20],[-3,-22],[-1,-18]],[[45,-73],[44,-73],[43,-74],[43,-74],[43,-73],[44,-74],[45,-74],[46,-73]],[[43,-75],[42,-77],[44,-60],[45,-60],[49,-72],[50,-75],[50,-77],[49,-73]],[[-1,-81],[-2,-82],[-3,-82],[-3,-82],[-3,-81],[-2,-82],[-1,-83],[0,-82]],[[-2,-83],[-2,-85],[-3,-69],[-3,-69],[1,-82],[3,-86],[3,-88],[1,-83]],[[62,-52],[65,-42],[70,-30],[74,-18],[77,-8],[79,-5],[79,-5],[79,-5]]];
const BST_SIDE = [[0, 1], [1, 1], [2, 1], [1, -1], [0, -1], [3, -1], [4, 1], [3, 1]]; // direção → [lado da folha, espelho]
const beastDir = e => Math.round((e.face ?? Math.PI / 2) / (Math.PI / 4)) & 7;
const beastOf = e => BEAST[e.spr.beast];
const lunging = e => e.charge > 0 && e.charge < (beastOf(e).wind || 1);
/** Só movimento e pose: os ataques continuam em bossAI. */
function turnBeast(e, dt, dx, dy, sp) {
  if (e.spin) { dx = Math.cos(e.spin.a); dy = Math.sin(e.spin.a); } // gira junto com a espiral de fogo
  e.face ??= Math.atan2(dy, dx); const d = wrapA(Math.atan2(dy, dx) - e.face), max = (e.charge > 0 ? 12 : 3.4) * dt; e.face = wrapA(e.face + clamp(d, -max, max));
  e.breath = (e.breath || 0) - dt; if (e.seenPat === undefined) e.seenPat = e.pat; if (e.pat !== e.seenPat) { e.seenPat = e.pat; if (e.charge <= 0) e.breath = .6; }
  const old = Math.floor((e.step || 0) * 2); e.step = (e.step || 0) + (sp > 0 ? sp * dt / 105 : dt * .12);
  const gy = e.y + BST_FOOT, B = beastOf(e);
  if (B.float) { if (Math.random() < dt * 7) smoke(e.x + rand(-26, 26), gy, { n: 1, r: 9, t: .9, a: .35, up: 9, c: B.dust }); }
  else if (sp > 0 && e.charge <= 0 && Math.floor(e.step * 2) !== old) smoke(e.x + rand(-34, 34), gy, { n: 3, r: 9, t: .7, a: .4, up: 5, c: B.dust });
  if (lunging(e)) smoke(e.x + rand(-40, 40), gy, { n: 1, r: 13, t: .7, a: .45, up: 6, c: B.dust });
  if (e.breath > 0 || Math.random() < dt * 2.2) { const [x, y] = beastMouth(e); if (e.breath > 0) spark(x, y, B.c, { n: 1, v: 170, dir: e.face, up: 20 }); else if (e.spr.beast === 'dragon') smoke(x, y - 5, { n: 1, r: 5, t: .8, a: .5, up: 24, c: '#4a4040' }); else spark(x, y, B.c, { n: 1, v: 26, up: B.float ? 26 : -46, t: 1.3, s: .8 }); }
}
function beastFrame(e) {
  const [side, m] = BST_SIDE[beastDir(e)]; let act = 1, f;
  if (e.immune > 0) f = 1; else if (lunging(e)) f = 4 + Math.floor(G.t * 11) % 4; else if (e.charge > 0) f = 1; else if (e.spin) f = 2; else if (e.breath <= 0 && e.hold > 0) f = 3; else if (e.breath > 0) f = e.breath > .3 ? 2 : 3; else if (e.st < .4) f = e.st > .2 ? 0 : 1; else { act = 0; f = Math.floor((e.step || 0) * 8) & 7; }
  return [side * 2 + act, f, m];
}
function beastMouth(e) { const lift = e.lift || 0, [r, f, m] = beastFrame(e), p = beastOf(e).mouth[r][f], u = e.spr.px || 1.5; return [e.x + p[0] * u * m, e.y + BST_FOOT - lift + p[1] * u]; }
function beastCell(s, x, y, r, f, m, white) {
  const u = s.px, { ax = BST_AX, ay = BST_AY } = BEAST[s.beast]; g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.scale(u * m, u); const a = g.globalAlpha;
  if (!s.sheet) { g.fillStyle = '#1b1524'; g.beginPath(); g.ellipse(0, -40, 26, 42, 0, 0, TAU); g.fill(); g.restore(); return; } // a folha ainda está chegando
  cellAt(s, r, f, ax, ay);
  if (white) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * white; cellAt(s, r, f, ax, ay); } g.restore();
}
function drawBeast(e) {
  if (e.leap?.under) return; // debaixo da areia
  const [r, f, m] = beastFrame(e), gy = e.y + BST_FOOT, a = beastDir(e) * Math.PI / 4, air = lunging(e), B = beastOf(e), k = B.wide / 58, heat = B.heat ? e.phase - 1 : 0;
  g.fillStyle = air && B.air ? '#0003' : '#0005'; g.beginPath(); g.ellipse(e.x, gy, k * (58 + 30 * Math.abs(Math.cos(a))), k * (26 + 12 * Math.abs(Math.sin(a))), 0, 0, TAU); g.fill();
  for (let i = 0; i < heat * 3 + (e.immune > 0 ? 3 : 0); i++) { const b = i * 2.4 + 1; flame('fogo', e.x + Math.cos(b) * 62, gy + Math.sin(b) * 16 - 4, 74 + heat * 22 + 18 * Math.sin(i * 5), i); }
  // fica translúcido quando esconde o herói
  const hide = P.y < e.y + 10 && P.y > e.y - B.tall && Math.abs(P.x - e.x) < B.wide * 1.9 + 24; e.fade = (e.fade ?? 1) + ((hide ? .5 : 1) - (e.fade ?? 1)) * .12; g.globalAlpha = e.fade;
  beastCell(e.spr, e.x, gy - (e.lift || 0), r, f, m, (e.hit > 0 ? .4 : 0) + heat * .16); g.globalAlpha = 1;
  const [x, y] = beastMouth(e), q = e.breath > 0 ? Math.min(1, e.breath * 4) : 0, dir = a + Math.PI / 2;
  if (q && e.spr.beast === 'dragon') { g.globalAlpha = .95; flame('fogo', x, y, 88 * q, 1, dir); flame('fogo', x, y, 60 * q, 3.4, dir + .12); }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = q ? .8 : e.st < .4 || e.charge > 0 ? .55 : .16; lit(B.c, x, y, q ? 52 : B.float ? 34 : 26); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
function drawBeastBody(b) { const u = 1 - b.t / b.m; beastCell(b.spr, b.x, b.y + BST_FOOT - b.z, 10, Math.min(7, Math.floor(u * 14)), b.flip ? -1 : 1, u < .04 ? .5 : 0); }
/** Partes do corpo para as colisões: [x, y no desenho, raio, x, y no chão, raio de contato]. */
function beastParts(e) {
  const a = beastDir(e) * Math.PI / 4, B = beastOf(e), c = Math.cos(a) * B.u, s = Math.sin(a) * B.u * .48, gy = e.y + BST_FOOT, dash = lunging(e), up = dash ? B.air : 0;
  return B.parts.map(([z, h, r, gz, gr], i) => [e.x + c * z, gy + s * z - (h + up) * B.u * .88, r, e.x + c * gz, gy + s * gz, i === 0 && dash ? B.lunge : gr]);
}
