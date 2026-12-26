'use strict';
/* Sangue: respingo no golpe, gotas que caem e mancham o chão, poça sob o corpo. Só visual.
   Aranhas têm sangue da própria cor; esqueletos e golens soltam apenas lascas. Zumbis sangram mais escuro. */
let drops = [], stains = [];
const RED = '#990b13', BLOOD = { spider: '#7d9a1f', frostSpider: '#3f9fc4', skeleton: null, golem: null };
const bloodOf = e => e.boss ? (['lich', 'colosso', 'vazio'].includes(e.boss.spr) ? null : e.boss.spr === 'hidra' ? BLOOD.spider : e.boss.spr === 'spiderQueen' ? BLOOD.spider : RED) : e.spr.gore ? '#5e0f14' : e.type in BLOOD ? BLOOD[e.type] : RED;

const poolCache = {};
/** Mancha molhada: centro cheio, gotas soltas em volta, borda escura e reflexo de luz. */
function poolTex(color) {
  const list = poolCache[color] || (poolCache[color] = []); if (list.length > 4) return pick(list);
  const c = rgb(color), o = rand(60), sat = Array.from({ length: 9 }, () => { const a = rand(TAU), d = rand(.58, .88); return [Math.cos(a) * d, Math.sin(a) * d, rand(.03, .1)]; });
  const field = (x, y) => { let v = sstep(.72, .5, Math.hypot(x, y) + (.5 - fbm(x * 2.1 + o, y * 2.1 + 20, 3)) * .75); for (const [a, b, r] of sat) v = Math.max(v, sstep(r, r * .6, Math.hypot(x - a, y - b))); return v; };
  const t = bake(96, 96, (px, py) => { const x = px / 48 - 1, y = py / 48 - 1, v = field(x, y); if (v < .02) return null; const inner = field(x - .07, y - .09), n = fbm(x * 3 + o, y * 3 + 9, 3), l = .72 + n * .5 - (1 - inner) * .3, hi = sstep(.63, .72, n) * inner * 60; return [c[0] * l + hi, c[1] * l + hi * .75, c[2] * l + hi * .75, v * .94]; });
  list.push(t); return t;
}

function bleed(e, n, v, dir) {
  const c = bloodOf(e); if (!c || !onScreen(e, 40)) return;
  n = Math.ceil(n * quality);
  for (let i = 0; i < n && drops.length < 240 * quality * VFX; i++) {
    const a = dir === undefined ? rand(TAU) : dir + rand(-.55, .55), s = rand(.25, 1) * v;
    drops.push({ x: e.x + rand(-.3, .3) * e.r, y: e.y + e.r * .8, z: rand(.6, 1.7) * e.r, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .8, vz: rand(30, 190), w: 0, vw: 0, r: rand(1.3, 3.4) * (e.boss ? 1.6 : 1), c, t: 1.6 });
  }
}
function stain(x, y, r, c, t, grow = 0, a = .85) {
  if (stains.length > 170 * quality * VFX) stains.shift();
  stains.push({ x, y, r, c, img: poolTex(c), t, m: t, grow, a, w: rand(TAU) });
}
/** Chamado a cada golpe direto. (x, y) é de onde veio o ataque. */
function bloodHit(e, x, y, crit) {
  const now = G.t; if (now - (e.bledAt ?? -1) < .07) return; e.bledAt = now;
  const d = Math.atan2(e.y - y, e.x - x); bleed(e, crit ? 7 : 3, crit ? 230 : 150, d);
  const c = bloodOf(e); if (c && onScreen(e, 40) && (crit || Math.random() < .4)) smoke(e.x, e.y - e.r * .2, { c, r: crit ? 9 : 6, g: 20, t: .3, a: .55, up: 4, v: 30 });
}
function bloodDeath(e) {
  const c = bloodOf(e); if (!c) return;
  bleed(e, e.boss ? 60 : e.elite ? 18 : 9, e.boss ? 330 : 210, e.boss ? undefined : Math.atan2(e.y - P.y, e.x - P.x));
  if (onScreen(e, 60)) stain(e.x + rand(-4, 4), e.y + e.r * 1.2, e.r * rand(1.5, 2.2), c, e.boss ? 20 : 11, 1);
}
function updateBlood(dt) {
  let n = 0;
  for (const o of drops) {
    o.t -= dt; const px = o.x, py = o.y; fall(o, dt, 0);
    if (o.z <= 0) { if (Math.random() < .55 * quality) stain(px, py, o.r * rand(2, 4.2), o.c, rand(5, 9)); } else if (o.t > 0) drops[n++] = o;
  }
  drops.length = n; age(stains, dt);
}
function drawStains(id, dentro) {
  for (const s of stains) if (id ? s.m - s.t > 1 && dentro(s, s.r) : !(s.id <= chaoA.id) && onScreen(s, s.r)) {
    if (id) s.id ??= id; const old = s.m - s.t, r = s.r * (s.grow ? .35 + .65 * Math.min(1, old * 1.4) : 1); // a poça se espalha
    g.globalAlpha = s.a * Math.min(1, s.t / 2.5) * (old > 4 ? Math.max(.7, 1 - (old - 4) * .06) : 1);
    g.save(); g.translate(s.x, s.y); g.scale(1, .62); g.rotate(s.w); g.drawImage(s.img, -r, -r, r * 2, r * 2); g.restore();
  }
  g.globalAlpha = 1;
}
function drawDrops() {
  g.lineCap = 'round';
  for (const o of drops) if (onScreen(o)) { const y = o.y - o.z; g.strokeStyle = o.c; g.lineWidth = o.r * 1.5; g.beginPath(); g.moveTo(o.x, y); g.lineTo(o.x - o.vx * .028, y - (o.vy - o.vz) * .028); g.stroke(); }
}
