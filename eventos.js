'use strict';
/* Eventos do mapa: baú guardado, chuva de meteoros e mercador. Um por vez, com descanso entre eles.
   O evento em andamento fica em G.ev; os três saem de um saquinho embaralhado, então nenhum se repete demais. */
const EV = {
  bau: { n: 'Baú guardado!', d: 'Derrote os guardas e abra o baú', t: 45, i: 'bau', c: '#ffc24a', far: 1 },
  meteoros: { n: 'Chuva de meteoros!', d: 'Saia dos círculos vermelhos', t: 10, i: 'meteoro', c: '#ff7a3a' },
  mercador: { n: 'Mercador por perto!', d: 'Gaste as moedas desta partida', t: 45, i: 'moeda', c: '#7fe0a0', far: 1 },
};
const EV_ART = {};

/* ===== Começo e fim ===== */
/** Um lugar livre de obstáculos em volta do herói, fora do centro da tela. */
function freeSpot(R) {
  for (let i = 0; i < 24; i++) {
    const a = rand(TAU), x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
    if (!solidsAround(x, y, 130, 110).some(([sx, sy, w, h]) => Math.abs(sx - x) < w + 75 && Math.abs(sy - y) < h + 55)) return [x, y];
  }
  return null;
}
function startEvent(k) {
  const E = EV[k], ev = { k, t: E.t, evento: 1 };
  if (E.far) { const p = freeSpot(470); if (!p) return false; [ev.x, ev.y] = p; }
  G.ev = ev; solidKey = '';
  if (k === 'bau') {
    const n = Math.min(11, 5 + Math.floor(G.round / 3)); let type = rollType(); if (type === 'bat') type = 'goblin';
    for (let i = 0; i < n; i++) { const a = i / n * TAU, e = addEnemy(type, ev.x + Math.cos(a) * 85, ev.y + Math.sin(a) * 62, i === 0 && G.round > 3); e.post = ev; }
    ev.left = n;
  } else if (k === 'meteoros') { ev.rocks = []; ev.next = .6; ev.hit = false; }
  else ev.stock = makeStock();
  banner(E.n, E.d); snd(k === 'meteoros' ? 'bossin' : 'elite'); return true;
}
function endEvent() { G.ev = null; G.evT = rand(38, 55); solidKey = ''; }
/** Troca de mapa e luta final encerram o evento; a chuva também para quando chega um chefe. */
function eventRound(newMap) { if (G.ev && (newMap || G.final || G.isBoss && G.ev.k === 'meteoros')) endEvent(); }
function updateEvents(dt) {
  const ev = G.ev;
  if (!ev) {
    G.evT = (G.evT ?? 26) - dt; if (G.evT > 0 || G.round < 2 || G.isBoss || G.rest > 0 || G.mis || G.tes?.wake) return; // um objetivo por vez
    if (!G.bag?.length) G.bag = Object.keys(EV).sort(() => Math.random() - .5);
    if (startEvent(G.bag[0])) G.bag.shift(); else G.evT = 3; return;
  }
  ev.t -= dt;
  if (ev.k === 'meteoros') return updateRain(ev, dt);
  const d = Math.hypot(P.x - ev.x, P.y + 21 - ev.y);
  if (ev.k === 'bau') {
    ev.left = enemies.reduce((n, e) => n + (e.post === ev && e.hp > 0 ? 1 : 0), 0);
    if (!ev.left && !ev.open) { ev.open = true; ev.t = Math.max(ev.t, 20); snd('magnet'); }
    if (ev.open && d < 52) return openEventChest(ev);
  } else { if (d > 130) ev.seen = false; if (d < 78 && !ev.seen) { ev.seen = true; return openShop(ev); } }
  if (ev.t <= 0) { banner(ev.k === 'bau' ? 'O baú sumiu' : 'O mercador foi embora', 'Outro evento vem por aí'); endEvent(); }
}
/** Guarda parado no posto até o herói chegar perto ou alguém do grupo apanhar. */
function onPost(e) {
  const ev = e.post; if (ev !== G.ev && ev !== G.tes) { e.post = null; return false; }
  if (!ev.wake && (e.hp < e.max || Math.hypot(P.x - ev.x, P.y - ev.y) < 230)) ev.wake = true;
  return !ev.wake;
}
function openEventChest(ev) {
  st.evBau++; for (let i = 0; i < 8; i++) drop('coin', ev.x + rand(-34, 34), ev.y + rand(8, 34), 2 + Math.floor(G.round / 3));
  drop('heart', ev.x, ev.y + 26, 1); if (Math.random() < .5) openChest(0); else snd('coin');
  explosionVfx(ev.x, ev.y - 14, 26, 'luz', EV.bau.c); endEvent();
}

/* ===== Chuva de meteoros ===== */
function updateRain(ev, dt) {
  if (G.stop > 0) return;
  if (ev.t > 1.2 && (ev.next -= dt) <= 0) { // um em cada três mira onde o herói está indo
    ev.next = .5; ev.n = (ev.n || 0) + 1; const aimed = ev.n % 3 === 0, a = rand(TAU), q = aimed ? 0 : rand(90, 330);
    ev.rocks.push({ x: P.x + (aimed ? P.vx * .5 : Math.cos(a) * q), y: P.y + (aimed ? P.vy * .5 : Math.sin(a) * q), r: rand(54, 68), t: 1.15, m: 1.15 });
  }
  for (const o of ev.rocks) if ((o.t -= dt) <= 0) {
    explosionVfx(o.x, o.y, o.r, 'fogo', EV.meteoros.c); crack(o.x, o.y, o.r * .8, 4); snd('boom'); shake = Math.max(shake, 3);
    for (const e of near(o.x, o.y, o.r)) if (!e.boss) damage(e, e.max * (e.elite ? .15 : .4), 'evento');
    if (Math.random() < .35) drop('coin', o.x, o.y, 1 + Math.floor(G.round / 5));
    if (Math.hypot(P.x - o.x, (P.y + 12 - o.y)) < o.r + 4 && P.dash <= 0 && P.inv <= 0 && !(P.guard > 0)) { ev.hit = true; hurt(15, 'Chuva de meteoros', 'meteoros'); if (G.mode !== 'play') return; }
  }
  ev.rocks = ev.rocks.filter(o => o.t > 0);
  if (ev.t <= 0 && !ev.rocks.length) {
    if (!ev.hit) { const v = gainCoins(10 + G.round * 2); st.evMet++; snd('coin'); banner('Ileso!', `Nenhum meteoro te acertou: +${v} moedas`); }
    endEvent();
  }
}

/* ===== Mercador ===== */
const priceOf = p => Math.round(p * (.6 + G.round * .1) / 5) * 5;
function makeStock() {
  const w = pick(P.weapons), miss = P.weapons.map(o => partnerOf(o.id)).filter(id => !weaponLv(id)), m = miss.length ? pick(miss) : null;
  const all = [
    { i: ico('vida', '#ff5b70'), n: 'Poção Grande', d: 'Recupera toda a vida.', p: 25, f: () => { P.hp = P.maxHp; snd('heal'); } },
    upgradeItem(w),
    { i: ico('dado', '#c9d6f2'), n: 'Dados da Sorte', d: '+2 trocas de cartas.', p: 20, f: () => G.rerolls += 2 },
    { i: ico('sp_' + save.hero, spec().c), n: 'Frasco de Energia', d: 'Recarrega o especial na hora.', p: 20, f: () => P.spCd = 0 },
    { i: ico('bau', '#c98d4a'), n: 'Caixa Misteriosa', d: 'Um equipamento de raridade aleatória.', p: 90, f: () => openChest(0) },
  ];
  if (m && !fullArms()) all.push({ nova: m, i: WEAPONS[m].i, n: WEAPONS[m].n, d: `Arma nova. Combina com ${WEAPONS[partnerOf(m)].n}.`, p: 55, f: () => addWeapon(m, 1) });
  return all.sort(() => Math.random() - .5).slice(0, 3).map(o => ({ ...o, p: priceOf(o.p) }));
}
/** Se as vagas de arma acabaram depois que ele chegou, a arma nova vira melhoria de uma que o herói tem. */
function swapNewWeapon(ev) {
  if (!fullArms()) return; const i = ev.stock.findIndex(o => o.nova && !o.sold && !weaponLv(o.nova)); if (i < 0) return;
  const w = pick(P.weapons.filter(w => !ev.stock.some(o => o.up === w.id))); ev.stock[i] = { ...upgradeItem(w), p: priceOf(45) };
}
const upgradeItem = w => ({ up: w.id, i: WEAPONS[w.id].i, n: weaponName(w), d: 'Sobe 1 nível desta arma.', p: 45, f: () => addWeapon(w.id, 1) });
function openShop(ev) { swapNewWeapon(ev); G.mode = 'shop'; stick.on = false; $('shop').hidden = false; snd('open'); drawShop(ev); }
function drawShop(ev) {
  $('shopCoins').innerHTML = `${ico('moeda', '#ffd347')} ${fmt(G.coins)} moedas nesta partida`;
  $('shopList').replaceChildren(...ev.stock.map((o, i) => {
    const b = document.createElement('button'); b.className = 'card shop'; b.dataset.snd = 1; b.style.setProperty('--c', o.sold ? '#46557d' : EV.mercador.c); b.disabled = o.sold || G.coins < o.p;
    b.innerHTML = `<span class="ic">${o.i}</span><b>${o.n}</b><span class="rar">${o.sold ? 'Comprado' : `${ico('moeda', '#ffd347')} ${o.p}${G.coins < o.p ? ' · faltam ' + (o.p - G.coins) : ''}`}</span><p>${o.d}</p>`;
    b.onclick = () => buyItem(i); return b;
  }));
}
function buyItem(i) {
  const ev = G.ev, o = ev?.stock?.[i]; if (G.mode !== 'shop' || !o || o.sold || G.coins < o.p) return;
  G.coins -= o.p; settle(); o.sold = true; st.evBuy++; snd('buy'); o.f(); store(); slotsDirty = true; drawShop(ev);
}
function closeShop() { if (G.mode !== 'shop') return; $('shop').hidden = true; G.mode = 'play'; P.inv = Math.max(P.inv, .8); snd('close'); if (G.ev?.stock.every(o => o.sold)) endEvent(); }

/* ===== Desenho ===== */
/** Desenha em pixels grandes: cada linha é [cor, x, y, largura, altura]. */
function pixelArt(w, h, rows) { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); for (const [f, ...r] of rows) { q.fillStyle = f; q.fillRect(...r); } return c; }
function setupEventos() {
  for (const k of ['evBau', 'evMet', 'evBuy']) st[k] ??= 0;
  const K = '#17101a', body = [[K, 1, 12, 28, 13], ['#7a431f', 2, 13, 26, 11], ['#94562a', 2, 13, 26, 2], ['#5c3016', 2, 18, 26, 1], ['#5c3016', 2, 22, 26, 2], ['#c08a2c', 4, 12, 3, 12], ['#c08a2c', 23, 12, 3, 12], ['#f0c45a', 4, 12, 1, 12], ['#f0c45a', 23, 12, 1, 12]];
  EV_ART.shut = pixelArt(30, 26, [...body, [K, 2, 3, 26, 10], [K, 3, 2, 24, 1], ['#94562a', 3, 4, 24, 8], ['#b06c38', 4, 3, 22, 2], ['#6e3a1a', 3, 9, 24, 1], ['#c08a2c', 4, 3, 3, 9], ['#c08a2c', 23, 3, 3, 9], ['#f0c45a', 4, 3, 1, 9], ['#f0c45a', 23, 3, 1, 9], [K, 11, 9, 8, 9], ['#d9a53c', 12, 10, 6, 7], ['#ffe39a', 12, 10, 6, 1], [K, 14, 12, 2, 3]]);
  EV_ART.ready = pixelArt(30, 26, [...body, [K, 2, 0, 26, 9], ['#6e3a1a', 3, 1, 24, 7], ['#c08a2c', 4, 0, 3, 8], ['#c08a2c', 23, 0, 3, 8], [K, 2, 8, 26, 5], ['#ffb62e', 4, 9, 22, 4], ['#ffe27a', 6, 8, 5, 3], ['#ffe27a', 14, 8, 6, 3], ['#fff6c8', 8, 8, 2, 1], ['#fff6c8', 17, 8, 2, 1], ['#ff6a7e', 12, 9, 2, 2], ['#7fe4ff', 21, 9, 2, 2]]);
  const stripes = []; for (let i = 0; i < 8; i++) stripes.push([i % 2 ? '#f3e6cc' : '#2f9a6a', 3 + i * 7, 3, 7, 11], [i % 2 ? '#d3bf9a' : '#1f6d4a', 3 + i * 7, 11, 7, 3], [K, 3 + i * 7, 16, 7, 1], [i % 2 ? '#d3bf9a' : '#1f6d4a', 4 + i * 7, 14, 5, 2]);
  EV_ART.shop = pixelArt(62, 54, [[K, 5, 14, 5, 39], [K, 52, 14, 5, 39], ['#8a5a30', 6, 14, 3, 38], ['#8a5a30', 53, 14, 3, 38], [K, 22, 18, 18, 20], ['#4b3a78', 23, 19, 16, 18], ['#5f4c94', 24, 19, 14, 3], [K, 26, 22, 10, 9], ['#d9a37a', 27, 24, 8, 6], [K, 28, 25, 2, 2], [K, 32, 25, 2, 2], ['#efe6d8', 27, 28, 8, 5], ['#cfc4b2', 28, 33, 6, 2], ['#c08a2c', 23, 35, 16, 1],
    [K, 2, 2, 58, 13], ...stripes, [K, 3, 36, 56, 17], ['#a86d38', 4, 37, 54, 3], ['#7a4a24', 4, 40, 54, 12], ['#5c3518', 4, 45, 54, 1], ['#5c3518', 21, 40, 1, 12], ['#5c3518', 40, 40, 1, 12],
    [K, 8, 29, 7, 8], ['#ff5b70', 9, 31, 5, 5], ['#ffc2cc', 9, 31, 1, 3], ['#e8dcc4', 10, 29, 3, 2], [K, 16, 31, 6, 6], ['#5ac8ff', 17, 32, 4, 4], ['#d8f4ff', 17, 32, 1, 2], [K, 42, 32, 13, 5], ['#ffc92e', 43, 33, 3, 3], ['#ffc92e', 47, 33, 3, 3], ['#ffc92e', 51, 33, 3, 3], ['#fff3b0', 43, 33, 1, 1], ['#fff3b0', 47, 33, 1, 1], ['#fff3b0', 51, 33, 1, 1]]);
  $('btnShopOut').onclick = closeShop;
  addEventListener('keydown', e => { if (G.mode !== 'shop' || e.repeat) return; if (e.key === 'Escape') closeShop(); else if ('123'.includes(e.key)) buyItem(e.key - 1); });
}
function drawEvento(ev) {
  const shop = ev.k === 'mercador', s = shop ? EV_ART.shop : ev.open ? EV_ART.ready : EV_ART.shut, z = 2, w = s.width * z, h = s.height * z;
  shadow(ev.x, ev.y, shop ? 66 : 32); if (ev.open) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .3; lit(EV.bau.c, ev.x, ev.y - 22, 60); g.restore(); }
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = ev.t < 6 && Math.floor(ev.t * 5) % 2 ? .45 : 1; g.drawImage(s, ev.x - w / 2, ev.y + 7 - h, w, h); g.restore();
}
/** Círculos de aviso no chão, por cima da noite para nunca sumirem. */
function drawRainMarks() {
  if (!G.ev?.rocks) return; g.save();
  for (const o of G.ev.rocks) { const k = 1 - o.t / o.m; g.fillStyle = '#ff2a1a'; g.globalAlpha = .16; g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.fill(); g.globalAlpha = .3; g.beginPath(); g.arc(o.x, o.y, o.r * k, 0, TAU); g.fill(); g.globalAlpha = .9; g.strokeStyle = '#ffb79a'; g.lineWidth = 2.5; g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.stroke(); }
  g.restore();
}
function drawRainRocks() { if (G.ev?.rocks) for (const o of G.ev.rocks) if (o.t < .55) drawMeteor({ x: o.x, y: o.y, r: o.r, t: o.t, m: .55, el: 'fogo' }); }
/** Tempo restante sobre o evento e, fora da tela, uma seta na borda. */
function drawEventHint() {
  const at = drawBossHint(), ev = G.ev; if (!ev || ev.x === undefined) return; const E = EV[ev.k], dx = ev.x - cam.x, dy = ev.y - 25 - cam.y;
  if (Math.abs(dx) < VW / 2 - 10 && Math.abs(dy) < VH / 2 - 30) {
    const s = ev.k === 'bau' ? ev.open ? 'Abra o baú!' : `Guardas: ${ev.left} · ${Math.ceil(ev.t)} s` : `Mercador · ${Math.ceil(ev.t)} s`;
    g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.5; g.font = '900 14px "Trebuchet MS",sans-serif'; const y = ev.y - (ev.k === 'bau' ? 58 : 112); g.strokeText(s, ev.x, y); g.fillStyle = E.c; g.fillText(s, ev.x, y); return;
  }
  return G.mis ? at : edgeArrow(dx, dy, E.i, E.c, at); // com missão, a seta é só dela
}
const hudEdge = { id: '', t: 0, b: 0 };
/** Onde termina o placar (ou a vida do chefe), em pixels da tela. Guarda por meio segundo: medir a cada quadro custa caro. */
function hudBottom() {
  const id = G.boss ? 'bossbar' : 'top', now = performance.now(); if (id === hudEdge.id && now < hudEdge.t) return hudEdge.b;
  const b = $(id).getBoundingClientRect().bottom; if (!b) return 150; // a barra do chefe só aparece no quadro seguinte
  hudEdge.id = id; hudEdge.t = now + 500; return hudEdge.b = b;
}
/** Seta na borda que aponta para algo fora da tela; "off" é a posição de outra seta, para não ficarem uma sobre a outra. */
function edgeArrow(dx, dy, icon, c, off) {
  const px = S * W / cv.width, low = H < 500 && W > H, mx = VW / 2 - 40, top = VH / 2 - hudBottom() / px - 36, bot = VH / 2 - (low ? 95 : 130) / px, k = Math.min(mx / Math.abs(dx || 1), (dy < 0 ? top : bot) / Math.abs(dy || 1)), a = Math.atan2(dy, dx);
  let x = dx * k, y = dy * k; if (TOUCH && (save.left ? -x : x) > VW / 2 - 130 / px) y = Math.min(y, Math.max(-top, VH / 2 - 225 / px)); // acima dos botões
  if (off && Math.hypot(x - off[0], y - off[1]) < 62) { if (Math.abs(x) > mx - 5) y = off[1] + (off[1] > 0 ? -64 : 64); else x = off[0] + (off[0] > 0 ? -64 : 64); }
  g.save(); g.translate(cam.x + x, cam.y + y); g.fillStyle = '#101833e6'; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.fill(); g.stroke(); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(34, 0); g.lineTo(24, -8); g.lineTo(24, 8); g.fill(); g.restore(); drawIcon(icon, c, cam.x + x, cam.y + y, 28);
  return [x, y];
}
function drawBossHint() {
  const b = G.boss; if (!b || b.hp <= 0) return null; const dx = b.x - cam.x, dy = b.y - 20 - cam.y;
  return Math.abs(dx) < VW / 2 + 15 && Math.abs(dy) < VH / 2 + 15 ? null : edgeArrow(dx, dy, 'caveira', '#ff6a5a');
}
