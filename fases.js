'use strict';
/* Segunda fase dos chefes comuns: com metade da vida eles entram em fúria e trocam de ataques.
   Todo golpe que fere aparece antes no chão, em vermelho; a teia é branca e só deixa o herói lento.
   As áreas de perigo ficam em G.bz: { k: circle | line | cone | web, t: aviso, on: tempo ferindo }. */
const RAGE = {
  dragon: { n: 'Fúria Carmesim', d: 'Cuidado com o sopro de fogo!', plan: ['sopro', 'fan', 'rasante', 'erupcao', 'ring'] },
  spiderQueen: { n: 'Rainha Faminta', d: 'As teias deixam você lento!', plan: ['teias', 'salto', 'fan', 'salto', 'ninhada'] },
  lich: { n: 'Ritual das Almas', d: 'Os mortos sobem do chão!', plan: ['covas', 'sumir', 'cruz', 'fan', 'sumir'] },
};
const threat = o => { if (o.k !== 'web') snd('aviso'); (G.bz ??= []).push({ on: .2, dmg: 17, n: G.boss?.move, ...o, m: o.t, mo: o.on ?? .2 }); };
const toHero = e => Math.atan2(P.y - e.y, P.x - e.x);
const RAGE_MOVES = {
  ring(e) { const n = Math.min(30, 14 + Math.floor(G.round / 4)); for (let i = 0; i < n; i++) foe(e.x, e.y, i / n * TAU, 150, 14, e.boss.c); },
  fan(e) { const a = toHero(e); for (const k of [0, 1]) later2(e, k * .45, () => { for (let i = -3; i <= 3; i++) foe(e.x, e.y, a + (i + k * .5) * .19, 205, 14, e.boss.c); }); },
  /* dragão */
  sopro(e) { const a = toHero(e); e.spin = { a }; e.hold = 1.95; threat({ k: 'cone', x: e.x, y: e.y, a, w: .48, r: 350, t: 1.15, on: .7, dmg: 15 }); },
  rasante(e) { e.again = 1; rush(e); },
  erupcao(e) { const a = toHero(e); e.hold = 1.2; for (const b of [-.55, 0, .55]) for (let i = 0; i < 6; i++) threat({ k: 'circle', x: e.x + Math.cos(a + b) * (105 + i * 92), y: e.y + Math.sin(a + b) * (105 + i * 92), r: 42, t: .95 + i * .13, dmg: 13 }); },
  /* rainha */
  teias(e) { snd('g_teia'); e.hold = .6; for (let i = 0; i < 5; i++) { const a = i / 4 * TAU + rand(.5), q = i ? rand(120, 210) : 0; threat({ k: 'web', x: P.x + Math.cos(a) * q, y: P.y + Math.sin(a) * q, r: rand(62, 78), t: .8, on: 6, seed: rand(9) }); } },
  salto(e) { const x = P.x + P.vx * .25, y = P.y + P.vy * .25; e.leap = { t: 1.15, m: 1.15, x0: e.x, y0: e.y, x, y }; threat({ k: 'circle', x, y, r: 98, t: 1.15, dmg: 22 }); },
  ninhada(e) { for (let i = 0; i < 7; i++) addEnemy('spider', e.x + rand(-90, 90), e.y + rand(-90, 90)); snd('g_patas'); },
  /* lich */
  covas(e) { e.hold = .8; const n = 6; for (let i = 0; i < n; i++) { const a = i / (n - 1) * TAU, q = i ? 125 : 0; threat({ k: 'circle', x: P.x + Math.cos(a) * q, y: P.y + Math.sin(a) * q, r: 46, t: 1 + i * .09, c: e.boss.c, fn: h => { if (enemies.length < 230) addEnemy('skeleton', h.x, h.y); } }); } },
  cruz(e) { const a = toHero(e); e.hold = 1.35; for (let i = 0; i < 3; i++) threat({ k: 'line', x: e.x, y: e.y, a: a + i * Math.PI / 3, r: 900, w: 26, t: 1.1, c: e.boss.c, dmg: 20 }); },
  sumir(e) {
    smoke(e.x, e.y + 20, { n: 10, r: 20, v: 60, t: .9, a: .6, c: '#2f7a5c' }); const a = toHero(e) + rand(-.8, .8); e.x = P.x + Math.cos(a) * 215; e.y = P.y + Math.sin(a) * 215;
    smoke(e.x, e.y + 20, { n: 10, r: 20, v: 60, t: .9, a: .6, c: '#2f7a5c' }); snd('g_fantasma'); e.hold = 1.1; threat({ k: 'circle', x: e.x, y: e.y + 12, r: 105, t: .95, c: e.boss.c });
    later2(e, .95, () => { const gap = toHero(e) + rand(-.7, .7); for (let i = 0; i < 24; i++) { const b = i / 24 * TAU; if (Math.abs(wrapA(b - gap)) > .45) foe(e.x, e.y, b, 160, 13, e.boss.c); } });
  },
};
/** Só acontece se o chefe ainda estiver vivo. */
function later2(e, t, fn) { timers.push({ t, fn: () => { if (G.boss === e) fn(); } }); }
function rush(e) { snd('investida'); const a = toHero(e); e.charge = 1.6; e.cx = Math.cos(a); e.cy = Math.sin(a); fx.push({ k: 'warn', x: e.x, y: e.y, a, r: 460, t: .6, m: .6, c: '#ff3030' }); }
/** A fúria sempre acontece: nenhum golpe pula a metade da vida, e o chefe não apanha enquanto se transforma. */
function rageGuard(e, d) { return e.immune > 0 ? 0 : e.phase === 2 ? d : Math.min(d, e.hp - e.max * .5); }
function enrage(e) {
  const R = RAGE[e.boss.spr]; e.phase = 2; e.immune = 1.3; e.st = .7; e.pat = 0; e.charge = 0; e.spd = 70; foeShots = []; e.dotT = 0; shake = Math.max(shake, 9);
  banner(R.n, R.d); snd('quake'); roar(e); explosionVfx(e.x, e.y, 80, undefined, e.boss.c);
}
/** Da fase 2 em diante quase todo golpe é uma marca no chão: entre eles o chefe continua atirando no herói. */
function keepShooting(e, dt) {
  if (!(e.phase > 1) || e.immune > 0) { e.quiet = 0; return; }
  e.quiet = (e.quiet || 0) + dt;
  if (e.quiet < (e.phase > 2 ? 2 : 2.4) || e.charge > 0 || e.leap || G.haz?.some(h => h.k === 'safe')) return;
  const a = toHero(e), n = e.phase > 2 ? 2 : 1; for (let i = -n; i <= n; i++) foe(e.x, e.y, a + i * .24, 185, 12, e.boss.c);
}
/** Devolve a velocidade do chefe na fase 2, ou null enquanto ele ainda está na primeira. */
function rageAI(e, dt, d, sp) {
  if (e.immune > 0) { e.immune -= dt; return 0; }
  if (e.phase !== 2) { if (e.hp > e.max * .501) return null; enrage(e); return 0; }
  if (e.leap) { const l = e.leap, u = 1 - Math.max(0, l.t -= dt) / l.m, k = clamp((u - .3) / .7, 0, 1); e.x = l.x0 + (l.x - l.x0) * k; e.y = l.y0 + (l.y - l.y0) * k; e.lift = Math.sin(k * Math.PI) * 130; e.kx = e.ky = 0; if (l.t <= 0) { e.leap = null; e.lift = 0; e.hold = .45; shake = Math.max(shake, 7); } return 0; }
  if (e.hold > 0) { if ((e.hold -= dt) <= 0) e.spin = null; return 0; }
  if (e.charge > 0) { e.charge -= dt; if (e.charge <= 0 && e.again-- > 0) rush(e); return e.charge > 1 ? 0 : 440; }
  if ((e.st -= dt) <= 0) { const p = RAGE[e.boss.spr].plan; e.st = Math.max(1.3, 2 - G.round * .015); e.move = p[e.pat++ % p.length]; RAGE_MOVES[e.move](e); }
  return d < (e.spr.beast ? 16 : 40) ? 0 : sp;
}
function threatHits(h) {
  const dx = P.x - h.x, dy = P.y + 12 - h.y, q = Math.hypot(dx, dy);
  if (h.k === 'cone') return q < h.r + 6 && Math.abs(wrapA(Math.atan2(dy, dx) - h.a)) < h.w + 6 / Math.max(q, 20);
  if (h.k === 'donut') return q > h.r0 - 2 && q < h.r + 4;
  if (h.k === 'line') return Math.abs(dy * Math.cos(h.a) - dx * Math.sin(h.a)) < h.w + 5;
  return q < h.r + 4;
}
function updateThreats(dt) {
  P.web = (P.web || 0) - dt; if (!G.bz?.length) return;
  if (!G.boss) { G.bz = []; return; }
  for (const h of G.bz) {
    if (h.t > 0) {
      if ((h.t -= dt) > 0) continue; h.fn?.(h);
      if (h.k === 'web' || h.k === 'pool') bossSnd(h.n, 'flask'); else if (h.k === 'circle') { explosionVfx(h.x, h.y, h.r * .8, h.c ? undefined : 'fogo', h.c || '#ff6a2e'); bossSnd(h.n, 'boom'); }
      else { bossSnd(h.n, h.k === 'cone' ? 'snake' : 'zap'); shake = Math.max(shake, 4); }
    }
    h.on -= dt; if (!threatHits(h)) continue;
    if (h.k === 'web') P.web = .12; else { hurt(h.dmg, G.boss, h.n); if (G.mode !== 'play') return; }
  }
  G.bz = G.bz.filter(h => h.t > 0 || h.on > 0);
}
function threatShape(h, k) {
  g.beginPath();
  if (h.k === 'cone') { g.moveTo(h.x, h.y); g.arc(h.x, h.y, h.r * k, h.a - h.w, h.a + h.w); g.closePath(); }
  else if (h.k === 'line') { const c = Math.cos(h.a), s = Math.sin(h.a), w = h.w * k; for (const [u, v] of [[-h.r, -w], [h.r, -w], [h.r, w], [-h.r, w]]) g.lineTo(h.x + c * u - s * v, h.y + s * u + c * v); g.closePath(); }
  else if (h.k === 'donut') hazPath(h, k);
  else g.arc(h.x, h.y, h.r * k, 0, TAU);
}
function drawWeb(h) {
  const k = h.t > 0 ? 1 - h.t / h.m : 1; g.globalAlpha = Math.min(1, h.on) * (h.t > 0 ? .5 : .85); g.fillStyle = '#e9e4ff22'; threatShape(h, k); g.fill(); g.strokeStyle = '#f2eeff'; g.lineWidth = 1.8; g.beginPath();
  for (let i = 0; i < 9; i++) { const a = h.seed + i * TAU / 9, b = a + TAU / 9; g.moveTo(h.x, h.y); g.lineTo(h.x + Math.cos(a) * h.r * k, h.y + Math.sin(a) * h.r * k); for (const q of [.32, .62, .92]) { const r = h.r * k * q, m = (a + b) / 2; g.moveTo(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r); g.quadraticCurveTo(h.x + Math.cos(m) * r * .78, h.y + Math.sin(m) * r * .78, h.x + Math.cos(b) * r, h.y + Math.sin(b) * r); } }
  g.stroke();
}
/** Teias ficam debaixo dos personagens; os avisos vermelhos, por cima da noite. */
function drawWebs() { if (!G.bz) return; g.save(); for (const h of G.bz) if (h.k === 'web') drawWeb(h); else if (h.k === 'pool') drawPool(h); g.restore(); }
function drawThreats() {
  if (!G.bz) return; g.save();
  for (const h of G.bz) {
    if (h.k === 'web') continue;
    if (h.t > 0) { g.fillStyle = '#ff2a1a'; g.globalAlpha = .17; threatShape(h, 1); g.fill(); g.globalAlpha = .3; threatShape(h, 1 - h.t / h.m); g.fill(); g.globalAlpha = .9; g.strokeStyle = '#ffb79a'; g.lineWidth = 2.5; threatShape(h, 1); g.stroke(); continue; }
    if (h.k === 'line') { const k = h.on / h.mo; g.globalAlpha = .75 * k; g.fillStyle = h.c; threatShape(h, 1); g.fill(); g.globalAlpha = k; g.fillStyle = '#f4fff8'; threatShape(h, .35); g.fill(); }
    if (h.k === 'donut' || h.bite) { g.globalAlpha = .7 * h.on / h.mo; g.fillStyle = G.boss?.boss.c || '#ffb04a'; threatShape(h, 1); g.fill(); }
    else if (h.k === 'cone') { const u = Math.min(1, (h.mo - h.on) * 5, h.on * 5); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 * u; for (let i = -2; i <= 2; i++) flame('fogo', h.x, h.y, h.r * (1.05 - Math.abs(i) * .04), i * 1.7 + 4, h.a + Math.PI / 2 + i * h.w * .46); g.globalCompositeOperation = 'source-over'; }
  }
  g.restore();
}
