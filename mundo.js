'use strict';
/* Mundo vivo: florestas e clareiras sorteadas a cada partida (FastNoise Lite), barris que explodem em cadeia
   e inimigos que calculam o caminho em volta dos obstáculos (mesma ideia do Recast Navigation, em 2D). */

/* ===== Florestas e clareiras ===== */
const RUIDO = new FastNoiseLite(1), DOBRA = new FastNoiseLite(2);
RUIDO.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2); RUIDO.SetFractalType(FastNoiseLite.FractalType.FBm); RUIDO.SetFractalOctaves(3); RUIDO.SetFrequency(.0012);
DOBRA.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2); DOBRA.SetFrequency(.002);
let mapaSeed = 0; const quebrados = new Set();
/** Cada partida tem o próprio mapa. Uma partida guardada volta com o mesmo, porque G.seed vai junto. */
function preparaMapa() {
  const s = G.seed || 1; if (s === mapaSeed) return;
  mapaSeed = s; RUIDO.SetSeed(s); DOBRA.SetSeed(s + 77); chunks.clear(); quebrados.clear(); solidKey = ''; ROTA.t = -1;
}
/** Quanto a chance de nascer um objeto muda neste ponto: .15 = clareira, 1.7 = mata fechada. */
const mata = (x, y) => clamp(1 + RUIDO.GetNoise(x + DOBRA.GetNoise(x, y) * 160, y + DOBRA.GetNoise(y + 900, x) * 160) * 1.9, .15, 1.7);

/* ===== Ruínas ===== */
/* Três paredes de pedra com um lado aberto e uma passagem estreita no fundo: bom para segurar a horda, mas ela sabe dar a volta. */
const PEDRAS = { 'Campina Verde': 'pedra', 'Deserto Rubro': 'arenito', 'Pântano Sombrio': 'musgo', 'Geleira Eterna': 'pedraneve', 'Fortaleza de Lava': 'obsidiana', 'Abismo Arcano': 'coluna' };
function ruinaAt(T, cx, cy, pt) {
  const id = PEDRAS[T.name], h = cellHash(cx * 5.9 + mapaSeed % 89, cy * 3.3 + 57); if (!id || h > .1 || Math.abs(cx + .5) < 1 && Math.abs(cy + .5) < 1) return null;
  const x = cx * CHUNK + 160, y = cy * CHUNK + 160; if (pt && Math.hypot(pt.x - x, pt.y - y) < pt.r + 150) return null;
  const lado = Math.floor(h * 1000) % 4, out = [], poe = (px, py) => out.push({ prop: PROP[id], id, x: px + (cellHash(px, py) - .5) * 6, y: py + (cellHash(py, px) - .5) * 6, flip: cellHash(px + 1, py) < .5 });
  for (let i = -3; i <= 3; i++) for (const [l, s] of [[0, -1], [1, 1]]) if (lado !== l && !(lado === 1 - l && i === 0)) poe(x + i * 38, y + s * 88); // fundo e frente
  for (let j = -2; j <= 2; j++) for (const [l, s] of [[2, -1], [3, 1]]) if (lado !== l && !(lado === 5 - l && j === 0)) poe(x + s * 114, y + j * 30); // laterais
  return out;
}

/* ===== Barris explosivos ===== */
const BARRIL_R = 115, BARRIL_CHANCE = .24, barrilKey = b => mapaSeed + G.theme.name + Math.round(b.x) + ',' + Math.round(b.y);
let barrisDe = null, barris = [];
const [B_SX, B_SY, B_W, B_H, B_AX, B_AY, B_SH] = PROP.barril, BARRIL = [0, 0, B_W, B_H, B_AX, B_AY, B_SH, '#ff7a2e'];
/** O barril do cenário pintado de vermelho, para se ler como perigo. */
function barrilTex() {
  if (TEX.barril || !ART.props) return TEX.barril;
  const c = document.createElement('canvas'); c.width = B_W; c.height = B_H; const q = c.getContext('2d'), base = () => q.drawImage(ART.props, B_SX, B_SY, B_W, B_H, 0, 0, B_W, B_H);
  base(); q.globalCompositeOperation = 'color'; q.fillStyle = '#e0301a'; q.fillRect(0, 0, B_W, B_H); q.globalCompositeOperation = 'color-dodge'; q.fillStyle = '#5a2a20'; q.fillRect(0, 0, B_W, B_H);
  q.globalCompositeOperation = 'destination-in'; base(); return TEX.barril = c;
}
/** Põe os barris do bloco e tira os que já explodiram. livre(x, y) diz se o chão serve. */
function semeiaBarris(T, cx, cy, props, livre) {
  const novo = (x, y) => { if (Math.hypot(x, y) > 170 && livre(x, y) && props.every(p => Math.hypot(p.x - x, p.y - y) > 62)) lista.push({ prop: BARRIL, id: 'barril', x, y, flip: false }); }, lista = [], h = cellHash(cx * 2.3 + mapaSeed % 97, cy * 4.7 + 31);
  if (h < BARRIL_CHANCE) {
    const x = cx * CHUNK + 60 + cellHash(cy + 5, cx) * 200, y = cy * CHUNK + 60 + cellHash(cx + 8, cy) * 200; novo(x, y);
    if (h < BARRIL_CHANCE * .6) novo(x + 46, y + 14); if (h < BARRIL_CHANCE * .25) novo(x + 12, y + 40);
  }
  const k = b => mapaSeed + T.name + Math.round(b.x) + ',' + Math.round(b.y);
  for (const p of props) if (p.id === 'barril') p.prop = BARRIL; // os da cidade também explodem
  return [...props, ...lista].filter(p => p.id !== 'barril' || !quebrados.has(k(p)));
}
/** Acende os barris que o golpe alcança. */
function bateBarril(x, y, r) {
  if (G.final) return;
  if (barrisDe !== propsNow) { barrisDe = propsNow; barris = propsNow.filter(p => p.id === 'barril'); }
  for (const b of barris) {
    if (b.pavio || Math.hypot(b.x - x, b.y - y) > r + 16) continue;
    b.pavio = true; const jogo = G, tema = G.theme; snd('pavio'); spark(b.x, b.y - 34, '#ffb347', { n: 6, v: 90, up: 50 });
    timers.push({ t: .32, fn: () => { if (G === jogo && G.theme === tema) explodeBarril(b); } });
  }
}
function explodeBarril(b) {
  const { x, y } = b, k = barrilKey(b); if (quebrados.has(k)) return; quebrados.add(k);
  const c = chunks.get(G.theme.name + Math.floor(x / CHUNK) + ',' + Math.floor(y / CHUNK)); if (c) c.props = c.props.filter(p => p !== b);
  solidKey = ''; ROTA.t = -1; contaMissao('barris');
  fx.push({ k: 'boom', x, y: y - 10, r: BARRIL_R, t: .55, m: .55, c: '#ff9d2e', el: 'fogo' }); explosionVfx(x, y - 10, BARRIL_R, 'fogo', '#ff9d2e'); debris(x, y, '#7a4c28', 10, 280, true); crack(x, y, BARRIL_R * .6, 5);
  snd('boom', 130, 35, .22, 'sawtooth', .045); shake = Math.max(shake, 5);
  // derruba os fracos e tira parte da vida dos outros: continua útil em qualquer round, sem derreter elites e chefes. Nunca fere o herói.
  for (const e of near(x, y, BARRIL_R)) {
    const a = Math.atan2(e.y - y, e.x - x), f = e.boss ? 0 : e.elite ? 130 : 420; e.kx += Math.cos(a) * f; e.ky += Math.sin(a) * f; e.hit = .09;
    damage(e, e.boss ? e.max * .012 : e.elite ? e.max * .15 : Math.max(e.max * .6, 30 * hpScale()), 'barril');
  }
  if (Math.random() < .4) drop('coin', x, y, 1 + Math.floor(G.round / 6)); if (Math.random() < .05) drop('heart', x, y, 1);
  bateBarril(x, y, BARRIL_R); // reação em cadeia
}
/** Explica o barril na primeira vez que um aparece perto. */
function dicaBarril() {
  if (save.dicaBarril || G.t < 6 || G.t % 1 > .05 || G.final) return;
  if (propsNow.some(p => p.id === 'barril' && Math.hypot(p.x - P.x, p.y - P.y) < 260)) { save.dicaBarril = true; store(); banner('Barris explosivos', 'Atraia a horda para perto e ataque, ou esquive contra eles'); }
}

/* ===== Caminho dos inimigos ===== */
/* Uma grade em volta do herói guarda a distância a pé de cada célula até ele. Uma conta só serve para a horda inteira. */
const RC = 24, ROTA = { t: -1, x: 0, y: 0, nx: 0, ny: 0, hx: 0, hy: 0, d: new Uint16Array(0), b: new Uint8Array(0), fila: [] };
const VIZ = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]], LONGE = 65535;
function refazRota() {
  const R = ROTA, nx = Math.ceil((VW + 280) / RC), ny = Math.ceil((VH + 280) / RC), fx0 = P.x, fy0 = P.y + 21; R.t = G.t + .2;
  if (R.nx !== nx || R.ny !== ny) { R.nx = nx; R.ny = ny; R.d = new Uint16Array(nx * ny); R.b = new Uint8Array(nx * ny); }
  R.x = (Math.floor(fx0 / RC) - (nx >> 1)) * RC; R.y = (Math.floor(fy0 / RC) - (ny >> 1)) * RC; R.d.fill(LONGE); R.b.fill(0); R.hx = fx0; R.hy = fy0;
  for (const [x, y, a, b] of solids) {
    const rx = a + 13, ry = b + 8, i0 = Math.max(0, Math.floor((x - rx - R.x) / RC)), i1 = Math.min(nx - 1, Math.floor((x + rx - R.x) / RC)), j0 = Math.max(0, Math.floor((y - ry - R.y) / RC)), j1 = Math.min(ny - 1, Math.floor((y + ry - R.y) / RC));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { // ponto da célula mais perto do centro do obstáculo
      const px = clamp(x, R.x + i * RC + 5, R.x + (i + 1) * RC - 5), py = clamp(y, R.y + j * RC + 5, R.y + (j + 1) * RC - 5); if (((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 < 1) R.b[j * nx + i] = 1;
    }
  }
  const f = R.fila, d = R.d, b = R.b; f.length = 0; const h = (ny >> 1) * nx + (nx >> 1); d[h] = 0; f.push(h);
  for (let q = 0; q < f.length; q++) {
    const c = f[q], i = c % nx, j = (c - i) / nx, dc = d[c];
    for (const [ox, oy, w] of VIZ) {
      const a = i + ox, e = j + oy; if (a < 0 || e < 0 || a >= nx || e >= ny) continue; const n = e * nx + a, v = dc + w;
      if (v >= d[n] || b[n] && v > 30) continue; // colado no herói, a célula vale mesmo encostada num obstáculo
      if (ox && oy && v > 30 && (b[j * nx + a] || b[e * nx + i])) continue; // não corta a quina
      d[n] = v; f.push(n);
    }
  }
}
/** Linha reta sem obstáculo entre dois pontos do chão? */
function livreAte(x0, y0, x1, y1) {
  const R = ROTA, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12);
  for (let k = 1; k < n; k++) { const i = Math.floor((x0 + (x1 - x0) * k / n - R.x) / RC), j = Math.floor((y0 + (y1 - y0) * k / n - R.y) / RC); if (i >= 0 && j >= 0 && i < R.nx && j < R.ny && R.b[j * R.nx + i]) return false; }
  return true;
}
/** Direção [x, y] para contornar o que está no caminho, ou null para seguir reto. */
function rota(e) {
  if (!solids.length) return null; if (G.t >= ROTA.t || ROTA.t < 0) refazRota();
  const R = ROTA, x = e.x, y = e.y + e.r * 1.35;
  if (!(e.rotaT > G.t)) {
    e.rotaT = G.t + rand(.14, .26); e.alvo = null;
    let i = Math.floor((x - R.x) / RC), j = Math.floor((y - R.y) / RC);
    if (i >= 0 && j >= 0 && i < R.nx && j < R.ny && !livreAte(x, y, R.hx, R.hy)) {
      for (let k = 0; k < 9; k++) { // desce a distância e mira na célula mais adiante que ainda dá para ver
        let best = k ? R.d[j * R.nx + i] : LONGE, bi = -1, bj = 0;
        for (const [ox, oy] of VIZ) { const a = i + ox, c = j + oy; if (a < 0 || c < 0 || a >= R.nx || c >= R.ny) continue; const v = R.d[c * R.nx + a]; if (v < best) { best = v; bi = a; bj = c; } }
        if (bi < 0) break; i = bi; j = bj; const tx = R.x + (i + .5) * RC, ty = R.y + (j + .5) * RC; if (k && !livreAte(x, y, tx, ty)) break; e.alvo = [tx, ty];
      }
    }
  }
  if (!e.alvo) return null; const dx = e.alvo[0] - x, dy = e.alvo[1] - y, m = Math.hypot(dx, dy); if (m < 6) { e.rotaT = 0; return null; } return [dx / m, dy / m];
}
