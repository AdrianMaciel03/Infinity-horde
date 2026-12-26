'use strict';
/* Equipamentos: baús soltam itens com raridade, que ficam salvos e valem para todos os heróis. */
const BAG_MAX = 24, GEAR_MAX_LV = 10;
const SLOTS = {
  arma: { n: 'Arma', main: 'might', v: [.05, .08, .12, .17], bases: ['Lâmina', 'Relíquia', 'Presa'] },
  armadura: { n: 'Armadura', main: 'hp', v: [14, 24, 36, 52], bases: ['Couraça', 'Malha', 'Peitoral'] },
  anel: { n: 'Anel', main: 'crit', v: [.02, .035, .055, .08], bases: ['Anel', 'Selo', 'Aro'] },
  botas: { n: 'Botas', main: 'spd', v: [.02, .035, .05, .07], bases: ['Botas', 'Grevas', 'Sandálias'] },
};
/** p: mostra em %, u: valor inicial do bônus extra, w: peso no poder do item. */
const ATTR = {
  might: { n: 'dano', p: 1, w: 200, f: (o, v) => o.might += v },
  hp: { n: 'vida máxima', w: .7, f: (o, v) => o.maxHp += v },
  crit: { n: 'chance crítica', p: 1, w: 420, f: (o, v) => o.crit += v },
  spd: { n: 'velocidade', p: 1, w: 420, f: (o, v) => o.spd = Math.min(340, o.spd * (1 + v)) },
  haste: { n: 'velocidade de ataque', p: 1, u: .03, w: 200, f: (o, v) => o.haste += v },
  area: { n: 'área', p: 1, u: .03, w: 200, f: (o, v) => o.area = Math.min(3, o.area + v) },
  critD: { n: 'dano crítico', p: 1, u: .08, w: 75, f: (o, v) => o.critD += v },
  armor: { n: 'armadura', u: 3, w: 2, f: (o, v) => o.armor += v },
  regen: { n: 'vida por segundo', u: .3, w: 20, f: (o, v) => o.regen += v },
  greed: { n: 'moedas', p: 1, u: .08, w: 75, f: (o, v) => o.greed += v },
  wis: { n: 'experiência', p: 1, u: .04, w: 150, f: (o, v) => o.wis += v },
  luck: { n: 'sorte', p: 1, u: .03, w: 200, f: (o, v) => o.luck = Math.min(1.2, o.luck + v) },
  magnet: { n: 'alcance de coleta', p: 1, u: .1, w: 60, f: (o, v) => o.magnet = Math.min(500, o.magnet * (1 + v)) },
};
const LEGEND = {
  arma: { n: 'Presa do Dragão', d: '+20% de dano contra elites e chefes', f: o => o.slay += .2 },
  armadura: { n: 'Couraça da Fênix', d: 'Uma vez por partida, você volta à vida com 40% da vida', f: o => o.phoenix = true },
  anel: { n: 'Anel do Destino', d: 'Começa a partida com 3 trocas de cartas a mais', f: o => o.moreRerolls += 3 },
  botas: { n: 'Botas do Vendaval', d: 'A esquiva recarrega 30% mais rápido', f: o => o.dashMax *= .7 },
};
const SUFFIX = [['Simples'], ['do Caçador', 'da Vigília', 'do Lobo', 'da Fronteira'], ['do Eclipse', 'da Tempestade', 'do Abismo', 'da Aurora']];
const SELL = [10, 30, 90, 260], UPG = [20, 40, 80, 160];

const itemBy = id => save.items.find(i => i.id === id);
const worn = slot => itemBy(save.eq[slot]);
const isWorn = it => save.eq[it.s] === it.id;
const gearVal = (it, v) => v * (1 + (it.lv - 1) * .08);
const gearPower = it => Math.round(it.a.reduce((s, [k, v]) => s + gearVal(it, v) * ATTR[k].w, 0) + (it.r === 3 ? 15 : 0));
const upgCost = it => Math.round(UPG[it.r] * 1.35 ** (it.lv - 1));
const sellValue = it => { let spent = 0; for (let l = 1; l < it.lv; l++) spent += UPG[it.r] * 1.35 ** (l - 1); return Math.round(SELL[it.r] * (1 + it.il * .02) + spent * .5); };
const attrText = (k, v) => `+${ATTR[k].p ? (v * 100).toFixed(1).replace('.0', '').replace('.', ',') + '%' : (k === 'regen' ? v.toFixed(1).replace('.', ',') : Math.round(v))} de ${ATTR[k].n}`;

function rollGearRarity(boss) {
  const r = Math.random(), n = Math.min(G.round, 50), l = P.luck * .1, leg = boss ? .03 + n * .003 + l : .01 + l * .3, ep = boss ? .15 + n * .006 + l : .08, ra = .45;
  const got = r < leg ? 3 : r < leg + ep ? 2 : r < leg + ep + ra ? 1 : 0;
  return boss ? Math.max(got, G.round >= 20 ? 2 : G.round >= 10 ? 1 : 0) : got;
}
function makeItem(r, il) {
  const s = pick(Object.keys(SLOTS)), S = SLOTS[s], k = 1 + Math.min(il, 50) * .012;
  const pool = Object.keys(ATTR).filter(a => ATTR[a].u), a = [[S.main, S.v[r] * k * rand(.9, 1.1)]];
  for (let i = 0; i < Math.min(r, 2); i++) { const e = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; a.push([e, ATTR[e].u * [1, 1, 1.4, 1.9][r] * k * rand(.9, 1.1)]); }
  save.nid = (save.nid || 0) + 1;
  return { id: save.nid, s, r, il, lv: 1, a, isNew: true, n: r === 3 ? LEGEND[s].n : pick(S.bases) + ' ' + pick(SUFFIX[r]) };
}
/** Guarda o item. Com a mochila cheia, o mais fraco que não está em uso vira moedas. */
function gainItem(it) {
  save.items.push(it); let sold = null;
  const bag = save.items.filter(i => !isWorn(i));
  if (bag.length > BAG_MAX) { sold = bag.reduce((a, b) => a.r - b.r || gearPower(a) - gearPower(b) ? (a.r < b.r || a.r === b.r && gearPower(a) < gearPower(b) ? a : b) : a); removeItem(sold); save.coins += sellValue(sold); }
  store(); return sold;
}
const removeItem = it => { save.items = save.items.filter(i => i !== it); };
function openChest(boss) {
  const it = makeItem(boss === 2 ? 3 : rollGearRarity(boss), G.round), sold = gainItem(it), R = RAR[it.r];
  G.found.push(it); snd('evolve'); fx.push({ k: 'ring', r: 90, t: .45, m: .45, c: R.c });
  const e = $('loot'); e.style.setProperty('--c', R.c);
  e.innerHTML = `${ico('g_' + it.s, R.c)}<div><small>${R.n}</small><b>${it.n}</b><span>${attrText(...it.a[0])}${sold ? ` · mochila cheia: ${sold.n} virou ${sellValue(sold)} moedas` : ''}</span></div>`;
  e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
}
function applyGear(o) {
  for (const s in SLOTS) { const it = worn(s); if (!it) continue; for (const [k, v] of it.a) ATTR[k].f(o, gearVal(it, v)); if (it.r === 3) LEGEND[s].f(o); }
}
function phoenix() {
  P.phoenix = false; P.hp = P.maxHp * .4; P.inv = 2.5; foeShots = []; snd('heal'); snd('boom');
  fx.push({ k: 'ring', r: 260, t: .6, m: .6, c: '#ff9d2e' }); explosionVfx(P.x, P.y, 70, 'fogo', '#ff9d2e'); banner('Fênix!', 'Você voltou à vida');
  for (const e of near(P.x, P.y, 260)) if (!e.boss) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.kx += Math.cos(a) * 520; e.ky += Math.sin(a) * 520; }
}
function drawChest(o, y) {
  const c = o.v ? '#ffb62e' : '#c98d4a';
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .28 + .1 * Math.sin(G.t * 5); lit(c, o.x, y, 46); g.fillStyle = c; g.fillRect(o.x - 7, y - 110, 14, 110); g.restore();
  drawIcon('bau', c, o.x, y, 40);
}

/* ===== Tela de equipamentos ===== */
let gearSel = null, askSell = null;
const gearIcon = it => ico('g_' + it.s, RAR[it.r].c);
function gearButton(it, slot) {
  const b = document.createElement('button'); b.className = 'gitem' + (it && gearSel === it.id ? ' on' : '');
  b.style.setProperty('--c', it ? RAR[it.r].c : '#3a4a75');
  const better = it && !isWorn(it) && gearPower(it) > (worn(it.s) ? gearPower(worn(it.s)) : 0);
  b.innerHTML = it ? `${gearIcon(it)}${it.lv > 1 ? `<i>+${it.lv - 1}</i>` : ''}${better ? '<em>▲</em>' : ''}${it.isNew ? '<u></u>' : ''}` : ico('g_' + slot, '#4d5f90');
  b.setAttribute('aria-label', it ? `${it.n}, ${RAR[it.r].n}${isWorn(it) ? ', equipado' : ''}` : SLOTS[slot].n + ', vazio');
  if (it) { b.dataset.id = it.id; b.onclick = () => { gearSel = it.id; it.isNew = false; askSell = null; store(); showGear(); }; } else b.disabled = true;
  return b;
}
const itemLines = it => it.a.map(([k, v]) => attrText(k, gearVal(it, v))).join('<br>') + (it.r === 3 ? `<br><b class="leg">${LEGEND[it.s].d}</b>` : '');
function showGear() {
  $('menu').hidden = true; $('gear').hidden = false;
  $('gbank').innerHTML = ico('moeda', '#ffd347') + ' ' + fmt(save.coins);
  $('gworn').replaceChildren(...Object.keys(SLOTS).map(s => { const d = document.createElement('div'), it = worn(s); d.append(gearButton(it, s)); d.insertAdjacentHTML('beforeend', `<small>${SLOTS[s].n}</small>`); return d; }));
  const bag = save.items.filter(i => !isWorn(i)).sort((a, b) => b.r - a.r || gearPower(b) - gearPower(a));
  $('gcount').textContent = `Mochila ${bag.length}/${BAG_MAX}`;
  $('gbag').replaceChildren(...bag.map(i => gearButton(i)));
  if (!bag.length) $('gbag').innerHTML = `<p class="help">${save.items.length ? 'Nada guardado. Todos os seus itens estão em uso.' : 'Você ainda não tem equipamentos.<br>O primeiro chefe, no round 5, sempre solta um. Depois eles ficam raros: procure os tesouros lendários.'}</p>`;
  const common = bag.filter(i => i.r === 0), total = common.reduce((s, i) => s + sellValue(i), 0);
  $('btnSellAll').hidden = !common.length; $('btnSellAll').innerHTML = askSell === 'all' ? `Confirmar: vender ${common.length} por ${fmt(total)}` : `Vender comuns ${ico('moeda', '#ffd347')} ${fmt(total)}`;
  $('btnSellAll').onclick = () => { if (askSell !== 'all') askSell = 'all'; else { for (const i of common) removeItem(i); save.coins += total; askSell = null; snd('buy'); store(); } showGear(); };
  gearDetail(itemBy(gearSel));
}
function gearDetail(it) {
  const box = $('gdetail'); box.hidden = !save.items.length; if (!save.items.length) return;
  if (!it) { box.innerHTML = '<p>Toque em um item para ver os bônus.</p>'; return; }
  const cur = worn(it.s), on = isWorn(it), max = it.lv >= GEAR_MAX_LV, cost = upgCost(it);
  box.style.setProperty('--c', RAR[it.r].c);
  box.innerHTML = `<div class="gcmp"><div><b class="nm">${gearIcon(it)} ${it.n}${it.lv > 1 ? ' +' + (it.lv - 1) : ''}</b><small>${RAR[it.r].n} · ${SLOTS[it.s].n} · poder ${gearPower(it)}</small><p>${itemLines(it)}</p></div>`
    + (cur && !on ? `<div class="cur"><b>Em uso: ${cur.n}${cur.lv > 1 ? ' +' + (cur.lv - 1) : ''}</b><small>${RAR[cur.r].n} · poder ${gearPower(cur)}</small><p>${itemLines(cur)}</p></div>` : '') + '</div><div class="gact"></div>';
  const act = (html, fn, cls = '', off) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.disabled = !!off; b.dataset.snd = 1; b.onclick = fn; box.lastChild.append(b); };
  act(on ? 'Tirar' : 'Equipar', () => { if (on) delete save.eq[it.s]; else save.eq[it.s] = it.id; snd('pick'); done(); }, 'go');
  act(max ? 'Nível máximo' : `Melhorar ${ico('moeda', '#ffd347')} ${fmt(cost)}`, () => { save.coins -= cost; it.lv++; snd('evolve'); done(); }, '', max || save.coins < cost);
  if (!on) act(askSell === it.id ? 'Confirmar venda' : `Vender ${ico('moeda', '#ffd347')} ${fmt(sellValue(it))}`, () => { if (it.r > 0 && askSell !== it.id) { askSell = it.id; return showGear(); } save.coins += sellValue(it); removeItem(it); gearSel = null; snd('buy'); done(); });
}
const done = () => { askSell = null; store(); showGear(); };
function gearBadge() {
  const n = save.items.filter(i => i.isNew).length;
  $('btnGear').innerHTML = `${ico('mochila', '#ffb62e')} Equipamentos${n ? ` <b class="badge">${n} ${n > 1 ? 'novos' : 'novo'}</b>` : ''}`;
}
function setupGear() {
  $('btnGear').onclick = showGear;
  $('btnGearBack').onclick = () => { $('gear').hidden = true; for (const i of save.items) i.isNew = false; store(); showMenu(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('gear').hidden) $('btnGearBack').click(); });
}
