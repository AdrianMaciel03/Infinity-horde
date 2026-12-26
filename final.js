'use strict';
/* Chefe final (round 30): três fases, arena de fogo e ataques sempre avisados no chão.
   Depois da vitória o jogo segue no modo infinito, e ele volta mais forte no 70, no 110.... */
const FINAL_ROUND = 30;
const FINAL_BOSS = { spr: 'demon', name: 'Azgaroth, o Fim dos Mundos', c: '#ff4a2e', el: 'fogo', final: true, arena: true, roar: ['A arena está fechando!', 'Azgaroth está em fúria!'] };
const FINAL_PLAN = [['spiral', 'meteors', 'dash', 'fan'], ['cross', 'meteors', 'dash', 'summon', 'spiral'], ['rings', 'cross', 'dash', 'meteors', 'spiral', 'summon']];
const ARENA = [560, 490, 420];
const isFinal = round => round === FINAL_ROUND || round > FINAL_ROUND && round % 10 === 0 && !duelFor(round); // 30, 70, 110...

function spawnFinal() {
  const B = G.duel || FINAL_BOSS, again = lapOf(G.round), hp = 520 * hpScale() * (B.hp || FINAL_HP) * 1.2 ** again;
  G.arena = { x: P.x, y: P.y, r: 900 }; enemies = []; foeShots = []; G.haz = [];
  G.boss = { type: 'boss', boss: B, base: B.name + (again ? ' ' + '★'.repeat(Math.min(5, again)) : ''), spr: G.duel && SPR[B.spr] || SPR.azgaroth || SPR.demon, x: P.x, y: P.y - 300, hp, max: hp, spd: B.spd || 66, r: 50, size: 2.3, dmg: 28, xp: 900, kx: 0, ky: 0, hit: 0, slow: 0, dot: 0, dotT: 0, ph: 0, atkT: 0, st: 2.6, pat: 0, charge: 0, dashes: 0, phase: 1, immune: 2.2 };
  G.boss.name = G.boss.base + ' · Fase 1'; enemies.push(G.boss); shake = 10;
}
const FINAL_HP = 5;
/** Cada fase precisa ser vencida: nenhum golpe pula a troca de fase. */
function finalGuard(e, d) {
  if (e.immune > 0) return 0; if (e.boss.least) d = armored(e, d);
  const floor = e.phase < 3 ? e.max * (1 - e.phase / 3) : 0;
  return floor ? Math.min(d, e.hp - floor) : d;
}
function nextPhase(e) {
  e.phase++; e.immune = 2; e.st = 2.2; e.pat = 0; e.charge = e.dashes = 0; e.spin = null; e.spd = (e.boss.spd || 66) + e.phase * 7;
  e.name = e.base + ' · Fase ' + e.phase; foeShots = []; G.haz = []; shake = 14; e.dotT = 0;
  banner('Fase ' + e.phase, e.boss.roar[e.phase - 2]);
  snd('quake'); roar(e); explosionVfx(e.x, e.y, 110, e.boss.el, e.boss.c); fx.push({ k: 'boom', x: e.x, y: e.y, r: 190, t: .5, m: .5, c: e.boss.c });
  drop('heart', G.arena.x + rand(-120, 120), G.arena.y + rand(-120, 120), 1);
}
const danger = o => { snd('aviso'); G.haz.push({ fire: 0, n: G.boss?.move, ...o, m: o.t }); };
const ATTACKS = {
  spiral(e) { e.spin = { t: e.phase === 3 ? 2.8 : 2.2, next: 0, a: rand(TAU), dir: pick([-1, 1]), arms: e.phase === 3 ? 4 : 3 }; e.st += 1.6; },
  meteors(e) {
    const n = 5 + e.phase * 3;
    for (let i = 0; i < n; i++) { const near0 = i % 3 === 0, R = near0 ? 40 : 330, a = rand(TAU), q = rand(R); danger({ k: 'circle', x: P.x + Math.cos(a) * q, y: P.y + Math.sin(a) * q, r: rand(58, 78), t: 1.05 + i * .11, dmg: 18 }); }
  },
  dash(e) { e.dashes = e.phase; startDash(e); },
  fan(e) { const a = Math.atan2(P.y - e.y, P.x - e.x); for (let k = 0; k < 3; k++) later(e, k * .4, () => { for (let i = -4; i <= 4; i++) foe(e.x, e.y, a + i * .19 + (k % 2) * .095, 200, 13, e.boss.c); }); },
  cross(e) { const a = Math.atan2(P.y - e.y, P.x - e.x), n = e.phase === 3 ? 4 : 3; for (let i = 0; i < n; i++) danger({ k: 'line', x: e.x, y: e.y, a: a + i * Math.PI / n, r: 1000, w: 34, t: 1.15, dmg: 22 }); e.hold = 1.5; },
  summon(e) { for (let i = 0; i < 3 + e.phase; i++) { const a = rand(TAU); addEnemy('demon', e.x + Math.cos(a) * 110, e.y + Math.sin(a) * 110, i === 0); } bossSnd('call', 'elite'); },
  rings(e) { for (let k = 0; k < 3; k++) later(e, k * .85, () => { const gap = Math.atan2(P.y - e.y, P.x - e.x) + rand(-.9, .9); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, q = Math.atan2(Math.sin(a - gap), Math.cos(a - gap)); if (Math.abs(q) > .36) foe(e.x, e.y, a, 165, 13, '#ffb62e'); } snd('boom'); }); e.st += 1.5; e.hold = 2.2; },
};
/** Só acontece se o chefe continuar vivo e na mesma fase. */
function later(e, t, fn) { const ph = e.phase; timers.push({ t, golpe: 1, fn: () => { if (G.boss === e && e.phase === ph) fn(); } }); }
function startDash(e) {
  snd('investida');
  const a = Math.atan2(P.y - e.y, P.x - e.x); e.cx = Math.cos(a); e.cy = Math.sin(a); e.wind = e.phase === 3 ? .5 : .65; e.charge = e.wind + .75;
  fx.push({ k: 'warn', x: e.x, y: e.y, a, r: 430, t: e.wind, m: e.wind, c: '#ff3030' });
}
function finalAI(e, dt, dx, dy, d, sp) {
  const A = G.arena, goal = ARENA[e.phase - 1]; A.r += clamp(goal - A.r, -260 * dt, 260 * dt);
  const bx = e.x - A.x, by = e.y - A.y, bd = Math.hypot(bx, by); if (bd > A.r - 40) { e.x = A.x + bx / bd * (A.r - 40); e.y = A.y + by / bd * (A.r - 40); }
  if (e.boss.least) e.allow = Math.min(e.max * .05, (e.allow ?? e.max * .05) + e.max / 3 / e.boss.least * dt);
  if (e.immune > 0) { e.immune -= dt; return 0; }
  if (e.phase < 3 && e.hp <= e.max * (1 - e.phase / 3) + .001 * e.max) { nextPhase(e); return 0; }
  if (e.spin) {
    const s = e.spin; s.t -= dt; s.next -= dt; s.a += dt * 1.5 * s.dir;
    while (s.next <= 0) { s.next += .13; for (let i = 0; i < s.arms; i++) foe(e.x, e.y, s.a + i / s.arms * TAU, 150, 13, e.boss.c); }
    if (s.t <= 0) e.spin = null; return sp * .3;
  }
  if (e.charge > 0) { e.charge -= dt; if (e.charge <= 0 && --e.dashes > 0) startDash(e); return e.charge > .75 ? 0 : 520; }
  if (e.hold > 0) e.hold -= dt;
  if ((e.st -= dt) <= 0) { const plan = (e.boss.plan || FINAL_PLAN)[e.phase - 1]; e.st = (e.boss.pace || [2.3, 2, 1.6])[e.phase - 1]; e.atkT = .55; e.move = nextMove(e, plan); ATTACKS[e.move](e); }
  return d < (e.spr.beast ? 16 : 45) || e.hold > 0 ? 0 : sp;
}
/** Área de fogo e perigos marcados no chão. */
function updateFinal(dt) {
  if (!G.boss?.boss.arena) return;
  const A = G.arena; if (Math.hypot(P.x - A.x, P.y + 12 - A.y) > A.r) { hurt(9, G.boss, 'arena'); if (G.mode !== 'play') return; }
  for (const h of G.haz) {
    if (h.follow) { h.x = G.boss.x; h.y = G.boss.y; }
    if (h.t > 0) { if ((h.t -= dt) > 0) continue; h.fire = h.burn || .22; const c = G.boss.boss.final ? '#ff6a2e' : G.boss.boss.c; if (h.k === 'circle') { explosionVfx(h.x, h.y, h.r, G.boss.boss.el, c); fx.push({ k: 'boom', x: h.x, y: h.y, r: h.r, t: .3, m: .3, c }); } else shake = Math.max(shake, 5); bossSnd(h.n, 'boom'); }
    h.fire -= dt; if (h.spin) { h.a += h.spin * dt; snd('feixe'); }
    if (hazHits(h)) { hurt(h.dmg, G.boss, BLOW[h.n] ? h.n : h.k === 'circle' ? 'meteoros' : 'raios'); if (G.mode !== 'play') return; }
  }
  G.haz = G.haz.filter(h => h.t > 0 || h.fire > 0);
}
function drawFinal() {
  const e = G.boss; if (!e?.boss.arena) return; const own = !e.boss.final;
  const A = G.arena; g.save();
  g.fillStyle = own ? e.boss.el === 'sombra' ? '#1a0a2e' : '#3a2608' : '#5a0a08'; g.globalAlpha = own ? .72 : .55; g.beginPath(); g.rect(cam.x - VW, cam.y - VH, VW * 2, VH * 2); g.arc(A.x, A.y, A.r, 0, TAU, true); g.fill();
  g.globalAlpha = .9; g.strokeStyle = own ? e.boss.c : '#ff8a2e'; g.lineWidth = 5; g.beginPath(); g.arc(A.x, A.y, A.r, 0, TAU); g.stroke();
  for (const h of G.haz) {
    drawHaz(h, own ? e.boss.c : '#ff6a2e');
  }
  g.globalCompositeOperation = 'lighter'; const n = Math.round(56 * quality);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + G.t * .12, x = A.x + Math.cos(a) * A.r, y = A.y + Math.sin(a) * A.r; if (Math.abs(x - cam.x) < VW / 2 + 40 && Math.abs(y - cam.y) < VH / 2 + 40) { g.globalAlpha = .9; flame(e.boss.el, x, y + 10, 52 + cellHash(i, 6) * 30, i); } }
  g.globalAlpha = .16 + .05 * Math.sin(G.t * 6) + (e.phase - 1) * .06; lit(e.immune > 0 ? '#ffd347' : e.boss.c, e.x, e.y - 10, 120);
  g.restore();
  if (e.spr.beast) { drawBeast(e); if (e.slow > 0 || e.dotT > 0) drawStatus(e); } else if (e.spr.foe) drawFoe(e); else drawSprite(e.spr, e.x, e.y, e.size, e.left, e.hit > .05, 0, foeAnim(e));
  drawPlayer(); // sempre visíveis sobre os avisos
}
function finalDefeated(e) {
  G.haz = []; foeShots = []; P.inv = 4; let bodies0 = 0;
  for (const o of enemies) if (o !== e && o.hp > 0) { o.hp = 0; if (bodies0++ < 40) throwBody(o); }
  G.prize = gainCoins(600); save.wins = (save.wins || 0) + 1; store();
  if (!G.won) { G.won = true; timers.push({ t: 1.3, fn: showWin }); }
}
function showWin() {
  for (const o of gems) if (o.k === 'chest') { o.got = true; openChest(o.v); }
  gems = gems.filter(o => !o.got); G.mode = 'win'; stick.on = false;
  $('wintext').innerHTML = `Você derrotou <b>Azgaroth</b> em ${clock(G.t)}, com ${fmt(G.kills)} abates.<br>${ico('moeda', '#ffd347')} +${fmt(G.prize)} de bônus`
    + (G.found.length ? `<br><br><b>Equipamentos desta partida</b><br>` + G.found.map(i => `${gearIcon(i)} <span style="color:${RAR[i.r].c}">${i.n}</span> · ${RAR[i.r].n}`).join('<br>') : '');
  $('win').hidden = false; snd('evolve');
}
function setupFinal() {
  $('btnEndless').onclick = () => { $('win').hidden = true; G.mode = 'play'; P.inv = Math.max(P.inv, 1.5); };
  $('btnWinEnd').onclick = () => { $('win').hidden = true; gameOver(); };
}
