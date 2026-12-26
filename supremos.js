'use strict';
/* Duelos: só o herói e o chefe, numa arena sem horda e sem obstáculos. Usam as fases e a arena do chefe final (final.js).
   No round 23 e, depois de Azgaroth (30), a cada 10 rounds vem um rival sorteado, cada vez mais forte.
   Todo golpe aparece antes no chão e tem saída; a dificuldade vem do ritmo e dos golpes em sequência. */
const DUEL_ROUND = 23;
const VAZIO_PLAN = [['corte', 'dash', 'giro', 'ondas'], ['sombra', 'ondas', 'corte', 'laminas', 'dash'], ['sombra', 'giro', 'laminas', 'dash', 'ondas', 'corte']];
/* Quem são os três rivais de duelo. Qual deles aparece em cada round é sorteado a cada partida; a força vem do round (DEGRAU). */
const DUELOS = [
  { spr: 'vazio', name: 'Cavaleiro do Vazio', c: '#a06bff', el: 'sombra', spd: 84, plan: VAZIO_PLAN, roar: ['A lâmina despertou!', 'O vazio tomou conta dele!'] },
  { spr: 'olho', name: 'Olho do Abismo', c: '#e04ad0', el: 'sombra', spd: 58, roar: ['O Olho viu você!', 'O Abismo se abriu!'],
    plan: [['raio', 'cacada', 'spiral', 'piscar'], ['grade', 'raio', 'piscar', 'cacada', 'rings'], ['raio', 'grade', 'rings', 'piscar', 'cacada', 'spiral']] },
  { spr: 'serafim', name: 'Serafim Caído', c: '#ffd061', el: 'fogo', spd: 70, roar: ['Seis asas, um só castigo!', 'O julgamento começou!'],
    plan: [['lancas', 'rings', 'dash', 'julgamento'], ['roda', 'lancas', 'julgamento', 'penas', 'dash'], ['julgamento', 'roda', 'penas', 'lancas', 'dash', 'rings']] },
];
/* Força do duelo: round 23 e depois 40, 50 e 60 de cada volta.
   hp: vezes a vida base; bite: menor e maior dano de cada golpe, em partes da vida máxima; pace: segundos entre golpes por fase */
const DEGRAU = [
  { hp: 3.6, least: 11, bite: [.12, .32], pace: [2.2, 1.9, 1.6], coins: 300 },
  { hp: 6, least: 16, bite: [.15, .36], pace: [2.1, 1.75, 1.45], coins: 900 },
  { hp: 7, least: 18, bite: [.17, .4], pace: [1.8, 1.5, 1.2], coins: 1300 },
  { hp: 8.5, least: 21, bite: [.2, .44], pace: [1.8, 1.5, 1.2], coins: 2000 },
].map(d => ({ arena: true, duel: true, ...d }));
/** Ordem dos rivais em cada volta (0 = o do round 23), sem repetir o último. */
function rivais(volta) {
  if (!G?.seed) return volta ? [DUELOS[1], DUELOS[0], DUELOS[2]] : DUELOS; // partida guardada antes do sorteio
  const l = DUELOS.map((d, k) => [cellHash(G.seed * 1.7 + k * 5.1, volta * 4.3 + 9), d]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
  if (volta) { const antes = rivais(volta - 1)[volta === 1 ? 0 : 2]; if (antes === l[0]) [l[0], l[1]] = [l[1], l[0]]; } return l;
}
/** Qual duelo acontece neste round; o quarto da volta é Azgaroth de novo (70, 110...). */
function duelFor(r) {
  if (r === DUEL_ROUND) return { ...DEGRAU[0], ...rivais(0)[0] };
  if (r <= FINAL_ROUND || r % 10) return null; const n = r / 10 - 4, i = n % 4; return i < 3 ? { ...DEGRAU[i + 1], ...rivais(Math.floor(n / 4) + 1)[i] } : null;
}
/** Voltas completas pelos supremos: cada uma dá uma estrela. */
const lapOf = r => r > FINAL_ROUND ? Math.floor((r - (duelFor(r) ? 40 : 30)) / 40) : 0;

/* As folhas dos chefes são grandes: ficam na memória só as dos próximos rounds. */
const LAZY = {}, sheetOf = Object.fromEntries(Object.entries(SHEETS).filter(([, s]) => s.beast).map(([id, s]) => [s.as, id]));
const bossAt = r => duelFor(r) || (isFinal(r) ? { spr: 'azgaroth' } : r % 5 === 0 ? commonBoss(r) : null);
function needBoss(k, tries = 0) {
  if (LAZY[k] && !tries) return; const id = sheetOf[k], s = LAZY[k] || (SPR[k] = LAZY[k] = { ...SHEETS[id], cut: CELLS[id] });
  loadImage(`assets/f/${id}.png`).then(img => { if (img) s.sheet = img; else if (LAZY[k] === s && tries < 20) setTimeout(() => needBoss(k, tries + 1), 2000); });
}
function prepareBosses() {
  const want = new Set(); for (let r = G.round; r < G.round + 4; r++) { const b = bossAt(r); if (b) want.add(b.spr); }
  for (const k in LAZY) if (!want.has(k)) { delete LAZY[k]; delete SPR[k]; } want.forEach(k => needBoss(k));
}

/** Couraça do duelo: dano rápido demais quase não entra, para cada fase durar ao menos uns "least" segundos e mostrar os golpes. */
function armored(e, d) { const a = Math.max(0, e.allow ?? d), k = Math.min(d, a); e.allow = a - k; return k + (d - k) * .12; }

/* ===== Golpes ===== */
const swing = e => { e.breath = .6; };
const inArena = (x, y, m = 60) => { const A = G.arena, dx = x - A.x, dy = y - A.y, d = Math.hypot(dx, dy), R = Math.max(60, A.r - m); return d > R ? [A.x + dx / d * R, A.y + dy / d * R] : [x, y]; };
function blink(e, x, y) { const puff = () => smoke(e.x, e.y + 20, { n: 10, r: 20, v: 60, t: .9, a: .6, c: '#5a3a8a' }); puff();[e.x, e.y] = inArena(x, y); e.kx = e.ky = 0; e.face = toHero(e); puff(); snd('g_fantasma'); }
Object.assign(ATTACKS, {
  /* cavaleiro */
  corte(e) { const n = e.phase + 1; e.st += n * .9; for (let i = 0; i < n; i++) later(e, i * .9, () => { swing(e); e.hold = .8; danger({ k: 'cone', x: e.x, y: e.y, a: toHero(e), w: .72, r: 235, t: .8, dmg: 20 }); }); },
  giro(e) { e.hold = 1.7 + (e.phase === 3 ? .5 : 0); e.st += .9; danger({ k: 'circle', x: e.x, y: e.y, r: 165, t: .85, dmg: 20 }); danger({ k: 'donut', x: e.x, y: e.y, r0: 165, r: 345, t: 1.55, dmg: 20 }); if (e.phase === 3) danger({ k: 'donut', x: e.x, y: e.y, r0: 345, r: 540, t: 2.2, dmg: 20 }); },
  ondas(e) { const n = e.phase === 1 ? 1 : 2; e.hold = .8 * n; e.st += .7 * (n - 1); for (let v = 0; v <= n; v++) later(e, v * .7, () => { swing(e); const a = toHero(e), m = v % 2 ? [-.42, -.14, .14, .42] : [-.28, 0, .28]; for (const o of m) danger({ k: 'ray', x: e.x, y: e.y, a: a + o, w: 20, r: 900, t: .8, dmg: 18 }); }); },
  sombra(e) { const a = Math.atan2(P.vy, P.vx) + Math.PI + rand(-.5, .5); blink(e, P.x + Math.cos(a) * 135, P.y + Math.sin(a) * 135); e.hold = .8; danger({ k: 'circle', x: e.x, y: e.y, r: 150, t: .8, dmg: 20 }); e.st += .6; later(e, .95, () => { swing(e); e.hold = .6; danger({ k: 'cone', x: e.x, y: e.y, a: toHero(e), w: .7, r: 300, t: .6, dmg: 20 }); }); },
  laminas(e) { chase(e, 5 + e.phase * 2, .27, 56, .72); },
  /* olho */
  cacada(e) { chase(e, 5 + e.phase * 2, .34, 64, .85); },
  raio(e) { const dir = pick([-1, 1]), a = toHero(e) - dir * .95, n = e.phase === 3 ? 2 : 1; e.hold = 4; e.st += 3; swing(e); for (let i = 0; i < n; i++) danger({ k: 'ray', x: e.x, y: e.y, a: a + i * Math.PI, w: 25, r: 1000, t: 1.1, burn: 2.7, spin: dir * (.5 + e.phase * .07), follow: 1, dmg: 20 }); },
  grade(e) { const a = rand(TAU), A = G.arena, set = b => { const off = rand(-70, 70); for (let i = -4; i <= 4; i++) { const q = i * 155 + off; if (Math.abs(q) < A.r) danger({ k: 'line', x: A.x + Math.cos(b + Math.PI / 2) * q, y: A.y + Math.sin(b + Math.PI / 2) * q, a: b, r: 1000, w: 30, t: 1.2, dmg: 18 }); } }; e.hold = 1; set(a); if (e.phase > 1) { e.st += .7; later(e, .95, () => set(a + Math.PI / 2)); } },
  piscar(e) { const a = rand(TAU); blink(e, P.x + Math.cos(a) * 215, P.y + Math.sin(a) * 215); e.hold = 1.6; e.st += .7; danger({ k: 'donut', x: e.x, y: e.y, r0: 135, r: 760, t: 1.5, dmg: 22 }); },
  /* serafim */
  lancas(e) { const n = 3 + e.phase * 2; e.hold = .6; e.st += n * .22; for (let i = 0; i < n; i++) later(e, i * .32, () => danger({ k: 'line', x: P.x + P.vx * .2, y: P.y + P.vy * .2, a: rand(Math.PI), r: 1000, w: 22, t: .82, dmg: 18 })); },
  roda(e) { const dir = pick([-1, 1]), a = toHero(e) + Math.PI / 4, n = 4; e.hold = 3.7; e.st += 2.7; swing(e); for (let i = 0; i < n; i++) danger({ k: 'ray', x: e.x, y: e.y, a: a + i * TAU / n, w: 21, r: 1000, t: 1.1, burn: 2.4, spin: dir * (.32 + e.phase * .05), follow: 1, dmg: 18 }); },
  penas(e) { const a = toHero(e), n = 7 + e.phase; e.hold = 1; e.st += .8; swing(e); for (let k = 0; k < n; k++) later(e, k * .16, () => { const o = (k / (n - 1) - .5) * 1.5; for (const s of [-1, 1]) foe(e.x, e.y, a + s * o, 215, 15, e.boss.c); foe(e.x, e.y, a + Math.PI + o, 185, 15, e.boss.c); }); },
  julgamento(e) {
    const t = [2.5, 2.25, 2][e.phase - 1], R = 80 - e.phase * 5, spots = [], b = rand(TAU);
    for (const [o, q] of [[0, rand(110, 190)], [Math.PI + rand(-.6, .6), rand(170, 250)]]) { const [x, y] = inArena(P.x + Math.cos(b + o) * q, P.y + Math.sin(b + o) * q, R + 10); spots.push({ x, y, r: R }); }
    e.hold = t; e.st += t - .6; swing(e); danger({ k: 'safe', x: G.arena.x, y: G.arena.y, r: 1000, spots, t, dmg: 26 });
  },
});
/** Círculos que perseguem os passos do herói: parar ou voltar é o erro. */
function chase(e, n, gap, r, t) { e.st += n * gap * .75; for (let i = 0; i < n; i++) later(e, i * gap, () => danger({ k: 'circle', x: P.x + P.vx * .3, y: P.y + P.vy * .3, r, t, dmg: 18 })); }

/* ===== Formas de perigo ===== */
/** Mede pelos pés do herói (12 abaixo do centro), como os outros avisos no chão. */
function hazHits(h) {
  const dx = P.x - h.x, dy = P.y + 12 - h.y, q = Math.hypot(dx, dy);
  switch (h.k) {
    case 'circle': return q < h.r + 6;
    case 'donut': return q > h.r0 - 4 && q < h.r + 6;
    case 'cone': return q < h.r + 6 && Math.abs(wrapA(Math.atan2(dy, dx) - h.a)) < h.w + 6 / Math.max(q, 20);
    case 'safe': return h.spots.every(s => Math.hypot(P.x - s.x, P.y + 12 - s.y) > s.r + 4);
    default: { const u = dx * Math.cos(h.a) + dy * Math.sin(h.a); return Math.abs(dy * Math.cos(h.a) - dx * Math.sin(h.a)) < h.w + 6 && (h.k === 'line' || u > 0); }
  }
}
function hazPath(h, k) {
  g.beginPath();
  if (h.k === 'cone') { g.moveTo(h.x, h.y); g.arc(h.x, h.y, h.r * k, h.a - h.w, h.a + h.w); g.closePath(); }
  else if (h.k === 'donut') { g.arc(h.x, h.y, h.r0 + (h.r - h.r0) * k, 0, TAU); g.moveTo(h.x + h.r0, h.y); g.arc(h.x, h.y, h.r0, 0, TAU, true); }
  else if (h.k === 'safe') { g.arc(h.x, h.y, G.arena.r, 0, TAU); for (const s of h.spots) { g.moveTo(s.x + s.r, s.y); g.arc(s.x, s.y, s.r, 0, TAU, true); } }
  else if (h.k === 'circle') g.arc(h.x, h.y, h.r * k, 0, TAU);
  else { const c = Math.cos(h.a), s = Math.sin(h.a), w = h.w * k, b = h.k === 'line' ? -h.r : 0; for (const [u, v] of [[b, -w], [h.r, -w], [h.r, w], [b, w]]) g.lineTo(h.x + c * u - s * v, h.y + s * u + c * v); g.closePath(); }
}
/** Vermelho = vai ferir; branco com a cor do chefe = está ferindo; verde = lugar seguro. */
function drawHaz(h, c) {
  const hot = h.t <= 0;
  if (!hot) { const k = 1 - h.t / h.m, safe = h.k === 'safe'; g.fillStyle = '#ff2a1a'; g.globalAlpha = safe ? .12 + .2 * k : .2; hazPath(h, 1); g.fill(); if (!safe) { g.globalAlpha = .36; hazPath(h, k); g.fill(); } g.globalAlpha = .95; g.strokeStyle = '#ffd0b0'; g.lineWidth = 2.5; if (!safe) { hazPath(h, 1); g.stroke(); } }
  else { const f = clamp(h.fire * 6, 0, 1); g.fillStyle = c; g.globalAlpha = (h.k === 'safe' ? .5 : .7) * f; hazPath(h, 1); g.fill(); if (h.k === 'ray' || h.k === 'line') { g.fillStyle = '#fffaf0'; g.globalAlpha = .95 * f; hazPath(h, .45); g.fill(); } }
  if (h.k === 'safe') for (const s of h.spots) { g.globalAlpha = .22; g.fillStyle = '#5dff9a'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#b8ffd2'; g.lineWidth = 3.5; g.stroke(); }
}
function duelDefeated(e) {
  const v = gainCoins(e.boss.coins * (1 + .5 * lapOf(G.round))); G.haz = []; foeShots = []; P.inv = 4; st.duel = (st.duel || 0) + 1; store();
  banner('Duelo vencido!', `${e.boss.name} caiu: +${fmt(v)} moedas`);
}

/* ===== Colosso e Hidra: golpes da fúria ===== */
Object.assign(RAGE, {
  colosso: { n: 'Coração em Brasa', d: 'O chão treme em ondas!', plan: ['abalo', 'pedras', 'rasante', 'rachadura', 'fan'] },
  hidra: { n: 'Três Bocas Famintas', d: 'Cuidado com o veneno no chão!', plan: ['bote', 'veneno', 'cuspe', 'rasante', 'bote'] },
});
Object.assign(RAGE_MOVES, {
  abalo(e) { e.hold = 1.9; const o = { x: e.x, y: e.y + 12, dmg: 17 }; threat({ k: 'circle', ...o, r: 135, t: .9 }); threat({ k: 'donut', ...o, r0: 135, r: 260, t: 1.4 }); threat({ k: 'donut', ...o, r0: 260, r: 390, t: 1.9 }); },
  pedras(e) { e.hold = .7; for (let i = 0; i < 9; i++) { const a = rand(TAU), q = i % 3 ? rand(90, 260) : rand(40); threat({ k: 'circle', x: P.x + Math.cos(a) * q, y: P.y + Math.sin(a) * q, r: rand(46, 62), t: .95 + i * .12, dmg: 15 }); } },
  rachadura(e) { const a = toHero(e); e.hold = 1.2; for (const o of [-.5, -.17, .17, .5]) threat({ k: 'line', x: e.x, y: e.y, a: a + o, r: 900, w: 22, t: 1.05, c: '#ffb04a', dmg: 18 }); },
  bote(e) { const a = toHero(e); e.hold = 1.75; [-.55, .55, 0].forEach((o, i) => threat({ k: 'cone', x: e.x, y: e.y, a: a + o, w: .3, r: 330, t: .8 + i * .35, dmg: 17, bite: 1 })); },
  veneno(e) { e.hold = .6; for (let i = 0; i < 6; i++) { const a = i / 5 * TAU + rand(.6), q = i ? rand(110, 230) : 0; threat({ k: 'pool', x: P.x + Math.cos(a) * q, y: P.y + Math.sin(a) * q, r: rand(48, 64), t: 1, on: 4.5, dmg: 9, seed: rand(9) }); } },
  cuspe(e) { const a = toHero(e); for (let k = 0; k < 3; k++) later2(e, k * .35, () => { e.breath = .6; for (let i = -2; i <= 2; i++) foe(e.x, e.y, a + (k - 1) * .5 + i * .13, 200, 14, e.boss.c); }); },
});
function drawPool(h) {
  const k = h.t > 0 ? 1 - h.t / h.m : 1, u = Math.min(1, h.on * 1.5); if (h.t > 0) return; g.globalAlpha = .5 * u; g.fillStyle = '#5fbf2a'; g.beginPath(); g.ellipse(h.x, h.y, h.r * k, h.r * k, 0, 0, TAU); g.fill(); g.globalAlpha = .9 * u; g.strokeStyle = '#c8ff7a'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#d8ff9a'; for (let i = 0; i < 6; i++) { const a = h.seed + i * 2.4, q = h.r * (.2 + .11 * i), b = (G.t * 1.3 + i * .37) % 1; g.globalAlpha = (1 - b) * u; g.beginPath(); g.arc(h.x + Math.cos(a) * q, h.y + Math.sin(a) * q - b * 8, 2 + b * 4, 0, TAU); g.fill(); }
}

/* ===== Corpos (ver chefes.js) ===== */
Object.assign(BEAST, {
  colosso: { u: 34.5, c: '#ffb04a', dust: '#9a8a72', air: 0, lunge: 48, wide: 54, tall: 130, mouth: [[[27,-53],[27,-55],[27,-55],[27,-55],[27,-53],[27,-53],[27,-53],[27,-53]],[[24,-53],[22,-53],[33,-44],[32,-44],[34,-50],[34,-52],[34,-50],[34,-52]],[[19,-43],[20,-45],[21,-46],[20,-45],[19,-43],[18,-44],[17,-44],[18,-44]],[[17,-45],[15,-45],[23,-33],[23,-33],[24,-39],[24,-40],[24,-39],[24,-40]],[[0,-40],[2,-41],[3,-41],[2,-41],[0,-40],[-2,-41],[-3,-41],[-2,-41]],[[0,-41],[0,-42],[0,-28],[0,-29],[0,-34],[0,-35],[0,-34],[0,-35]],[[19,-62],[18,-63],[17,-64],[18,-63],[19,-62],[20,-62],[21,-62],[20,-62]],[[17,-61],[15,-60],[23,-55],[23,-55],[24,-62],[24,-63],[24,-62],[24,-63]],[[0,-66],[-2,-67],[-3,-67],[-2,-67],[0,-66],[2,-67],[3,-67],[2,-67]],[[0,-65],[0,-63],[0,-59],[0,-59],[0,-66],[0,-68],[0,-66],[0,-68]],[[27,-53],[31,-50],[30,-44],[35,-30],[40,-14],[43,-7],[43,-7],[43,-7]]], parts: [[.1, 3.9, 22, 0, 44], [0, 2.9, 40, 0, 0], [0, 1.7, 32, 0, 0], [0, .7, 28, 0, 0]] },
  hidra: { u: 37.5, c: '#9be35a', dust: '#6a8a5a', air: 0, lunge: 46, wide: 66, tall: 110, mouth: [[[54,-74],[54,-77],[54,-77],[54,-74],[54,-71],[54,-68],[54,-68],[54,-70]],[[45,-79],[36,-82],[75,-47],[74,-47],[82,-41],[82,-41],[82,-37],[82,-36]],[[38,-56],[41,-58],[42,-58],[41,-55],[38,-52],[36,-50],[35,-50],[36,-52]],[[33,-64],[28,-69],[56,-21],[56,-21],[58,-13],[62,-13],[58,-9],[54,-9]],[[0,-48],[4,-49],[5,-48],[4,-46],[0,-44],[-4,-43],[-5,-44],[-4,-46]],[[2,-57],[4,-63],[4,-9],[5,-9],[0,-1],[5,0],[0,2],[-5,0]],[[38,-92],[36,-95],[35,-95],[36,-92],[38,-89],[41,-87],[42,-87],[41,-89]],[[30,-94],[23,-94],[50,-72],[49,-71],[58,-68],[54,-68],[58,-65],[62,-65]],[[0,-100],[-4,-101],[-5,-101],[-4,-99],[0,-97],[4,-96],[5,-96],[4,-98]],[[-2,-100],[-4,-98],[-4,-81],[-5,-80],[0,-80],[-5,-78],[0,-76],[5,-78]],[[50,-68],[50,-81],[58,-52],[68,-32],[78,-13],[82,-3],[82,-3],[82,-3]]], parts: [[1.1, 3, 28, .7, 38], [.2, 2.2, 34, 0, 44], [0, .9, 44, -.4, 42], [-1.2, .6, 26, -1.3, 24]] },
  olho: { u: 40.5, c: '#ff7ae8', dust: '#6a3a8a', air: 0, lunge: 46, wide: 60, tall: -20, float: 1, wind: .75, w: 288, h: 272, ax: 144, ay: 204, mouth: [[[44,-75],[44,-77],[44,-77],[44,-77],[44,-75],[44,-73],[44,-72],[44,-73]],[[43,-82],[42,-88],[44,-73],[44,-74],[42,-63],[42,-66],[42,-63],[42,-60]],[[31,-60],[31,-62],[31,-63],[31,-62],[31,-60],[31,-58],[31,-57],[31,-58]],[[31,-67],[30,-74],[31,-58],[31,-60],[30,-49],[30,-52],[30,-49],[30,-46]],[[0,-54],[0,-56],[0,-56],[0,-56],[0,-54],[0,-52],[0,-51],[0,-52]],[[0,-61],[0,-68],[0,-52],[0,-53],[0,-43],[0,-46],[0,-43],[0,-40]],[[31,-90],[31,-92],[31,-92],[31,-92],[31,-90],[31,-88],[31,-87],[31,-88]],[[31,-96],[30,-102],[31,-87],[31,-89],[30,-77],[30,-80],[30,-77],[30,-75]],[[0,-96],[0,-98],[0,-99],[0,-98],[0,-96],[0,-94],[0,-93],[0,-94]],[[0,-103],[0,-108],[0,-94],[0,-95],[0,-83],[0,-86],[0,-83],[0,-81]],[[44,-76],[44,-76],[44,-64],[44,-47],[44,-27],[44,-27],[44,-27],[44,-27]]], parts: [[0, 3.1, 60, 0, 38], [0, 1.4, 34, 0, 0]] },
  vazio: { u: 40.5, c: '#b98aff', dust: '#5a4a7a', air: 0, lunge: 48, wide: 46, tall: -20, wind: .75, w: 288, h: 272, ax: 144, ay: 204, mouth: [[[84,-74],[87,-75],[88,-76],[87,-75],[84,-74],[82,-75],[81,-76],[82,-75]],[[-20,-164],[-69,-139],[114,-26],[109,-17],[101,-66],[101,-68],[101,-66],[101,-68]],[[105,-37],[106,-37],[107,-37],[106,-37],[105,-37],[103,-39],[102,-39],[103,-39]],[[19,-165],[-35,-159],[74,11],[65,17],[78,-31],[78,-32],[78,-31],[78,-32]],[[64,-3],[64,-3],[64,-3],[64,-3],[64,-3],[64,-6],[64,-6],[64,-6]],[[48,-151],[20,-162],[-10,23],[-18,27],[10,-13],[10,-15],[10,-13],[10,-15]],[[15,-94],[16,-96],[17,-97],[16,-96],[15,-94],[13,-94],[13,-94],[13,-94]],[[-48,-151],[-63,-112],[88,-67],[90,-57],[64,-99],[64,-100],[64,-99],[64,-100]],[[-64,-84],[-64,-87],[-64,-87],[-64,-87],[-64,-84],[-64,-84],[-64,-84],[-64,-84]],[[-48,-132],[-20,-96],[10,-86],[18,-78],[-10,-110],[-10,-111],[-10,-110],[-10,-111]],[[69,-119],[71,-110],[74,-108],[83,-91],[75,-63],[62,-44],[62,-44],[62,-44]]], parts: [[.1, 3.9, 24, 0, 38], [0, 3, 38, 0, 0], [0, 1.9, 28, 0, 0], [0, .9, 26, 0, 0]] },
  serafim: { u: 37.5, c: '#ffe28a', dust: '#c8b88a', air: 0, lunge: 44, wide: 46, tall: -20, float: 1, wind: .75, w: 288, h: 272, ax: 144, ay: 204, mouth: [[[37,-129],[37,-131],[37,-131],[37,-131],[37,-129],[37,-128],[37,-127],[37,-128]],[[54,-127],[41,-121],[100,-68],[96,-65],[109,-71],[109,-73],[109,-71],[109,-69]],[[51,-112],[51,-113],[51,-114],[51,-113],[51,-112],[51,-110],[51,-109],[51,-110]],[[58,-105],[45,-104],[77,-32],[73,-31],[84,-33],[84,-35],[84,-33],[84,-31]],[[34,-95],[34,-96],[34,-97],[34,-96],[34,-95],[34,-93],[34,-93],[34,-93]],[[28,-88],[22,-91],[9,-15],[8,-15],[10,-14],[10,-17],[10,-14],[10,-12]],[[2,-137],[2,-138],[2,-139],[2,-138],[2,-137],[2,-135],[2,-135],[2,-135]],[[19,-142],[13,-132],[65,-100],[62,-96],[70,-107],[70,-109],[70,-107],[70,-104]],[[-34,-131],[-34,-132],[-34,-133],[-34,-132],[-34,-131],[-34,-129],[-34,-128],[-34,-129]],[[-27,-140],[-22,-130],[-9,-112],[-8,-107],[-10,-119],[-10,-121],[-10,-119],[-10,-116]],[[38,-130],[33,-130],[50,-125],[71,-100],[68,-63],[60,-47],[60,-47],[60,-47]]], parts: [[0, 4.4, 24, 0, 36], [0, 3.4, 34, 0, 0], [0, 2.3, 28, 0, 0], [0, 1.2, 26, 0, 0]] },
});
