'use strict';
/* Inimigos que aparecem do round 17 em diante. Cada um pede uma resposta diferente do jogador:
   escudeiro (tiros batem no escudo), bomba (pavio com aviso no chão), xamã (cura os outros) e fera (salto marcado). */
const NOVOS = {
  escudeiro: { from: 17, max: 12, d: 'O escudo segura os tiros de frente: acerte por trás ou de perto.' },
  bomba: { from: 19, max: 8, n: 'Goblin-Bomba', d: 'Quando ele parar, saia do círculo. Morto antes, não explode.' },
  xama: { from: 22, max: 4, d: 'Ele cura a horda de longe: vá atrás dele primeiro.' },
  fera: { from: 27, max: 5, d: 'Ela salta no círculo vermelho: ande para o lado.' },
};
const FUSE = 1, FUSE_R = 88, LEAP = .95, LEAP_R = 60, HEAL_R = 170, HEAL_EVERY = 4.2;
const markR = e => (e.fuse !== undefined ? FUSE_R : LEAP_R) * (e.elite ? 1.3 : 1);
/** O herói está dentro do círculo? Medido nos pés, como os avisos dos chefes. */
const inMark = (x, y, r) => Math.hypot(P.x - x, P.y + 12 - y) < r + 4;
/** Golpes com aviso tiram no máximo 30% da vida: um erro dói, mas não acaba com a partida. */
const markBlow = (e, x, y, r, how) => { if (inMark(x, y, r)) hurt(e.dmg, e, how, .3); };

const FOE_AI = {
  bomba(e, dt, dx, dy, d, sp) {
    if (e.fuse === undefined) { if (d > 82 || P.dash > 0) return sp; e.fuse = FUSE; snd('pavio'); return 0; }
    e.fuse -= dt; e.pose = clamp(1 - e.fuse / FUSE, 0, .99);
    if (Math.random() < dt * 40 * quality && onScreen(e, 20)) spark(e.x, e.y - 52 * e.size, '#ffb347', { v: 70, up: 40, s: .8 });
    if (e.fuse > 0) return 0;
    const r = markR(e), y = e.y + e.r; e.hp = 0; // explodiu sozinho: não conta como abate nem dá experiência
    explosionVfx(e.x, y - 8, r * .85, 'fogo', '#ff8a3c'); debris(e.x, y, '#6b2a20', 6, 170, true); snd('boom'); if (onScreen(e, 60)) shake = Math.max(shake, 4);
    markBlow(e, e.x, y, r, 'pavio'); return 0;
  },
  xama(e, dt, dx, dy, d, sp) {
    if (e.cast > 0) {
      const was = e.cast; e.cast -= dt; e.pose = clamp(1 - e.cast / .9, 0, .99);
      if (was > .4 && e.cast <= .4) {
        snd('cura'); fx.push({ k: 'cura', x: e.x, y: e.y + e.r, r: HEAL_R, t: .55, m: .55, c: '#7dffa8' });
        for (const o of near(e.x, e.y, HEAL_R)) if (o !== e && !o.boss && o.type !== 'xama' && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + o.max * (o.elite ? .05 : .2)); if (onScreen(o, 10)) spark(o.x, o.y - o.r, '#7dffa8', { n: 3, v: 40, up: 45, s: .9 }); }
      }
      if (e.cast <= 0) e.pose = -1; return 0;
    }
    if ((e.st -= dt) <= 0 && d < 560) { if (near(e.x, e.y, HEAL_R).some(o => o !== e && !o.boss && o.type !== 'xama' && o.hp < o.max)) { e.cast = .9; e.st = HEAL_EVERY; return 0; } e.st = .4; }
    return d < 210 ? -sp * .75 : d < 280 ? 0 : sp; // fica atrás da horda
  },
  fera(e, dt, dx, dy, d, sp) {
    const j = e.leap;
    if (!j) {
      if ((e.st -= dt) > 0 || d < 110 || d > 330) return sp;
      let air = 0; for (const o of enemies) if (o.type === 'fera' && o.leap) air++; if (air > 1) { e.st = .5; return sp; } // no máximo duas no ar
      const x = P.x + P.vx * .22, y = P.y + 12 + P.vy * .22; e.leap = { t: LEAP, x0: e.x, y0: e.y, x, y }; snd('salto'); return 0;
    }
    j.t -= dt; const u = clamp(1 - j.t / LEAP, 0, 1), k = clamp((u - .38) / .62, 0, 1); e.kx = e.ky = 0;
    e.x = j.x0 + (j.x - j.x0) * k; e.y = j.y0 + (j.y - e.r - j.y0) * k; e.z = Math.sin(k * Math.PI) * 78; e.pose = u < .38 ? u / .38 * .3 : .4 + k * .27;
    if (j.t > 0) return 0;
    const r = markR(e); e.leap = null; e.z = 0; e.pose = -1; e.atkT = .2; e.st = rand(3.6, 5.4);
    smoke(j.x, j.y, { n: 6, r: 14, t: .6, a: .5, up: 8, v: 80, c: '#8d8378' }); snd('queda'); markBlow(e, j.x, j.y, r, 'saltoFera'); return 0;
  },
};
/** Tiro que chega pela frente bate no escudo. O escudeiro vira devagar: dá para dar a volta. */
function shielded(e, o) {
  if (e.type !== 'escudeiro' || !o.shot || Math.abs(wrapA(Math.atan2(o.y - e.y, o.x - e.x) - (e.face ?? 0))) > 1.05) return false;
  snd('escudo'); if (onScreen(e, 20)) spark(e.x + Math.cos(e.face) * e.r, e.y - 6 + Math.sin(e.face) * e.r * .6, '#cfe2ff', { n: 3, v: 120, s: .8 }); return true;
}
/** Quantos ainda cabem: esses tipos incomodam pelo que fazem, não pela quantidade. */
const novoCheio = type => { const n = NOVOS[type]; if (!n) return false; let c = 0; for (const e of enemies) if (e.type === type && ++c >= n.max) return true; return false; };
/** Apresenta o inimigo no round em que ele estreia. */
function noteNovo() {
  for (const k in NOVOS) if (NOVOS[k].from === G.round) { const m = G; timers.push({ t: 2.6, fn: () => { if (G === m) banner('Novo: ' + (NOVOS[k].n || FOE_NAME[k]), NOVOS[k].d); } }); for (let i = 0; i < 3; i++) addEnemy(k, ...spawnPos()); }
}
/** Círculos de aviso da bomba e da fera, com o mesmo desenho dos avisos dos chefes. */
function drawFoeMarks() {
  g.save(); g.lineWidth = 2.5;
  for (const e of enemies) {
    if (e.hp <= 0 || e.fuse === undefined && !(e.type === 'fera' && e.leap)) continue;
    const j = e.leap, x = j ? j.x : e.x, y = j ? j.y : e.y + e.r, r = markR(e), u = j ? 1 - j.t / LEAP : 1 - e.fuse / FUSE, c = q => { g.beginPath(); g.arc(x, y, Math.max(0, r * q), 0, TAU); };
    if (!onScreen({ x, y }, r)) continue;
    g.fillStyle = '#ff2a1a'; g.globalAlpha = .17; c(1); g.fill(); g.globalAlpha = .3; c(u); g.fill(); g.globalAlpha = .9; g.strokeStyle = '#ffb79a'; c(1); g.stroke();
  }
  for (const f of fx) if (f.k === 'cura') { const u = 1 - f.t / f.m; g.globalAlpha = (1 - u) * .8; g.strokeStyle = f.c; g.lineWidth = 4 * (1 - u) + 1; g.beginPath(); g.arc(f.x, f.y, f.r * (.2 + .8 * u), 0, TAU); g.stroke(); }
  g.restore();
}
/** As folhas chegam em segundo plano: só fazem falta muitos minutos depois do começo. */
function setupNovos() {
  const foot = { escudeiro: [27, 1], bomba: [21, 1], xama: [22, 1], fera: [26, 1, { low: 1 }] };
  for (const k in foot) loadImage(`assets/f/${k}.png`).then(img => { if (img) SPR[k] = { ...FOE_SHEET(...foot[k]), sheet: img, cut: CELLS[k] }; });
}
