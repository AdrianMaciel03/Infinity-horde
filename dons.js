'use strict';
/* A habilidade própria de cada chefe. Cada uma pede um jeito diferente de desviar: achar a abertura, ficar parado,
   andar contra a corrente, trocar de casa... É sempre o primeiro golpe da luta e volta no meio dos outros.
   Os perigos daqui se movem: ficam em G.viv = [{ k, t: aviso, on: tempo ativo, ph: fase em que nasceu }]
   e cada tipo tem em VIVO: up (anda), hit (pega o herói?) e draw. */
const DOM = {
  dragon: ['muralhaFogo', 'Muralha de Fogo', 'Passe pela abertura!'],
  spiderQueen: ['fio', 'Fio da Rainha', 'A esquiva corta o fio!'],
  lich: ['almas', 'Almas Perseguidoras', 'Corra até elas sumirem!'],
  colosso: ['rocha', 'Rocha Rolante', 'Ela bate e volta: saia para o lado!'],
  hidra: ['jatos', 'Jatos Giratórios', 'Ande junto com eles ou afaste-se!'],
  minotauro: ['estouro', 'Estouro do Labirinto', 'Saia do caminho: depois ele fica tonto!'],
  escorpiao: ['areia', 'Areia Movediça', 'Ande para fora do buraco!'],
  anciao: ['plantas', 'Plantas Carnívoras', 'Não passe perto delas!'],
  vazio: ['reflexos', 'Reflexos do Vazio', 'Cada sombra avança em linha reta!'],
  olho: ['olhar', 'Olhar do Abismo', 'Quando ele abrir, fique PARADO!'],
  serafim: ['halo', 'Halo que se Fecha', 'Atravesse pela abertura!'],
  demon: ['xadrez', 'Tabuleiro em Chamas', 'Troque de quadrado a cada explosão!'],
};
const vivo = o => { snd('aviso'); (G.viv ??= []).push({ dmg: 17, n: G.boss.move, ph: G.boss.phase, ...o, m: o.t, mo: o.on }); };
/** Avisa o nome e a saída na primeira vez que a habilidade aparece na partida. */
function dica(e) { const d = DOM[e.boss.spr], v = G.dicas ??= {}; if (v[e.boss.spr]) return; v[e.boss.spr] = 1; banner(d[1], d[2]); }
/** Sorteia o próximo golpe sem repetir até usar todos; cada fase começa pela habilidade própria. */
function nextMove(e, plan) {
  if (e.bagOf !== plan) { e.bagOf = plan; e.bag = [DOM[e.boss.spr][0]]; }
  if (!e.bag.length) { e.bag = [...plan].sort(() => Math.random() - .5); if (e.bag.at(-1) === e.move) e.bag.unshift(e.bag.pop()); }
  const m = e.bag.pop(); e.pat++; if (m === DOM[e.boss.spr][0]) dica(e); return m;
}

/* ===== Como cada perigo anda, pega e aparece ===== */
const local = h => { const dx = P.x - h.x, dy = P.y + 12 - h.y, c = Math.cos(h.a), s = Math.sin(h.a); return [dx * c + dy * s, dy * c - dx * s]; }; // [para a frente, para o lado]
const aviso = (h, f) => { g.globalAlpha = .2 + .16 * (1 - h.t / h.m); g.fillStyle = '#ff2a1a'; f(); g.fill(); g.globalAlpha = .9; g.strokeStyle = '#ffb79a'; g.lineWidth = 2.5; g.stroke(); };
const disco = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const VIVO = {
  /** Parede que varre o mapa com uma abertura. */
  parede: {
    up(h, dt) { h.x += Math.cos(h.a) * h.v * dt; h.y += Math.sin(h.a) * h.v * dt; },
    hit(h) { const [u, v] = local(h); return Math.abs(u) < 17 && Math.abs(v) < h.l && Math.abs(v - h.gap) > h.gw; },
    draw(h) {
      const c = Math.cos(h.a), s = Math.sin(h.a), at = v => [h.x - s * v, h.y + c * v];
      if (h.t > 0) { g.globalAlpha = .85; g.lineWidth = 5; for (const [p, q, cor] of [[-h.l, h.gap - h.gw, '#ff5a3a'], [h.gap - h.gw, h.gap + h.gw, '#7dffa8'], [h.gap + h.gw, h.l, '#ff5a3a']]) { g.strokeStyle = cor; g.beginPath(); g.moveTo(...at(p)); g.lineTo(...at(q)); g.stroke(); } return; }
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .95; for (let v = -h.l, i = 0; v <= h.l; v += 36, i++) { if (Math.abs(v - h.gap) < h.gw + 8) continue; const [x, y] = at(v); if (onView(x, y, 60)) flame('fogo', x, y + 16, 74 + i % 3 * 8, i * 1.7); } g.globalCompositeOperation = 'source-over';
    },
  },
  /** Fio preso ao herói: puxa para perto da Rainha até ele correr bastante ou usar a esquiva. */
  fio: {
    start(h) { const e = G.boss, [u, v] = local(h); h.preso = Math.abs(v) < 26 && u > 0 && u < h.r; if (h.preso) snd('g_teia'); else h.on = .25; },
    up(h, dt) { if (!h.preso) return; const e = G.boss, dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if (P.dash > 0 || d > h.r) { h.on = 0; snd('g_bote'); return; } if (d > 40) { P.x += dx / d * 105 * dt; P.y += dy / d * 105 * dt; } },
    hit: () => false,
    draw(h) {
      const e = G.boss, c = Math.cos(h.a), s = Math.sin(h.a);
      if (h.t > 0) return aviso(h, () => { g.beginPath(); for (const [u, v] of [[0, -20], [h.r, -20], [h.r, 20], [0, 20]]) g.lineTo(h.x + c * u - s * v, h.y + s * u + c * v); g.closePath(); });
      const [x, y] = h.preso ? [P.x, P.y] : [h.x + c * h.r, h.y + s * h.r]; g.globalAlpha = h.preso ? .95 : h.on * 3; g.strokeStyle = '#f4f0ff';
      for (const o of [-1, 0, 1]) { g.lineWidth = o ? 1.4 : 3; g.beginPath(); g.moveTo(e.x, e.y - 20); g.quadraticCurveTo((e.x + x) / 2 + o * 14 * Math.sin(G.t * 22), (e.y + y) / 2 + o * 14, x, y); g.stroke(); }
      if (h.preso) { g.lineWidth = 2; disco(P.x, P.y, 19); g.stroke(); }
    },
  },
  /** Alma que persegue com curva lenta e some sozinha. */
  alma: {
    up(h, dt) { const w = wrapA(Math.atan2(P.y - h.y, P.x - h.x) - h.a); h.a += clamp(w, -1.9 * dt, 1.9 * dt); h.x += Math.cos(h.a) * h.v * dt; h.y += Math.sin(h.a) * h.v * dt; if (Math.random() < dt * 9 * quality) smoke(h.x, h.y, { n: 1, r: 9, t: .5, a: .4, up: 6, c: '#4fd89a' }); },
    hit: h => heroNear(h, 17), once: 1,
    draw(h) { const k = h.t > 0 ? 1 - h.t / h.m : Math.min(1, h.on * 2); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 * k; lit('#54f0a5', h.x, h.y, 40); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .95 * k; g.fillStyle = '#d8ffee'; disco(h.x, h.y, 11); g.fill(); g.fillStyle = '#0c3a2a'; for (const o of [-4, 4]) { disco(h.x + o, h.y - 2, 2.6); g.fill(); } g.beginPath(); g.ellipse(h.x, h.y + 5, 2.4, 3.4, 0, 0, TAU); g.fill(); },
  },
  /** Pedra enorme: rola em linha reta, para, mira de novo e volta. */
  rocha: {
    up(h, dt) { h.x += Math.cos(h.a) * h.v * dt; h.y += Math.sin(h.a) * h.v * dt; h.giro = (h.giro || 0) + h.v * dt / h.r; if (Math.random() < dt * 14 * quality) smoke(h.x, h.y + h.r * .7, { n: 1, r: 13, v: 30, t: .6, a: .5, c: '#a8987c' }); if (h.on - dt <= 0 && h.voltas-- > 0) { h.a = Math.atan2(P.y + 12 - h.y, P.x - h.x); h.t = h.m = .8; h.on = h.mo + dt; snd('g_rocha'); shake = Math.max(shake, 5); } },
    hit: h => heroNear(h, h.r),
    draw(h) {
      if (h.t > 0) { const c = Math.cos(h.a), s = Math.sin(h.a), L = h.v * h.mo; aviso(h, () => { g.beginPath(); for (const [u, v] of [[0, -h.r], [L, -h.r], [L, h.r], [0, h.r]]) g.lineTo(h.x + c * u - s * v, h.y + s * u + c * v); g.closePath(); }); }
      g.globalAlpha = .35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(h.x, h.y + h.r * .8, h.r, h.r * .35, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.save(); g.translate(h.x, h.y - 4); g.rotate((h.giro || 0) * (Math.cos(h.a) < 0 ? -1 : 1));
      g.fillStyle = '#6f6455'; g.strokeStyle = '#2c251d'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, q = h.r * (.88 + .14 * cellHash(i, 3)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#8d806c'; for (const [x, y, r] of [[-.35, -.38, .3], [.3, -.12, .22], [-.05, .42, .2]]) { disco(x * h.r, y * h.r, r * h.r); g.fill(); } g.strokeStyle = '#ffb04a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-h.r * .6, h.r * .1); g.lineTo(-h.r * .1, h.r * .05); g.lineTo(h.r * .15, h.r * .5); g.moveTo(h.r * .1, -h.r * .7); g.lineTo(h.r * .55, h.r * .2); g.stroke(); g.restore();
    },
  },
  /** Jatos que giram em volta do chefe; quem está longe não é alcançado. */
  jato: {
    up(h, dt) { h.a += h.giro * dt; h.x = G.boss.x; h.y = G.boss.y + 12; },
    hit(h) { const [u, v] = local(h); return u > 0 && u < h.r && Math.abs(v) < 21; },
    draw(h) {
      const c = Math.cos(h.a), s = Math.sin(h.a), faixa = w => { g.beginPath(); for (const [u, v] of [[24, -w * .5], [h.r, -w], [h.r, w], [24, w * .5]]) g.lineTo(h.x + c * u - s * v, h.y + s * u + c * v); g.closePath(); };
      if (h.t > 0) { aviso(h, () => faixa(17)); g.fillStyle = '#ffb79a'; const b = h.a + Math.sign(h.giro) * .32; disco(h.x + Math.cos(b) * h.r * .8, h.y + Math.sin(b) * h.r * .8, 6); g.fill(); return; } // a bolinha mostra para onde vai girar
      const k = Math.min(1, h.on * 4); g.globalAlpha = .75 * k; g.fillStyle = '#6fce35'; faixa(18); g.fill(); g.globalAlpha = .9 * k; g.fillStyle = '#e6ffb0'; faixa(7); g.fill();
    },
  },
  /** Buraco que puxa para o centro, onde o ferrão espera. */
  areia: {
    up(h, dt) { const dx = h.x - P.x, dy = h.y - P.y - 12, d = Math.hypot(dx, dy); if (d < h.r && d > 4 && !(P.dash > 0)) { P.x += dx / d * 88 * dt; P.y += dy / d * 88 * dt; } },
    hit: h => heroNear(h, 40),
    draw(h) {
      if (h.t > 0) return aviso(h, () => disco(h.x, h.y, h.r)); const k = Math.min(1, h.on * 3, (h.mo - h.on) * 4); g.globalAlpha = .62 * k; g.fillStyle = '#a5854f'; disco(h.x, h.y, h.r); g.fill(); g.strokeStyle = '#6a4f2a'; g.lineWidth = 4;
      for (let i = 0; i < 5; i++) { const u = 1 - (G.t * .45 + i / 5) % 1; g.globalAlpha = .7 * k * (1 - Math.abs(u - .5)); g.beginPath(); g.arc(h.x, h.y, h.r * u, G.t * 1.6 + i, G.t * 1.6 + i + 4.4); g.stroke(); }
      g.globalAlpha = .95 * k; g.fillStyle = '#3a2412'; disco(h.x, h.y, 40); g.fill(); g.strokeStyle = '#ff5a3a'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#d8ff5a'; g.beginPath(); const y = h.y - 14 - Math.abs(Math.sin(G.t * 9)) * 16; g.moveTo(h.x - 8, h.y + 6); g.quadraticCurveTo(h.x - 3, y + 14, h.x, y); g.quadraticCurveTo(h.x + 3, y + 14, h.x + 8, h.y + 6); g.fill();
    },
  },
  /** Planta dormindo: quem chega perto acorda a boca, que fecha logo depois. */
  planta: {
    up(h, dt) { if (h.boca > 0) { h.boca -= dt; if (h.boca <= 0) { h.fecha = .18; h.pausa = .9; snd('g_bote'); } } else if (h.fecha > 0) h.fecha -= dt; else if (h.pausa > 0) h.pausa -= dt; else if (heroNear(h, 66)) { h.boca = .55; snd('aviso'); } },
    hit: h => h.fecha > 0 && heroNear(h, 78),
    draw(h) {
      const k = h.t > 0 ? 1 - h.t / h.m : Math.min(1, h.on * 2), abre = h.boca > 0 ? 1 - h.boca / .55 : h.fecha > 0 ? 0 : .28 + .06 * Math.sin(G.t * 3 + h.x);
      g.lineWidth = 2; g.globalAlpha = (h.boca > 0 ? .9 : .4) * k; g.strokeStyle = h.boca > 0 ? '#ff5a3a' : '#c8ff8a'; disco(h.x, h.y, 78); g.stroke(); if (h.boca > 0 || h.fecha > 0) { g.globalAlpha = .28; g.fillStyle = '#ff2a1a'; g.fill(); }
      g.save(); g.globalAlpha = 1; g.translate(h.x, h.y); g.scale(k, k); g.fillStyle = '#2f6a24'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.ellipse(Math.cos(a) * 20, Math.sin(a) * 12 + 6, 15, 7, a, 0, TAU); g.fill(); } g.translate(0, -12);
      for (const s of [-1, 1]) { g.save(); g.rotate(s * (.15 + abre * .85)); g.fillStyle = '#7fc23e'; g.strokeStyle = '#24481a'; g.lineWidth = 2; g.beginPath(); g.ellipse(s * 9, -9, 11, 20, s * .3, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#d8365e'; g.beginPath(); g.ellipse(s * 6, -9, 6, 15, s * .3, 0, TAU); g.fill(); g.fillStyle = '#fff6da'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(s * 1, -20 + i * 7); g.lineTo(-s * 6, -17 + i * 7); g.lineTo(s * 1, -14 + i * 7); g.fill(); } g.restore(); } g.restore();
    },
  },
  /** Sombra do cavaleiro: para, mira e corta em linha reta. */
  reflexo: {
    start(h) { snd('g_espada'); h.x1 = h.x; h.y1 = h.y; }, up(h) { const u = 1 - h.on / h.mo; h.x = h.x1 + Math.cos(h.a) * h.l * u; h.y = h.y1 + Math.sin(h.a) * h.l * u; },
    hit(h) { const [u, v] = local(h); return Math.abs(u) < 48 && Math.abs(v) < 28; },
    draw(h) {
      if (h.t > 0) { const c = Math.cos(h.a), s = Math.sin(h.a); aviso(h, () => { g.beginPath(); for (const [u, v] of [[0, -24], [h.l, -24], [h.l, 24], [0, 24]]) g.lineTo(h.x + c * u - s * v, h.y + s * u + c * v); g.closePath(); }); }
      g.globalAlpha = .45; lit('#a06bff', h.x, h.y - 10, 60); const e = { ...G.boss, x: h.x, y: h.y - 12, face: h.a, lift: 0, leap: null, hold: 0, hit: 0, immune: 0 }, [r, f, m] = beastFrame(e); g.globalAlpha = .6; beastCell(e.spr, e.x, e.y + BST_FOOT, r, f, m, 0);
    },
  },
  /** O Olho observa: enquanto está aberto, quem se mexe é ferido. */
  olhar: {
    start() { snd('g_vazio'); shake = Math.max(shake, 5); texts.push({ x: P.x, y: P.y + 86, s: 'NÃO SE MEXA!', t: 1, c: '#ff8ae8', z: 24 }); },
    up() {}, hit: () => P.dash > 0 || Math.hypot(P.vx, P.vy) > 38,
    draw(h) {
      const abre = h.t > 0 ? .12 + .3 * (1 - h.t / h.m) : Math.min(1, (h.mo - h.on) * 8, h.on * 6), x = P.x, y = P.y - 92, w = 46, a = h.t > 0;
      g.globalAlpha = a ? .1 : .2; g.fillStyle = a ? '#3a1050' : '#e04ad0'; g.fillRect(cam.x - VW / 2 - 20, cam.y - VH / 2 - 20, VW + 40, VH + 40);
      g.globalAlpha = 1; g.fillStyle = '#fff2fb'; g.strokeStyle = '#4a0f4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - 46 * abre, x + w, y); g.quadraticCurveTo(x, y + 46 * abre, x - w, y); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#e04ad0'; disco(x, y, 17); g.fill(); g.fillStyle = '#14041a'; g.beginPath(); g.ellipse(x, y, 5, 15, 0, 0, TAU); g.fill(); g.restore(); g.stroke();
      g.globalAlpha = .9; g.strokeStyle = a ? '#ffd347' : '#ff5a3a'; g.lineWidth = 4; g.beginPath(); g.arc(P.x, P.y + 4, 27, -Math.PI / 2, -Math.PI / 2 + TAU * (a ? h.t / h.m : h.on / h.mo)); g.stroke(); // quanto falta
    },
  },
  /** Anel de luz que se fecha, com uma abertura que gira. */
  halo: {
    up(h, dt) { h.r -= h.v * dt; h.a += h.giro * dt; if (h.r < 45) h.on = 0; },
    hit(h) { const dx = P.x - h.x, dy = P.y + 12 - h.y, q = Math.hypot(dx, dy); return Math.abs(q - h.r) < 15 && Math.abs(wrapA(Math.atan2(dy, dx) - h.a)) > h.gw; },
    draw(h) { const w = h.t > 0; g.lineCap = 'round'; for (const [l, c, a] of w ? [[5, '#ff5a3a', .8]] : [[26, h.c, .3], [13, h.c, .85], [5, '#fffbe8', 1]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(h.x, h.y, h.r, h.a + h.gw, h.a + TAU - h.gw); g.stroke(); } g.globalAlpha = .9; g.strokeStyle = '#7dffa8'; g.lineWidth = 4; g.setLineDash([9, 9]); g.beginPath(); g.arc(h.x, h.y, h.r, h.a - h.gw + .05, h.a + h.gw - .05); g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; },
  },
  /** Metade das casas do chão queima; depois, a outra metade. */
  xadrez: {
    start() { snd('g_lava'); shake = Math.max(shake, 5); }, up() {},
    hit(h) { const [u, v] = local(h), i = Math.floor(u / h.l), j = Math.floor(v / h.l); return (i + j + h.par) % 2 === 0; },
    draw(h) {
      const A = G.arena, n = Math.ceil(A.r / h.l) + 1, w = h.t > 0; g.save(); disco(A.x, A.y, A.r); g.clip(); g.translate(h.x, h.y); g.rotate(h.a); g.beginPath();
      for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) if ((i + j + h.par) % 2 === 0) g.rect(i * h.l + 2, j * h.l + 2, h.l - 4, h.l - 4);
      g.fillStyle = w ? '#ff2a1a' : '#ff8a2e'; g.globalAlpha = w ? .14 + .24 * (1 - h.t / h.m) : .85 * Math.min(1, h.on * 5); g.fill(); g.globalAlpha = .7; g.strokeStyle = w ? '#ffb79a' : '#fff0b8'; g.lineWidth = 2; g.stroke(); g.restore();
    },
  },
};
const heroNear = (h, r) => Math.hypot(P.x - h.x, P.y + 12 - h.y) < r + 6;
const onView = (x, y, m) => Math.abs(x - cam.x) < VW / 2 + m && Math.abs(y - cam.y) < VH / 2 + m;
function updateVivos(dt) {
  if (G.boss?.tonto > 0) G.boss.tonto -= dt;
  if (!G.viv?.length) return; const e = G.boss; if (!e) { G.viv = []; return; }
  G.viv = G.viv.filter(h => h.ph === e.phase); // troca de fase limpa o campo
  for (const h of G.viv) {
    const V = VIVO[h.k]; if (h.t > 0) { if ((h.t -= dt) > 0) continue; V.start?.(h); if (h.som) snd(h.som); }
    V.up(h, dt); h.on -= dt; if (h.on <= 0 || !V.hit(h)) continue;
    const antes = P.hp; hurt(h.dmg, e, h.n); if (G.mode !== 'play') return; if (V.once && P.hp < antes) h.on = 0;
  }
  G.viv = G.viv.filter(h => h.t > 0 || h.on > 0);
}
function drawVivos() {
  if (G.boss?.tonto > 0) { const e = G.boss; g.save(); g.fillStyle = '#ffd347'; g.strokeStyle = '#5a3a08'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const a = G.t * 4 + i * TAU / 4, x = e.x + Math.cos(a) * 34, y = e.y - 96 + Math.sin(a) * 11; g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? 3.5 : 8, b = k * Math.PI / 5 - 1.57; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); g.stroke(); } g.restore(); }
  if (!G.viv?.length || !G.boss) return; for (const h of G.viv) { g.save(); VIVO[h.k].draw(h); g.restore(); } }

/* ===== Os golpes ===== */
Object.assign(RAGE_MOVES, {
  muralhaFogo(e) { const n = e.phase === 2 ? 3 : 2; e.hold = 1; e.st += n * .8; e.breath = .7; const a = toHero(e); let gap = rand(-60, 60); for (let i = 0; i < n; i++) { vivo({ k: 'parede', x: P.x - Math.cos(a) * 300, y: P.y + 12 - Math.sin(a) * 300, a, v: 165, l: 430, gap, gw: 62, t: 1 + i * 1.15, on: 4, som: 'g_sopro' }); gap = clamp(gap + pick([-1, 1]) * rand(80, 125), -230, 230); } },
  fio(e) { const n = e.phase === 2 ? 2 : 1; e.hold = .9; e.st += 1.6; for (let i = 0; i < n; i++) later2(e, i * 1.3, () => { e.breath = .5; vivo({ k: 'fio', x: e.x, y: e.y + 12, a: Math.atan2(P.y - e.y, P.x - e.x), r: 430, t: .75, on: 2.4 }); }); },
  almas(e) { const n = e.phase === 2 ? 6 : 4; e.hold = .8; e.st += 1.8; e.breath = .7; for (let i = 0; i < n; i++) { const a = i / n * TAU; vivo({ k: 'alma', x: e.x + Math.cos(a) * 60, y: e.y + Math.sin(a) * 60, a, v: rand(122, 140), t: .8 + i * .12, on: 4.6, dmg: 13, som: i ? 0 : 'g_almas' }); } },
  rocha(e) { const n = e.phase === 2 ? 2 : 1; e.hold = .9; e.st += 1.6; e.breath = .6; for (let i = 0; i < n; i++) { const b = toHero(e) + (i ? pick([-1, 1]) * 1.1 : 0), x = e.x + Math.cos(b) * 70, y = e.y + 12 + Math.sin(b) * 70; vivo({ k: 'rocha', x, y, a: Math.atan2(P.y + 12 - y, P.x - x), v: 270, r: 38, t: 1 + i * .5, on: 1.7, voltas: 2, dmg: 19, som: 'g_rocha' }); } },
  jatos(e) { const n = e.phase === 2 ? 4 : 3, giro = pick([-1, 1]) * (e.phase === 2 ? .62 : .54), a = toHero(e) + Math.PI / n; e.hold = 4.2; e.breath = 1; for (let i = 0; i < n; i++) vivo({ k: 'jato', x: e.x, y: e.y + 12, a: a + i * TAU / n, r: 380, giro, t: 1.1, on: 2.9, som: i ? 0 : 'g_veneno' }); },
  /** Mostra o caminho inteiro em zigue-zague, corre por ele e fica tonto no fim. */
  estouro(e) {
    const n = e.phase === 2 ? 4 : 3, T = 1.1, S = .5; let x = e.x, y = e.y; e.hold = T + n * S + 1.9; snd('investida');
    for (let i = 0; i < n; i++) { const a = Math.atan2(P.y - y, P.x - x) + (i ? rand(-.35, .35) : 0), L = Math.hypot(P.x - x, P.y - y) + 170, nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L, x0 = x, y0 = y; threat({ k: 'line', x: (x + nx) / 2, y: (y + ny) / 2 + 12, a, r: L / 2 + 20, w: 34, t: T + i * S + .22, c: '#c8a878', dmg: 19 }); later2(e, T + i * S, () => { e.leap = { t: S - .06, m: S - .06, x0, y0, x: nx, y: ny, flat: 1 }; }); x = nx; y = ny; }
    later2(e, T + n * S + .1, () => { e.tonto = 1.7; texts.push({ x: e.x, y: e.y - 130, s: 'Tonto!', t: 1.4, c: '#ffd347', z: 21 }); });
  },
  areia(e) { const n = e.phase === 2 ? 2 : 1; e.hold = 1; e.st += 2.2; e.breath = .6; for (let i = 0; i < n; i++) { const a = rand(TAU); vivo({ k: 'areia', x: P.x + (i ? Math.cos(a) * 330 : P.vx * .2), y: P.y + 12 + (i ? Math.sin(a) * 330 : P.vy * .2), r: 185, t: 1, on: 3.4, dmg: 16, som: 'g_patas' }); } },
  plantas(e) { const n = e.phase === 2 ? 8 : 6, b = rand(TAU); e.hold = .9; e.st += .8; snd('raizes'); for (let i = 0; i < n; i++) { const a = b + i / n * TAU, q = i % 2 ? rand(120, 150) : rand(215, 265); vivo({ k: 'planta', x: P.x + Math.cos(a) * q, y: P.y + 12 + Math.sin(a) * q, t: .9, on: 6.5, dmg: 16 }); } },
});
Object.assign(ATTACKS, {
  reflexos(e) { const n = 2 + e.phase, b = rand(TAU); e.hold = .7; e.st += n * .5; swing(e); snd('g_fantasma'); for (let i = 0; i < n; i++) later(e, i * .5, () => { const [x, y] = inArena(P.x + Math.cos(b + i * 2.2) * 230, P.y + 12 + Math.sin(b + i * 2.2) * 230, 20); vivo({ k: 'reflexo', x, y, a: Math.atan2(P.y + 12 + P.vy * .2 - y, P.x + P.vx * .2 - x), l: 520, t: .85, on: .5, dmg: 19 }); }); },
  olhar(e) { G.haz = []; foeShots = []; timers = timers.filter(t => !t.golpe); const n = e.phase > 1 ? 2 : 1; e.hold = 2.8 * n; e.st += 2.9 * n - .6; e.quiet = -2.9 * n; for (let i = 0; i < n; i++) later(e, i * 2.7, () => { swing(e); foeShots = []; vivo({ k: 'olhar', t: 1.15, on: 1.2 - i * .3, dmg: 20 }); }); },
  halo(e) { const A = G.arena, n = e.phase; e.hold = 1; e.st += .6 + n * .9; swing(e); let a = toHero(e) + rand(-.6, .6); for (let i = 0; i < n; i++) { vivo({ k: 'halo', x: A.x, y: A.y, r: A.r - 10, a, gw: .46, giro: pick([-1, 1]) * .22, v: 105, c: e.boss.c, t: 1.1 + i * 1.5, on: 9, dmg: 20, som: 'g_lanca' }); a += pick([-1, 1]) * rand(.6, 1.1); } },
  xadrez(e) { const n = 2 + e.phase, a = rand(Math.PI / 2), x = P.x + rand(-50, 50), y = P.y + rand(-50, 50); e.hold = 1; e.st += n * .75; swing(e); for (let i = 0; i < n; i++) later(e, i * .95, () => vivo({ k: 'xadrez', x, y, a, l: 112, par: i % 2, t: .95, on: .3, dmg: 20 })); },
});
for (const k in CALM) { CALM[k].push(DOM[k][0]); RAGE[k].plan.push(DOM[k][0]); }
for (const [p, k] of [[FINAL_PLAN, 'demon'], ...DUELOS.map(d => [d.plan, d.spr])]) for (const f of p) f.push(DOM[k][0]);
Object.assign(BLOW, {
  muralhaFogo: ['Muralha de Fogo', 'A parte verde da linha é a abertura: vá para ela antes de a parede chegar.'],
  almas: ['Almas Perseguidoras', 'Elas são mais lentas que você: corra em linha reta até sumirem.'],
  rocha: ['Rocha Rolante', 'Ela rola em linha reta, para e mira de novo: saia para o lado.'],
  jatos: ['Jatos Giratórios', 'Ande no mesmo sentido dos jatos ou saia do alcance deles.'],
  estouro: ['Estouro do Labirinto', 'Ele mostra o caminho inteiro antes: fique longe das faixas. Depois ele fica tonto!'],
  areia: ['Areia Movediça', 'Ande para fora sem parar. A esquiva também tira você do buraco.'],
  plantas: ['Plantas Carnívoras', 'Elas só mordem quem entra no círculo: passe pelo meio, longe das bocas.'],
  reflexos: ['Reflexos do Vazio', 'Cada sombra corta em linha reta, uma de cada vez: saia da faixa.'],
  olhar: ['Olhar do Abismo', 'Quando o olho abrir, solte o controle e fique parado até ele fechar.'],
  halo: ['Halo que se Fecha', 'Atravesse o anel pela abertura verde.'],
  xadrez: ['Tabuleiro em Chamas', 'Fique perto da borda do quadrado e troque de casa a cada explosão.'],
});
