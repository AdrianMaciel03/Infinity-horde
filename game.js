'use strict';
/* ===== Utilidades ===== */
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'];
const dec = s => s.replace('.', ',');
function fmt(n) {
  if (n < 999.5) return String(Math.round(n));
  let i = Math.floor(Math.log10(n) / 3), v = n / 1000 ** i;
  if (v >= 999.5) { v /= 1000; i++; } // 999.950 vira 1,0M, não 1000K
  if (i >= SUF.length) return dec(n.toExponential(1));
  return dec(v.toFixed(v < 99.95 ? 1 : 0)) + SUF[i];
}
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ===== Progresso salvo ===== */
const KEY = 'horda-infinita';
const save = Object.assign({ coins: 0, best: 0, bestKills: 0, hero: 'arqueira', mute: false, vm: .6, vs: .8, fx: 'auto', up: {}, items: [], eq: {} }, (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
})());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* sem armazenamento */ } };

/* ===== Dados ===== */
const HEROES = {
  arqueira: { name: 'Arqueira', weapon: 'arco', desc: 'Arco · +15% crítico', apply: p => p.crit += .15 },
  cavaleiro: { name: 'Cavaleiro', weapon: 'espada', desc: 'Espada · +60 vida, +10 armadura', apply: p => { p.maxHp += 60; p.armor += 10; } },
  maga: { name: 'Maga', weapon: 'raio', desc: 'Raio · +25% área e dano', apply: p => { p.area += .25; p.might += .25; } },
};
const ELEM = {
  fogo: { n: 'Fogo', c: '#ff7a2e', i: '🔥', d: 'queima' }, gelo: { n: 'Gelo', c: '#6fd8ff', i: '❄️', d: 'deixa lento' },
  raio: { n: 'Trovão', c: '#ffe95c', i: '⚡', d: 'salta para outro inimigo' }, veneno: { n: 'Veneno', c: '#8dff4a', i: '☠️', d: 'corrói aos poucos' },
  sombra: { n: 'Sombra', c: '#a86bff', i: '🌑', d: 'executa inimigos fracos' }, sangue: { n: 'Sangue', c: '#ff3b5c', i: '🩸', d: 'cura você' },
  vento: { n: 'Vento', c: '#b5ffe6', i: '🌪️', d: 'empurra longe' }, luz: { n: 'Luz', c: '#fff3b0', i: '✨', d: 'dobra o crítico' },
};
const RAR = [{ n: 'Comum', c: '#9fb0cc', m: 1, lv: 1 }, { n: 'Raro', c: '#4aa8ff', m: 1.5, lv: 1 }, { n: 'Épico', c: '#c56bff', m: 2.2, lv: 2 }, { n: 'Lendário', c: '#ffb62e', m: 3.5, lv: 3 }];
function rollRarity() {
  const r = Math.random(), l = P.luck + G.round * .002;
  return r < .02 + l * .1 ? 3 : r < .11 + l * .3 ? 2 : r < .38 + l * .5 ? 1 : 0;
}
const ENEMY = {
  goblin: { hp: 13, spd: 60, r: 15, dmg: 8, xp: 1, from: 1, w: 10 },
  bat: { hp: 8, spd: 102, r: 13, dmg: 6, xp: 1, from: 2, w: 5 },
  skeleton: { hp: 24, spd: 56, r: 15, dmg: 10, xp: 2, from: 3, w: 7 },
  spider: { hp: 18, spd: 84, r: 15, dmg: 9, xp: 2, from: 4, w: 7 },
  orc: { hp: 58, spd: 46, r: 21, dmg: 15, xp: 4, from: 5, w: 6 },
  mage: { hp: 28, spd: 48, r: 16, dmg: 12, xp: 4, from: 7, w: 2.5, shoot: 2.8 },
  frostSpider: { hp: 42, spd: 92, r: 16, dmg: 13, xp: 4, from: 10, w: 6 },
  golem: { hp: 170, spd: 34, r: 30, dmg: 24, xp: 10, from: 11, w: 2 },
  demon: { hp: 95, spd: 70, r: 20, dmg: 20, xp: 7, from: 14, w: 7 },
  // comportamento próprio: ver novos.js
  escudeiro: { hp: 120, spd: 44, r: 20, dmg: 19, xp: 8, from: NOVOS.escudeiro.from, w: 4 },
  bomba: { hp: 46, spd: 96, r: 15, dmg: 22, xp: 6, from: NOVOS.bomba.from, w: 3.2 },
  xama: { hp: 62, spd: 58, r: 16, dmg: 12, xp: 9, from: NOVOS.xama.from, w: 1.6 },
  fera: { hp: 88, spd: 78, r: 19, dmg: 20, xp: 8, from: NOVOS.fera.from, w: 2.4 },
};
const BOSS = [
  { spr: 'dragon', name: 'Dragão Carmesim', c: '#ff6a2e' },
  { spr: 'spiderQueen', name: 'Rainha Aranha', c: '#ff5fae' },
  { spr: 'lich', name: 'Rei Lich', c: '#54f0a5' },
  { spr: 'colosso', name: 'Colosso Ancestral', c: '#ffb04a' },
  { spr: 'hidra', name: 'Hidra do Pântano', c: '#9be35a' },
  { spr: 'minotauro', name: 'Minotauro do Labirinto', c: '#ff8a4a' },
  { spr: 'escorpiao', name: 'Escorpião Imperial', c: '#d8ff5a' },
  { spr: 'anciao', name: 'Ancião da Floresta', c: '#8dff6a' },
];

/* ===== Estado ===== */
let G = { mode: 'menu', round: 1, t: 0 }, P = null;
let enemies = [], shots = [], foeShots = [], gems = [], fx = [], parts = [], texts = [], zones = [], timers = [];
const cam = { x: 0, y: 0 }; let shake = 0;

function newGame(run) { // run = partida guardada
  turrets = [];
  P = {
    x: 0, y: 0, hp: 100, maxHp: 100, might: 1, haste: 1, area: 1, spd: 165, crit: .05, critD: 2, magnet: 85, armor: 0, regen: .4,
    multi: 0, greed: 1, wis: 1, luck: 0, lvl: 1, xp: 0, need: 6, inv: 0, dash: 0, dashCd: 0, dx: 1, dy: 0, fx: 1, fy: 0, hurt: 0,
    weapons: [], powers: [], stats: {}, walk: 0, side: 1, vx: 0, vy: 0, atkT: 0, aimT: 0, face: 0, slay: 0, phoenix: false, moreRerolls: 0, dashMax: 2.2,
  };
  for (const u of PERMA) u.fn(P, upDe(save.hero)[u.id] || 0);
  applyGear(P); HEROES[save.hero].apply(P); P.hp = P.maxHp;
  G = { mode: 'play', t: 0, round: 0, kills: 0, rk: 0, quota: 0, coins: 0, spawnT: 0, formT: 9, boss: null, rest: 0, pend: [], dmg: {}, rerolls: 2 + P.moreRerolls, found: [], haz: [], arena: null, final: false, won: false, night: 0, fade: 0, best0: save.best, paid: 0, seed: 1 + Math.floor(rand(9999)) };
  enemies = []; shots = []; foeShots = []; gems = []; fx = []; parts = []; texts = []; zones = []; timers = [];
  clearVfx(); cam.x = cam.y = 0; solidKey = '';
  resetSpecial(); addWeapon(HEROES[save.hero].weapon, 1);
  if (run) loadRun(run); else { dropRun(); for (let i = 0; i < 40 && [commonBoss(5).spr, duelFor(DUEL_ROUND).spr].some(s => save.ultimos?.includes(s)); i++) G.seed = 1 + Math.floor(rand(9999)); save.ultimos = [commonBoss(5).spr, duelFor(DUEL_ROUND).spr]; nextRound(); } // nunca começa como a partida anterior
}
function nextRound() {
  G.round++; noteRound(); noteNovo(); if (G.round > 1) { settle(); store(); } G.rk = 0; G.rest = 0; for (const o of gems) if (o.k === 'chest') o.pull = true;
  G.duel = duelFor(G.round); G.final = !!G.duel || isFinal(G.round); G.isBoss = G.final || G.round % 5 === 0; prepareBosses(); // final = arena, sem cenário
  G.quota = G.isBoss ? 1 : Math.round(16 + G.round * 9 + G.round ** 1.4);
  const newMap = G.round > 1 && G.round % 5 === 1;
  G.theme = THEMES[mapIndex(G.round) % THEMES.length];
  if (newMap) { G.fade = .7; G.night = nightGoal(G.round); P.inv = Math.max(P.inv, 1.1); decals = []; stains = []; foeShots = []; }
  eventRound(newMap); roundMissao(newMap); roundTesouro(newMap); if (G.isBoss) spawnBoss();
  banner('Round ' + G.round, G.duel ? 'Duelo: ' + G.boss.base : G.final ? G.boss.base : G.isBoss ? G.boss.name + ' chegou!' : G.round === FINAL_ROUND - 1 ? 'O fim está próximo...' : duelFor(G.round + 1) || isFinal(G.round + 1) ? 'Um duelo se aproxima...' : G.round % 5 === 1 ? G.theme.name + (isNight(G.round) ? ' · Noite' : ' · Dia') : 'A horda ficou mais forte');
  snd(G.isBoss ? 'bossin' : 'round', 220, 660, .5, 'triangle', .08); if (G.isBoss) timers.push({ t: .7, fn: () => roar() });
}
const hpScale = () => (1 + G.round * .28 + G.round ** 2 * .035) * 1.05 ** G.round;
const dmgScale = () => 1 + G.round * .08 + G.round ** 2 * .0045;

/* ===== Inimigos ===== */
function addEnemy(type, x, y, elite) {
  const d = ENEMY[type], k = elite ? 7 : 1, hp = d.hp * hpScale() * .78 * k;
  const e = { type, spr: SPR[G.theme.city && CITY_SKIN[type] || type] || SPR.orc, x, y, hp, max: hp, spd: d.spd * rand(.88, 1.12) * Math.min(1.45, 1 + G.round * .008), r: d.r * (elite ? 1.6 : 1), size: elite ? 1.6 : 1, dmg: d.dmg * (elite ? 1.5 : 1), xp: d.xp * (elite ? 9 : 1), elite, atkT: 0, shoot: d.shoot, st: rand(1, 3), kx: 0, ky: 0, hit: 0, slow: 0, dot: 0, dotT: 0, dotC: '', ph: rand(TAU) };
  enemies.push(e); return e;
}
function spawnPos(a = rand(TAU)) {
  const R = Math.hypot(VW, VH) / 2 + 45; return [P.x + Math.cos(a) * R, P.y + Math.sin(a) * R];
}
function rollType(group) { // group = formação: só os tipos simples vêm em bando
  const list = Object.entries(ENEMY).filter(([k, d]) => d.from <= G.round && !(group ? NOVOS[k] : novoCheio(k)));
  // tipos antigos ficam mais raros conforme os rounds avançam
  const w = list.map(([, d]) => d.w / (1 + Math.max(0, G.round - d.from) * .09));
  let r = rand(w.reduce((a, b) => a + b, 0));
  for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i][0];
  return 'goblin';
}
/** Chefes comuns: a ordem é sorteada a cada partida (G.seed) e nenhum repete antes de todos aparecerem. */
const commonIndex = r => !G.seed ? r / 5 - 1 : r < FINAL_ROUND ? r / 5 - 1 : 5 + (r - 35) / 10;
const bossOrder = lap => {
  const l = BOSS.map((b, k) => [cellHash(G.seed + k * 7.3, lap * 3.1 + 1), b]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
  if (lap && bossOrder(lap - 1)[l.length - 1] === l[0]) [l[0], l[1]] = [l[1], l[0]]; return l;
};
const commonBoss = r => { const i = commonIndex(r), n = BOSS.length; return G.seed ? bossOrder(Math.floor(i / n))[i % n] : BOSS[i % 5]; }; // sem seed: partida guardada antes do sorteio
function spawnBoss() {
  G.bossHurt = false;
  if (G.final) return spawnFinal();
  const n = G.round / 5 - 1, lap = Math.floor(commonIndex(G.round) / (G.seed ? BOSS.length : 5)), b = commonBoss(G.round), [x, y] = spawnPos(-Math.PI / 2);
  const hp = 520 * hpScale() * (1 + n * .35);
  G.boss = { type: 'boss', boss: b, name: b.name + (lap ? ' ' + '★'.repeat(Math.min(5, lap)) : ''), spr: SPR[b.spr], x, y, hp, max: hp, spd: 62, r: 46, size: 1, dmg: 26, xp: 60 + G.round * 6, kx: 0, ky: 0, hit: 0, slow: 0, dot: 0, dotT: 0, ph: 0, st: 2.5, pat: 0, charge: 0 };
  enemies.push(G.boss);
}
function spawning(dt) {
  if (G.rest > 0 || G.duel) return; // duelo: ninguém mais aparece
  const cap = G.final ? 34 : Math.min(300, 16 + G.round * 8) * (G.isBoss ? .45 : 1);
  G.spawnT -= dt; G.formT -= dt;
  if (G.spawnT <= 0 && enemies.length < cap) {
    G.spawnT = Math.max(.05, .62 / (1 + G.round * .13));
    const n = 1 + Math.floor(G.round / 9);
    for (let i = 0; i < n; i++) addEnemy(rollType(), ...spawnPos(), G.round > 2 && Math.random() < .012 + G.round * .0006);
  }
  if (G.formT <= 0 && !G.final && enemies.length < 260) { // formações: círculo ou parede
    G.formT = rand(11, 17);
    const type = rollType(true), n = Math.min(44, 9 + G.round * 2);
    if (Math.random() < .5) for (let i = 0; i < n; i++) addEnemy(type, ...spawnPos(i / n * TAU));
    else { const a = rand(TAU), [x, y] = spawnPos(a); for (let i = 0; i < n; i++) addEnemy(type, x + Math.cos(a + 1.57) * (i % 11 - 5) * 34 + Math.cos(a) * Math.floor(i / 11) * 34, y + Math.sin(a + 1.57) * (i % 11 - 5) * 34 + Math.sin(a) * Math.floor(i / 11) * 34); }
  }
}
const grid = new Map(), CELL = 64;
function buildGrid() {
  grid.clear();
  for (const e of enemies) {
    const k = Math.floor(e.x / CELL) * 1e5 + Math.floor(e.y / CELL); e.cell = k;
    const b = grid.get(k); if (b) b.push(e); else grid.set(k, [e]);
  }
}
/** Inimigos vivos que tocam o círculo (x, y, r). */
function near(x, y, r, tall) {
  const out = [], R = r + 48;
  const test = e => { if (e.hp > 0 && !e.boss && touches(e, x, y, r, tall)) out.push(e); };
  if (G.boss?.hp > 0 && touches(G.boss, x, y, r, tall)) out.push(G.boss); // o chefe é maior que a grade
  if (R > 330) { enemies.forEach(test); return out; }
  for (let cx = Math.floor((x - R) / CELL); cx <= Math.floor((x + R) / CELL); cx++)
    for (let cy = Math.floor((y - R) / CELL); cy <= Math.floor((y + R) / CELL); cy++) grid.get(cx * 1e5 + cy)?.forEach(test);
  return out;
}
function nearest(x, y, max = 520, skip) {
  let b = null, bd = max * max;
  for (const e of enemies) if (e.hp > 0 && !skip?.has(e)) { const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; b = e; } }
  return b;
}
function randomFoe(R = 380) {
  const l = enemies.filter(e => e.hp > 0 && Math.abs(e.x - P.x) < R && Math.abs(e.y - P.y) < R); return l.length ? pick(l) : null;
}

/* ===== Dano ===== */
function hit(e, base, o = {}) {
  if (e.hp <= 0) return;
  const crit = Math.random() < P.crit * (o.el === 'luz' ? 2 : 1);
  if (o.src === 'especial' && e.boss) base *= o.bf ?? .35;
  let d = base * P.might * (e.boss || e.elite ? 1 + P.slay : 1) * rand(.9, 1.1) * (crit ? P.critD : 1);
  if (shielded(e, o)) d *= .25;
  if (o.el) d = applyElement(e, d, o);
  if (o.root && !e.boss) e.root = Math.max(e.root || 0, o.root);
  if (!(e.flT > G.t)) { e.hit = .09; e.flT = G.t + .35; } // golpes seguidos não deixam o inimigo branco o tempo todo
  const kb = (o.kb || 0) * (e.boss ? .06 : e.elite ? .3 : 1);
  if (kb) { const a = Math.atan2(e.y - (o.y ?? P.y), e.x - (o.x ?? P.x)); e.kx += Math.cos(a) * kb; e.ky += Math.sin(a) * kb; }
  bateBarril(e.x, e.y + e.r, 26); bloodHit(e, o.x ?? P.x, o.y ?? P.y, crit); weaponHit(e, o, crit);
  damage(e, d, o.src, crit);
  if (crit && !o.noTrigger) trigger('crit');
}
function applyElement(e, d, o) {
  if (o.el === 'fogo' || o.el === 'veneno') { e.dot = Math.max(e.dotT > 0 ? e.dot : 0, d * (o.el === 'fogo' ? .35 : .25)); e.dotT = o.el === 'fogo' ? 2 : 4; e.dotC = ELEM[o.el].c; e.dotS = o.src; }
  else if (o.el === 'gelo') e.slow = 2;
  else if (o.el === 'sombra' && !e.boss && e.hp < e.max * .25) return Math.max(d, e.hp);
  else if (o.el === 'sangue') P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .0012);
  else if (o.el === 'vento') o.kb = Math.max(o.kb || 0, 260);
  else if (o.el === 'raio' && !o.jump) {
    const n = nearest(e.x, e.y, 150, new Set([e]));
    if (n) { bolt(e.x, e.y, n.x, n.y, ELEM.raio.c); hit(n, d / P.might * .5, { ...o, jump: 1, noTrigger: 1 }); }
  }
  return d;
}
function damage(e, d, src, crit) {
  if (e.boss && (d = e.boss.arena ? finalGuard(e, d) : rageGuard(e, d)) <= 0) return;
  e.src = src; e.hp -= d; G.dmg[src] = (G.dmg[src] || 0) + d;
  hitText(e, d, crit);
  if (e.hp <= 0) kill(e);
}
/** Um número por inimigo: golpes seguidos somam no mesmo texto em vez de empilhar. */
function hitText(e, d, crit) {
  if (!crit && !e.elite && !e.boss) return; // nos comuns só aparece o crítico: menos números na frente dos inimigos
  const o = e.txt; if (o && o.t > .2) { o.sum += d; o.s = fmt(o.sum); o.x = e.x; o.y = Math.max(o.y, e.y - e.r - 14); o.t = Math.max(o.t, .5); if (crit) { o.c = '#ff6fae'; o.z = 18; } return; }
  if (texts.length > (TOUCH ? 5 : 9) && !e.boss) return;
  texts.push(e.txt = { x: e.x, y: e.y - e.r, s: fmt(d), sum: d, t: .65, c: crit ? '#ff6fae' : '#fff0cf', z: crit ? 18 : 13 });
}
function kill(e) {
  G.kills++; noteKill(e); contaMissao('massacre'); if (!G.isBoss || e.boss) G.rk++;
  snd('kill', 190, 60, .09, 'square', .025, .05);
  throwBody(e); if (e.elite) snd('elite'); if (e.boss || e.elite) explosionVfx(e.x, e.y, e.r * 2, 'fogo', e.boss ? e.boss.c : '#ffc93c');
  drop('xp', e.x, e.y, e.xp);
  if (e.elite || Math.random() < .05) drop('coin', e.x + 8, e.y, (e.elite ? 8 : 1) + Math.floor(G.round / 6));
  if (Math.random() < (e.elite ? .25 : .0035)) drop('heart', e.x - 8, e.y, 1);
  if (Math.random() < .002) drop('mag', e.x, e.y + 8, 1);
  if (e.boss) {
    foeShots = []; P.inv = Math.max(P.inv, 1); G.boss = null; shake = 14; if (e.boss.duel) duelDefeated(e); else if (e.boss.final) finalDefeated(e); G.slow = calm ? 0 : .45;
    for (let i = 1; i < 8; i++) { const x = e.x + rand(-60, 60), y = e.y + rand(-60, 60); timers.push({ t: i * .1, fn: () => { fx.push({ k: 'boom', x, y, r: 60, t: .32, m: .32, c: e.boss.c }); explosionVfx(x, y, 60, 'fogo', e.boss.c); } }); } snd('boss', 300, 40, .9, 'sawtooth', .1); roar(e);
    for (let i = 0; i < 4; i++) drop('coin', e.x + rand(-70, 70), e.y + rand(-70, 70), Math.round((3 + G.round) * 3.5));
    if (e.boss.arena || G.round <= 5 || Math.random() < .3) drop('chest', e.x, e.y, e.boss.arena ? 2 : 1); // certo no primeiro chefe e nas lutas finais
    drop('heart', e.x, e.y + 20, 1); drop('mag', e.x, e.y - 20, 1);
  }
  trigger('kill');
}
function hurt(d, who, how, top) { // top = parte máxima da vida que este golpe tira
  if (P.inv > 0 || P.dash > 0 || P.guard > 0) return; noteBlow(who, how);
  d *= dmgScale() * 100 / (100 + P.armor * 2) * P.ward;
  if (G.boss?.boss.arena) { const [lo, hi] = G.boss.boss.bite || [.12, .34]; d = clamp(d, P.maxHp * lo, P.maxHp * hi); } // difícil, mas nunca mata de um golpe só
  else if (top) d = Math.min(d, P.maxHp * top);
  G.bossHurt = true; danoMissao(); P.hp -= d; P.inv = .45; P.hurt = .25; shake = Math.max(shake, 6);
  texts.push({ x: P.x, y: P.y - 26, s: '-' + fmt(d), t: .8, c: '#ff4a4a', z: 20 });
  buzz(30); snd('hurt', 160, 70, .2, 'sawtooth', .08); trigger('hurt');
  if (P.hp <= 0) P.phoenix ? phoenix() : gameOver();
}
function drop(k, x, y, v) {
  if (k === 'xp' || k === 'coin') { // menos coisas no chão: soma no que já caiu ali perto, sem perder valor
    const R = k === 'xp' ? 120 : 160, o = gems.find(o => o.k === k && !o.pull && !o.got && Math.abs(o.x - x) < R && Math.abs(o.y - y) < R); if (o) { o.v += v; return; }
  }
  if (k === 'xp' && gems.length > 260) { // chão cheio: soma no cristal mais perto, para a experiência não ir parar longe
    let b = null, bd = Infinity; for (const o of gems) if (o.k === 'xp') { const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < bd) { bd = d; b = o; } }
    if (b) { b.v += v; return; }
  }
  gems.push({ k, x, y, v, pull: false, sp: 0, z: 4, vz: rand(90, 170), vx: rand(-45, 45), vy: rand(-45, 45), w: 0, vw: 0 });
}

/* ===== Peças de ataque reutilizadas por armas e poderes ===== */
function shoot(o) { if (shots.length < 420) shots.push({ life: 1.6, r: 8, pierce: 0, hits: new Set(), kb: 60, a: 0, ...o }); }
function boom(x, y, r, dmg, o = {}) {
  fx.push({ k: 'boom', x, y, r, t: .55, m: .55, c: o.c || '#ff9d2e', el: o.el });
  if (o.el === 'gelo') pushHit({ k: 'gelo', x, y, r, a: rand(TAU), t: .4 }); if (o.src === 'meteoro') crack(x, y, r * .85, 4);
  explosionVfx(x, y, r, o.el, o.c || '#ff9d2e'); snd('boom', 130, 35, .22, 'sawtooth', .045, .08);
  bateBarril(x, y, r); for (const e of near(x, y, r)) hit(e, dmg, { kb: 150, ...o, x, y });
}
function bolt(x1, y1, x2, y2, c) { fx.push({ k: 'bolt', x: x1, y: y1, x2, y2, c, t: .17, m: .17, seed: rand(99) }); }
function skyStrike(e, dmg, o) { bolt(e.x + rand(-40, 40), e.y - 330, e.x, e.y, o.c); boom(e.x, e.y, 42 * P.area, dmg, o); }
function meteor(x, y, r, dmg, o) {
  fx.push({ k: 'mark', x, y, r, t: .55, m: .55, c: o.c, el: o.el });
  timers.push({ t: .55, fn: () => { boom(x, y, r, dmg, o); if (r > 80) shake = Math.max(shake, 4); } });
}
function zone(o) { if (zones.length < 26) zones.push({ tick: 0, m: o.t, ...o }); }
function lineHit(x, y, a, len, w, dmg, o) {
  const c = Math.cos(a), s = Math.sin(a);
  for (const e of near(x + c * len / 2, y + s * len / 2, len / 2 + w)) {
    const at = (ex, ey, r) => { const px = ex - x, py = ey - y, along = px * c + py * s; return along > -r && along < len + r && Math.abs(-px * s + py * c) < w + r; };
    if (e.spr.beast ? beastParts(e).some(p => at(p[0], p[1], p[2])) : at(e.x, e.y, e.r)) hit(e, dmg, o);
  }
}
function burst(x, y, n, c, sp) {
  if (parts.length > 420) return;
  for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(.3, 1) * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rand(.25, .6), c, z: rand(2, 5) }); }
}

/* ===== Armas (nível sem limite) ===== */
// n(w): dano no nível atual. A cada 8 níveis a arma evolui e multiplica o dano.
const stars = w => Math.floor(w.lv / 8);
/* Equilíbrio: os poderes gerados batem menos, e só parte dessa força volta para a arma do herói.
   pow: dano dos poderes; main: bônus da arma do herói por round, até o máximo mainMax; card: chance de a carta de melhoria ser dela. */
const BAL = { pow: .65, main: .03, mainMax: .9, card: .25 };
const XP = .8; // quanto vale cada cristal de experiência
const COIN = .8; // quanto das moedas da partida entra de verdade
/** Soma moedas à partida guardando a fração, para o bônus de moedas valer exatamente o que diz. */
function gainCoins(v) { const x = v * COIN * P.greed + (G.coinF || 0), n = Math.floor(x + 1e-9); G.coinF = x - n; G.coins += n; return n; }
const isMain = w => w.id === HEROES[save.hero].weapon;
const mainBonus = () => Math.min(BAL.mainMax, BAL.main * Math.max(0, G.round - 1));
const wd = w => WEAPONS[w.id].dmg * (1 + .28 * (w.lv - 1)) * 1.025 ** (w.lv - 1) * 1.35 ** stars(w) * (isMain(w) ? 1 + mainBonus() : 1);
const cnt = (w, base, per, max) => Math.min(max, base + Math.floor((w.lv - 1) / per) + P.multi);
const aim = () => { const e = nearest(P.x, P.y); return e ? Math.atan2(e.y - P.y, e.x - P.x) : Math.atan2(P.fy, P.fx); };
const WEAPONS = {
  arco: { n: 'Arco Élfico', ev: 'Arco do Vendaval', i: '🏹', c: '#7dffa8', d: 'Flechas que atravessam inimigos.', dmg: 13, cd: .75, fire(w) {
    const n = cnt(w, 1, 2, 15), a = aim(); snd('bow', 700, 300, .08, 'triangle', .03);
    for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * Math.min(.13, 1.6 / n); shoot({ k: 'arrow', x: P.x, y: P.y, vx: Math.cos(b) * 620, vy: Math.sin(b) * 620, a: b, dmg: wd(w), pierce: 1 + Math.floor(w.lv / 3), c: this.c, src: w.id, fn: combo('cacadora') ? huntFn : null }); } } },
  espada: { n: 'Lâmina Real', ev: 'Lâmina do Eclipse', i: '⚔️', c: '#ffffff', d: 'Corte largo que empurra a horda.', dmg: 22, cd: .85, fire(w) {
    const R = swordReach(w), a = aim(), sides = cnt(w, 1, 5, 4);
    snd('sword', 500, 160, .12, 'sawtooth', .03);
    for (let i = 0; i < sides; i++) { const b = a + i * TAU / sides; fx.push({ k: 'slash', a: b, r: R, t: .22, m: .22, c: stars(w) ? '#ffb35c' : combo('sagrada') ? '#ffe98a' : '#eaf6ff' });
      for (const e of near(P.x, P.y, R)) { const da = Math.atan2(Math.sin(Math.atan2(e.y - P.y, e.x - P.x) - b), Math.cos(Math.atan2(e.y - P.y, e.x - P.x) - b)); if (Math.abs(da) < 1.15) hit(e, wd(w) * (combo('sagrada') ? 1.15 : 1), { kb: 200, src: w.id, el: combo('sagrada') ? 'luz' : undefined }); } } } },
  raio: { n: 'Cajado Trovejante', ev: 'Ira da Tempestade', i: '⚡', c: '#8fdcff', d: 'Raio que salta entre inimigos.', dmg: 16, cd: .95, fire(w) {
    const casts = cnt(w, 1, 6, 6), used = new Set(); snd('cajado');
    for (let k = 0; k < casts; k++) { let x = P.x, y = P.y; for (let j = 0; j < Math.min(16, 3 + w.lv); j++) { const e = nearest(x, y, j ? 190 * P.area : 430, used); if (!e) break; used.add(e); bolt(...(j ? [x, y] : muzzle()), e.x, e.y, this.c); hit(e, wd(w), { kb: 40, src: w.id }); x = e.x; y = e.y; } } } },
  corrente: { n: 'Correntes do Carrasco', ev: 'Correntes do Vazio', i: '⛓️', c: '#b07bff', d: 'Lâminas presas em correntes giram sem parar. Ritmo fixo: velocidade de ataque só acelera o giro.', dmg: 11, tick: .16, hold(w) {
    const n = cnt(w, 1, 4, 8), R = (112 + Math.min(w.lv, 30) * 4) * P.area; w.ang = (w.ang || 0) + .16 * 3.6 * Math.min(2, P.haste);
    for (let i = 0; i < n; i++) { const a = w.ang + i * TAU / n; lineHit(P.x, P.y, a, R, 15, wd(w), { kb: 70, src: w.id }); spark(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, this.c, { dir: a - 1.6, v: 150 }); } } },
  laser: { n: 'Prisma Solar', ev: 'Prisma Estelar', i: '🔆', c: '#7ff6ff', d: 'Feixes de luz varrem o campo. Ritmo fixo: não muda com velocidade de ataque.', dmg: 7, tick: .13, hold(w) {
    const n = cnt(w, 1, 4, 8), R = (230 + Math.min(w.lv, 25) * 9) * P.area; w.ang = (w.ang || 0) - .13 * 1.1;
    for (let i = 0; i < n; i++) { const a = w.ang + i * TAU / n, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R; lineHit(P.x, P.y, a, R, 9, wd(w), { src: w.id, noTrigger: 1 }); spark(x, y, this.c, { n: 2, v: 130 }); if (Math.random() < .3) { smoke(x, y, { r: 9, t: .7, c: '#8d9aa0' }); decal(x, y, 15, '#1c1310', .35, 3); } } } },
  meteoro: { n: 'Tomo de Meteoros', ev: 'Apocalipse', i: '☄️', c: '#ff7a2e', d: 'Meteoros caem e deixam os inimigos em chamas.', dmg: 34, cd: 1.9, fire(w) {
    for (let i = 0, n = cnt(w, 1, 2, 12); i < n; i++) { const e = randomFoe(); if (e) meteor(e.x + rand(-15, 15), e.y + rand(-15, 15), (62 + Math.min(w.lv, 25) * 2) * P.area, wd(w), { c: this.c, el: 'fogo', src: w.id }); } } },
  shuriken: { n: 'Estrela Lunar', ev: 'Estrela do Infinito', i: '🌀', c: '#e58bff', d: 'Disco gigante que vai e volta.', dmg: 14, cd: 1.6, fire(w) {
    const n = cnt(w, 1, 3, 10), a = aim();
    for (let i = 0; i < n; i++) { const b = a + i * TAU / n; shoot({ k: 'disc', x: P.x, y: P.y, vx: Math.cos(b) * 430, vy: Math.sin(b) * 430, dmg: wd(w), pierce: 1e9, r: (20 + Math.min(w.lv, 20)) * P.area, life: 1.7, m: 1.7, back: true, c: this.c, src: w.id }); } } },
  serpente: { n: 'Serpentes Astrais', ev: 'Hidra Celestial', i: '🐍', c: '#5cd6ff', d: 'Serpentes de energia explodem em todas as direções.', dmg: 30, cd: 2.6, fire(w) {
    const n = cnt(w, 4, 2, 18), a0 = rand(TAU), R = (210 + Math.min(w.lv, 25) * 7) * P.area; snd('snake', 90, 420, .3, 'sawtooth', .05);
    for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; fx.push({ k: 'snake', a, r: R, t: .6, m: .6, c: stars(w) ? '#ff8a4a' : this.c, ph: rand(9) }); lineHit(P.x, P.y, a, R, 15, wd(w), { kb: combo('selva') ? 20 : 110, src: w.id, root: combo('selva') ? .8 : 0 }); if (combo('selva')) fx.push({ k: 'raiz', x: P.x + Math.cos(a) * R, y: P.y + Math.sin(a) * R, r: 20, a, t: .7, m: .7, c: '#9be35a', ev: 0 }); spark(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, this.c, { n: 3, dir: a, v: 190 }); } } },
  martelo: { n: 'Martelo Sísmico', ev: 'Quebra-Mundos', i: '🔨', c: '#ffe0a0', d: 'Onda de choque que afasta todos ao redor.', dmg: 26, cd: 2.2, fire(w) {
    const R = (125 + Math.min(w.lv, 30) * 5) * P.area; fx.push({ k: 'ring', r: R, t: .4, m: .4, c: this.c, ham: 1 }); crack(P.x, P.y + 14, R * .8); snd('ham', 100, 30, .3, 'square', .06); decal(P.x, P.y + 16, R * .5, '#2a211a', .3, 4);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; smoke(P.x + Math.cos(a) * R * .75, P.y + Math.sin(a) * R * .75, { r: 13, t: .8, c: '#a3957f' }); } debris(P.x, P.y, '#6d5b48', 8, 260, true);
    const l = near(P.x, P.y, R); for (const e of l) hit(e, wd(w), { kb: 380, src: w.id }); if (combo('trovao')) { if (l.length) snd('e_raio'); thunderHammer(l, w); } } },
  gelo: { n: 'Orbe Glacial', ev: 'Zero Absoluto', i: '❄️', c: '#9be8ff', d: 'Orbes teleguiados que explodem em gelo.', dmg: 18, cd: 1.35, fire(w) {
    for (let i = 0, n = cnt(w, 1, 2, 12); i < n; i++) { const a = rand(TAU); shoot({ k: 'orb', x: P.x, y: P.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, home: 7, dmg: wd(w), blast: 58 * P.area, el: 'gelo', r: 11, life: 3, c: this.c, src: w.id }); } } },
  veneno: { n: 'Frasco Pestilento', ev: 'Praga Eterna', i: '🧪', c: '#8dff4a', d: 'Poças tóxicas corroem quem pisa.', dmg: 8, cd: 2.6, fire(w) {
    for (let i = 0, n = cnt(w, 1, 4, 7); i < n; i++) { const e = randomFoe(300); if (e) { const r = (62 + Math.min(w.lv, 25) * 2) * P.area; zone({ x: e.x, y: e.y, r, t: 3.6, dmg: wd(w), el: 'veneno', c: this.c, src: w.id }); debris(e.x, e.y, '#d5f1ff', 5, 190); pushHit({ k: 'poca', x: e.x, y: e.y, r, a: rand(TAU), t: .38, c: this.c }); smoke(e.x, e.y, { n: 3, r: 15, off: r * .4, t: .9, a: .5, c: '#86c24a' }); } } } },
  falcao: { n: 'Falcões Espirituais', ev: 'Fênix Ancestral', i: '🦅', c: '#ffcf5c', d: 'Falcões voam com você e disparam penas.', dmg: 10, cd: .6, fire(w) {
    const n = cnt(w, 1, 4, 8);
    for (let i = 0; i < n; i++) { const [x, y] = falconPos(i, n), e = nearest(x, y, 430); if (e) { const a = Math.atan2(e.y - y, e.x - x); shoot({ k: 'feather', x, y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, a, dmg: wd(w), pierce: Math.floor(w.lv / 6), c: stars(w) ? '#ff7a2e' : this.c, src: w.id }); } } } },
};
/** Há alvo ao alcance? Arco, espada e raio esperam um inimigo por perto; assim o herói não ataca o ar. */
const swordReach = w => (118 + Math.min(w.lv, 30) * 4) * P.area;
function hasTarget(w) {
  if (w.id === 'martelo') return near(P.x, P.y, (125 + Math.min(w.lv, 30) * 5) * P.area).length > 0;
  if (w.id === 'espada') return near(P.x, P.y, swordReach(w)).length > 0;
  if (w.id === 'lanca') return near(P.x, P.y, lanceR(w)).length > 0;
  const R = WEAPONS[w.id].reach || { arco: 520, raio: 430, meteoro: 430, shuriken: 400, gelo: 430, serpente: 330, veneno: 300 }[w.id];
  return !R || enemies.some(e => e.hp > 0 && Math.hypot(e.x - P.x, e.y - P.y) < R && Math.abs(e.x - cam.x) < VW / 2 + e.r && Math.abs(e.y - cam.y) < VH / 2 + e.r);
}
const AIMED = { arco: 1, espada: 1, raio: 1, machado: 1, adagas: 1, lanca: 1, torreta: 1, almas: 1, julgamento: 1, espinhos: 1, shuriken: 1, meteoro: 1, gelo: 1 }; // armas que fazem o herói se virar para o alvo
const WEAPON_SND = { shuriken: 'disc', gelo: 'icecast', veneno: 'flask', falcao: 'feather' };
const falconPos = (i, n, back = 0) => [P.x + Math.cos((G.t - back) * 1.7 + i * TAU / n) * 58 - P.vx * back * .5, P.y - 22 + Math.sin((G.t - back) * 1.7 + i * TAU / n) * 34 - P.vy * back * .5];
const MAX_WEAPONS = 8; // depois disso as cartas só melhoram as armas que o herói já tem
const fullArms = () => P.weapons.length >= MAX_WEAPONS;
function addWeapon(id, lv) {
  let w = P.weapons.find(w => w.id === id);
  if (!w) { w = { id, lv: 0, cd: .2 }; P.weapons.push(w); }
  const s = stars(w); w.lv += lv;
  if (stars(w) > s) { banner(weaponName(w), 'Arma evoluída!'); snd('evolve'); }
  noteWeapon(stars(w) > s); checkCombos(); slotsDirty = true;
}
const weaponName = w => stars(w) ? WEAPONS[w.id].ev + ' ' + (stars(w) > 5 ? stars(w) + '★' : '★'.repeat(stars(w))) : WEAPONS[w.id].n;

/* ===== Poderes gerados: gatilho × forma × elemento × raridade × potência ===== */
const TRIG = {
  tempo: { v: () => +rand(2.2, 5.5).toFixed(1), d: v => `A cada ${String(v).replace('.', ',')} s`, k: v => v / 3, s: 'do Tempo' },
  kill: { v: () => Math.floor(rand(8, 24)), d: v => `A cada ${v} abates`, k: v => v / 13, s: 'da Matança' },
  crit: { v: () => Math.floor(rand(6, 18)), d: v => `A cada ${v} críticos`, k: v => v / 10, s: 'da Precisão' },
  dash: { v: () => 1, d: () => 'Ao esquivar', k: () => 1.5, s: 'do Passo' },
  hurt: { v: () => 1, d: () => 'Ao sofrer dano', k: () => 2.6, s: 'da Vingança' },
};
const pd = p => p.dmg * (1 + .5 * (p.lv - 1));
const FORM = {
  nova: { n: ['Nova', 'Explosão', 'Pulso'], d: p => 'solta uma explosão ao seu redor', m: 1.5, go(p, o) { snd('nova'); const R = p.r * 1.7 * P.area; fx.push({ k: 'ring', r: R, t: .4, m: .4, c: o.c }); for (const e of near(P.x, P.y, R)) hit(e, pd(p), { kb: 160, ...o }); } },
  chuva: { n: ['Chuva', 'Queda', 'Juízo'], d: p => `derruba ${p.n} meteoros`, m: 1.4, go(p, o) { for (let i = 0; i < p.n; i++) { const e = randomFoe(); if (e) meteor(e.x, e.y, p.r * .7 * P.area, pd(p), o); } } },
  lancas: { n: ['Lanças', 'Agulhas', 'Estilhaços'], d: p => `dispara ${p.n * 3} lanças em círculo`, m: .9, go(p, o) { snd('lancas'); const n = p.n * 3, a0 = rand(TAU); for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; shoot({ k: 'arrow', x: P.x, y: P.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, a, dmg: pd(p), pierce: 4, ...o }); } } },
  ira: { n: ['Ira', 'Castigo', 'Fúria'], d: p => `fulmina ${p.n + 1} inimigos do céu`, m: 1.6, go(p, o) { for (let i = 0; i <= p.n; i++) { const e = randomFoe(); if (e) skyStrike(e, pd(p), o); } } },
  vortice: { n: ['Vórtice', 'Abismo', 'Redemoinho'], d: () => 'abre um vórtice que suga inimigos', m: .45, go(p, o) { const e = randomFoe(300); if (e) snd('vortice'); if (e) zone({ x: e.x, y: e.y, r: p.r * 1.25 * P.area, t: 2.6, dmg: pd(p), pull: 150, ...o }); } },
  almas: { n: ['Almas', 'Espíritos', 'Vaga-lumes'], d: p => `libera ${p.n + 2} espíritos teleguiados`, m: 1.1, go(p, o) { for (let i = 0; i < p.n + 2; i++) { const a = rand(TAU); shoot({ k: 'orb', x: P.x, y: P.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, home: 8, dmg: pd(p), blast: 34 * P.area, r: 8, life: 3, ...o }); } } },
};
const ADJ = ['dos Ancestrais', 'da Eternidade', 'do Destino', 'dos Titãs', 'dos Reis', 'das Feras', 'da Maldição', 'dos Céus', 'dos Imortais', 'dos Esquecidos', 'da Ruína', 'do Infinito']; // servem para qualquer gênero e número
function genPower() {
  const rar = Math.max(rollRarity(), G.isBoss ? 2 : 0), form = pick(Object.keys(FORM)), el = pick(Object.keys(ELEM)), trig = pick(Object.keys(TRIG)), F = FORM[form], T = TRIG[trig], v = T.v(), q = rand(.85, 1.2);
  const n = Math.min(12, 2 + rar + Math.floor(G.round / 8));
  return { form, el, trig, v, rar, lv: 1, n, r: 74 + rar * 14, acc: 0, cd: 0, id: 'p' + Math.random(),
    dmg: (12 + G.round * 2.6 + G.round ** 1.6 * .3) * RAR[rar].m * F.m * T.k(v) * q * BAL.pow,
    name: `${pick(F.n)} de ${ELEM[el].n} ${Math.random() < .5 ? T.s : pick(ADJ)}` };
}
/** Ícone do poder: o desenho é a forma, a cor é o elemento. */
const powIco = p => ico('f_' + p.form, ELEM[p.el].c);
const powerDesc = p => `${TRIG[p.trig].d(p.v)}, ${FORM[p.form].d(p)}. ${ELEM[p.el].n} ${ELEM[p.el].d}. Dano ${fmt(pd(p) * P.might)}.`;
function trigger(kind) {
  if (!P) return;
  for (const p of P.powers) if (p.trig === kind && ++p.acc >= p.v) p.ready = true;
}
function runPowers(dt) {
  for (const p of P.powers) {
    p.cd -= dt;
    if (p.trig === 'tempo') { p.acc += dt * P.haste; if (p.acc >= p.v) p.ready = true; }
    if (p.ready && p.cd <= 0) { p.ready = false; p.acc = 0; p.cd = .35; snd('e_' + p.el); FORM[p.form].go(p, { el: p.el, c: ELEM[p.el].c, src: p.id, noTrigger: 1 }); }
  }
}

/* ===== Cartas ===== */
const pct = v => Math.round(v * 100) + '%';
const STATS = [
  { n: 'Força Bruta', i: '💪', v: .14, d: v => `+${pct(v)} de dano`, f: v => P.might += v },
  { n: 'Frenesi', i: '⏩', v: .09, d: v => `+${pct(v)} de velocidade de ataque`, f: v => P.haste += v },
  { n: 'Amplitude', i: '🔵', v: .08, d: v => `+${pct(v)} de área`, f: v => P.area = Math.min(3, P.area + v) },
  { n: 'Coração de Ferro', i: '❤️', v: 22, d: v => `+${Math.round(v)} de vida máxima e cura`, f: v => { P.maxHp += v; P.hp = Math.min(P.maxHp, P.hp + v * 2); } },
  { n: 'Regeneração', i: '🌿', v: .7, d: v => `+${dec(v.toFixed(1))} de vida por segundo`, f: v => P.regen += v },
  { n: 'Olho de Águia', i: '🎯', v: .06, d: v => `+${pct(v)} de chance crítica`, f: v => P.crit += v },
  { n: 'Golpe Fatal', i: '💥', v: .25, d: v => `+${pct(v)} de dano crítico`, f: v => P.critD += v },
  { n: 'Passos Leves', i: '👢', v: .06, d: v => `+${pct(v)} de velocidade`, f: v => P.spd = Math.min(340, P.spd * (1 + v)) },
  { n: 'Armadura', i: '🛡️', v: 8, d: v => `+${Math.round(v)} de armadura`, f: v => P.armor += v },
  { n: 'Ímã Místico', i: '🧲', v: .25, d: v => `+${pct(v)} de alcance de coleta`, f: v => P.magnet = Math.min(500, P.magnet * (1 + v)) },
  { n: 'Sabedoria', i: '📖', v: .1, d: v => `+${pct(v)} de experiência`, f: v => P.wis += v },
  { n: 'Trevo', i: '🍀', v: .1, d: v => `+${pct(v)} de sorte nas raridades`, f: v => P.luck = Math.min(1.2, P.luck + v) },
];
let deck = [];
function levelCard() {
  const rar = rollRarity(), R = RAR[rar], owned = P.weapons.map(w => w.id), fresh = fullArms() ? [] : Object.keys(WEAPONS).filter(k => !owned.includes(k));
  if (rar === 3 && P.multi < 6 && Math.random() < .35) return { key: 'multi', i: ico('multi', '#ffd347'), n: 'Tiro Múltiplo', d: '+1 projétil, feixe ou lâmina em TODAS as armas', rar, f: () => P.multi++ };
  const r = Math.random();
  if (fresh.length && r < (P.weapons.length < 3 ? .5 : .22)) { const id = pickFresh(fresh), W = WEAPONS[id]; return { key: id, i: W.i, n: W.n, d: `Arma nova (${owned.length + 1} de ${MAX_WEAPONS})! ` + W.d + comboHint(id, R.lv), rar, f: () => addWeapon(id, R.lv) }; }
  if (r < .66) { const w = Math.random() < BAL.card && P.weapons.find(isMain) || pick(P.weapons), W = WEAPONS[w.id], to = w.lv + R.lv, ev = Math.floor(to / 8) > stars(w); return { key: w.id, i: W.i, n: weaponName(w), d: `Nível ${w.lv} → ${to}. ${ev ? 'EVOLUI para ' + W.ev + '!' : W.d}${comboHint(w.id, to)}`, rar, f: () => addWeapon(w.id, R.lv) }; }
  const s = pick(STATS), v = s.v * R.m; return { key: s.n, i: s.i, n: s.n, d: s.d(v), rar, f: () => s.f(v) };
}
function powerCard() {
  if (P.powers.length > 2 && Math.random() < (P.powers.length > 9 ? .7 : .3)) { const p = pick(P.powers); return { key: p.id, i: powIco(p), n: p.name, d: `Fortalecer: nível ${p.lv} → ${p.lv + 1}. ` + powerDesc({ ...p, lv: p.lv + 1 }), rar: p.rar, f: () => { p.lv++; slotsDirty = true; } }; }
  const p = genPower(); return { key: p.name, i: powIco(p), n: p.name, d: powerDesc(p), rar: p.rar, f: () => { P.powers.push(p); slotsDirty = true; } };
}
function openCards() {
  G.mode = 'cards'; G.cardKind = G.pend[0]; stick.on = false; dealCards();
  $('cards').hidden = false; snd('lvl', 440, 1100, .3, 'triangle', .07);
}
/** O sorteio fica guardado com a partida: sair e voltar mostra as mesmas cartas. */
function dealCards() {
  const real = Math.random; G.deal ||= 1 + Math.floor(real() * 2e9); let s = G.deal; saveRun();
  Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { drawCards(); } finally { Math.random = real; }
}
function drawCards() {
  const pw = G.cardKind === 'power'; deck = [];
  for (let i = 0; i < 40 && deck.length < 3; i++) { const c = pw ? powerCard() : levelCard(); if (!deck.some(d => d.key === c.key)) deck.push(c); }
  $('ctitle').textContent = pw ? `Round ${G.round} concluído!` : `Nível ${P.lvl - G.pend.filter(k => k === 'level').length + 1}!`;
  $('csub').textContent = pw ? 'Escolha um poder. Eles são gerados na hora e nunca acabam.' : TOUCH ? 'Escolha uma melhoria' : 'Escolha uma melhoria (teclas 1, 2 e 3)';
  $('clist').replaceChildren(...deck.map((c, i) => {
    const b = document.createElement('button'); b.className = 'card'; b.dataset.snd = 1; b.style.setProperty('--c', RAR[c.rar].c);
    b.innerHTML = `<span class="ic">${c.i}</span><b>${c.n}</b><span class="rar">${RAR[c.rar].n}</span><p>${c.d}</p>`;
    b.onclick = () => choose(i); return b;
  }));
  const r = $('btnReroll'); r.innerHTML = `${ico('dado')} Trocar cartas (${G.rerolls})`; r.disabled = !G.rerolls; r.style.opacity = G.rerolls ? 1 : .4;
}
function choose(i) {
  if (G.mode !== 'cards' || !deck[i]) return;
  snd('pick'); deck[i].f(); G.pend.shift(); $('cards').hidden = true; G.mode = 'play'; P.inv = Math.max(P.inv, .8); G.deal = 0;
  if (G.pend.length) openCards(); else if (countAfter) startCount();
}
$('btnReroll').onclick = () => { if (G.rerolls > 0) { G.rerolls--; G.deal = 0; dealCards(); snd('deal'); } };

/* ===== Atualização ===== */
const keys = {}, stick = { on: false, id: 0, x: 0, y: 0, dx: 0, dy: 0 };
function moveInput() {
  let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (stick.on) { x = stick.dx; y = stick.dy; }
  const m = Math.hypot(x, y); return m > 1 ? [x / m, y / m] : m < .12 ? [0, 0] : [x, y];
}
function dash() {
  if (G.mode !== 'play' || P.dashCd > 0) return;
  st.dash++; G.noDash = 0; P.dash = .17; P.dashCd = P.dashMax; snd('dash', 300, 900, .14, 'sine', .07); smoke(P.x, P.y + 18, { n: 5, r: 11, v: 70, t: .7, up: 6, c: '#b8ab95' }); trigger('dash');
}
function update(dt, mv = moveInput()) {
  G.t += dt;
  if (mv[0] || mv[1]) { const m = Math.hypot(...mv); P.fx = mv[0] / m; P.fy = mv[1] / m; P.walk += dt * 11; }
  const ease = 1 - Math.exp(-20 * dt); const pace = (P.spd + (P.sp && save.hero === 'barbaro' ? 45 : 0)) * (P.web > 0 ? .5 : 1); /* Fúria de Sangue: +45 */ P.vx += (mv[0] * pace - P.vx) * ease; P.vy += (mv[1] * pace - P.vy) * ease;
  if (P.dash > 0) { P.dash -= dt; P.x += P.fx * 860 * dt; P.y += P.fy * 860 * dt; bateBarril(P.x, P.y + 21, 24); }
  else { P.x += P.vx * dt; P.y += P.vy * dt; }
  avoidSolids(P, 11, 21, dt); P.atkT -= dt;
  const follow = 1 - Math.exp(-9 * dt); cam.x += (P.x + P.vx * .16 - cam.x) * follow; cam.y += (P.y + P.vy * .16 - cam.y) * follow;
  P.dashCd -= dt; P.inv -= dt; P.hurt -= dt; P.hp = Math.min(P.maxHp, P.hp + P.regen * dt); shake = Math.max(0, shake - dt * 30);
  buildGrid(); spawning(dt); moveEnemies(dt); if (G.mode !== 'play') return;
  for (const w of P.weapons) {
    const W = WEAPONS[w.id]; w.cd -= dt * (W.tick ? 1 : P.haste);
    if (w.cd <= 0) { if (W.tick) { w.cd = W.tick; W.hold(w); if (w.id === 'laser' && nearest(P.x, P.y, 420)) snd('laser'); if (w.id === 'corrente') { snd('chain'); if (HEROES[save.hero].weapon === w.id && P.atkT < -.1 && near(P.x, P.y, chainR(w)).length) { P.atkT = ATK_TIME; P.aimT = AIM_HOLD + ATK_TIME; } } } else if (enemies.length && hasTarget(w)) { w.cd = W.cd / Math.min(1.5, 1 + w.lv * .015); W.fire(w); if (WEAPON_SND[w.id]) snd(WEAPON_SND[w.id]); if (AIMED[w.id]) P.aimT = AIM_HOLD + ATK_TIME; if (w.id === HEROES[save.hero].weapon && P.atkT < -.1) P.atkT = ATK_TIME; } }
  }
  turnHero(dt, mv[0] || mv[1]);
  runPowers(dt); updateSpecial(dt);
  for (let i = timers.length; i--;) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
  updateTurrets(dt); moveShots(dt); updateFinal(dt); updateThreats(dt); updateVivos(dt); if (G.mode !== 'play') return; updateZones(dt); updateGems(dt); if (G.mode !== 'play') return; updateVfx(dt);
  for (const l of [fx, parts, texts]) for (let i = l.length; i--;) if ((l[i].t -= dt) <= 0) { l[i] = l[l.length - 1]; l.pop(); }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy *= .93; }
  for (const t of texts) t.y -= 42 * dt;
  enemies = enemies.filter(e => e.hp > 0);
  let over = fx.length - 90 * quality | 0; if (over > 0) fx = fx.filter(f => f.k === 'warn' || f.k === 'mark' || over-- <= 0); // avisos de ataque nunca somem
  if (G.rest > 0) { if ((G.rest -= dt) <= 0) nextRound(); }
  else if (G.rk >= G.quota) { G.rest = 1.6; G.rerolls++; G.pend.push('power'); gainCoins(2 + G.round); P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .15); }
  updateEvents(dt); updateMissao(dt); updateTesouro(dt); dicaBarril(); if (G.pend.length && G.mode === 'play') openCards();
}
function moveEnemies(dt) {
  const far = Math.hypot(VW, VH) / 2 + 320, f = .9 ** (dt * 60);
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (e.dotT > 0) { e.dotT -= dt; e.dtk = (e.dtk || 0) + dt; if (e.dtk > .5) { e.dtk = 0; damage(e, e.dot * .5, e.dotS); if (e.hp <= 0) continue; if (e.dotT <= 0) e.dot = 0; } }
    e.hit -= dt; e.slow -= dt; e.atkT -= dt;
    let dx = P.x - e.x, dy = P.y - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; e.left = dx < 0;
    if (G.stop > 0 && !e.boss) continue; // Tempo Parado
    let sp = e.spd * (e.slow > 0 ? (e.boss ? .8 : .45) : 1);
    if (e.boss) sp = bossAI(e, dt, dx, dy, d, sp);
    else if (e.shoot) { if (d < 270) sp *= d < 190 ? -.6 : 0; if ((e.st -= dt) <= 0 && d < 430) { e.st = e.shoot; e.atkT = .55; foe(e.x, e.y, Math.atan2(dy, dx), 165, e.dmg, '#ff62d6', e); } }
    else if (FOE_AI[e.type] && !(e.post && !e.post.wake)) { sp = FOE_AI[e.type](e, dt, dx, dy, d, sp); if (G.mode !== 'play') return; if (e.hp <= 0) continue; }
    if (e.boss && e.charge > 0) { dx = e.cx; dy = e.cy; }
    if (e.post && onPost(e)) sp = 0;
    if (e.root > 0) { e.root -= dt; sp = 0; e.kx = e.ky = 0; }
    if (sp > 0 && !e.boss && e.type !== 'bat') { const v = rota(e); if (v) [dx, dy] = v; } // contorna obstáculos
    if (e.spr.beast) turnBeast(e, dt, dx, dy, sp); else turnFoe(e, dt, dx, dy, d, sp);
    e.x += (dx * sp + e.kx) * dt; e.y += (dy * sp + e.ky) * dt; e.kx *= f; e.ky *= f;
    const mates = grid.get(e.cell);
    if (mates && !e.boss) for (let i = 0, n = Math.min(mates.length, 7); i < n; i++) { const o = mates[i]; if (o === e) continue; const ox = e.x - o.x, oy = e.y - o.y, q = ox * ox + oy * oy, m = (e.r + o.r) * .8; if (q < m * m && q > .01) { const s = Math.sqrt(q), u = (m - s) / s * .12; e.x += ox * u; e.y += oy * u; if (!o.boss && !o.elite && e.kx * e.kx + e.ky * e.ky > 14400) { o.kx += e.kx * dt * 5; o.ky += e.ky * dt * 5; } } }
    if (!e.boss && e.type !== 'bat') avoidSolids(e, Math.min(e.r * .8, 13), e.r * 1.35, dt); // até 13: os grandes também passam pela abertura das ruínas
    if (d < e.r + 34 && e.atkT < -.3) { e.atkT = .55; if (!e.boss) snd('golpe'); }
    if (!e.leap && bodyTouch(e)) { hurt(e.dmg, e, touchBlow(e)); if (G.mode !== 'play') return; }
    else if (d > far && !e.boss && !(e.post && !e.post.wake)) [e.x, e.y] = spawnPos(Math.atan2(P.fy, P.fx) + rand(-1.2, 1.2));
  }
}
function foe(x, y, a, v, dmg, c, who = G.boss) { if (who === G.boss) { bossSnd('shot', 'magia'); if (who) who.quiet = 0; } else snd('magia'); if (foeShots.length < 260) foeShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg, c, who, t: 5 }); }
function bossAI(e, dt, dx, dy, d, sp) {
  keepShooting(e, dt);
  if (e.boss.arena) return finalAI(e, dt, dx, dy, d, sp);
  return rageAI(e, dt, d, sp);
}
function moveShots(dt) {
  for (const s of shots) {
    s.life -= dt; if (s.fn) s.fn(s, dt);
    if (s.home) { if (!s.tg || s.tg.hp <= 0) s.tg = nearest(s.x, s.y, 460); if (s.tg) { const a = Math.atan2(s.tg.y - s.y, s.tg.x - s.x), k = Math.min(1, s.home * dt); s.vx += (Math.cos(a) * 420 - s.vx) * k; s.vy += (Math.sin(a) * 420 - s.vy) * k; } }
    if (s.back && s.life < s.m * .55) { if (!s.turn) { s.turn = true; s.hits.clear(); splitStar(s); } const a = Math.atan2(P.y - s.y, P.x - s.x); s.vx += Math.cos(a) * 1500 * dt; s.vy += Math.sin(a) * 1500 * dt; if (Math.hypot(P.x - s.x, P.y - s.y) < 26) s.life = 0; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    for (const e of shotHits(s, dt)) {
      if (s.hits.has(e)) continue; s.hits.add(e);
      if (s.blast) { boom(s.x, s.y, s.blast, s.dmg, { c: s.c, el: s.el, src: s.src, kb: 60, noTrigger: s.noTrigger }); s.life = 0; break; }
      hit(e, s.dmg, { kb: s.kb, el: s.el, src: s.src, noTrigger: s.noTrigger, shot: 1, x: s.x - s.vx * .05, y: s.y - s.vy * .05 });
      if (s.pierce-- <= 0) { s.life = 0; break; }
    }
  }
  shots = shots.filter(s => s.life > 0);
  if (G.stop > 0) return; for (const s of foeShots) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; foeTrail(s, dt); if (P.dash <= 0 && (heroHit(s.x, s.y) || heroHit(s.x - s.vx * dt / 2, s.y - s.vy * dt / 2))) { s.t = 0; foeBurst(s); hurt(s.dmg, s.who, 'tiro'); if (G.mode !== 'play') return; } }
  foeShots = foeShots.filter(s => s.t > 0);
}
function updateZones(dt) {
  for (const z of zones) {
    z.t -= dt; z.tick -= dt; if (z.mv) z.mv(z, dt); const go = z.tick <= 0; if (go) z.tick = .35;
    if (go || z.pull) for (const e of near(z.x, z.y, z.r)) {
      if (z.pull && !e.boss) { const d = Math.hypot(z.x - e.x, z.y - e.y) || 1; if (d > 8) { e.x += (z.x - e.x) / d * z.pull * dt; e.y += (z.y - e.y) / d * z.pull * dt; } }
      if (go) hit(e, z.dmg, { el: z.el, src: z.src, noTrigger: 1 });
    }
  }
  zones = zones.filter(z => z.t > 0);
}
function updateGems(dt) {
  for (const g of gems) {
    const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy) || 1;
    if (g.vz || g.z > 0) fall(g, dt, .45);
    if (d < P.magnet) g.pull = true;
    if (g.pull) { g.sp = Math.min(900, g.sp + 1300 * dt); g.x += dx / d * Math.min(d, g.sp * dt); g.y += dy / d * Math.min(d, g.sp * dt); }
    if (d < 20) { if (g.k !== 'chest') g.v = g.v || 1; g.got = true; collect(g); }
  }
  gems = gems.filter(g => !g.got);
}
function collect(g) {
  if (g.k === 'xp') {
    P.xp += g.v * XP * P.wis; snd('xp', 900, 1400, .05, 'sine', .025, .04);
    while (P.xp >= P.need) { P.xp -= P.need; P.lvl++; P.need = Math.round(6 + P.lvl * 5 + P.lvl ** 1.9 * .55); G.pend.push('level'); }
  } else if (g.k === 'coin') { gainCoins(g.v); snd('coin', 1000, 1600, .08, 'square', .025); }
  else if (g.k === 'heart') { st.hearts++; snd('heal'); P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .25); fx.push({ k: 'puff', x: P.x, y: P.y, t: .3, m: .3, c: '#ff7a92' }); texts.push({ x: P.x, y: P.y - 28, s: '+' + fmt(P.maxHp * .25) + ' vida', t: .9, c: '#7dff8a', z: 20 }); }
  else if (g.k === 'chest') openChest(g.v);
  else { snd('magnet'); for (const o of gems) o.pull = true; }
}

/* ===== Desenho ===== */
const cv = $('cv'); let g = cv.getContext('2d', { alpha: false }); let quality = 1, W = 0, H = 0, // quality cai sozinha em aparelhos lentos
  S = 1, VW = 800, VH = 600;
function resize() {
  const d = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 1.75) * (.5 + quality / 2); W = innerWidth || W || 800; H = innerHeight || H || 600; cv.width = W * d; cv.height = H * d; refaz = true;
  S = clamp(Math.min(W, H) / 600, .55, 1.6); VW = W / S; VH = H / S; S *= d;
}
addEventListener('resize', resize); resize();
const lit = (c, x, y, r) => g.drawImage(glow(c), x - r, y - r, r * 2, r * 2);
function drawSprite(s, x, y, k, flip, white, squash = 0, anim) {
  if (s.sheet) return drawAnim(s, x, y, k, flip, white, anim || ['idle', 0]);
  const z = s.size * k; g.save(); g.imageSmoothingEnabled = false; g.translate(x, y + z * .4); g.scale(flip ? -1 - squash : 1 + squash, 1 - squash);
  g.drawImage(white ? s.hit : s.img, -z / 2, -z * .9, z, z); g.restore();
}
function shadow(x, y, r) { g.fillStyle = '#0004'; g.beginPath(); g.ellipse(x, y, r, r * .4, 0, 0, TAU); g.fill(); }
const cellHash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
/** Pinta os efeitos do herói na camada de brilho; fxEnd copia essa camada para a tela. */
function pintaFx() {
  const seen = (o, m = 60) => Math.abs(o.x - cam.x) < VW / 2 + m && Math.abs(o.y - cam.y) < VH / 2 + m;
  fxBegin(); drawHeld(false); for (const s of shots) if (seen(s)) drawShot(s); for (const f of fx) if (f.k === 'mark') drawMeteor(f); else if (f.see && f.k !== 'warn' && f.k !== 'puff' && f.k !== 'cura' && seen(f.x === undefined ? P : f, f.k === 'bolt' ? 400 : f.r)) drawFx(f);
  drawRainRocks(); drawHitFx(); drawSparks();
}
function render() {
  if (!P) cam.x += .5;
  const q = calm ? 0 : shake;
  g.setTransform(S, 0, 0, S, cv.width / 2 - (cam.x + rand(-q, q)) * S, cv.height / 2 - (cam.y + rand(-q, q)) * S);
  drawGround(); if (!P) return; drawFauna(); drawDecals(); drawHeldShadows(); drawSplashes(); drawLamps();
  fxRoom(); const seen = (o, m = 60) => Math.abs(o.x - cam.x) < VW / 2 + m && Math.abs(o.y - cam.y) < VH / 2 + m;
  for (const z of zones) if (seen(z, z.r)) drawZone(z);
  drawMissao(); drawTesouro(); drawSpec('chao'); drawWebs();
  for (const o of gems) if (seen(o)) drawGem(o);
  for (const f of fx) if (f.k === 'mark' || f.k === 'warn') drawFx(f);
  drawBodies();
  const list = enemies.filter(e => seen(e, e.boss ? 220 : 90)); list.push(P, ...cityList(), ...propsNow, ...turrets, ...allies); if (G.ev?.x !== undefined && seen(G.ev, 90)) list.push(G.ev); if (G.tes && seen(G.tes, 90)) list.push(G.tes); const pd = depth(P), ordem = e => e.max && !e.boss && Math.abs(e.x - P.x) < 60 && Math.abs(e.y - P.y) < 70 ? Math.min(depth(e), pd - .01) : depth(e); list.sort((a, b) => ordem(a) - ordem(b)); // quem cerca o herói não o esconde
  drawSmoke(); pintaFx(); fxEnd(.8); g.globalCompositeOperation = 'source-over'; // efeitos por baixo: os inimigos ficam sempre à vista
  for (const e of list) {
    if (e === P) { drawPlayer(); continue; } if (e.bld) { drawBuilding(e); continue; } if (e.prop) { drawProp(e); continue; } if (e.tur) { drawTurret(e); continue; } if (e.ally) { drawAlly(e); continue; } if (e.evento) { drawEvento(e); continue; }
    if (e.spr.beast) { if (e.boss.arena) continue; drawBeast(e); if (e.slow > 0 || e.dotT > 0) drawStatus(e); continue; }
    shadow(e.x, e.y + e.r * 1.35, e.r);
    if (e.elite) { g.strokeStyle = '#ffc93c'; g.lineWidth = 3; g.beginPath(); g.ellipse(e.x, e.y + e.r * 1.3, e.r * 1.3, e.r * .55, 0, 0, TAU); g.stroke(); }
    const step = Math.sin(G.t * e.spd * .13 + e.ph);
    if (e.spr.foe) drawFoe(e); else drawSprite(e.spr, e.x, e.spr.sheet ? e.y : e.y - Math.abs(step) * 3, e.size, e.left, e.hit > 0, step * .07 + (e.hit > 0 ? .14 : 0), e.spr.sheet && foeAnim(e));
    if (e.slow > 0 || e.dotT > 0) drawStatus(e);
    if (e.elite) { g.fillStyle = '#300'; g.fillRect(e.x - 22, e.y - e.r * 2, 44, 5); g.fillStyle = '#ffc93c'; g.fillRect(e.x - 22, e.y - e.r * 2, 44 * Math.max(0, e.hp / e.max), 5); }
  }
  drawDrops(); drawNight(); drawFinal(); drawRainMarks(); drawThreats(); drawVivos(); drawFoeMarks();
  g.globalCompositeOperation = 'lighter';
  drawHeld(true); drawSpec('meio'); fxEnd(.38); // a mesma pintura, bem fraca, por cima: dá para ver o golpe sem cobrir ninguém
  g.globalCompositeOperation = 'source-over';
  for (const p of parts) { g.fillStyle = p.c; g.fillRect(p.x - p.z / 2, p.y - p.z / 2, p.z, p.z); }
  drawLife(); drawWeather(); drawFoeShots(); if (showHit) drawHitboxes();
  g.save(); drawFade(); g.restore();
  g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.5;
  for (const t of texts.slice(TOUCH ? -14 : -40)) { g.globalAlpha = Math.min(1, t.t * 3); g.font = `900 ${t.z}px "Trebuchet MS",sans-serif`; g.strokeText(t.s, t.x, t.y); g.fillStyle = t.c; g.fillText(t.s, t.x, t.y); }
  g.globalAlpha = 1; setaTesouro(setaMissao(drawEventHint()));
  if (stick.on) { g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.globalAlpha = .35; g.fillStyle = '#fff'; g.beginPath(); g.arc(stick.x, stick.y, 52, 0, TAU); g.fill(); g.globalAlpha = .8; g.beginPath(); g.arc(stick.x + stick.dx * 42, stick.y + stick.dy * 42, 22, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (P.hurt > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = P.hurt * .9; g.fillStyle = '#c00'; g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = 1; }
}
function drawPlayer() {
  shadow(P.x, P.y + 21, 14); g.globalAlpha = 1; g.beginPath(); g.ellipse(P.x, P.y + 21, 24, 10.5, 0, 0, TAU); g.fillStyle = '#ffffff3a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.stroke(); corpoHeroi();
}
function corpoHeroi(k = 1) {
  g.globalAlpha = k * (P.inv > 0 && P.hurt <= 0 && Math.floor(G.t * 14) % 2 ? .6 : 1);
  const S0 = HERO_SPR[save.hero]; if (S0.sheet) drawHero(S0, P.x, P.y - P.lift, heroPose(), P.hurt > .15); else if (S0.img) drawSprite(S0, P.x, P.y - Math.abs(Math.sin(P.walk)) * 3, 1, P.side < 0, P.hurt > .15, Math.sin(P.walk) * .04); g.globalAlpha = 1;
}
/** Herói de novo e barra de vida: desenhados por cima do cenário, para nunca sumir atrás de um arbusto. */
function drawLife() {
  corpoHeroi(.75); // o herói aparece por cima dos golpes, dos inimigos e até das árvores
  g.fillStyle = INK; g.fillRect(P.x - 23, P.y + 29, 46, 8); g.fillStyle = P.hp < P.maxHp * .3 ? '#ff4a4a' : '#46e05a'; g.fillRect(P.x - 21, P.y + 31, 42 * clamp(P.hp / P.maxHp, 0, 1), 4);
}
function drawFx(f) {
  const k = f.t / f.m, u = 1 - k;
  if (REAL[f.k]) { REAL[f.k](f, k, u); g.globalAlpha = 1; return; }
  if (f.k === 'snake') drawSnake(f, k, u);
  else if (f.k === 'mark') { const r = f.r * (.55 + .45 * Math.min(1, u * 2.5)); g.save(); g.translate(f.x, f.y); g.rotate(G.t * 1.6 + f.x); g.globalAlpha = .4 + .5 * u; g.drawImage(runeTex(f.c), -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = .35 * u; lit(f.c, f.x, f.y, f.r * u); }
  else if (f.k === 'warn') { g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.globalAlpha = .35; g.fillStyle = f.c; g.fillRect(0, -34, f.r * Math.min(1, u * 2), 68); g.restore(); }
  g.globalAlpha = 1;
}

/* ===== Interface ===== */
const SHOW_POW = TOUCH ? 4 : 10; // no celular, os ícones não podem cobrir o jogo
let slotsDirty = true; const uiCache = {};
const put = (id, v) => { if (uiCache[id] !== v) { uiCache[id] = v; $(id).textContent = v; } };
function hud() {
  $('xpfill').style.width = clamp(P.xp / P.need, 0, 1) * 100 + '%'; put('lvl', P.lvl); put('round', 'Round ' + G.round + (G.won || G.round > FINAL_ROUND ? ' · Infinito' : '/' + FINAL_ROUND));
  put('quota', G.rest > 0 ? 'Concluído!' : G.isBoss ? 'Derrote o chefe' : `${Math.min(G.rk, G.quota)} / ${G.quota} inimigos`);
  $('qfill').style.width = (G.boss ? 1 - G.boss.hp / G.boss.max : Math.min(1, G.rk / G.quota)) * 100 + '%';
  put('kills', fmt(G.kills)); put('coins', fmt(G.coins)); put('time', clock(G.t));
  $('bossbar').hidden = !G.boss; if (G.boss) { put('bossname', G.boss.name + (G.boss.phase === 2 && !G.boss.boss.arena ? ' · Fúria' : '')); $('bossbar').classList.toggle('three', !!G.boss.boss.arena); $('bossfill').style.width = Math.max(0, G.boss.hp / G.boss.max) * 100 + '%'; }
  $('dashfill').style.height = clamp(P.dashCd / P.dashMax, 0, 1) * 100 + '%';
  hudSpecial(); hudMissao();
  if (slotsDirty) { slotsDirty = false; $('slots').innerHTML = P.weapons.map(w => `<div class="slot${combo(comboOf(w.id)[0]) ? ' mixed' : ''}" style="--c:${stars(w) ? '#ffb62e' : '#8fa3cc'}">${WEAPONS[w.id].i}<b>${w.lv}</b></div>`).join('') + P.powers.slice(-SHOW_POW).map(p => `<div class="slot" style="--c:${RAR[p.rar].c}">${powIco(p)}<b>${p.lv}</b></div>`).join('') + (P.powers.length > SHOW_POW ? `<div class="slot">+${P.powers.length - SHOW_POW}</div>` : ''); }
}
function banner(a, b) { const e = $('banner'); e.innerHTML = `${a}<small>${b}</small>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function buildHtml() {
  return `<b>Atributos</b><br>Dano ${pct(P.might)} · Vel. de ataque ${pct(P.haste)} · Área ${pct(P.area)} · Crítico ${pct(P.crit)} ×${dec(P.critD.toFixed(1))}<br>Vida ${Math.min(Math.ceil(P.hp), Math.round(P.maxHp))}/${Math.round(P.maxHp)} · Regeneração ${dec(P.regen.toFixed(1))}/s · Armadura ${Math.round(P.armor)}<br><br><b>Especial${TOUCH ? '' : ' (tecla E)'}</b><br>${ico('sp_' + save.hero, spec().c)} ${spec().n}: ${spec().d}<br><br><b>Armas (${P.weapons.length} de ${MAX_WEAPONS})</b><br>${P.weapons.map(w => `${WEAPONS[w.id].i} ${weaponName(w)} · nível ${w.lv}${isMain(w) && G.round > 1 ? ` · arma do herói: +${pct(mainBonus())} de dano` : ''}`).join('<br>')}<br><br>${comboHtml()}<b>Poderes (${P.powers.length})</b><br>${P.powers.map(p => `${powIco(p)} <span style="color:${RAR[p.rar].c}">${p.name}</span> · nível ${p.lv}<br><small>${powerDesc(p)}</small>`).join('<br>') || 'Conclua um round para ganhar o primeiro.'}`;
}
function setPause(on) {
  if (on && (G.mode === 'play' || G.mode === 'conta')) { stopCount(); G.mode = 'pause'; saveRun(); $('build').innerHTML = buildHtml(); placeOptions($('btnQuit')); $('pause').hidden = false; snd('open'); }
  else if (!on && G.mode === 'pause') { $('pause').hidden = true; snd('close'); startCount(); }
}
/** Guarda moedas e recorde pagando só a diferença desde a última vez (negativa se gastou no mercador): fechar a página não perde a partida. */
function settle() {
  const v = G.coins - (G.paid || 0); G.paid = G.coins; save.coins += v; st.coins += v;
  save.best = Math.max(save.best, G.round); save.bestKills = Math.max(save.bestKills, G.kills); saveRun(); // junto com as moedas, para nenhuma ser paga duas vezes
}
function gameOver() {
  if (G.mode === 'over') return; G.mode = 'over'; dropRun(); stopCount(); stick.on = false; $('pause').hidden = true;
  for (const o of gems) if (o.k === 'chest') { o.got = true; openChest(o.v); } gems = gems.filter(o => !o.got); // baú que ficou no chão não se perde
  const rec = G.round > G.best0; settle(); st.runs++; checkConq(); const feats = lateConq(); store();
  const name = id => id === 'barril' ? ico('bomba', '#ff8a4a') + ' Barris explosivos' : id === 'evento' ? ico('c_cadente', '#ff7a3a') + ' Chuva de meteoros' : id === 'especial' ? ico('sp_' + save.hero, spec().c) + ' ' + spec().n : WEAPONS[id] ? WEAPONS[id].i + ' ' + weaponName(P.weapons.find(w => w.id === id) || { id, lv: 1 }) : (p => p ? powIco(p) + ' ' + p.name : 'Outros')(P.powers.find(p => p.id === id));
  const top = Object.entries(G.dmg).sort((a, b) => b[1] - a[1]).slice(0, 8), mx = top[0]?.[1] || 1;
  $('result').innerHTML = defeatHtml() + `<b style="font-size:20px">Round ${G.round}${rec ? ' · Novo recorde!' : ''}</b><br>${ico('caveira')} ${fmt(G.kills)} abates · ${ico('tempo')} ${clock(G.t)} · nível ${P.lvl}${G.misF ? ` · ${G.misF} ${G.misF > 1 ? 'missões' : 'missão'}` : ''} · ${ico('moeda', '#ffd347')} +${fmt(G.coins)}${feats}${G.found.length ? '<br><br><b>Equipamentos encontrados</b><br>' + G.found.map(i => `${gearIcon(i)} <span style="color:${RAR[i.r].c}">${i.n}</span> · ${RAR[i.r].n}`).join('<br>') : ''}<br><br><b>Dano causado</b>` + top.map(([id, d]) => `<div class="row"><span>${name(id)}</span><span>${fmt(d)}</span><div class="dbar"><i style="width:${d / mx * 100}%"></i></div></div>`).join('');
  $('over').querySelector('h2').textContent = G.won && P.hp > 0 ? 'Vitória!' : 'Fim da partida'; $('over').hidden = false; snd('over', 400, 50, 1, 'sawtooth', .08);
}
const PERMA = [
  { id: 'might', n: 'Poder', i: '⚔️', d: '+6% dano', fn: (p, l) => p.might += .06 * l }, { id: 'hp', n: 'Vitalidade', i: '❤️', d: '+12 vida', fn: (p, l) => p.maxHp += 12 * l },
  { id: 'haste', n: 'Agilidade', i: '⏩', d: '+3% ataque', fn: (p, l) => p.haste += .03 * l }, { id: 'armor', n: 'Defesa', i: '🛡️', d: '+3 armadura', fn: (p, l) => p.armor += 3 * l },
  { id: 'greed', n: 'Ganância', i: '💰', d: '+10% moedas', fn: (p, l) => p.greed += .1 * l }, { id: 'wis', n: 'Estudo', i: '📖', d: '+4% experiência', fn: (p, l) => p.wis += .04 * l },
];
/** Melhorias permanentes de um herói: cada um tem as suas, pagas à parte. As moedas são de todos. */
const upDe = id => save.ups[id] || (save.ups[id] = {});
const upTotal = id => Object.values(save.ups[id] || {}).reduce((a, b) => a + b, 0);
const permaCost = l => Math.round(30 * 1.32 ** l);
function showMenu() {
  G.mode = 'menu'; P = null; letSleep(); $('hud').hidden = $('over').hidden = $('pause').hidden = $('cards').hidden = $('gear').hidden = $('conq').hidden = $('shop').hidden = $('combos').hidden = true; $('title').hidden = $('config').hidden = true; $('menu').hidden = false; stopCount(); runButton(); gearBadge();
  $('best').textContent = save.best ? `Recorde: round ${save.best} · ${fmt(save.bestKills)} abates${save.wins ? ` · ${save.wins} ${save.wins > 1 ? 'vitórias' : 'vitória'}` : ''}` : 'Sobreviva à horda e derrote Azgaroth no round 30.';
  $('bank').innerHTML = ico('moeda', '#ffd347') + ' ' + fmt(save.coins);
  $('spinfo').innerHTML = specLine(save.hero); $('heroes').replaceChildren(...Object.entries(HEROES).map(heroButton)); conqBadge();
  $('permaN').textContent = 'Melhorias: ' + HEROES[save.hero].name; const up = upDe(save.hero);
  $('perma').replaceChildren(...PERMA.map(u => { const l = up[u.id] || 0, c = permaCost(l), b = document.createElement('button'); b.className = 'perma'; b.disabled = save.coins < c; b.innerHTML = `${u.i} ${u.n} ${l}<small>${u.d}</small><u>${ico('moeda')} ${fmt(c)}</u>`; b.dataset.snd = 1; b.onclick = () => { snd('buy'); save.coins -= c; up[u.id] = l + 1; store(); showMenu(); }; return b; }));
}
/** Tela inicial: nome do jogo, Jogar e Configurar. Jogar leva à escolha do herói (showMenu). */
function showTitle() { askHero = null; showMenu(); $('menu').hidden = true; $('title').hidden = false; }
/** As opções são um bloco só, que muda de lugar entre a tela Configurar e a pausa. */
function placeOptions(next) { next.before($('opts')); syncVolume(); }
function showConfig() { $('title').hidden = true; $('config').hidden = false; placeOptions($('config').querySelector('h2:nth-of-type(2)')); $('config').scrollTop = 0; }
function play(run) { wakeAudio(); keepAwake(); $('menu').hidden = $('over').hidden = true; $('hud').hidden = false; for (const k in uiCache) delete uiCache[k]; slotsDirty = true; if (save.fx === 'auto') { fxTop = 1; drops0 = 0; setFx(1); } newGame(run?.v ? run : null); }
const muteLabel = () => $('btnMute').innerHTML = save.mute ? ico('mudo') + ' Som desligado' : ico('som') + ' Som ligado';
const toggleMute = () => { save.mute = !save.mute; store(); muteLabel(); applyVolume(); };
const FX = { auto: 'Automáticos', alto: 'Altos', baixo: 'Leves' };
function applyFx() { fxTop = 1; quality = save.fx === 'baixo' ? .4 : 1; $('btnFx').innerHTML = ico('fumaca') + ' Efeitos visuais: ' + FX[save.fx]; resize(); }
const GLOW = { suave: ['Suave', .68], medio: ['Médio', .84], forte: ['Forte', 1] };
const glowLabel = () => $('btnGlow').innerHTML = ico('lampada') + ' Brilho dos poderes: ' + (GLOW[save.glow] || GLOW.suave)[0];
$('btnGlow').onclick = () => { const k = Object.keys(GLOW); save.glow = k[(k.indexOf(save.glow || 'suave') + 1) % 3]; store(); glowLabel(); };
$('btnFx').onclick = () => { const k = Object.keys(FX); save.fx = k[(k.indexOf(save.fx) + 1) % 3]; store(); applyFx(); };
$('btnPlay').onclick = $('btnAgain').onclick = play; $('btnMenu').onclick = $('btnStart').onclick = () => { showMenu(); $('menuBody').scrollTop = 0; }; $('btnTitle').onclick = $('btnConfigBack').onclick = showTitle; $('btnConfig').onclick = showConfig; $('btnPause').onclick = () => setPause(true); $('btnResume').onclick = () => setPause(false);
$('btnQuit').onclick = gameOver; $('btnGo').onclick = resumeRun; $('btnLeave').onclick = () => { settle(); store(); showTitle(); }; $('btnMute').onclick = toggleMute; $('btnDash').onpointerdown = e => { e.preventDefault(); dash(); };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if (k === ' ' && G.mode === 'play') { e.preventDefault(); if (!e.repeat) dash(); }
  if (k === 'e' && !e.repeat) especial();
  if (k.startsWith('arrow') && G.mode === 'play') e.preventDefault();
  if (e.repeat) return;
  if (k === 'escape' && !($('menu').hidden && $('config').hidden)) showTitle();
  if (k === 'enter' && !$('title').hidden && document.activeElement === document.body) { e.preventDefault(); $('btnStart').click(); }
  if (k === 'p' || k === 'escape') setPause(G.mode === 'play' || G.mode === 'conta'); if (k === 'm') toggleMute(); if (k === 'h') showHit = !showHit;
  if (G.mode === 'cards' && '123'.includes(k)) choose(k - 1);
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
const loseFocus = () => { for (const k in keys) keys[k] = false; stick.on = false; setPause(true); };
addEventListener('blur', loseFocus); document.addEventListener('visibilitychange', () => document.hidden && loseFocus());
addEventListener('pagehide', () => { if (P && G.mode !== 'over' && G.mode !== 'menu') { settle(); store(); } });
cv.addEventListener('pointerdown', e => { if (G.mode !== 'play' && G.mode !== 'conta' || stick.on) return; stick.on = true; stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ } });
cv.addEventListener('pointermove', e => { if (!stick.on || e.pointerId !== stick.id) return; moveStick(e.clientX, e.clientY); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === stick.id) stick.on = false; });
addEventListener('contextmenu', e => e.preventDefault());

/* ===== Laço principal ===== */
let last = 0, slowness = 16;
function frame(t) {
  requestAnimationFrame(frame); // antes de tudo: um erro não congela o jogo
  if (TOUCH && t - last < 9.5) return; // tela de 120 Hz: 60 quadros por segundo bastam e gastam metade
  try { step(t); } catch (e) { console.error(e); g = cv.getContext('2d'); resize(); } // resize zera o estado do desenho
}
/** Efeitos automáticos: baixa um degrau em menos de um segundo de lentidão e volta aos poucos quando sobra folga. */
let fxTop = 1, smooth = 0, drops0 = 0; // depois de três quedas, para de tentar voltar
function tuneFx(gap) {
  const low = TOUCH ? .2 : .4; slowness += (Math.min(gap, 90) - slowness) * .05; smooth = slowness < 18.5 ? smooth + gap : 0;
  if (slowness > (TOUCH ? 20.5 : 23) && quality > low) { const q = Math.max(low, +(quality - .2).toFixed(1)); fxTop = ++drops0 < 4 ? q + .2 : q; setFx(q); }
  else if (smooth > 15000 && quality < fxTop) setFx(+(quality + .2).toFixed(1));
}
function setFx(q) { quality = q; slowness = 17; smooth = 0; resize(); }
function step(t) {
  const gap = t - last, real = clamp(gap / 1000 || 0, 0, .034), dt = G.slow > 0 ? real * .35 : real; last = t; if (G.slow > 0) G.slow -= real;
  if (save.fx === 'auto' && G.mode === 'play' && gap < 250) tuneFx(gap);
  if (G.mode === 'play') update(dt);
  if (G.mode === 'play') { updateNight(dt); updateWeather(dt); }
  tickRun(real); tickConq(real); updateMusic(real);
  adianta(); if (cenaParada()) return;
  render(); if (P) hud();
}
Object.assign(WEAPONS, NEW_WEAPONS); Object.assign(HEROES, NEW_HEROES);
for (const k in WEAPONS) WEAPONS[k].i = ico(k, WEAPONS[k].c);
for (const k in ELEM) ELEM[k].i = ico('e_' + k, ELEM[k].c);
[['forca', '#ff9d5c'], ['frenesi', '#ffe95c'], ['area', '#6fb7ff'], ['vida', '#ff5b70'], ['regen', '#7ee06a'], ['olho', '#ffb35c'], ['golpe', '#ff7a4a'], ['veloz', '#d6a26a'], ['escudo', '#a9c4e6'], ['ima', '#7fd4ff'], ['livro', '#c79bff'], ['trevo', '#6fe07a']].forEach((v, i) => STATS[i].i = ico(...v));
[['forca', '#ff9d5c'], ['vida', '#ff5b70'], ['frenesi', '#ffe95c'], ['escudo', '#a9c4e6'], ['saco', '#ffd347'], ['livro', '#c79bff']].forEach((v, i) => PERMA[i].i = ico(...v));
for (const e of document.querySelectorAll('[data-ico]')) e.insertAdjacentHTML('afterbegin', ico(e.dataset.ico, e.dataset.cor));
loadArt().then(() => { setupRealFx(); setupArmas(); setupArmas2(); setupItens(); setupEspeciais(); setupHerois(); setupCombos(); setupEventos(); setupToque(); setupVolume(); setupGear(); setupFinal(); setupNovos(); encheFila(); muteLabel(); glowLabel(); applyFx(); $('load').remove(); showTitle(); requestAnimationFrame(frame); });
