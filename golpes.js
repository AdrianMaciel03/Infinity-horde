'use strict';
/* Mais chefes e mais golpes. Regras de todos: o chão avisa antes, sempre há um lugar seguro
   e cada chefe tem golpes só dele já na primeira metade da vida (CALM); os da fúria ficam em RAGE.
   threat() marca o chão dos chefes comuns; danger() o dos duelos (final.js). */

/* ===== Chefes novos ===== */
Object.assign(BEAST, {
  minotauro: { u: 36, c: '#ff8a4a', dust: '#9a8a72', air: 0, lunge: 48, wide: 52, tall: 130, mouth: [[[48,-72],[48,-73],[48,-74],[48,-73],[48,-72],[48,-73],[48,-74],[48,-73]],[[39,-75],[31,-72],[63,-58],[64,-57],[78,-56],[78,-57],[78,-56],[78,-57]],[[34,-56],[34,-57],[34,-58],[34,-57],[34,-56],[34,-57],[34,-58],[34,-57]],[[30,-61],[22,-62],[41,-37],[42,-36],[55,-29],[55,-31],[55,-29],[55,-31]],[[0,-49],[0,-50],[0,-51],[0,-50],[0,-49],[0,-50],[0,-51],[0,-50]],[[4,-54],[1,-57],[-5,-30],[-5,-28],[0,-18],[0,-20],[0,-18],[0,-20]],[[34,-88],[34,-89],[34,-90],[34,-89],[34,-88],[34,-89],[34,-90],[34,-89]],[[24,-87],[21,-83],[48,-80],[49,-80],[55,-82],[55,-84],[55,-82],[55,-84]],[[0,-95],[0,-96],[0,-97],[0,-96],[0,-95],[0,-96],[0,-97],[0,-96]],[[-4,-91],[-1,-87],[5,-90],[5,-90],[0,-93],[0,-95],[0,-93],[0,-95]],[[35,-73],[39,-79],[55,-74],[57,-60],[51,-26],[51,-26],[51,-26],[51,-26]]], parts: [[.45, 3.9, 22, 0, 42], [.1, 3, 38, 0, 0], [0, 2, 28, 0, 0], [0, 1, 26, 0, 0]] },
  escorpiao: { u: 32.25, c: '#d8ff5a', dust: '#b89a6a', air: 0, lunge: 26, wide: 72, tall: 90, mouth: [[[56,-33],[56,-33],[56,-32],[56,-33],[56,-33],[56,-35],[56,-35],[56,-35]],[[25,-48],[7,-57],[103,0],[99,-5],[66,-29],[66,-27],[66,-29],[66,-30]],[[40,-14],[39,-14],[38,-13],[39,-14],[40,-14],[41,-16],[42,-15],[41,-16]],[[17,-40],[3,-54],[72,35],[68,28],[47,-6],[45,-5],[47,-6],[48,-7]],[[0,-6],[-2,-7],[-3,-6],[-2,-7],[0,-6],[2,-7],[3,-6],[2,-7]],[[-1,-37],[-3,-54],[-2,49],[-2,42],[0,3],[-2,3],[0,3],[2,3]],[[40,-52],[41,-53],[42,-52],[41,-53],[40,-53],[39,-54],[38,-53],[39,-54]],[[19,-57],[7,-59],[75,-35],[72,-39],[47,-51],[48,-50],[47,-51],[45,-52]],[[0,-60],[2,-61],[3,-60],[2,-61],[0,-60],[-2,-61],[-3,-60],[-2,-61]],[[1,-60],[3,-61],[2,-51],[2,-53],[0,-60],[2,-60],[0,-60],[-2,-60]],[[56,-33],[45,-40],[17,-53],[-27,-70],[-80,-103],[-80,-103],[-80,-103],[-80,-103]]], parts: [[2.5, 1.1, 20, 1.7, 26], [1.1, 1.1, 27, .8, 32], [-.3, 1.1, 30, -.4, 34], [-1.5, 1.4, 22, -1.4, 24], [-1.3, 3, 15, 0, 0]] },
  anciao: { u: 34.5, c: '#8dff6a', dust: '#6a7a4a', air: 0, lunge: 46, wide: 54, tall: 150, mouth: [[[26,-55],[26,-57],[26,-57],[26,-57],[26,-55],[26,-55],[26,-55],[26,-55]],[[23,-55],[19,-55],[36,-48],[36,-47],[35,-53],[35,-54],[35,-53],[35,-54]],[[19,-46],[20,-47],[20,-48],[20,-47],[19,-46],[17,-46],[17,-46],[17,-46]],[[17,-47],[13,-48],[25,-36],[26,-35],[25,-41],[25,-42],[25,-41],[25,-42]],[[0,-42],[2,-43],[3,-43],[2,-43],[0,-42],[-2,-43],[-3,-43],[-2,-43]],[[0,-44],[0,-45],[0,-31],[0,-30],[0,-36],[0,-37],[0,-36],[0,-37]],[[19,-64],[17,-65],[17,-66],[17,-65],[19,-64],[20,-64],[20,-64],[20,-64]],[[17,-63],[13,-61],[25,-60],[26,-60],[25,-65],[25,-66],[25,-65],[25,-66]],[[0,-67],[-2,-68],[-3,-69],[-2,-68],[0,-67],[2,-68],[3,-69],[2,-68]],[[0,-66],[0,-64],[0,-65],[0,-65],[0,-69],[0,-71],[0,-69],[0,-71]],[[20,-55],[23,-55],[30,-53],[33,-41],[17,-17],[17,-17],[17,-17],[17,-17]]], parts: [[.1, 4.5, 38, 0, 46], [.1, 3, 34, 0, 0], [0, 1.9, 30, 0, 0], [0, .9, 30, 0, 0]] },
});
const CALL = { spiderQueen: ['spider', 7], hidra: ['spider', 7], lich: ['skeleton', 7], minotauro: ['orc', 4], escorpiao: ['spider', 6], anciao: ['goblin', 7] }; // quem cada chefe chama
/* Primeira metade da vida: golpes comuns misturados com os de cada um. */
const CALM = {
  dragon: ['anel', 'investe', 'brasas', 'leque', 'cauda', 'chama'],
  spiderQueen: ['anel', 'agulhas', 'investe', 'teias', 'leque', 'chama'],
  lich: ['espiral', 'investe', 'covas', 'leque', 'foices', 'chama'],
  colosso: ['anel', 'muralha', 'investe', 'esmaga', 'leque', 'chama'],
  hidra: ['cuspe', 'investe', 'chuvaAcida', 'anel', 'bote', 'chama'],
  minotauro: ['machadada', 'investe', 'leque', 'machadada', 'muralha', 'chama'],
  escorpiao: ['ferrao', 'leque', 'investe', 'pinca', 'anel', 'chama'],
  anciao: ['raizes', 'leque', 'folhas', 'raizes', 'investe', 'chama'],
};
Object.assign(RAGE, {
  minotauro: { n: 'Fera do Labirinto', d: 'As paredes estão se fechando!', plan: ['labirinto', 'rasante', 'redemoinho', 'machadada', 'muralha', 'fan'] },
  escorpiao: { n: 'Senhor do Deserto', d: 'Ele ataca por baixo da areia!', plan: ['emboscada', 'ferrao', 'veneno', 'pinca', 'emboscada', 'cuspe'] },
  anciao: { n: 'Ira da Floresta', d: 'As raízes querem prender você!', plan: ['jaula', 'folhas', 'sementes', 'raizes', 'jaula', 'fan'] },
});
RAGE.dragon.plan = ['sopro', 'brasas', 'rasante', 'erupcao', 'bombardeio', 'fan', 'cauda'];
RAGE.spiderQueen.plan = ['teias', 'salto', 'agulhas', 'casulo', 'salto', 'fan', 'ninhada'];
RAGE.lich.plan = ['covas', 'sumir', 'ossos', 'espiral', 'cruz', 'sumir', 'foices'];
RAGE.colosso.plan = ['abalo', 'pedras', 'rasante', 'rachadura', 'esmaga', 'muralha', 'fan'];
RAGE.hidra.plan = ['bote', 'veneno', 'cuspe', 'chuvaAcida', 'rasante', 'espiral', 'bote'];

/* ===== Golpes dos chefes comuns ===== */
const ahead = (k = .25) => [P.x + P.vx * k, P.y + 12 + P.vy * k]; // onde os pés do herói vão estar
Object.assign(RAGE_MOVES, {
  /* de todos, na primeira metade */
  anel(e) { const n = Math.min(34, 12 + Math.floor(G.round / 4)); for (let i = 0; i < n; i++) foe(e.x, e.y, i / n * TAU, 145, 14, e.boss.c); },
  leque(e) { const a = toHero(e); for (let i = -3; i <= 3; i++) foe(e.x, e.y, a + i * .17, 215, 14, e.boss.c); },
  investe(e) { rush(e); },
  chama(e) { const [type, n] = CALL[e.boss.spr] || ['goblin', 7]; bossSnd('call', 'elite'); for (let i = 0; i < n; i++) addEnemy(type, e.x + rand(-80, 80), e.y + rand(-80, 80)); },
  /** Braços de magia que giram: ande junto com eles. */
  espiral(e) { const dir = pick([-1, 1]), a = rand(TAU), arms = e.phase === 2 ? 3 : 2, n = 15; e.hold = n * .12 + .2; for (let i = 0; i < n; i++) later2(e, i * .12, () => { e.breath = .3; for (let k = 0; k < arms; k++) foe(e.x, e.y, a + dir * i * .3 + k * TAU / arms, 155, 13, e.boss.c); }); },
  /** Faixas atravessadas que avançam uma de cada vez. */
  muralha(e) { const a = toHero(e), n = e.phase === 2 ? 6 : 4; e.hold = .9 + n * .2; e.breath = .6; for (let i = 0; i < n; i++) { const q = 100 + i * 105; threat({ k: 'line', x: e.x + Math.cos(a) * q, y: e.y + 12 + Math.sin(a) * q, a: a + Math.PI / 2, r: 300, w: 27, t: .85 + i * .22, c: e.boss.c, dmg: 17 }); } },
  /* dragão */
  cauda(e) { e.hold = 1.15; threat({ k: 'circle', x: e.x, y: e.y + 12, r: 150, t: .95, dmg: 17 }); later2(e, .95, () => { const gap = toHero(e) + rand(-.5, .5); for (let i = 0; i < 18; i++) { const b = i / 18 * TAU; if (Math.abs(wrapA(b - gap)) > .5) foe(e.x, e.y, b, 150, 13, e.boss.c); } }); },
  brasas(e) { const n = e.phase === 2 ? 8 : 5; e.hold = .7; e.breath = .6; for (let i = 0; i < n; i++) later2(e, i * .3, () => { const [x, y] = ahead(.3); threat({ k: 'circle', x, y, r: 54, t: .85, dmg: 14, n: 'brasas' }); }); },
  bombardeio(e) { const a = toHero(e), d = Math.hypot(P.x - e.x, P.y - e.y) + 230, x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d; e.leap = { t: 1.9, m: 1.9, x0: e.x, y0: e.y, x, y }; snd('investida'); for (let i = 0; i < 8; i++) { const q = (i + 1) / 8; for (const s of i % 2 ? [-46, 46] : [0]) threat({ k: 'circle', x: e.x + (x - e.x) * q - Math.sin(a) * s, y: e.y + 12 + (y - e.y) * q + Math.cos(a) * s, r: 52, t: .85 + i * .15, dmg: 16 }); } },
  /* rainha */
  agulhas(e) { const a = toHero(e), n = e.phase === 2 ? 2 : 1; e.hold = .95 * n + .2; for (let k = 0; k < n; k++) later2(e, k * .75, () => { e.breath = .5; const b = k ? toHero(e) : a; for (const o of k ? [-.36, -.12, .12, .36] : [-.26, 0, .26]) threat({ k: 'line', x: e.x + Math.cos(b + o) * 330, y: e.y + 12 + Math.sin(b + o) * 330, a: b + o, r: 330, w: 15, t: .85, c: e.boss.c, dmg: 15, n: 'agulhas' }); }); },
  casulo(e) { snd('g_teia'); e.hold = 1; const [x, y] = ahead(.1), g0 = rand(TAU); for (let i = 0; i < 7; i++) { const a = g0 + i / 8 * TAU; threat({ k: 'web', x: x + Math.cos(a) * 165, y: y + Math.sin(a) * 165, r: 58, t: .6, on: 3.5, seed: rand(9) }); } threat({ k: 'circle', x, y, r: 105, t: 1.55, dmg: 19 }); },
  /* lich */
  foices(e) { const a = toHero(e), n = 6; e.hold = 1.9; for (const k of [0, 1]) later2(e, k * .8, () => { e.breath = .5; for (let i = 0; i < n; i++) threat({ k: 'cone', x: e.x, y: e.y, a: a + (i + (k ? .5 : 0)) * TAU / n, w: .2, r: 330, t: .9, dmg: 16, bite: 1, n: 'foices' }); }); },
  ossos(e) { const a = rand(TAU), n = 7; e.hold = 1.2; const set = b => { const [px, py] = ahead(0), off = rand(-50, 50); for (let i = 0; i < n; i++) { const q = (i - 3) * 135 + off; threat({ k: 'line', x: px + Math.cos(b + Math.PI / 2) * q, y: py + Math.sin(b + Math.PI / 2) * q, a: b, r: 700, w: 23, t: 1.05, c: e.boss.c, dmg: 16, n: 'ossos' }); } }; set(a); later2(e, .95, () => set(a + Math.PI / 2)); },
  /* colosso */
  esmaga(e) { const [x, y] = ahead(.2); e.leap = { t: 1.2, m: 1.2, x0: e.x, y0: e.y, x, y: y - 12 }; threat({ k: 'circle', x, y, r: 112, t: 1.2, dmg: 20 }); if (e.phase === 2) threat({ k: 'donut', x, y, r0: 112, r: 235, t: 1.75, dmg: 16 }); },
  /* hidra */
  chuvaAcida(e) { const n = e.phase === 2 ? 12 : 8; e.hold = .6; e.breath = .6; for (let i = 0; i < n; i++) { const a = rand(TAU), q = i % 4 ? rand(80, 270) : rand(35), pool = i % 3 === 1; threat({ k: pool ? 'pool' : 'circle', x: P.x + Math.cos(a) * q, y: P.y + 12 + Math.sin(a) * q, r: rand(42, 56), t: .95 + i * .11, on: pool ? 3 : .2, dmg: pool ? 8 : 14, c: e.boss.c, seed: rand(9) }); } },
  /* minotauro */
  machadada(e) { const n = e.phase === 2 ? 3 : 2; e.hold = n * .85; for (let i = 0; i < n; i++) later2(e, i * .8, () => { e.breath = .6; threat({ k: 'cone', x: e.x, y: e.y, a: toHero(e), w: .6, r: 235, t: .8, dmg: 18, bite: 1, n: 'machadada' }); }); },
  redemoinho(e) { const o = { x: e.x, y: e.y + 12 }; e.hold = 1.8; e.breath = .6; threat({ k: 'circle', ...o, r: 155, t: .85, dmg: 18 }); threat({ k: 'donut', ...o, r0: 155, r: 330, t: 1.55, dmg: 17 }); },
  labirinto(e) { const [x, y] = ahead(0), off = [rand(-60, 60), rand(-60, 60)]; e.hold = 1.35; for (let i = -2; i <= 2; i++) { threat({ k: 'line', x: x + i * 178 + off[0], y, a: Math.PI / 2, r: 480, w: 24, t: 1.25, c: e.boss.c, dmg: 17 }); threat({ k: 'line', x, y: y + i * 178 + off[1], a: 0, r: 480, w: 24, t: 1.25, c: e.boss.c, dmg: 17 }); } },
  /* escorpião */
  ferrao(e) { const n = e.phase === 2 ? 5 : 3; e.hold = .5 + n * .42; for (let i = 0; i < n; i++) later2(e, i * .42, () => { e.breath = .5; const [x, y] = ahead(.22); threat({ k: 'circle', x, y, r: 58, t: .72, c: e.boss.c, dmg: 15, n: 'ferrao' }); }); },
  pinca(e) { const a = toHero(e); e.hold = 1.75; e.breath = .6; for (const s of [-1, 1]) threat({ k: 'cone', x: e.x, y: e.y, a: a + s * .62, w: .36, r: 310, t: .85, dmg: 16, bite: 1 }); threat({ k: 'cone', x: e.x, y: e.y, a, w: .3, r: 310, t: 1.5, dmg: 18, bite: 1 }); },
  emboscada(e) { const [x, y] = ahead(.3); smoke(e.x, e.y + 24, { n: 12, r: 18, v: 80, t: .9, a: .6, c: '#c8a878' }); snd('g_patas'); e.leap = { t: 1.35, m: 1.35, x0: e.x, y0: e.y, x, y: y - 12, under: 1 }; threat({ k: 'circle', x, y, r: 118, t: 1.35, dmg: 20 }); later2(e, 1.35, () => { smoke(e.x, e.y + 20, { n: 12, r: 18, v: 110, t: .8, a: .6, c: '#c8a878' }); for (let i = 0; i < 12; i++) foe(e.x, e.y, i / 12 * TAU + .13, 160, 13, e.boss.c); }); },
  /* ancião */
  raizes(e) { const a = toHero(e), l = e.phase === 2 ? [-.42, 0, .42] : [-.2, .2]; e.hold = 1.1; e.breath = .6; for (const b of l) for (let i = 0; i < 7; i++) { const c = a + b * Math.cos(i * .55), q = 95 + i * 72; threat({ k: 'circle', x: e.x + Math.cos(c) * q, y: e.y + 12 + Math.sin(c) * q, r: 38, t: .75 + i * .13, c: '#a8e05a', dmg: 14, fn: h => fx.push({ k: 'raiz', x: h.x, y: h.y + 6, r: 30, a: rand(TAU), t: .6, m: .6, c: '#9be35a', ev: 0 }) }); } },
  folhas(e) { const n = e.phase === 2 ? 4 : 3; e.hold = n * .55; for (let k = 0; k < n; k++) later2(e, k * .55, () => { e.breath = .4; const gap = toHero(e) + rand(-.8, .8); for (let i = 0; i < 26; i++) { const b = i / 26 * TAU; if (Math.abs(wrapA(b - gap)) > .42) foe(e.x, e.y, b, 150, 13, e.boss.c); } }); },
  jaula(e) { const [x, y] = ahead(.1); snd('raizes'); e.hold = 1.4; threat({ k: 'donut', x, y, r0: 92, r: 235, t: 1.1, dmg: 17 }); threat({ k: 'circle', x, y, r: 105, t: 2, c: '#a8e05a', dmg: 17 }); },
  sementes(e) { e.hold = .7; e.breath = .6; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rand(.4), q = i % 3 ? rand(100, 270) : rand(45), late = i % 2 * .5; threat({ k: 'circle', x: P.x + Math.cos(a) * q, y: P.y + 12 + Math.sin(a) * q, r: rand(46, 60), t: 1 + late + i * .05, dmg: 15, c: '#ffb04a' }); } },
});
/** Chefes comuns: movimentos longos (salto, investida, parado) e depois o próximo golpe da lista. */
function rageAI(e, dt, d, sp) {
  if (e.immune > 0) { e.immune -= dt; return 0; }
  const wild = e.phase === 2; if (!wild && e.hp <= e.max * .501) { enrage(e); return 0; }
  if (e.leap) { const l = e.leap, u = 1 - Math.max(0, l.t -= dt) / l.m, k = l.flat ? u : clamp((u - .3) / .7, 0, 1); e.x = l.x0 + (l.x - l.x0) * k; e.y = l.y0 + (l.y - l.y0) * k; e.lift = l.under || l.flat ? 0 : Math.sin(k * Math.PI) * 130; e.kx = e.ky = 0; if (l.under && Math.random() < dt * 30) smoke(e.x + rand(-20, 20), e.y + 24, { n: 1, r: 12, t: .6, a: .5, up: 14, c: '#c8a878' }); if (l.t <= 0) { e.leap = null; e.lift = 0; e.hold = Math.max(e.hold || 0, .45); shake = Math.max(shake, 7); } return 0; }
  if (e.hold > 0) { if ((e.hold -= dt) <= 0) e.spin = null; return 0; }
  if (e.charge > 0) { e.charge -= dt; if (e.charge <= 0 && e.again-- > 0) rush(e); return e.charge > 1 ? 0 : wild ? 440 : 430; }
  if ((e.st -= dt) <= 0) { e.st = wild ? Math.max(1.3, 2 - G.round * .015) : Math.max(1.4, 2.5 - G.round * .02); e.again = 0; e.move = nextMove(e, wild ? RAGE[e.boss.spr].plan : CALM[e.boss.spr]); RAGE_MOVES[e.move](e); }
  return d < 16 ? 0 : sp;
}

/* ===== Golpes novos dos duelos ===== */
Object.assign(ATTACKS, {
  /** Paredes que cruzam a arena, uma depois da outra. */
  marcha(e) { const a = toHero(e), A = G.arena, n = 5 + e.phase; e.hold = 1; e.st += n * .16; swing(e); for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 135; danger({ k: 'line', x: A.x + Math.cos(a) * q, y: A.y + Math.sin(a) * q, a: a + Math.PI / 2, r: 1000, w: 31, t: .95 + i * .2, dmg: 19 }); } },
  /** Primeiro o anel de fora, depois o centro. */
  coroa(e) { const o = { x: e.x, y: e.y + 12 }; e.hold = 1.9; e.st += .9; swing(e); danger({ k: 'donut', ...o, r0: 150, r: 760, t: 1.35, dmg: 21 }); danger({ k: 'circle', ...o, r: 165, t: 2.05, dmg: 21 }); },
  /** Raios em estrela; os da segunda vez saem nos espaços da primeira. */
  estrela(e) { const n = 5 + e.phase, a = toHero(e) + Math.PI / n; e.hold = 1.9; e.st += .9; swing(e); for (const k of [0, 1]) later(e, k * .8, () => { for (let i = 0; i < n; i++) danger({ k: 'ray', x: e.x, y: e.y, a: a + (i + k * .5) * TAU / n, w: 23, r: 1000, t: .9, dmg: 19 }); }); },
  /** Estocadas rápidas no lugar onde o herói vai estar. */
  estocadas(e) { const n = 2 + e.phase; e.st += n * .45; e.hold = n * .5; for (let i = 0; i < n; i++) later(e, i * .5, () => { swing(e); const x = P.x + P.vx * .25 - e.x, y = P.y + P.vy * .25 - e.y; danger({ k: 'ray', x: e.x, y: e.y, a: Math.atan2(y, x), w: 27, r: 620, t: .58, dmg: 19 }); }); },
  /** Olhos menores na borda da arena disparam em sequência. */
  olhares(e) { const n = 4 + e.phase * 2, b = rand(TAU), A = G.arena; e.hold = .8; e.st += n * .16; for (let i = 0; i < n; i++) later(e, i * .26, () => { const c = b + i * 2.4, x = A.x + Math.cos(c) * (A.r - 12), y = A.y + Math.sin(c) * (A.r - 12); danger({ k: 'ray', x, y, a: Math.atan2(P.y + 12 - y, P.x - x), w: 20, r: 1100, t: .95, dmg: 18 }); }); },
  /** Três ondas que saem do Olho: atravesse logo depois de cada uma. */
  pulsos(e) { const o = { x: e.x, y: e.y + 12 }; e.hold = 2.2; e.st += 1.1; swing(e); danger({ k: 'circle', ...o, r: 140, t: .9, dmg: 20 }); danger({ k: 'donut', ...o, r0: 140, r: 285, t: 1.45, dmg: 20 }); danger({ k: 'donut', ...o, r0: 285, r: 450, t: 2, dmg: 20 }); },
  /** Cruz de luz no herói e, logo depois, a cruz deitada. */
  cruzada(e) { const n = e.phase; e.hold = .8; e.st += n * .7; swing(e); for (let i = 0; i <= n; i++) later(e, i * .72, () => { const a = (i % 2) * Math.PI / 4 + rand(-.12, .12), x = P.x + P.vx * .15, y = P.y + 12 + P.vy * .15; for (const o of [0, Math.PI / 2]) danger({ k: 'line', x, y, a: a + o, r: 1000, w: 24, t: .88, dmg: 19 }); }); },
});
FINAL_PLAN[0].push('marcha'); FINAL_PLAN[1].splice(3, 0, 'coroa'); FINAL_PLAN[2].splice(2, 0, 'marcha', 'coroa');
VAZIO_PLAN[0].push('estocadas'); VAZIO_PLAN[1].splice(2, 0, 'estrela'); VAZIO_PLAN[2].splice(3, 0, 'estocadas', 'estrela');
for (const [spr, a, b] of [['olho', 'olhares', 'pulsos'], ['serafim', 'cruzada', 'estrela']]) { const p = DUELOS.find(s => s.spr === spr).plan; p[0].push(a); p[1].splice(2, 0, b, a); p[2].splice(3, 0, a, b); }

/* ===== Sons e mensagens ===== */
Object.assign(BOSS_SND, {
  minotauro: { shot: 't_pedra', call: 'elite', machadada: 'g_espada', redemoinho: 'g_espada', muralha: 'g_rocha', labirinto: 'g_rocha' },
  escorpiao: { shot: 't_acido', call: 'g_patas', ferrao: 'g_bote', pinca: 'g_bote', emboscada: 'g_pouso', veneno: 'g_veneno' },
  anciao: { shot: 't_teia', call: 'elite', raizes: 'raizes', jaula: 'g_rocha', sementes: 'g_lava' },
});
Object.assign(BOSS_SND.dragon, { brasas: 'g_lava', cauda: 'g_rocha', bombardeio: 'g_lava' }); Object.assign(BOSS_SND.spiderQueen, { agulhas: 'g_bote', casulo: 'g_pouso' });
Object.assign(BOSS_SND.lich, { foices: 'g_almas', ossos: 'g_ossos' }); Object.assign(BOSS_SND.colosso, { muralha: 'g_rocha', esmaga: 'g_pouso' }); Object.assign(BOSS_SND.hidra, { chuvaAcida: 'g_veneno' });
Object.assign(BOSS_SND.demon, { marcha: 'g_lava', coroa: 'g_sopro' }); Object.assign(BOSS_SND.vazio, { estocadas: 'g_espada', estrela: 'g_vazio' }); Object.assign(BOSS_SND.olho, { olhares: 'g_raio', pulsos: 'g_vazio' }); Object.assign(BOSS_SND.serafim, { cruzada: 'g_lanca', estrela: 'g_lanca' });
Object.assign(MAGIC, { r_minotauro: MAGIC.r_colosso, r_escorpiao: MAGIC.r_spiderQueen, r_anciao: MAGIC.r_colosso }); // reserva
Object.assign(GRAVADO, {
  r_minotauro: [['rugeB', .7, .5], ['monstro', .5, .62, .05], ['ronco', .5, .7, .15]],
  r_escorpiao: [['silvo', .55, .6], ['grito', .38, .62, .08], ['ronco', .4, 1.1, .12]],
  r_anciao: [['creak2', .5, .45], ['rugeE', .6, .42, .05], ['pedras', .3, .6, .25]],
});
for (const k of ['minotauro', 'escorpiao', 'anciao']) MAGIC_GAP['r_' + k] = 1;
Object.assign(BOSS_TRACK, { minotauro: BOSS_TRACK.dragon, escorpiao: BOSS_TRACK.spiderQueen, anciao: BOSS_TRACK.lich });
Object.assign(BLOW, {
  brasas: ['chuva de brasas', 'Os círculos seguem os seus passos: ande sem parar e não volte.'],
  cauda: ['golpe de cauda', 'Saia do círculo em volta do dragão e passe pelo vão entre as bolas de fogo.'],
  bombardeio: ['bombardeio', 'O dragão voa em linha reta: saia para o lado do caminho dele.'],
  agulhas: ['agulhas da rainha', 'Fique no espaço entre as linhas vermelhas.'],
  casulo: ['casulo', 'Saia do círculo pelo lado sem teia antes de ele fechar.'],
  foices: ['foices das almas', 'Fique entre dois cortes e troque de espaço no segundo golpe.'],
  ossos: ['grade de ossos', 'As linhas vêm primeiro num sentido e depois no outro: pare no meio de um quadrado.'],
  muralha: ['ondas de pedra', 'As faixas avançam uma por uma: entre no lugar da que acabou de cair.'],
  esmaga: ['salto esmagador', 'Saia do círculo e, se houver um anel em volta, volte para o meio depois do impacto.'],
  chuvaAcida: ['chuva ácida', 'Continue andando entre os círculos e não pise nas poças.'],
  machadada: ['machadada', 'O machado cai em leque: dê a volta no Minotauro entre um golpe e outro.'],
  redemoinho: ['redemoinho do machado', 'Primeiro saia de perto; logo depois volte para o centro.'],
  labirinto: ['labirinto', 'Fique no meio de um quadrado, longe das linhas.'],
  ferrao: ['ferrão', 'O ferrão cai onde você vai estar: mude de direção e continue andando.'],
  pinca: ['golpe das pinças', 'Os lados fecham primeiro e o meio depois: fique na frente dele e depois saia para o lado.'],
  emboscada: ['emboscada na areia', 'Quando ele se enterrar, saia do círculo vermelho.'],
  raizes: ['raízes', 'As raízes correm em linha pelo chão: saia do caminho delas.'],
  jaula: ['jaula de raízes', 'Fique no meio até o anel explodir e então saia.'],
  sementes: ['sementes explosivas', 'Elas explodem em duas vezes: ande para onde a primeira já caiu.'],
  marcha: ['marcha de fogo', 'As paredes avançam em ordem: entre no lugar da que acabou de cair.'],
  coroa: ['coroa de fogo', 'Fique colado nele até o anel explodir e então saia correndo.'],
  estrela: ['estrela de raios', 'Fique entre dois raios e dê um passo para o lado no segundo golpe.'],
  estocadas: ['estocadas', 'Cada estocada mira onde você vai estar: mude de direção.'],
  olhares: ['olhares da borda', 'Cada raio mira em você: ande sempre para o mesmo lado.'],
  pulsos: ['pulsos do Abismo', 'As ondas saem do Olho: entre no lugar de cada uma assim que ela passar.'],
  cruzada: ['cruz de luz', 'A cruz cai em você e depois gira: saia sempre na diagonal.'],
});
CONQ.splice(CONQ.findIndex(c => c.id === 'duelo'), 0,
  { id: 'minotauro', n: 'Fio de Ariadne', d: 'Derrote o Minotauro do Labirinto 6 vezes', i: 'c_labirinto', c: '#ff8a4a', goal: 6, v: () => st.bk.minotauro || 0, coins: 400 },
  { id: 'escorpiao', n: 'Antídoto', d: 'Derrote o Escorpião Imperial 6 vezes', i: 'c_antidoto', c: '#d8ff5a', goal: 6, v: () => st.bk.escorpiao || 0, coins: 400 },
  { id: 'anciao', n: 'Lenhador Lendário', d: 'Derrote o Ancião da Floresta 6 vezes', i: 'c_arvore', c: '#8dff6a', goal: 6, v: () => st.bk.anciao || 0, coins: 400 });
