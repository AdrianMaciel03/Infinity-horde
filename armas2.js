'use strict';
/* Oito armas novas. Entram na lista WEAPONS (game.js) e aparecem nas cartas de nível.
   reach = distância em que a arma procura alvo; sem ninguém por perto ela espera. */
let turrets = [];
const lanceR = w => (165 + Math.min(w.lv, 30) * 5) * P.area;
/** Alma persegue o inimigo mais próximo que ainda não mordeu. */
function soulFn(s, dt) { if (!s.tg || s.tg.hp <= 0 || s.hits.has(s.tg)) s.tg = nearest(s.x, s.y, 460, s.hits); if (s.tg) { const b = Math.atan2(s.tg.y - s.y, s.tg.x - s.x), k = Math.min(1, 6 * dt); s.vx += (Math.cos(b) * 360 - s.vx) * k; s.vy += (Math.sin(b) * 360 - s.vy) * k; } }
const NEW_WEAPONS = {
  machado: { n: 'Machados do Norte', ev: 'Fúria de Jotun', c: '#ffb37a', d: 'Machados giram em espiral e voltam a acertar.', dmg: 19, cd: 1.6, reach: 330, fire(w) {
    const n = cnt(w, 1, 3, 9), a0 = aim() - .8, R = (150 + Math.min(w.lv, 30) * 4) * P.area; snd('machado');
    for (let i = 0; i < n; i++) shoot({ k: 'axe', x: P.x, y: P.y, vx: 0, vy: 0, a0: a0 + i * TAU / n, R, dmg: wd(w), pierce: 1e9, r: 21 * P.area, life: 1.9, m: 1.9, kb: 110, rt: 0, c: this.c, src: w.id,
      fn(s, dt) { const u = 1 - s.life / s.m, b = s.a0 + u * 5.4, q = 24 + s.R * u, h = dt || 1; s.vx = (P.x + Math.cos(b) * q - s.x) / h; s.vy = (P.y + Math.sin(b) * q - s.y) / h; if ((s.rt += dt) > .6) { s.rt = 0; s.hits.clear(); } } }); } },
  adagas: { n: 'Adagas da Noite', ev: 'Mil Cortes', c: '#b9c4ff', d: 'Adagas velozes, uma para cada inimigo.', dmg: 12, cd: .58, reach: 420, fire(w) {
    const n = cnt(w, 2, 2, 14), l = near(P.x, P.y, 400), first = nearest(P.x, P.y, 420); snd('adagas');
    for (let i = 0; i < n; i++) { const e = i && l.length ? pick(l) : first; if (!e) return; const a = Math.atan2(e.y - P.y, e.x - P.x) + (i ? rand(-.06, .06) : 0); shoot({ k: 'knife', x: P.x + rand(-9, 9), y: P.y + rand(-9, 9), vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, a, dmg: wd(w), pierce: Math.floor(w.lv / 5), life: .7, kb: 30, c: combo('venenosa') ? '#8dff4a' : this.c, el: combo('venenosa') ? 'veneno' : undefined, src: w.id }); } } },
  lanca: { n: 'Lança do Dragão', ev: 'Lança dos Céus', c: '#ffe27a', d: 'Estocada longa que atravessa a fila inteira.', dmg: 34, cd: .8, reach: 230, fire(w) {
    const n = cnt(w, 1, 5, 6), a0 = aim(), R = lanceR(w); snd('lanca');
    for (let i = 0; i < n; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (n > 4 ? 1.05 : .5); fx.push({ k: 'estocada', a, r: R, t: .26, m: .26, c: stars(w) || combo('glacial') ? '#8fe0ff' : this.c }); lineHit(P.x, P.y, a, R, 20, wd(w), { kb: 170, src: w.id, el: combo('glacial') ? 'gelo' : undefined }); if (combo('glacial')) pushHit({ k: 'gelo', x: P.x + Math.cos(a) * R * .85, y: P.y + Math.sin(a) * R * .85, r: 34, a: rand(TAU), t: .35 }); } } },
  torreta: { n: 'Torreta a Vapor', ev: 'Canhão Infernal', c: '#ffa24a', d: 'Monta torretas que atiram sozinhas por 9 segundos.', dmg: 13, cd: 3, reach: 430, fire(w) {
    const max = cnt(w, 2, 4, 7); for (let own = turrets.filter(o => !o.sp); own.length >= max;) { const o = own.shift(); turrets.splice(turrets.indexOf(o), 1); smoke(o.x, o.y, { n: 3, r: 12, t: .7 }); }
    const a = aim() + rand(-1, 1); turrets.push({ tur: 1, w, x: P.x + Math.cos(a) * 46, y: P.y + Math.sin(a) * 40, r: 16, t: 9, m: 9, cd: .35, a, rec: 0 }); snd('torreta'); debris(P.x + Math.cos(a) * 46, P.y + Math.sin(a) * 40, '#8a93a8', 4, 110, true); } },
  almas: { n: 'Caveiras Famintas', ev: 'Legião dos Mortos', c: '#6dffb0', d: 'Almas perseguem e executam inimigos fracos.', dmg: 12, cd: 1.7, reach: 460, fire(w) {
    const n = cnt(w, 2, 2, 14), a0 = rand(TAU); snd('caveiras');
    for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; shoot({ k: 'soul', x: P.x, y: P.y - 6, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, dmg: wd(w), pierce: 1 + Math.floor(w.lv / 5), r: 12, life: 3, kb: 20, el: 'sombra', tg: i ? randomFoe(400) : null, c: this.c, src: w.id,
      fn: soulFn }); } } },
  julgamento: { n: 'Julgamento Solar', ev: 'Ira dos Céus', c: '#ffe98a', d: 'Pilares de luz caem do céu com muito crítico.', dmg: 27, cd: 1.9, reach: 420, fire(w) {
    const n = cnt(w, 1, 2, 12), r = (44 + Math.min(w.lv, 25) * 1.5) * P.area, dmg = wd(w); snd('luz');
    for (let i = 0; i < n; i++) { const e = randomFoe(); if (!e) continue; const x = e.x, y = e.y; fx.push({ k: 'pilar', x, y, r, t: .85, m: .85, c: this.c, ev: stars(w) });
      timers.push({ t: .28, fn: () => { for (const q of near(x, y, r)) hit(q, dmg, { el: 'luz', kb: 60, x, y, src: 'julgamento' }); spark(x, y, '#ffe98a', { n: 6, v: 190, up: 90 }); } }); } } },
  espinhos: { n: 'Raízes Vivas', ev: 'Floresta Faminta', c: '#9be35a', d: 'Raízes com espinhos rasgam o chão em linha.', dmg: 18, cd: 1.5, reach: 300, fire(w) {
    const n = cnt(w, 1, 3, 8), a0 = aim(), len = (220 + Math.min(w.lv, 25) * 6) * P.area, r = 27 * P.area, dmg = wd(w), step = r * 1.15, ev = stars(w); snd('raizes'); snd('snake');
    for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n, hits = new Set(); for (let d = 34, j = 0; d < len; d += step, j++) { const x = P.x + Math.cos(a) * d + rand(-6, 6), y = P.y + Math.sin(a) * d + rand(-6, 6);
      timers.push({ t: j * .03, fn: () => { if (fx.length < 220) fx.push({ k: 'raiz', x, y, r, a: rand(TAU), t: .75, m: .75, c: '#9be35a', ev }); for (const e of near(x, y, r)) if (!hits.has(e)) { hits.add(e); hit(e, dmg, { kb: 50, x, y, src: 'espinhos' }); } } }); } } } },
  tornado: { n: 'Tornado Vivo', ev: 'Olho do Furacão', c: '#b5ffe6', d: 'Tornados vagam pelo campo e arrastam a horda.', dmg: 7, cd: 3.6, reach: 420, fire(w) {
    const n = cnt(w, 1, 4, 6), a0 = aim(), r = (42 + Math.min(w.lv, 25) * 1.4) * P.area; snd('tornado');
    for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; zone({ x: P.x + Math.cos(a) * 30, y: P.y + Math.sin(a) * 30, r, t: 4, dmg: wd(w), pull: 120, wind: 1, ev: stars(w), el: combo('fogo') ? 'fogo' : undefined, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, c: this.c, src: w.id,
      mv(z, dt) { const e = nearest(z.x, z.y, 300); if (e) { const b = Math.atan2(e.y - z.y, e.x - z.x), k = Math.min(1, 1.6 * dt); z.vx += (Math.cos(b) * 120 - z.vx) * k; z.vy += (Math.sin(b) * 120 - z.vy) * k; } z.x += z.vx * dt; z.y += z.vy * dt; if (Math.random() < dt * 5) smoke(z.x, z.y + z.r * .3, { r: 9, t: .6, a: .4, c: z.el ? '#5a463c' : '#b8ab95' }); } }); } } },
};
function updateTurrets(dt) {
  for (const o of turrets) {
    o.t -= dt; o.rec = Math.max(0, o.rec - dt * 6); const e = nearest(o.x, o.y, 340);
    if (e) { const d = wrapA(Math.atan2(e.y - o.y, e.x - o.x) - o.a); o.a += clamp(d, -9 * dt, 9 * dt); }
    if ((o.cd -= dt * P.haste) <= 0 && e) { o.cd = o.sp ? .42 : .5; o.rec = 1; snd('tiro'); const a = Math.atan2(e.y - o.y, e.x - o.x), ev = stars(o.w); shoot({ k: 'ball', x: o.x + Math.cos(a) * 22, y: o.y + Math.sin(a) * 18, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, a, dmg: o.sp ? sd(.6) : wd(o.w) * (combo('prisma') ? 1.2 : 1), pierce: o.sp ? 2 : Math.floor(o.w.lv / 6) + (combo('prisma') ? 2 : 0), r: ev ? 11 : 8, life: .8, kb: 90, c: !o.sp && combo('prisma') ? '#7ff6ff' : ev || o.sp ? '#ff6a2e' : '#ffd08a', src: o.sp ? 'especial' : 'torreta' }); spark(o.x + Math.cos(a) * 26, o.y - 14 + Math.sin(a) * 20, '#ffd08a', { n: 2, v: 150, dir: a }); if (Math.random() < .3) smoke(o.x - 8, o.y - 30, { r: 6, t: .6, a: .5, c: '#c8c8d0' }); }
    if (o.t <= 0) { smoke(o.x, o.y, { n: 4, r: 13, t: .8 }); debris(o.x, o.y, '#8a93a8', 5, 150, true); }
  }
  turrets = turrets.filter(o => o.t > 0);
}

/* ===== Peças ===== */
function setupArmas2() {
  for (const [v, a, b, c, gem] of [['', '#ffffff', '#b9c4d6', '#5f6a82', '#ff8a3a'], ['V', '#eaffff', '#7fdcff', '#2a6aa8', '#ffffff']]) bakeW('machado' + v, 74, 74, q => {
    q.save(); q.rotate(.785); q.fillStyle = grad(q, -4, 0, 4, 0, '#b9834e', '#6a4428'); q.fillRect(-3.5, -30, 7, 62); for (const y of [16, 21, 26]) wline(q, '#e8c890', 2, -3.5, y, 3.5, y + 2);
    for (const s of [-1, 1]) { shape(q, [[s * 3, -26], [s * 14, -30, s * 22, -36], [s * 31, -16, s * 22, 3], [s * 14, -4, s * 3, -7]], grad(q, s * 3, 0, s * 27, 0, c, b, a)); wline(q, c, 1.6, s * 8, -23, s * 15, -16, s * 8, -9); } dot2(q, 0, -16, 5, gem); q.restore();
  });
  for (const [v, a, b, c] of [['', '#ffffff', '#c2cbea', '#5a5f8c'], ['V', '#ffffff', '#d58bff', '#5a1f9a']]) bakeW('adaga' + v, 46, 18, q => { shape(q, [[-6, -4], [12, -4], [21, 0], [12, 4], [-6, 4]], grad(q, 0, -4, 0, 4, a, b, c)); q.fillStyle = '#e0b04a'; q.fillRect(-9, -7, 4, 14); q.fillStyle = '#3a2a4a'; q.fillRect(-19, -2.5, 11, 5); dot2(q, -19, 0, 3, '#d8344e'); });
  for (const [v, a, b, c, cl] of [['', '#ffffff', '#ffe9a0', '#c98a2a', '#c8323a'], ['V', '#ffffff', '#a8e8ff', '#2f7fc8', '#ffffff']]) bakeW('lanca' + v, 176, 40, q => { q.fillStyle = grad(q, 0, -3, 0, 3, '#c9925a', '#6e4526'); q.fillRect(-84, -2.8, 122, 5.6); shape(q, [[34, -5], [48, -15], [84, 0], [48, 15], [34, 5]], grad(q, 0, -14, 0, 14, a, b, c)); wline(q, '#fff', 2, 40, 0, 76, 0); for (const s of [-1, 1]) shape(q, [[36, s * 4], [22, s * 16], [30, s * 3]], b); shape(q, [[28, -4], [8, -13], [14, 0], [8, 13], [28, 4]], cl); });
  bakeW('torre', 48, 44, q => { for (const s of [-1, 1]) wline(q, '#5b6478', 6, s * 3, 2, s * 17, 17); wline(q, '#747e94', 6, 0, 0, 0, 18); q.fillStyle = grad(q, -13, 0, 13, 0, '#c98a4a', '#8a5426', '#5a3418'); q.beginPath(); q.roundRect(-13, -14, 26, 18, 5); q.fill(); wline(q, '#ffd88a', 2, -12, -5, 12, -5); for (const x of [-9, 0, 9]) dot2(q, x, -9, 1.6, '#ffe9b8'); q.fillStyle = '#444c60'; q.fillRect(-13, -21, 6, 9); });
  for (const [v, b, c, t] of [['', '#aeb8cc', '#4a5368', '#ffb04a'], ['V', '#c84a34', '#5a1a1e', '#ffe27a']]) bakeW('cano' + v, 56, 26, q => { q.fillStyle = grad(q, 0, -9, 0, 9, '#eef3ff', b, c); q.beginPath(); q.roundRect(-14, -8, 30, 16, 5); q.fill(); q.fillRect(14, -5, 10, 10); q.fillStyle = c; q.fillRect(21, -7, 5, 14); q.fillStyle = t; q.fillRect(-4, -8, 4, 16); });
  for (const [v, a, b, eye] of [['', '#eafff4', '#8fdcb4', '#0f5a3a'], ['V', '#fff0ff', '#d49cff', '#5a0f7a']]) bakeW('alma' + v, 34, 34, q => { dot2(q, 0, -3, 12, grad(q, 0, -14, 0, 10, a, b), 11); q.fillStyle = b; q.beginPath(); q.roundRect(-7, 4, 14, 9, 3); q.fill(); dot2(q, -4.6, -2, 3.6, eye, 4.2); dot2(q, 5, -2, 3.6, eye, 4.2); dot2(q, -4.6, -2, 1.3, '#fff'); dot2(q, 5, -2, 1.3, '#fff'); for (const x of [-3.5, 0, 3.5]) wline(q, eye, 1.5, x, 8, x, 13); });
  for (const [v, a, b, c] of [['', '#d8ff9a', '#7a9a3a', '#4a3a1e'], ['V', '#ffc0e0', '#b8406a', '#3a1a2a']]) bakeW('raiz' + v, 24, 46, q => { shape(q, [[-7, 21], [-9, 4, -3, -6], [0, -14, 6, -21], [6, -8, 6, 0], [9, 10, 8, 21]], grad(q, -8, 0, 8, 0, b, c)); shape(q, [[-6, 6], [-11, -1], [-4, 0]], a); shape(q, [[6, 3], [11, -6], [5, -5]], a); wline(q, a, 1.6, -2, 15, 0, 0, 4, -14); });
}
Object.assign(HERO_PUSH, { barbaro: 2.6, sombra: 2.2, valquiria: 3, engenheiro: 1.6, necromante: 1.2, paladino: 2.2, druida: 1.2, carrasco: 2.8, samurai: 2.8, piromante: 1.2, gelida: 1.2, anao: 2.6 });
Object.assign(HIT_STYLE, { machado: ['cut', '#ffc89a'], adagas: ['cut', '#cdd4ff'], lanca: ['clash', '#ffe9a0'], torreta: ['clash', '#ffc27a'], almas: ['clash', '#8dffc4'], julgamento: ['clash', '#fff3b0'], espinhos: ['cut', '#c6ff8a'] });

/* ===== Desenho ===== */
const SHOT2 = {
  axe(s, a, v, over) { g.globalAlpha = .6; g.strokeStyle = s.c; g.lineCap = 'round'; g.lineWidth = 4; for (let i = 0; i < 2; i++) { const b = G.t * 15 + i * Math.PI; g.beginPath(); g.arc(s.x, s.y, s.r * 1.15, b - 1.2, b); g.stroke(); } if (v) { g.globalAlpha = .7; lit('#7fdcff', s.x, s.y, s.r * 1.7); } g.globalAlpha = 1; over(() => ws('machado' + v, s.x, s.y, G.t * 15 + s.a0, s.r / 25)); },
  knife(s, a, v, over) { g.globalAlpha = .55; lit(s.c, s.x, s.y, 14); g.globalAlpha = 1; over(() => ws('adaga' + v, s.x, s.y, a, .82)); },
  ball(s, a, v) { g.globalAlpha = .9; lit(s.c, s.x, s.y, s.r * 2.1); if (v) flame('fogo', s.x + Math.cos(a) * 6, s.y + Math.sin(a) * 6, 42, s.life, a - Math.PI / 2); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s.x, s.y, s.r * .75, s.r * .42, a, 0, TAU); g.fill(); },
  soul(s, a, v, over) { g.globalAlpha = .8; flame(v ? 'sombra' : 'veneno', s.x + Math.cos(a) * 9, s.y + Math.sin(a) * 9, 52, s.life * 3, a - Math.PI / 2); g.globalAlpha = .6; lit(v ? '#d49cff' : s.c, s.x, s.y, 25); g.globalAlpha = 1; over(() => { g.save(); g.translate(s.x, s.y); g.scale(s.vx < 0 ? -1 : 1, 1); ws('alma' + v, 0, 0, Math.sin(G.t * 9 + s.y * .02) * .2, .95); g.restore(); }); },
};
REAL.estocada = (f, k) => {
  const v = f.c === '#ffe27a' ? '' : 'V', u = 1 - k, out = Math.min(1, u * 3.4), R = f.r * out, c = Math.cos(f.a), s = Math.sin(f.a);
  g.save(); g.translate(P.x, P.y); g.rotate(f.a); for (const [w, col, al] of [[20, f.c, .45], [9, '#fff', .75]]) { g.globalAlpha = al * k; g.fillStyle = col; g.beginPath(); g.moveTo(20, -w * .3); g.lineTo(R * .8, -w); g.lineTo(R, 0); g.lineTo(R * .8, w); g.lineTo(20, w * .3); g.fill(); }
  g.strokeStyle = f.c; g.lineWidth = 2.5; for (let i = 0; i < 3; i++) { g.globalAlpha = k * .8; const x = R * (.5 + i * .17); g.beginPath(); g.ellipse(x, 0, 5, 13 + i * 5 + u * 14, 0, 0, TAU); g.stroke(); } g.restore();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, k * 3); ws('lanca' + v, P.x + c * (R - 80), P.y + s * (R - 80), f.a, 1); g.globalCompositeOperation = 'lighter'; if (out === 1) { g.globalAlpha = k; starburst(P.x + c * R, P.y + s * R, 34, f.a, f.c); }
};
REAL.pilar = (f, k) => {
  const u = 1 - k, on = sstep(.2, .34, u) * sstep(0, .45, k), w = f.r * (.35 + .55 * on), H = 520;
  g.save(); g.translate(f.x, f.y); g.scale(1, .6); g.rotate(G.t * 1.4 + f.x); g.globalAlpha = Math.min(1, u * 6) * Math.min(1, k * 2.5) * .9; g.drawImage(runeTex(f.c), -f.r, -f.r, f.r * 2, f.r * 2); g.restore();
  if (on > .01) { const q = (r, al, c) => { const l = g.createLinearGradient(f.x - r, 0, f.x + r, 0); l.addColorStop(0, c + '00'); l.addColorStop(.5, c); l.addColorStop(1, c + '00'); g.globalAlpha = al * on; g.fillStyle = l; g.beginPath(); g.moveTo(f.x - r * .7, f.y - H); g.lineTo(f.x + r * .7, f.y - H); g.lineTo(f.x + r, f.y); g.ellipse(f.x, f.y, r, r * .4, 0, 0, Math.PI); g.fill(); }; q(w, .6, f.ev ? '#ffb05a' : f.c); q(w * .4, .95, '#ffffff'); g.globalAlpha = on; lit(f.c, f.x, f.y, f.r * 1.3); starburst(f.x, f.y - 6, f.r * .9 * on, .4, '#fff3b0', 6); }
};
REAL.raiz = (f, k) => {
  const u = 1 - k, z = Math.min(1, u * 9) * Math.min(1, k * 5) * f.r / 27, v = f.ev ? 'V' : ''; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#2a1c12'; g.globalAlpha = .55 * Math.min(1, k * 3); g.beginPath(); g.ellipse(f.x, f.y + 6, f.r * .8, f.r * .35, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { const b = f.a + i * 2.1, h = (.7 + .45 * cellHash(i, f.a)) * z; ws('raiz' + v, f.x + Math.cos(b) * f.r * .42, f.y + 6 + Math.sin(b) * f.r * .2 - 19 * h, Math.cos(b) * .5, h * .9, h); } g.globalCompositeOperation = 'lighter';
};
function drawTornado(z) {
  const a = Math.min(1, z.t * 2, (z.m - z.t) * 4), r = z.r, H = r * 2.5, n = quality > .5 ? 13 : 8; g.save(); g.globalAlpha = a * .35; g.fillStyle = '#6b5a44'; g.beginPath(); g.ellipse(z.x, z.y + r * .3, r * .8, r * .3, 0, 0, TAU); g.fill();
  for (let i = 0; i < n; i++) { const u = i / (n - 1), w = r * (.2 + u * .85), y = z.y + r * .3 - u * H, x = z.x + Math.sin(G.t * 5 + u * 4) * 9 * u, b = G.t * (13 - u * 5) + i * 1.3; g.globalAlpha = a * (.28 + .1 * (i % 2)); g.fillStyle = z.el ? i % 2 ? '#ffb45a' : '#c8431c' : i % 2 ? '#dff8ee' : '#8fb8ae'; g.beginPath(); g.ellipse(x, y, w, w * .3, 0, 0, TAU); g.fill(); g.globalAlpha = a * .85; g.strokeStyle = z.ev && i % 3 === 0 ? '#ffe95c' : z.el ? '#ffd9a0' : '#ffffff'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, w, w * .3, 0, b, b + 1.7); g.stroke(); }
  for (let i = 0; i < 6; i++) { const u = (G.t * .7 + i / 6) % 1, b = G.t * 9 + i * 2, w = r * (.3 + u); g.globalAlpha = a; g.fillStyle = '#5a4a38'; g.fillRect(z.x + Math.cos(b) * w, z.y + r * .3 - u * H + Math.sin(b) * w * .3, 4, 4); }
  if (z.el) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .75; for (let i = 0; i < 4; i++) { const b = G.t * 6 + i * TAU / 4; flame('fogo', z.x + Math.cos(b) * r * .55, z.y + r * .3 + Math.sin(b) * r * .18, r * .95, i); } g.globalCompositeOperation = 'source-over'; }
  if (z.ev && Math.sin(G.t * 23 + z.x) > .75) { g.globalCompositeOperation = 'lighter'; const p = [z.x, z.y - H * .7]; boltPath(z.x, z.y - H * .7, z.x + 14, z.y + r * .3, 40, 3, Math.random, p); g.strokeStyle = '#fff3a0'; g.lineWidth = 2.5; g.globalAlpha = a; strokePts(p); }
  g.restore();
}
function drawTurret(o) {
  const v = stars(o.w) ? 'V' : '', k = Math.min(1, (o.m - o.t) * 5), left = Math.cos(o.a) < 0; shadow(o.x, o.y + 14, 19); if (o.sp) ringAt(o.x, o.y + 12, 26, '#ffb04a', .9, 3); g.globalAlpha = 1; if (o.t < 1.5 && Math.floor(o.t * 9) % 2) g.globalAlpha = .5;
  ws('torre', o.x, o.y, 0, k); g.save(); g.translate(o.x + Math.cos(o.a) * (4 - o.rec * 6), o.y - 17 * k + Math.sin(o.a) * (4 - o.rec * 6)); g.rotate(o.a); if (left) g.scale(1, -1); ws('cano' + v, 0, 0, 0, k); g.restore();
  if (o.rec > .4) { g.save(); g.globalCompositeOperation = 'lighter'; starburst(o.x + Math.cos(o.a) * 34, o.y - 17 + Math.sin(o.a) * 34, 17 * o.rec, o.a, '#ffb04a'); g.restore(); }
  g.globalAlpha = 1;
}
