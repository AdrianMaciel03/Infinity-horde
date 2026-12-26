'use strict';
/* Missões curtas durante o round: um objetivo por vez, com tempo contado. Falhar não custa nada.
   A missão em andamento fica em G.mis; G.misT conta até a próxima e G.misF quantas foram cumpridas na partida. */
const MIS = {
  barris: { n: 'Demolição', i: 'bomba', c: '#ff8a4a', t: 45, meta: () => 3, d: m => `Exploda ${m.meta} barris`, pode: () => barrisPerto(900).length >= 5 },
  intocavel: { n: 'Intocável', i: 'c_intacto', c: '#a9c4e6', t: 20, meta: () => 0, d: () => 'Fique 20 segundos sem levar dano' },
  massacre: { n: 'Massacre', i: 'c_garras', c: '#ff6a7e', t: 22, meta: () => Math.round(Math.min(60, 10 + G.round * 1.6)), d: m => `Derrote ${m.meta} inimigos em ${m.t} segundos` },
  altar: { n: 'Altar antigo', i: 'altar', c: '#ffe27a', t: 50, meta: () => 12, d: () => 'Fique dentro do círculo até ele acender' },
  cacada: { n: 'Caçada', i: 'mira', c: '#ffc93c', t: 45, meta: () => 1, d: () => 'Derrote o elite marcado' },
};
const ALTAR_R = 115, MIS_CAIXA = 8; // a cada 8 missões, um equipamento

/** Barris que ainda não explodiram até uma distância do herói, do mais perto ao mais longe. */
function barrisPerto(R) {
  const l = []; if (G.final) return l;
  for (let cy = Math.floor((P.y - R) / CHUNK); cy <= Math.floor((P.y + R) / CHUNK); cy++) for (let cx = Math.floor((P.x - R) / CHUNK); cx <= Math.floor((P.x + R) / CHUNK); cx++)
    for (const p of chunkAt(G.theme, cx, cy).props) if (p.id === 'barril') { const d = Math.hypot(p.x - P.x, p.y - P.y); if (d < R) l.push([d, p]); }
  return l.sort((a, b) => a[0] - b[0]).map(o => o[1]);
}

/* ===== Começo e fim ===== */
function comecaMissao(k) {
  const M = MIS[k]; if (M.pode && !M.pode()) return false;
  const m = { k, v: 0, meta: M.meta(), t: M.t };
  if (k === 'altar') { const p = freeSpot(300); if (!p) return false; [m.x, m.y] = p; }
  if (k === 'cacada') { let type = rollType(true); if (type === 'bat') type = 'goblin'; m.e = addEnemy(type, ...spawnPos(), true); }
  G.mis = m; G.misAnt = k; G.evT = Math.max(G.evT ?? 26, 8); // o próximo evento do mapa espera um pouco
  banner('Missão: ' + M.n, M.d(m)); snd('elite'); return true;
}
function fimMissao(ok) {
  const m = G.mis; if (!m) return; G.mis = null; G.misT = rand(26, 38); if (!ok) return;
  G.misF = (G.misF || 0) + 1; const v = gainCoins(8 + G.round * 2), caixa = G.misF % MIS_CAIXA === 0;
  P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .15); G.rerolls++; snd('lvl', 440, 1100, .3, 'triangle', .07);
  fx.push({ k: 'puff', x: P.x, y: P.y, t: .3, m: .3, c: MIS[m.k].c }); spark(P.x, P.y - 10, MIS[m.k].c, { n: 14, v: 190, up: 40 });
  banner('Missão cumprida!', `+${v} moedas, vida e 1 troca de cartas` + (caixa ? ' · Equipamento!' : '')); if (caixa) openChest(0);
}
function perdeMissao() { if (!G.mis) return; fimMissao(false); banner('Missão perdida', 'Outra vem por aí'); }
/** Chefe ou mapa novo encerram a missão sem contar como derrota. */
function roundMissao(newMap) { if (G.mis && (newMap || G.isBoss)) fimMissao(false); }

/* ===== Andamento ===== */
function updateMissao(dt) {
  const m = G.mis;
  if (!m) {
    if (G.round < 2 || G.isBoss || G.rest > 0) return; if ((G.misT = (G.misT ?? 12) - dt) > 0 || G.tes?.wake || G.ev && (G.ev.k === 'meteoros' || G.ev.wake || G.ev.open || EV[G.ev.k].t - G.ev.t < 15)) return; // um objetivo por vez; evento ignorado por 15 s dá a vez
    const l = Object.keys(MIS).filter(k => k !== G.misAnt).sort(() => Math.random() - .5); if (!l.some(comecaMissao)) G.misT = 4; return;
  }
  m.t -= dt;
  if (m.k === 'altar') { m.dentro = Math.hypot(P.x - m.x, (P.y + 21 - m.y) * 1.6) < ALTAR_R; if (m.dentro) { m.v += dt; if (Math.random() < dt * 14 * quality) spark(m.x + rand(-70, 70), m.y + rand(-36, 36), MIS.altar.c, { v: 20, up: 70 }); } }
  if (m.k === 'cacada' && m.e.hp <= 0) m.v = 1; // vale também se ele cair por fogo ou veneno
  if (m.k === 'intocavel' ? m.t <= 0 : m.v >= m.meta) fimMissao(true); else if (m.t <= 0) perdeMissao();
}
const contaMissao = k => { if (G.mis?.k === k) G.mis.v++; };
function danoMissao() { if (G.mis?.k === 'intocavel') perdeMissao(); }

/* ===== Tela ===== */
function hudMissao() {
  const m = G.mis, b = $('missao'); if (b.hidden === !!m) b.hidden = !m; if (!m) return; const M = MIS[m.k];
  if (b.dataset.k !== m.k) { b.dataset.k = m.k; b.style.setProperty('--c', M.c); $('misIco').innerHTML = ico(M.i, M.c); }
  put('misTxt', M.n + (m.k === 'barris' || m.k === 'massacre' ? ` ${Math.min(m.v, m.meta)}/${m.meta}` : '') + ` · ${Math.max(0, Math.ceil(m.t))} s`);
  $('misFill').style.width = clamp(m.k === 'intocavel' ? 1 - m.t / M.t : m.k === 'cacada' ? 1 - m.e.hp / m.e.max : m.v / m.meta, 0, 1) * 100 + '%';
}
/** Círculo do altar e marca do elite, no chão. */
function drawMissao() {
  const m = G.mis; if (!m) return; const c = MIS[m.k].c;
  if (m.k === 'altar') {
    const u = clamp(m.v / m.meta, 0, 1); g.save(); g.translate(m.x, m.y); g.scale(1, 1 / 1.6);
    g.globalAlpha = m.dentro ? .28 : .14; g.fillStyle = c; g.beginPath(); g.arc(0, 0, ALTAR_R, 0, TAU); g.fill();
    g.save(); g.rotate(G.t * (m.dentro ? .8 : .25)); g.globalAlpha = .55 + .4 * u; g.drawImage(runeTex(c), -ALTAR_R, -ALTAR_R, ALTAR_R * 2, ALTAR_R * 2); g.restore();
    g.globalAlpha = .9; g.lineWidth = 8; g.strokeStyle = '#101833aa'; g.beginPath(); g.arc(0, 0, ALTAR_R, 0, TAU); g.stroke();
    g.lineWidth = 6; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, ALTAR_R, -TAU / 4, -TAU / 4 + TAU * u); g.stroke(); g.restore();
  } else if (m.k === 'cacada' && m.e.hp > 0) {
    const e = m.e, r = e.r * (1.75 + Math.sin(G.t * 5) * .15); g.save(); g.translate(e.x, e.y + e.r * 1.3); g.scale(1, .45); g.rotate(G.t * 1.4); g.strokeStyle = '#ff4a3a'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, r, i * TAU / 4, i * TAU / 4 + 1); g.stroke(); } g.restore();
  }
}
/** Seta para o que a missão pede, quando está fora da tela; "off" é a seta do evento. */
function setaMissao(off) {
  const m = G.mis; if (!m) return off; let o = m.k === 'altar' ? m : m.k === 'cacada' ? m.e : null;
  if (m.k === 'barris') { if (!(m.busca > G.t)) { m.busca = G.t + .5; m.b = barrisPerto(1100)[0]; } o = m.b; }
  if (!o) return off; const dx = o.x - cam.x, dy = o.y - 15 - cam.y; if (Math.abs(dx) > VW / 2 - 10 || Math.abs(dy) > VH / 2 - 20) return edgeArrow(dx, dy, MIS[m.k].i, MIS[m.k].c, off); return off;
}
