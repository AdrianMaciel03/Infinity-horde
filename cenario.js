'use strict';
/* Cenário: chão com textura, manchas (terra, água, gelo...), grama que balança e objetos em 3D.
   Árvores, arbustos, cercas, pedras e prédios são sólidos para o herói e para os inimigos (menos chefes e morcegos). Tudo é sorteado por posição, então o mapa é infinito e sempre igual. */
/* recorte na folha: x, y, largura, altura, base x, base y, sombra, brilho */
const PROP = { pinheiro: [0,0,57,90,29,86,34], nevado: [57,0,57,89,29,84,34], carvalho: [114,0,75,85,38,78,44], palmeira: [189,0,75,78,25,74,24], salgueiro: [264,0,56,73,25,68,39], morta: [320,0,55,72,29,67,19], urbana: [375,0,45,67,22,59,31], vazio: [420,0,54,65,29,60,31,'#c78cff'], queimada: [474,0,62,63,25,58,19], macieira: [536,0,54,62,25,57,34], congelada: [590,0,50,60,17,56,18], obelisco: [0,90,30,56,15,48,19,'#c78cff'], cacto: [30,90,36,50,17,44,19], ametista: [66,90,46,50,21,42,27,'#b98cff'], obsidiana: [112,90,48,49,23,40,27,'#ff7a2e'], coluna: [160,90,53,48,17,39,26], gelo: [213,90,42,47,19,38,27,'#9fe4ff'], arenito: [255,90,44,46,22,38,32], boneco: [299,90,36,45,17,41,16], gigante: [335,90,42,42,19,37,26,'#b6ff96'], carro: [377,90,64,42,32,31,40], taxi: [441,90,64,42,32,31,40], junco: [505,90,31,39,14,33,16], vulcao: [536,90,48,34,24,22,32,'#ff7a2e'], flutuante: [584,90,35,33,17,38,23,'#c78cff'], banco: [0,146,43,31,21,24,29], florido: [43,146,34,30,15,23,23], magma: [77,146,43,30,18,22,27,'#ff7a2e'], caveiras: [120,146,35,30,17,21,23], ossada: [155,146,56,29,23,18,32], musgo: [211,146,39,29,20,20,26], cerca: [250,146,52,28,25,22,32], pedraneve: [302,146,40,28,17,20,26], tronco: [342,146,54,27,26,20,35], barril: [396,146,19,27,9,22,14], arbusto: [415,146,36,26,14,21,26], pedra: [451,146,40,26,17,19,24], lixeira: [491,146,29,26,9,20,13], vaso: [520,146,33,25,10,20,16], cactobola: [553,146,29,22,11,18,18], hidrante: [582,146,18,22,9,17,10], toco: [600,146,27,21,11,15,16], cone: [0,177,19,21,9,15,10], galhos: [19,177,22,19,12,16,15], cogumelo: [41,177,24,18,10,12,13] };
const P_PX = 1.5, CHUNK = 320;
/* props = peso de cada objeto; dens = chance por espaço; grass = tufos por bloco; blades = cores da base à ponta; flor = cores das flores */
const SCENE = {
  'Campina Verde': { kind: 'campo', dens: .52, props: { carvalho: 4, macieira: 2.5, pinheiro: 3, arbusto: 4, florido: 4, toco: 1.5, tronco: 1.5, cogumelo: 2, pedra: 2.5, cerca: 1 }, grass: 135, blades: ['#2f6b28', '#4c9a34', '#74c04a', '#a4de66'], flor: ['#ffffff', '#ffd84a', '#ff8fc0', '#8fb8ff'], patch: 'terra' },
  'Cidade Perdida': { kind: 'cidade', dens: .5, props: { lixeira: 3, barril: 2.5, banco: 2, cone: 3, hidrante: 2, urbana: 4, arbusto: 2 }, grass: 20, blades: ['#3c5a3a', '#557a48', '#7a9c5c', '#a4c07a'], flor: ['#ffd84a'], patch: 'gramado' },
  'Deserto Rubro': { kind: 'areia', dens: .42, props: { cacto: 4, cactobola: 3, palmeira: 1.5, ossada: 1.3, arenito: 2.5, galhos: 3, vaso: 1 }, grass: 26, blades: ['#7a5a26', '#a5803a', '#cfa753', '#ecd07c'], flor: ['#ff7a5c'], patch: 'duna' },
  'Pântano Sombrio': { kind: 'lama', dens: .5, props: { morta: 2.5, salgueiro: 2, gigante: 2, junco: 4, musgo: 2.5, tronco: 1.5, toco: 1 }, grass: 105, blades: ['#2c3a1a', '#4c6128', '#74883a', '#a3b355'], flor: ['#c79bff', '#b6ff96'], patch: 'agua' },
  'Geleira Eterna': { kind: 'neve', dens: .42, props: { nevado: 4, gelo: 3, pedraneve: 3, boneco: .5, congelada: 2 }, grass: 34, blades: ['#5c8fae', '#8fbdd6', '#c4e2f0', '#ffffff'], flor: ['#bfeaff'], patch: 'lago' },
  'Fortaleza de Lava': { kind: 'rocha', dens: .42, props: { obsidiana: 3, queimada: 2.5, magma: 3, caveiras: 1.5, vulcao: 1.5 }, grass: 26, blades: ['#241618', '#4a2a28', '#8a3e24', '#ff8a3a'], flor: ['#ffb04a'], patch: 'brasa' },
  'Abismo Arcano': { kind: 'arcano', dens: .42, props: { ametista: 3, coluna: 2, obelisco: 1.5, vazio: 2, flutuante: 2 }, grass: 56, blades: ['#2a1f62', '#5a40b0', '#9468e6', '#dcb0ff'], flor: ['#7ff6ff', '#ff9df0'], patch: 'nebula' },
};
const LEAFY = { carvalho: 1, macieira: 1, pinheiro: 1, palmeira: 1, salgueiro: 1, urbana: 1, nevado: 1, junco: 2, arbusto: .6, florido: .6, vazio: .7 };

/* ===== Texturas ===== */
/** Ruído que emenda a cada p unidades. */
function pnoise(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
  const m = q => ((q % p) + p) % p, x0 = m(xi), x1 = m(xi + 1), y0 = m(yi) << 6, y1 = m(yi + 1) << 6, a = LAT[y0 + x0], b = LAT[y0 + x1], c = LAT[y1 + x0], d = LAT[y1 + x1];
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}
const pfbm = (u, v, p, n = 3) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * pnoise(u * p, v * p, p); t += a; a *= .5; p *= 2; } return s / t; };
/** Placas rachadas que emendam: [distância da rachadura, sorteio da placa]. */
function plates(u, v, n) {
  const x = u * n, y = v * n, cx = Math.floor(x), cy = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const kx = ((cx + i) % n + n) % n, ky = ((cy + j) % n + n) % n, d = Math.hypot(cx + i + cellHash(kx + 3, ky) - x, cy + j + cellHash(ky, kx + 7) - y); if (d < a) { b = a; a = d; id = cellHash(kx, ky + 5); } else if (d < b) b = d; }
  return [b - a, id];
}
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Ladrilho de 320 pixels, que cobre 640 no mundo. */
const groundTile = T => T.ground ??= groundJob(T).passo(1e9);
function groundJob(T) {
  if (T.job) return T.job;
  const N = 320, kind = SCENE[T.name].kind, A = rgb(T.a), B = rgb(T.b), C = rgb(T.c), D = rgb(T.deco), dark = mixC(B, [10, 10, 30], .16), pal = [dark, B, mixC(B, A, .6), A, mixC(A, C, .6), C];
  return T.job = bakeJob(N, N, (x, y) => {
    const u = x / N, v = y / N, big = pfbm(u, v, 5), fine = pfbm(u + .37, v + .11, 32, 2), j = (cellHash(x, y) - .5) * .5; let k = 2.6 + (big - .5) * 7 + (fine - .5) * 2.2 + j, add = null;
    if (kind === 'areia') { const s = Math.sin((v * 22 + pfbm(u, v, 6, 2) * 2.4) * TAU); k += s > .72 ? 1.3 : s < -.8 ? -1 : 0; }
    else if (kind === 'neve') { const [e, id] = plates(u + pfbm(u, v, 8, 2) * .05, v, 6); k = 3 + (big - .5) * 6 + id * .8 + j * .6; if (e < .035) add = mixC(C, [255, 255, 255], .55); }
    else if (kind === 'rocha') { const [e, id] = plates(u + pfbm(u, v, 10, 2) * .05, v + pfbm(v, u, 10, 2) * .05, 9); k = 2 + id * 2.4 + (big - .5) * 4 + (fine - .5) * 2; if (e < .07) { const h = sstep(.5, .72, big); add = h > .15 ? mixC([120, 34, 18], [255, 150, 50], h * (1 - e / .07)) : mixC(dark, [0, 0, 0], .35); } }
    else if (kind === 'arcano') { const [e, id] = plates(u + pfbm(u, v, 8, 2) * .06, v, 7); k = 1.6 + id * 1.6 + (big - .5) * 6 + j * .5; if (e < .04) add = mixC(dark, D, sstep(.45, .7, big) * .8); else if (cellHash(x + 9, y + 4) > .9985) add = [226, 206, 255]; }
    else if (kind === 'cidade') { const s = 40, tx = x % s, ty = y % s, id = cellHash((x / s | 0) + 2, (y / s | 0) + 9); k = 2.4 + id * 1.5 + (big - .5) * 3 + (fine - .5) * 1.6; if (tx === 0 || ty === 0) add = mixC(dark, big > .56 ? [70, 104, 62] : [30, 34, 48], .45); else if (tx === 1 || ty === 1) k += 1; }
    else if (kind === 'lama') { k -= .3; if (big < .36 && fine > .62) add = mixC(C, [190, 200, 140], .3); }
    return [...(add || pal[clamp(Math.round(k), 0, 5)]), 1];
  }, c => {
  const q = c.getContext('2d'); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  if (kind === 'campo' || kind === 'lama') for (let i = 0; i < 2600; i++) { const x = r() * N | 0, y = r() * (N - 4) | 0, h = 2 + (r() * 3 | 0); q.globalAlpha = .5; q.fillStyle = r() < .5 ? T.c : T.deco; q.fillRect(x, y, 1, h); if (r() < .5) q.fillRect((x + 1) % N, y + 1, 1, h - 1); }
  else for (let i = 0; i < 260; i++) { const x = r() * (N - 4) | 0, y = r() * (N - 3) | 0; q.globalAlpha = .55; q.fillStyle = T.deco; q.fillRect(x, y, 2, 1); q.fillStyle = T.c; q.fillRect(x, y - 1, 2, 1); }
  });
}
/** Contorno irregular da mancha: abaixo de .82 é dentro. x e y nos pixels da textura (210 × 140). */
const patchEdge = (x, y) => Math.hypot(x / 105 - 1, y / 70 - 1) + (.5 - fbm(x / 24 + 5, y / 20 + 3, 4)) * .8;
/** Mancha grande no chão, com o material de cada mapa. */
const patchTex = kind => TEX['patch' + kind] ??= patchJob(kind).passo(1e9), patchJobs = {};
function patchJob(kind) {
  return patchJobs[kind] ??= bakeJob(210, 140, (x, y) => {
    const dx = x / 105 - 1, dy = y / 70 - 1, d = Math.hypot(dx, dy), n = fbm(x / 24 + 5, y / 20 + 3, 4), e = d + (.5 - n) * .8, m = sstep(.86, .78, e); if (m < .5) return null;
    const f = fbm(x / 7 + 20, y / 6, 3), h = cellHash(x, y), rim = sstep(.62, .78, e), q = (a, b, t) => mixC(a, b, Math.round(clamp(t, 0, 1) * 4) / 4); let c;
    if (kind === 'terra') {
      const gx = Math.floor(x / 9), gy = Math.floor(y / 8), hs = cellHash(gx + 3, gy + 8), px = gx * 9 + 2 + hs * 4, py = gy * 8 + 2 + cellHash(gy, gx) * 3, sd0 = Math.hypot((x - px) / 1.25, y - py), cr = Math.abs(vnoise(x / 13 + 31, y / 9 + 12) - .5);
      c = q([128, 92, 58], [178, 134, 86], n * 1.9 - .55 + (f - .5) * .7); if (cr < .022 && e < .68) c = mixC(c, [92, 62, 40], .6); // rachaduras
      if (hs > .9) { if (sd0 < 1.9) c = y < py ? [206, 194, 172] : [158, 144, 124]; else if (sd0 < 2.8 && y > py) c = [98, 68, 44]; } // pedrinhas com sombra
      if (rim > .3) c = dy < .1 ? mixC(c, [84, 56, 36], .75) : mixC(c, [206, 164, 108], .45); // degrau: sombra em cima, luz embaixo
    }
    else if (kind === 'duna') { const s = Math.sin(y * .55 + n * 14); c = q([204, 146, 86], [238, 190, 122], .5 + s * .4 + (f - .5)); if (rim > .5) c = mixC(c, [184, 122, 66], .4); }
    else if (kind === 'agua') { c = q([34, 58, 52], [58, 92, 74], f * 1.3 - .2); if (rim > .35) c = [44, 48, 28]; else if (Math.sin(y * .7 + n * 20) > .93) c = [128, 168, 138]; }
    else if (kind === 'lago') { const cr = Math.abs(vnoise(x / 15 + 3, y / 13 + 50) - .5); c = q([120, 188, 224], [188, 230, 248], f * 1.4 - .1); if (cr < .018) c = [240, 252, 255]; if (rim > .4) c = [226, 243, 252]; }
    else if (kind === 'brasa') { const cr = Math.abs(vnoise(x / 12 + 7, y / 11 + 20) - .5); c = q([40, 26, 30], [70, 44, 46], f * 1.3 - .1); if (cr < .05 && e < .66) c = q([170, 44, 16], [255, 204, 90], 1 - cr / .05); if (rim > .4) c = [44, 26, 28]; }
    else if (kind === 'nebula') { c = q([22, 12, 58], [96, 52, 170], n * 2 - .65); if (h > .988) c = [240, 230, 255]; if (rim > .4) c = [140, 96, 226]; }
    else { c = q([70, 118, 56], [104, 156, 74], f * 1.5 - .25); if (rim > .55) c = [150, 154, 166]; }
    return [...c, 1];
  });
}
const TUFT = 26, BENDS = 7;
/** Folha com todos os tufos do mapa: colunas = inclinação, linhas = tipo. */
function tuftSheet(T) {
  if (T.tufts) return T.tufts;
  const S = SCENE[T.name], rows = 4 + S.flor.length, c = document.createElement('canvas'); c.width = TUFT * BENDS; c.height = TUFT * rows; const q = c.getContext('2d');
  for (let r = 0; r < rows; r++) for (let b = 0; b < BENDS; b++) {
    let s = r * 97 + 13; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, ox = b * TUFT, oy = r * TUFT, n = [7, 10, 13, 9][r] || 6, top = [8, 11, 9, 19][r] || 12, bend = (b - 3) * 2.3;
    for (let i = 0; i < n; i++) {
      const bx = 13 + (i - (n - 1) / 2) * (r === 2 ? 1.5 : 1.1) + rnd() - .5, h = top * (.6 + rnd() * .4), lean = (bx - 13) * .55 + (rnd() - .5) * 2;
      for (let t = 0; t <= h; t++) { const k = t / h, w = k * k * (h / 12); q.fillStyle = S.blades[Math.min(3, Math.floor(k * 3.4 + rnd() * .6))]; q.fillRect(ox + Math.round(bx + lean * w + bend * w), oy + 24 - Math.round(t * (1 - Math.abs(bend) * .02)), 1, 1); }
      if (r === 3 && i % 2) { q.fillStyle = S.blades[3]; const w = h / 12, x = ox + Math.round(bx + (lean + bend) * w), y = oy + 24 - Math.round(h); q.fillRect(x, y - 2, 1, 4); q.fillRect(x + 1, y - 1, 1, 2); }
    }
    if (r > 3) for (let i = 0; i < 3; i++) { const h = 9 + i * 2.4, w = h / 12, x = ox + Math.round(13 + (i - 1) * 4.5 + ((i - 1) * 1.6 + bend) * w), y = oy + 24 - Math.round(h); q.fillStyle = S.flor[r - 4]; q.fillRect(x - 1, y, 3, 1); q.fillRect(x, y - 1, 1, 3); q.fillStyle = r === 4 ? '#ffce3a' : '#fff6d0'; q.fillRect(x, y, 1, 1); }
  }
  return T.tufts = c;
}

/* ===== Sorteio por bloco ===== */
const chunks = new Map();
const onRoad = (x, y, m = 74) => Math.abs(x - Math.round(x / BLOCK) * BLOCK) < m || Math.abs(y - Math.round(y / BLOCK) * BLOCK) < m;
function patchAt(T, bx, by) { // no máximo uma mancha a cada 640
  const h = cellHash(bx * 3.1 + 7, by * 5.3 + 2); if (h > (T.city ? .8 : .66)) return null;
  const x = bx * 640 + (T.city ? 320 : 190 + h * 390), y = by * 640 + (T.city ? 320 : 170 + cellHash(by, bx) * 300);
  return !T.city && Math.hypot(x, y) < 150 ? null : { x, y, r: T.city ? 104 : 120 + cellHash(bx + 4, by) * 90, f: cellHash(by, bx + 9) < .5 };
}
function chunkAt(T, cx, cy) {
  preparaMapa();
  const key = T.name + cx + ',' + cy; let c = chunks.get(key); if (c) return c;
  if (chunks.size > 260) chunks.clear();
  const S = SCENE[T.name], x0 = cx * CHUNK, y0 = cy * CHUNK, tufts = [], props = [], soft = !T.city && (S.patch === 'terra' || S.patch === 'agua'); let s = Math.floor(cellHash(cx + .5 + THEMES.indexOf(T) * 13, cy + .25) * 2147483000) + 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const pt = patchAt(T, Math.floor(cx / 2), Math.floor(cy / 2)), inPatch = (x, y, k) => pt && Math.hypot((x - pt.x) / pt.r, (y - pt.y) / (pt.r * .667)) < k, edge = (x, y) => patchEdge(105 + (x - pt.x) / pt.r * (pt.f ? -105 : 105), 70 + (y - pt.y) / (pt.r * .667) * 70);
  const livre = (x, y) => { if (!T.city) return !inPatch(x, y, 1) && Math.hypot(x - x0 - 160, y - y0 - 160) > 60; if (onRoad(x, y, 88)) return false; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const o = buildingAt(slotOf(x) + a, slotOf(y) + b); if (o && Math.hypot(o.x - x, o.y - y) < 108) return false; } return true; };
  const total = Object.values(S.props).reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) {
    const roll = rnd(), x = x0 + (i % 2) * 160 + 24 + rnd() * 112, y = y0 + (i >> 1) * 160 + 24 + rnd() * 112; let w = rnd() * total, id;
    for (const k in S.props) { id = k; if ((w -= S.props[k]) <= 0) break; }
    if (roll > S.dens * mata(x, y) || Math.hypot(x, y) < 140 || !T.city && inPatch(x, y, .85)) continue;
    if (T.city) { if (onRoad(x, y, 88)) continue; let hitB = false; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const o = buildingAt(slotOf(x) + a, slotOf(y) + b); if (o && Math.hypot(o.x - x, o.y - y) < 108) hitB = true; } if (hitB) continue; }
    props.push({ prop: PROP[id], id, x, y, flip: rnd() < .5 });
  }
  if (T.city && cy % 2 === 0 && rnd() < .3) { const id = rnd() < .6 ? 'carro' : 'taxi', side = rnd() < .5; props.push({ prop: PROP[id], id, x: x0 + 125 + rnd() * 75, y: y0 + (side ? -20 : 42), flip: side }); }
  const muro = ruinaAt(T, cx, cy, pt); if (muro) props.splice(0, props.length, ...muro);
  const n = S.grass * (T.city && inPatch(x0 + 160, y0 + 160, 3) ? 3 : 1);
  for (let i = 0; i < n; i++) { // nasce em moitas: mais denso onde o ruído é alto
    const x = x0 + rnd() * CHUNK, y = y0 + rnd() * CHUNK, m = vnoise(x / 95 + 500, y / 95 + 500), r = rnd(), v = rnd();
    if (T.city) { if (onRoad(x, y, 66) || !inPatch(x, y, .8) && r > .18) continue; } else if (m < .36 && r > .25 || (soft ? inPatch(x, y, 1.3) && edge(x, y) < .84 : inPatch(x, y, .74))) continue;
    tufts.push({ x, y, v: v < .13 ? 4 + Math.floor(rnd() * S.flor.length) : m > .66 && v < .5 ? 3 : Math.floor(rnd() * 3), w: x * .011 + y * .005 });
  }
  if (soft && pt) for (let i = 0; i < 700; i++) { // grama cobrindo a borda da mancha
    const x = x0 + rnd() * CHUNK, y = y0 + rnd() * CHUNK, v = rnd(); if (!inPatch(x, y, 1.3)) continue; const e = edge(x, y - 6); if (e > .79 && e < .9) tufts.push({ x, y, v: v < .06 ? 4 + Math.floor(rnd() * S.flor.length) : Math.floor(rnd() * 3), w: x * .011 + y * .005 });
  }
  tufts.sort((a, b) => a.y - b.y); c = { tufts, props: semeiaBarris(T, cx, cy, props, livre), pt: cx % 2 === 0 && cy % 2 === 0 ? pt : null }; chunks.set(key, c); return c;
}

/* ===== Desenho ===== */
let propsNow = [];
/* O chão (textura, manchas, ruas, grama e marcas antigas de sangue) é pintado numa camada um pouco maior que a tela e depois só copiado.
   Uma camada aparece enquanto a outra é refeita aos poucos, uma parte por quadro: a grama continua balançando, com bem menos desenho por quadro. */
const CHAO_M = 90, CHAO_N = 4, chao = () => { const c = document.createElement('canvas'); return { c, q: c.getContext('2d', { alpha: false }), x: 0, y: 0, id: 0, key: '' }; };
let chaoA = chao(), chaoB = chao(), chaoP = 0, chaoId = 0, chaoT = -1;
/** Pinta uma parte da camada: 0 = fundo; 1 a CHAO_N = faixas de grama; a última = marcas antigas. Devolve true quando termina. */
function pintaChao(b, parte) {
  const T = G.theme || THEMES[0], S2 = SCENE[T.name], t = G.t || performance.now() / 1000, w = VW + CHAO_M * 2, h = VH + CHAO_M * 2;
  if (!parte) {
    const cw = Math.ceil(w * S), ch = Math.ceil(h * S); if (b.c.width !== cw || b.c.height !== ch) { b.c.width = cw; b.c.height = ch; }
    const lead = Math.min(.45, slowness * .009), go = v => clamp(v * lead, -65, 65); b.x = cam.x + (P ? go(P.vx) : 0); b.y = cam.y + (P ? go(P.vy) : 0); b.key = chaoKey(); b.lead = lead; // centrada um pouco à frente do herói
    b.q.setTransform(S, 0, 0, S, cw / 2 - b.x * S, ch / 2 - b.y * S);
  }
  const x0 = b.x - w / 2, y0 = b.y - h / 2, old = g; g = b.q; g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  try {
    if (!parte) {
      const tile = groundTile(T), px = patchTex(S2.patch);
      for (let x = Math.floor(x0 / 640) * 640; x < x0 + w; x += 640) for (let y = Math.floor(y0 / 640) * 640; y < y0 + h; y += 640) g.drawImage(tile, x, y, 640.6, 640.6);
      for (let bx = Math.floor((x0 - 260) / 640); bx <= Math.floor((x0 + w + 260) / 640); bx++) for (let by = Math.floor((y0 - 200) / 640); by <= Math.floor((y0 + h + 200) / 640); by++) {
        const p = patchAt(T, bx, by); if (!p) continue; const w = p.r, h = p.r * .667;
        g.save(); g.translate(p.x, p.y); if (p.f) g.scale(-1, 1); g.drawImage(px, -w, -h, w * 2, h * 2); g.restore();
        if (S2.patch === 'brasa' || S2.patch === 'nebula') { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .16 + .07 * Math.sin(t * 1.6 + p.x); lit(S2.patch === 'brasa' ? '#ff6a1e' : '#8a5cff', p.x, p.y, p.r * .95); g.restore(); }
        else if (S2.patch === 'agua' || S2.patch === 'lago') { g.fillStyle = S2.patch === 'agua' ? '#cfe8c8' : '#ffffff'; for (let i = 0; i < 7; i++) { const u = (t * .22 + i * .37) % 1, a = i * 2.4, q = .2 + (i % 3) * .17; g.globalAlpha = Math.sin(u * Math.PI) * .5; g.fillRect(p.x + Math.cos(a) * p.r * q - 9 + u * 10, p.y + Math.sin(a) * p.r * q * .6, 18 * Math.sin(u * Math.PI), 1.6); } g.globalAlpha = 1; }
      }
      if (T.city) { g.imageSmoothingEnabled = true; drawRoads(x0, y0, w, h); } return false;
    }
    if (parte > CHAO_N) { g.imageSmoothingEnabled = true; const dentro = (o, r) => Math.abs(o.x - b.x) < w / 2 + r && Math.abs(o.y - b.y) < h / 2 + r; b.id = ++chaoId; if (P) { drawStains(b.id, dentro); drawMarks(b.id, dentro); } return true; }
    const sheet = tuftSheet(T), wind = (sky.k === 'chuva' ? 1 + sky.a : 1) * (calm ? .3 : 1), z = TUFT * P_PX, keep = quality < .5 ? 2 : 1, hx = P ? P.x + P.vx * b.lead * .7 : 1e9, hy = P ? P.y + P.vy * b.lead * .7 + 18 : 1e9;
    const c0 = Math.floor((y0 - 10) / CHUNK), c1 = Math.floor((y0 + h + 40) / CHUNK) + 1, de = c0 + Math.floor((c1 - c0) * (parte - 1) / CHAO_N), ate = c0 + Math.floor((c1 - c0) * parte / CHAO_N);
    for (let cy = de; cy < ate; cy++) for (let cx = Math.floor((x0 - 20) / CHUNK); cx <= Math.floor((x0 + w + 20) / CHUNK); cx++) {
      const L = chunkAt(T, cx, cy).tufts;
      for (let i = 0; i < L.length; i += keep) {
        const o = L[i]; if (o.x < x0 - 20 || o.x > x0 + w + 20 || o.y < y0 - 5 || o.y > y0 + h + 36) continue;
        let k = (Math.sin(t * 1.7 + o.w) * .8 + Math.sin(t * 3.3 + o.w * 2.7) * .5) * wind;
        const dx = o.x - hx, dy = o.y - hy; if (dx * dx + dy * dy * 2 < 900) k += dx < 0 ? -2.4 : 2.4; // a grama abre para o herói passar
        g.drawImage(sheet, clamp(Math.round(3 + k), 0, 6) * TUFT, o.v * TUFT, TUFT, TUFT, o.x - z / 2, o.y - z + 3, z, z);
      }
    }
    return false;
  } finally { g.globalAlpha = 1; g = old; }
}
const chaoKey = () => (G.theme || THEMES[0]).name + S.toFixed(4) + ',' + Math.round(VW) + ',' + Math.round(VH);
function drawGround() {
  const T = G.theme || THEMES[0], x0 = cam.x - VW / 2, y0 = cam.y - VH / 2, key = chaoKey(), now = G.t || performance.now() / 1000, sobra = CHAO_M - 4 - (calm ? 0 : shake), serve = b => b.key === key && Math.abs(cam.x - b.x) < sobra && Math.abs(cam.y - b.y) < sobra; // conta com o tremor da tela
  const troca = () => { [chaoA, chaoB] = [chaoB, chaoA]; chaoP = 0; };
  if (chaoP && chaoB.key !== key) chaoP = 0;
  if (now !== chaoT) { chaoT = now; if (pintaChao(chaoB, chaoP++)) troca(); } // parado na pausa, não refaz nada
  if (!serve(chaoA)) { chaoP = 0; while (!pintaChao(chaoB, chaoP++)); troca(); } // mapa novo, esquiva longa ou tela girada: refaz de uma vez
  const m = g.getTransform(), c = chaoA.c; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(chaoA.x * m.a + m.e - c.width / 2), Math.round(chaoA.y * m.d + m.f - c.height / 2)); g.restore();
  propsNow = []; if (!G.final) for (let cy = Math.floor((y0 - 10) / CHUNK); cy <= Math.floor((y0 + VH + 210) / CHUNK); cy++) for (let cx = Math.floor((x0 - 100) / CHUNK); cx <= Math.floor((x0 + VW + 100) / CHUNK); cx++) propsNow.push(...chunkAt(T, cx, cy).props);
  g.imageSmoothingEnabled = true;
  if (!P) for (const p of propsNow.sort((a, b) => a.y - b.y)) drawProp(p); // fundo do menu
}
/** Ordem de desenho: compara os pés dos personagens com a base dos objetos. */
const depth = e => e.prop || e.bld || e.evento ? e.y - 20 : e.y;

/* ===== Obstáculos: cada um é uma elipse no chão (meia largura, meia profundidade) ===== */
const TRUNK = [15, 9], SOLID = { pinheiro: [25, 13], nevado: [25, 13], urbana: [25, 13], carvalho: TRUNK, macieira: TRUNK, palmeira: TRUNK, salgueiro: TRUNK, morta: TRUNK, vazio: TRUNK, queimada: TRUNK, congelada: TRUNK,
  cerca: [38, 7], tronco: [38, 11], banco: [31, 11], carro: [46, 22], taxi: [46, 22], galhos: null, cogumelo: null };
let solids = [], solidKey = '';
/** Obstáculos em volta de um ponto, até mx e my de distância. */
function solidsAround(x, y, mx, my) {
  const T = G.theme, out = [], ev = G.ev;
  if (!G.final) for (let cy = Math.floor((y - my) / CHUNK); cy <= Math.floor((y + my) / CHUNK); cy++) for (let cx = Math.floor((x - mx) / CHUNK); cx <= Math.floor((x + mx) / CHUNK); cx++)
    for (const p of chunkAt(T, cx, cy).props) { const s = p.id in SOLID ? SOLID[p.id] : [p.prop[6] * .95, p.prop[6] * .5]; if (s) out.push([p.x, p.y, s[0], s[1]]); }
  if (!G.final && T.city && ART.city) for (let ix = slotOf(x - mx); ix <= slotOf(x + mx); ix++) for (let iy = slotOf(y - my); iy <= slotOf(y + my); iy++) { const b = buildingAt(ix, iy); if (b) { const [, , w, h, ax, ay] = b.bld; out.push([b.x, b.y, Math.max(ax, w - ax) * B_PX * .95, (h - ay) * B_PX * .95]); } }
  if (ev?.x !== undefined) out.push([ev.x, ev.y, ...(ev.k === 'bau' ? [27, 10] : [58, 14])]);
  if (G.tes) out.push([G.tes.x, G.tes.y, 27, 10]);
  return out;
}
/** Os da tela. A lista só é refeita quando a câmera anda 80 pixels ou o mapa muda. */
function findSolids() {
  const key = G.theme.name + Math.floor(cam.x / 80) + ',' + Math.floor(cam.y / 80) + (G.final ? 'f' : ''); if (key === solidKey) return; solidKey = key;
  solids = solidsAround(cam.x, cam.y, VW / 2 + 160, VH / 2 + 160);
}
/** Tira o personagem de dentro dos obstáculos, medindo pelos pés. Quem persegue o herói desliza para contornar. */
function avoidSolids(o, r, foot, dt) {
  if (o === P) { findSolids(); if (P.lift > 0) return; }
  for (let n = o === P ? 2 : 1; n--;) for (const [x, y, a, b] of solids) {
    const oy = o.y + foot - y, ry = b + r * .5; if (oy > ry || oy < -ry) continue; const ox = o.x - x, rx = a + r; if (ox > rx || ox < -rx) continue;
    const u = ox / rx, v = oy / ry, m = Math.hypot(u, v); if (m >= 1) continue;
    if (m < .01) { o.y += ry; continue; }
    const k = 1 / m - 1; o.x += ox * k; o.y += oy * k;
    if (o !== P) { const s = Math.sign(ox * (P.y - o.y) - oy * (P.x - o.x)) || 1, l = Math.hypot(v * rx, u * ry) || 1, q = s * o.spd * dt; o.x -= v * rx / l * q; o.y += u * ry / l * q; }
  }
}
const BUSH = { arbusto: 1, florido: 1, junco: 1 };
function drawProp(o) {
  const [sx, sy, w, h, ax, ay, sh, gl] = o.prop, W2 = w * P_PX, H2 = h * P_PX, top = o.y - ay * P_PX; if (o.x + W2 < cam.x - VW / 2 || o.x - W2 > cam.x + VW / 2 || top > cam.y + VH / 2) return;
  g.fillStyle = '#0003'; g.beginPath(); g.ellipse(o.x + sh * .15, o.y, sh, sh * .42, 0, 0, TAU); g.fill();
  const hid = q => q.y + 20 < o.y && q.y > top - 5 && Math.abs(q.x - o.x) < W2 * .5 + 8;
  g.save(); g.imageSmoothingEnabled = false; if (P && H2 > 60 && (hid(P) || near(o.x, o.y - H2 * .5, W2 * .4).length)) g.globalAlpha = .5; // nunca esconde o herói nem os inimigos
  g.translate(o.x, o.y); const sway = LEAFY[o.id]; if (sway && !calm) g.transform(1, 0, Math.sin((G.t || performance.now() / 1000) * 1.3 + o.x * .01) * .018 * sway, 1, 0, 0); if (o.flip) g.scale(-1, 1);
  if (P && BUSH[o.id] && Math.hypot(P.vx, P.vy) > 40 && Math.hypot(P.x - o.x, (P.y + 21 - o.y) * 1.7) < sh + 18) { g.rotate(Math.sin(G.t * 24) * .035); if (Math.random() < .08 * quality) parts.push({ x: o.x + rand(-18, 18), y: o.y - 14, vx: rand(-50, 50), vy: rand(-60, -10), t: rand(.3, .6), c: pick(SCENE[G.theme.name].blades), z: 3 }); } // balança ao encostar
  const folha = o.id === 'barril' ? barrilTex() : ART.props; if (folha) g.drawImage(folha, sx, sy, w, h, -ax * P_PX, -ay * P_PX, W2, H2); g.restore();
  if (gl) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .2 + .07 * Math.sin((G.t || 0) * 2 + o.x); lit(gl, o.x, o.y - H2 * .4, H2 * .75); g.restore(); }
}
/** Borboletas de dia na campina. */
function drawFauna() {
  if (G.theme?.name !== 'Campina Verde' || G.night > .3 || calm) return;
  for (let i = 0; i < 7 * quality; i++) { const t = G.t * .35 + i * 7, x = cam.x - VW / 2 + wrapTo(cellHash(i, 2) * VW + Math.sin(t) * 130 + G.t * 9 - cam.x, VW), y = cam.y - VH / 2 + wrapTo(cellHash(i, 6) * VH + Math.cos(t * 1.4) * 80 - cam.y, VH), f = Math.abs(Math.sin(G.t * 11 + i)) * 4 + 1; g.fillStyle = ['#ffd84a', '#ffffff', '#ff9dc6', '#8fc8ff'][i % 4]; g.fillRect(x - f, y - 2, f, 4); g.fillRect(x + 1, y - 2, f, 4); g.fillStyle = INK; g.fillRect(x, y - 2, 1, 5); }
}
