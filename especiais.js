'use strict';
/* Poder especial de cada herói: tecla E ou botão. Recarrega com o tempo e só dispara com inimigo por perto.
   sd(k) acompanha a vida da horda, então o poder continua útil em qualquer round. Em chefes o dano é reduzido (game.js, hit).
   Desenho em três camadas: chao (sob os personagens), meio (opaco, por cima) e brilho (camada suavizada dos poderes). */
let allies = [], ALLY = null; // ALLY = esqueleto pintado de verde, para não confundir com inimigo
const sd = k => k * 10 * hpScale();
const SP = 'especial', every = (s, dt, gap) => { s.tk = (s.tk ?? 0) - dt; if (s.tk > 0) return false; s.tk += gap; return true; };
/** Ponto com mais inimigos juntos ao alcance. */
function crowd(R, r) {
  let b = null, n = -1; const l = enemies.filter(e => e.hp > 0 && Math.hypot(e.x - P.x, e.y - P.y) < R);
  for (let i = 0; i < Math.min(18, l.length); i++) { const e = l[Math.floor(i * l.length / Math.min(18, l.length))], c = near(e.x, e.y, r).reduce((a, o) => a + (o.boss ? 12 : o.elite ? 4 : 1), 0); if (c > n) { n = c; b = e; } } return b || P;
}
const ringAt = (x, y, r, c, a, w = 3) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * .92, 0, 0, TAU); g.stroke(); };
const runeAt = (x, y, r, c, a, spin = .5) => { g.save(); g.translate(x, y); g.rotate(G.t * spin); g.globalAlpha = a; g.drawImage(runeTex(c), -r, -r, r * 2, r * 2); g.restore(); };
const inOut = s => Math.min(1, s.t * 3, (s.m - s.t) * 5);

const SPEC = {
  arqueira: { n: 'Chuva de Flechas', d: 'Flechas caem por 3 s onde há mais inimigos e deixam todos lentos.', c: '#7dffa8', cd: 22, t: 3.2,
    start(s) { s.r = 170 * P.area; const e = crowd(430, s.r); s.x = e.x; s.y = e.y; s.fall = []; snd('bow'); },
    step(s, dt) {
      if (s.t > .3 && every(s, dt, .085)) { const a = rand(TAU), q = Math.sqrt(Math.random()) * s.r * .92; s.fall.push({ x: s.x + Math.cos(a) * q, y: s.y + Math.sin(a) * q, t: .26 }); if (Math.random() < .3) snd('bow'); }
      for (const f of s.fall) if ((f.t -= dt) <= 0) for (const e of near(f.x, f.y, 46)) { e.slow = Math.max(e.slow, 1); hit(e, sd(3), { kb: 30, src: SP, x: f.x, y: f.y }); } s.fall = s.fall.filter(f => f.t > 0);
    },
    chao(s) { ringAt(s.x, s.y, s.r, this.c, .6 * inOut(s)); runeAt(s.x, s.y, s.r, this.c, .3 * inOut(s)); },
    meio(s) { if (!ART.arrow) return; g.imageSmoothingEnabled = false; for (const f of s.fall) { g.save(); g.translate(f.x + f.t * 90, f.y - f.t * 1150); g.rotate(1.65); g.globalAlpha = 1; g.drawImage(ART.arrow, -34, -32, 64, 64); g.restore(); } } },
  cavaleiro: { n: 'Muralha de Aço', d: 'Por 4 s nada te fere: a muralha empurra a horda e devolve os tiros.', c: '#ffe27a', cd: 26, t: 4,
    start() { snd('ham'); },
    step(s, dt) {
      P.guard = .1; const R = 118 * P.area;
      for (const o of foeShots) if (o.t > 0 && Math.hypot(o.x - P.x, o.y - P.y) < R) { o.t = 0; const a = Math.atan2(-o.vy, -o.vx); shoot({ k: 'ball', x: o.x, y: o.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, a, dmg: sd(2), pierce: 1, r: 9, life: 1, c: '#ffe27a', src: SP }); }
      if (every(s, dt, .4)) { const l = near(P.x, P.y, R); for (const e of l) hit(e, sd(1.2), { kb: 330, src: SP }); if (l.length) snd('ham'); }
    },
    chao(s) { const R = 118 * P.area; ringAt(P.x, P.y + 8, R, this.c, .75 * inOut(s), 4); g.globalAlpha = .1 * inOut(s); g.fillStyle = this.c; g.fill(); },
    meio(s) { const R = 104 * P.area; for (let i = 0; i < 6; i++) { const a = G.t * 2.4 + i * TAU / 6; g.globalAlpha = inOut(s); ws('escudo', P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * .92, 0, Math.min(1, (s.m - s.t) * 6)); } } },
  maga: { n: 'Tempo Parado', d: 'Congela inimigos e tiros por 3,5 s. No fim, os tiros somem e raios caem. Chefes só ficam lentos.', c: '#9fd8ff', cd: 28, t: 3.5,
    start(s) { s.x = P.x; s.y = P.y; for (const e of enemies) e.slow = Math.max(e.slow, 3.6); snd('icecast'); },
    step(s) { G.stop = .1; if (s.t > 0) return; },
    end() { G.stop = 0; foeShots = []; snd('zap'); near(P.x, P.y, 430).sort((a, b) => b.max - a.max).slice(0, 30).forEach((e, i) => { if (i < 9) bolt(e.x + rand(-30, 30), e.y - 260, e.x, e.y, '#9fd8ff'); hit(e, sd(6), { src: SP, noTrigger: 1 }); }); },
    chao(s) { const u = Math.min(1, (s.m - s.t) * 3), r = 900 * u; g.globalAlpha = .2 * Math.min(1, s.t * 3); g.fillStyle = '#5a7fe0'; g.beginPath(); g.arc(s.x, s.y, r, 0, TAU); g.fill(); runeAt(P.x, P.y + 10, 96, this.c, .5 * inOut(s), -.6);
      g.strokeStyle = '#eaf6ff'; g.lineCap = 'round'; for (const [l, a, w] of [[66, s.t / s.m * TAU, 3], [42, s.t * .6, 5]]) { g.globalAlpha = .7 * inOut(s); g.lineWidth = w; g.beginPath(); g.moveTo(P.x, P.y + 10); g.lineTo(P.x + Math.sin(a) * l, P.y + 10 - Math.cos(a) * l); g.stroke(); } } },
  barbaro: { n: 'Fúria de Sangue', d: 'Por 7 s: +70% de velocidade de ataque, corre mais e cada abate cura.', c: '#ff5a4a', cd: 26, t: 7,
    start() { P.haste += .7; snd('elite'); for (const e of near(P.x, P.y, 150)) hit(e, sd(3), { kb: 420, src: SP }); fx.push({ k: 'ring', r: 150, t: .4, m: .4, c: '#ff5a4a' }); },
    step(s, dt) { if (every(s, dt, .12) && Math.hypot(P.vx, P.vy) > 60) spark(P.x, P.y + 14, '#ff5a4a', { v: 50, up: 40 }); }, end() { P.haste -= .7; },
    kill() { P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .008); },
    chao(s) { const p = 1 + Math.sin(G.t * 12) * .06; ringAt(P.x, P.y + 21, 30 * p, this.c, .9 * inOut(s), 4); g.globalAlpha = .35 * inOut(s); lit(this.c, P.x, P.y + 16, 52 * p); } },
  sombra: { n: 'Dança das Sombras', d: 'Vira sombra: 14 cortes certeiros em inimigos próximos, sem levar dano.', c: '#b9a4ff', cd: 21, t: 1.15,
    start(s) { s.seen = new Set(); snd('dash'); },
    step(s, dt) {
      P.guard = .15; if (!every(s, dt, .08)) return;
      const l = near(P.x, P.y, 380), f = l.filter(e => !s.seen.has(e)), e = f.length ? pick(f) : l.length ? pick(l) : null; if (!e) return;
      const first = !s.seen.has(e), a = rand(TAU), old = P.face; s.seen.add(e); P.face = wrapA(a + Math.PI); const pose = heroPose(); P.face = old; pose[3] = 7; pose[4] = 5;
      ghosts.push({ x: e.x + Math.cos(a) * (e.r + 20), y: e.y + Math.sin(a) * (e.r + 20) * .7, side: 1, pose, t: .34 }); pushHit({ k: 'cut', x: e.x, y: e.y - 6, a: rand(TAU), r: 46, t: .24, c: '#cfc2ff' }); snd('sword');
      for (const o of near(e.x, e.y, 48)) hit(o, sd(o === e && first ? 6.5 : 2), { kb: 40, src: SP, x: e.x - Math.cos(a), y: e.y - Math.sin(a) });
    },
    chao(s) { g.globalAlpha = .45 * inOut(s); g.fillStyle = '#1a1030'; g.beginPath(); g.ellipse(P.x, P.y + 18, 60, 26, 0, 0, TAU); g.fill(); } },
  engenheiro: { n: 'Forte de Torretas', d: 'Monta 4 supertorretas ao seu redor por 8 s, sem gastar as suas.', c: '#ffb04a', cd: 27, t: 1,
    start() { const w = P.weapons.find(o => o.id === 'torreta') || { id: 'torreta', lv: 1 }; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * TAU / 4, x = P.x + Math.cos(a) * 82, y = P.y + Math.sin(a) * 66; turrets.push({ tur: 1, sp: 1, w, x, y, r: 16, t: 8, m: 8, cd: .3 + i * .09, a, rec: 0 }); smoke(x, y, { r: 12, t: .6 }); } snd('torreta'); },
    step() {}, chao(s) { ringAt(P.x, P.y, 100 * (1 - s.t / s.m * .4), this.c, s.t * .7); } },
  valquiria: { n: 'Mergulho Celeste', d: 'Salta aos céus, sem levar dano, e cai com a lança esmagando a área.', c: '#ffe9a0', cd: 22, t: .95,
    start(s) { s.r = 185 * P.area; snd('dash'); smoke(P.x, P.y + 18, { n: 3, r: 11, v: 70, t: .6, c: '#b8ab95' }); },
    step(s, dt) { P.guard = .15; const u = 1 - s.t / s.m; P.lift = u < .72 ? Math.sin(u / .72 * Math.PI / 2) * 250 : 250 * (1 - ((u - .72) / .28) ** 2); P.x += P.vx * dt * .9; P.y += P.vy * dt * .9; },
    end(s) { P.lift = 0; P.inv = Math.max(P.inv, .4); shake = Math.max(shake, 7); snd('ham'); fx.push({ k: 'ring', r: s.r, t: .4, m: .4, c: this.c }); crack(P.x, P.y + 14, s.r * .8); debris(P.x, P.y, '#6d5b48', 7, 240, true); for (const e of near(P.x, P.y, s.r)) hit(e, sd(14), { kb: 420, src: SP }); },
    chao(s) { const u = 1 - s.t / s.m; ringAt(P.x, P.y + 10, s.r, this.c, .8); g.globalAlpha = .18 * u; g.fillStyle = this.c; g.beginPath(); g.ellipse(P.x, P.y + 10, s.r * u, s.r * u * .92, 0, 0, TAU); g.fill(); },
    meio(s) { if (s.t / s.m < .3) ws('lancaV', P.x, P.y - P.lift + 30, Math.PI / 2, 1); } },
  necromante: { n: 'Levante dos Mortos', d: 'Oito esqueletos aliados se erguem e lutam por você por 11 s.', c: '#6dffb0', cd: 30, t: 1,
    start() {
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8, x = P.x + Math.cos(a) * 62, y = P.y + Math.sin(a) * 50; allies.push({ ally: 1, type: 'skeleton', spr: ALLY || SPR.skeleton, x, y, r: 15, size: 1, spd: 175, t: 11, m: 11, atkT: 0, hit: 0, slow: 0, st: 9, ph: rand(TAU), face: a, kx: 0, ky: 0 }); debris(x, y + 12, '#5a4a38', 2, 120, true); }
      snd('elite');
    },
    step() {}, chao(s) { runeAt(P.x, P.y + 10, 95, this.c, .6 * Math.min(1, s.t * 2)); } },
  druida: { n: 'Abraço da Floresta', d: 'Raízes prendem todos ao redor por 3 s e você recupera 35% da vida.', c: '#9be35a', cd: 26, t: 3,
    start(s) { s.r = 250 * P.area; s.x = P.x; s.y = P.y; snd('snake'); snd('heal'); let n = 0; for (const e of near(P.x, P.y, s.r)) { if (!e.boss) e.root = 3; if (n++ < 24) fx.push({ k: 'raiz', x: e.x, y: e.y + e.r * .7, r: 25, a: rand(TAU), t: 3, m: 3, c: this.c, ev: 0 }); } },
    step(s, dt) { P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .117 * dt); if (every(s, dt, .5)) for (const e of near(s.x, s.y, s.r)) hit(e, sd(1.7), { src: SP, noTrigger: 1 }); },
    chao(s) { g.globalAlpha = .16 * inOut(s); g.fillStyle = '#3f8a2a'; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * .92, 0, 0, TAU); g.fill(); ringAt(s.x, s.y, s.r, this.c, .7 * inOut(s)); } },
  paladino: { n: 'Solo Sagrado', d: 'Círculo de luz por 6 s: dentro dele você cura e leva 65% menos dano.', c: '#ffe98a', cd: 27, t: 6,
    start(s) { s.r = 150 * P.area; s.x = P.x; s.y = P.y; snd('heal'); },
    step(s, dt) { const inside = Math.hypot(P.x - s.x, P.y - s.y) < s.r; P.ward = inside ? .35 : 1; if (inside) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .045 * dt); if (every(s, dt, .5)) for (const e of near(s.x, s.y, s.r)) hit(e, sd(1.5), { el: 'luz', kb: 120, x: s.x, y: s.y, src: SP, noTrigger: 1 }); },
    end() { P.ward = 1; },
    chao(s) { g.globalAlpha = .15 * inOut(s); g.fillStyle = this.c; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * .92, 0, 0, TAU); g.fill(); runeAt(s.x, s.y, s.r, this.c, .55 * inOut(s), .25); ringAt(s.x, s.y, s.r, '#fff6c8', .7 * inOut(s)); } },
  carrasco: { n: 'Sentença Final', d: 'Correntes puxam até 10 inimigos para perto e a execução mata os feridos.', c: '#b07bff', cd: 23, t: .95,
    start(s) { s.l = near(P.x, P.y, 390).sort((a, b) => b.max - a.max).slice(0, 10); snd('chain'); },
    step(s, dt) { P.guard = .1; if (1 - s.t / s.m < .35) return; for (const e of s.l) if (e.hp > 0 && !e.boss) { const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > 52) { const v = Math.min(d - 50, 820 * dt); e.x += dx / d * v; e.y += dy / d * v; } } },
    end() { shake = Math.max(shake, 5); snd('sword'); snd('ham'); const R = 135 * P.area; for (let i = 0; i < 3; i++) pushHit({ k: 'cut', x: P.x, y: P.y, a: i * 1.05, r: R * .75, t: .28, c: '#d2a6ff' }); for (const e of near(P.x, P.y, R)) { hit(e, sd(9), { kb: 260, src: SP }); if (e.hp > 0 && !e.boss && e.hp < e.max * .35) { e.src = SP; damage(e, e.hp, SP); } } },
    chao(s) { ringAt(P.x, P.y + 8, 135 * P.area, this.c, .6 * inOut(s)); },
    meio(s) { const u = Math.min(1, (1 - s.t / s.m) / .3); for (const e of s.l) { if (e.hp <= 0) continue; const a = Math.atan2(e.y - P.y, e.x - P.x), d = Math.hypot(e.x - P.x, e.y - P.y) * u; if (d < 66 && u === 1) continue; g.globalAlpha = 1; for (let q = 24, i = 0; q < d - 8; q += 15, i++) ws(i % 2 ? 'lado' : 'elo', P.x + Math.cos(a) * q, P.y - 4 + Math.sin(a) * q, a, 1); ws('carrasco', P.x + Math.cos(a) * d, P.y - 4 + Math.sin(a) * d, a, .42); } } },
  samurai: { n: 'Três Luas', d: 'Três cortes velozes atravessam a horda, sem levar dano.', c: '#ff6a5c', cd: 22, t: .96,
    step(s, dt) {
      P.guard = .15; const n = 2 - Math.min(2, Math.floor(s.t / .32)), go = s.t % .32 > .14;
      if (s.n !== n) { s.n = n; const e = nearest(P.x, P.y, 420); s.a = e ? Math.atan2(e.y - P.y, e.x - P.x) : P.face; P.face = s.a; snd('sword'); fx.push({ k: 'estocada', a: s.a, r: 230 * P.area, t: .24, m: .24, c: '#ffb0a4' });
        lineHit(P.x, P.y, s.a, 230 * P.area, 38, sd(5), { kb: 60, src: SP }); pushHit({ k: 'cut', x: P.x + Math.cos(s.a) * 120, y: P.y + Math.sin(s.a) * 120, a: s.a + .5, r: 70, t: .26, c: '#ffd0c8' }); }
      if (go) { P.x += Math.cos(s.a) * 900 * dt; P.y += Math.sin(s.a) * 900 * dt; if (every(s, dt, .045)) ghosts.push({ x: P.x, y: P.y, side: P.side, pose: heroPose(), t: .3 }); }
    },
    start() { P.aimT = 1.2; }, chao(s) { ringAt(P.x, P.y + 18, 34, this.c, .8 * inOut(s)); } },
  piromante: { n: 'Coroa de Fogo', d: 'Por 5 s uma roda de chamas gira com você e queima quem encosta.', c: '#ff8a3c', cd: 25, t: 5,
    start(s) { s.r = 128 * P.area; snd('e_fogo'); },
    step(s, dt) { if (every(s, dt, .25)) for (const e of near(P.x, P.y, s.r + 14)) hit(e, sd(.72), { el: 'fogo', kb: 90, src: SP, noTrigger: 1 }); },
    chao(s) { g.globalAlpha = .13 * inOut(s); g.fillStyle = '#ff5a1e'; g.beginPath(); g.ellipse(P.x, P.y + 8, s.r, s.r * .92, 0, 0, TAU); g.fill(); ringAt(P.x, P.y + 8, s.r, this.c, .7 * inOut(s)); },
    meio(s) { const n = quality > .5 ? 9 : 6; for (let i = 0; i < n; i++) { const a = G.t * 2.8 + i * TAU / n; g.globalAlpha = .9 * inOut(s); flame('fogo', P.x + Math.cos(a) * s.r, P.y + 14 + Math.sin(a) * s.r * .92, 58, i * 1.7); } } },
  gelida: { n: 'Inverno Sem Fim', d: 'Por 4 s o frio trava a horda ao redor. No fim, tudo se estilhaça.', c: '#a8e6ff', cd: 25, t: 4,
    start(s) { s.r = 215 * P.area; snd('icecast'); },
    step(s, dt) { if (every(s, dt, .5)) for (const e of near(P.x, P.y, s.r)) { e.slow = Math.max(e.slow, 1.2); hit(e, sd(.9), { src: SP, noTrigger: 1 }); } },
    end(s) { snd('e_gelo'); shake = Math.max(shake, 4); let n = 0; for (const e of near(P.x, P.y, s.r)) { hit(e, sd(6), { el: 'gelo', kb: 200, src: SP, noTrigger: 1 }); if (!e.boss) e.root = 1; if (n++ < 8) debris(e.x, e.y, '#d5f1ff', 3, 190); } },
    chao(s) { g.save(); g.translate(P.x, P.y + 8); g.scale(1, .92); g.globalAlpha = .5 * inOut(s); g.drawImage(TEX.ice, -s.r, -s.r, s.r * 2, s.r * 2); g.restore(); ringAt(P.x, P.y + 8, s.r, this.c, .7 * inOut(s)); } },
  anao: { n: 'Forja do Trovão', d: 'Quatro marteladas seguidas: cada onda vai mais longe e atordoa.', c: '#ffc46a', cd: 25, t: 1.6,
    step(s, dt) { if (!every(s, dt, .4)) return; s.n = (s.n || 0) + 1; const R = (75 + 45 * s.n) * P.area; snd('ham'); shake = Math.max(shake, 4); P.atkT = ATK_TIME; fx.push({ k: 'ring', r: R, t: .4, m: .4, c: this.c, ham: 1 }); crack(P.x, P.y + 14, R * .6); debris(P.x, P.y, '#6d5b48', 4, 220, true); for (const e of near(P.x, P.y, R)) { hit(e, sd(3.6), { kb: 170, src: SP }); if (!e.boss) e.root = Math.max(e.root || 0, .55); } },
    start() {}, chao(s) { ringAt(P.x, P.y + 10, 255 * P.area, this.c, .5 * inOut(s)); } },
};

const spec = () => SPEC[save.hero];
function resetSpecial() { allies = []; P.sp = null; P.spMax = spec().cd; P.spCd = P.spMax * .4; P.guard = 0; P.lift = 0; P.ward = 1; P.spk = 0; }
/** Usa o poder. Sem ninguém por perto ele é guardado, para não gastar à toa. */
function especial() {
  if (G.mode !== 'play' || P.sp) return;
  const b = $('btnSp'), no = () => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
  if (P.spCd > 0) return no();
  if (!nearest(P.x, P.y, 430)) { no(); if (!(P.spMsg > G.t)) { P.spMsg = G.t + 1; texts.push({ x: P.x, y: P.y - 40, s: 'Ninguém por perto', t: 1, c: '#cdd8f5', z: 15 }); } return; }
  const A = spec(); P.spCd = P.spMax; P.spk = 0; st.sp++; P.sp = { t: A.t, m: A.t }; A.start(P.sp);
  P.atkT = ATK_TIME; P.aimT = AIM_HOLD + ATK_TIME; texts.push({ x: P.x, y: P.y - 46, s: A.n, t: 1.1, c: A.c, z: 21 });
}
function updateSpecial(dt) {
  P.guard -= dt; if (G.stop > 0) G.stop -= dt;
  const s = P.sp, A = spec(); if (s) { s.t -= dt; A.step(s, dt); if (s.t <= 0) { P.sp = null; A.end?.(s); } } else P.spCd -= dt;
  if (allies.length) updateAllies(dt);
}
/** Esqueletos aliados: escolhem um alvo, correm até ele e batem na hora certa da animação. */
function updateAllies(dt) {
  for (const a of allies) {
    a.t -= dt; a.atkT -= dt; if (!a.tg || a.tg.hp <= 0 || Math.hypot(a.tg.x - P.x, a.tg.y - P.y) > 520) { const l = near(a.x, a.y, 230); a.tg = l.length ? pick(l) : nearest(a.x, a.y, 480); }
    const o = a.tg, gx = o ? o.x : P.x + Math.cos(a.ph) * 60, gy = o ? o.y : P.y + Math.sin(a.ph) * 50, dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy) || 1, stop = o ? o.r + 22 : 14, sp = d > stop ? a.spd * Math.min(1, (d - stop) / 20 + .3) : 0;
    a.x += dx / d * sp * dt; a.y += dy / d * sp * dt; for (const b of allies) if (b !== a) { const ex = a.x - b.x, ey = a.y - b.y, q = ex * ex + ey * ey; if (q < 700 && q > .01) { a.x += ex / q * 40 * dt * 6; a.y += ey / q * 40 * dt * 6; } }
    if (o && !sp && a.atkT < -.12) { a.atkT = .55; a.done = false; }
    turnFoe(a, dt, dx / d, dy / d, d, sp); if (o && a.atkT > 0 && !a.done && a.atkU >= FOE_HITS) { a.done = true; if (d < stop + 26) hit(o, sd(1.3), { kb: 60, src: SP, bf: .12, x: a.x, y: a.y }); }
    if (a.t <= 0) { debris(a.x, a.y, '#e8e2cf', 4, 120, true); smoke(a.x, a.y, { r: 10, t: .6, a: .5, c: '#2f7a5c' }); }
  }
  allies = allies.filter(a => a.t > 0);
}
function drawAlly(a) { shadow(a.x, a.y + 20, 15); ringAt(a.x, a.y + 20, 19, '#6dffb0', .95, 3); g.globalAlpha = a.t < 1.5 && Math.floor(a.t * 9) % 2 ? .5 : 1; drawFoe(a); g.globalAlpha = 1; }
function drawSpec(k) {
  if (!P.sp) return; const A = spec(); if (!A[k]) return;
  g.save(); g.globalCompositeOperation = 'source-over'; A[k](P.sp); g.restore(); g.globalAlpha = 1;
}
function setupEspeciais() {
  bakeW('escudo', 40, 46, q => { const p = [[-15, -17], [0, -21, 15, -17], [16, 6, 0, 20], [-16, 6, -15, -17]]; shape(q, p, grad(q, -15, 0, 15, 0, '#f4f7ff', '#a9b6d0', '#66738f')); q.save(); q.scale(.68, .68); shape(q, p, grad(q, 0, -18, 0, 18, '#4f86d8', '#274a8c')); q.restore(); q.fillStyle = '#ffd75a'; q.fillRect(-2, -11, 4, 21); q.fillRect(-8, -5, 16, 4); });
  if (SPR.skeleton?.sheet) { const s = SPR.skeleton, c = document.createElement('canvas'); c.width = s.sheet.width; c.height = s.sheet.height; const q = c.getContext('2d'); q.drawImage(s.sheet, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = .55; q.fillStyle = '#4dffa8'; q.fillRect(0, 0, c.width, c.height); ALLY = { ...s, sheet: c }; }
  $('btnSp').onpointerdown = e => { e.preventDefault(); especial(); };
}
/** Botão: escurece enquanto recarrega e acende quando está pronto. */
function hudSpecial() {
  const b = $('btnSp'), k = P.sp ? 1 : clamp(P.spCd / P.spMax, 0, 1), on = k <= 0;
  if (b.dataset.h !== save.hero) { b.dataset.h = save.hero; b.style.setProperty('--c', spec().c); b.setAttribute('aria-label', 'Especial: ' + spec().n); b.querySelector('span').innerHTML = ico('sp_' + save.hero, spec().c); }
  $('spfill').style.height = k * 100 + '%'; put('spn', on ? TOUCH ? '' : 'E' : P.sp ? '' : Math.ceil(P.spCd));
  if (b.classList.contains('ready') !== on) { b.classList.toggle('ready', on); if (on) snd('magnet'); }
}
const specLine = id => `<b>${HEROES[id].name}</b> · ${ico('sp_' + id, SPEC[id].c)} <b style="color:${SPEC[id].c}">${SPEC[id].n}</b><br>${SPEC[id].d} Recarga: ${SPEC[id].cd} s`;
