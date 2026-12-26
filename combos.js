'use strict';
/* Combinações: cada arma tem uma parceira. Com as duas no nível COMBO_LV, a primeira do par ganha um efeito novo.
   Os efeitos ficam onde cada arma ataca (game.js e armas2.js), sempre com combo('id'). */
const COMBO_LV = 4;
const COMBO = {
  fogo: { w: ['tornado', 'meteoro'], n: 'Tornado de Fogo', c: '#ff8a3a', d: 'O tornado pega fogo e deixa quem ele arrasta em chamas.' },
  glacial: { w: ['lanca', 'gelo'], n: 'Lança Glacial', c: '#9be8ff', d: 'A estocada congela a fila e deixa todos lentos.' },
  trovao: { w: ['martelo', 'raio'], n: 'Martelo do Trovão', c: '#8fdcff', d: 'Cada pancada chama raios sobre até 4 inimigos atingidos.' },
  venenosa: { w: ['adagas', 'veneno'], n: 'Adagas Venenosas', c: '#8dff4a', d: 'As adagas envenenam por 4 segundos.' },
  sagrada: { w: ['espada', 'julgamento'], n: 'Lâmina Sagrada', c: '#ffe98a', d: 'O corte vira luz, fere 15% mais e tem o dobro de chance de crítico.' },
  maldita: { w: ['corrente', 'almas'], n: 'Correntes Malditas', c: '#6dffb0', d: 'Quem morre na corrente solta uma caveira que caça outro inimigo.' },
  cacadora: { w: ['arco', 'falcao'], n: 'Flechas Caçadoras', c: '#ffcf5c', d: 'As flechas fazem curva atrás dos inimigos.' },
  prisma: { w: ['torreta', 'laser'], n: 'Torretas de Prisma', c: '#7ff6ff', d: 'As torretas atiram luz, que atravessa mais 2 inimigos e fere 20% mais.' },
  selva: { w: ['serpente', 'espinhos'], n: 'Serpentes da Selva', c: '#9be35a', d: 'As serpentes prendem os inimigos no chão por um instante.' },
  partida: { w: ['shuriken', 'machado'], n: 'Estrela Partida', c: '#e58bff', d: 'Ao voltar, a estrela solta 2 machadinhas.' },
};
const comboOf = id => Object.entries(COMBO).find(([, c]) => c.w.includes(id));
const partnerOf = id => { const w = comboOf(id)[1].w; return w[0] === id ? w[1] : w[0]; };
const combo = id => !!P?.cb?.[id];
const weaponLv = id => P.weapons.find(w => w.id === id)?.lv || 0;
/** Confere os pares quando uma arma sobe de nível. */
function checkCombos() {
  P.cb ??= {};
  for (const id in COMBO) { const c = COMBO[id]; if (P.cb[id] || !c.w.every(w => weaponLv(w) >= COMBO_LV)) continue; P.cb[id] = 1; st.cb[id] = 1; banner(c.n, 'Armas combinadas!'); snd('evolve'); }
}
/** Dica na carta: avisa quando a arma completa ou aproxima uma combinação. */
function comboHint(id, lv) {
  const [k, c] = comboOf(id), o = partnerOf(id), ol = weaponLv(o); if (combo(k) || !ol) return '';
  const t = lv >= COMBO_LV && ol >= COMBO_LV ? `Libera <b>${c.n}</b>!` : `Rumo a <b>${c.n}</b>: ${WEAPONS[id].n} ${Math.min(lv, COMBO_LV)}/${COMBO_LV} e ${WEAPONS[o].n} ${Math.min(ol, COMBO_LV)}/${COMBO_LV}`;
  return `<span class="mix" style="color:${c.c}">${t}</span>`;
}
/** Arma nova sorteada: com alguma preferência pelas parceiras das que o jogador já tem. */
function pickFresh(fresh) { const l = fresh.filter(id => weaponLv(partnerOf(id))); return l.length && Math.random() < .35 ? pick(l) : pick(fresh); }

/* ===== Efeitos ===== */
/** Flecha faz curva até o alvo, sem perder velocidade. */
function huntFn(s, dt) {
  if (!s.tg || s.tg.hp <= 0 || s.hits.has(s.tg)) s.tg = nearest(s.x, s.y, 200, s.hits); if (!s.tg) return;
  const a = Math.atan2(s.vy, s.vx), b = a + clamp(wrapA(Math.atan2(s.tg.y - s.y, s.tg.x - s.x) - a), -2.6 * dt, 2.6 * dt); s.vx = Math.cos(b) * 620; s.vy = Math.sin(b) * 620; s.a = b;
}
function thunderHammer(l, w) { for (const e of l.sort(() => Math.random() - .5).slice(0, 4)) if (e.hp > 0) { bolt(e.x + rand(-30, 30), e.y - 260, e.x, e.y, '#8fdcff'); hit(e, wd(w) * .9, { kb: 0, src: w.id }); } }
/** Chamado quando a estrela começa a voltar. */
function splitStar(s) {
  if (s.src !== 'shuriken' || !combo('partida') || shots.length > 260) return; const a = Math.atan2(P.y - s.y, P.x - s.x);
  for (const q of [-.6, .6]) shoot({ k: 'axe', x: s.x, y: s.y, vx: Math.cos(a + q) * 430, vy: Math.sin(a + q) * 430, a0: a, dmg: s.dmg * .25, pierce: 4, r: 16, life: .9, kb: 60, c: '#ffb37a', src: 'machado' });
}
function cursedSoul(e) {
  if (e.src !== 'corrente' || !combo('maldita') || G.t < (P.soulT || 0)) return; P.soulT = G.t + .5; const w = P.weapons.find(o => o.id === 'corrente'), a = rand(TAU);
  shoot({ k: 'soul', x: e.x, y: e.y - 6, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, dmg: wd(w) * 1.5, pierce: 1, r: 12, life: 2.5, kb: 20, el: 'sombra', c: '#6dffb0', src: 'almas', fn: soulFn });
}

/* ===== Telas ===== */
const pairIcons = c => `<span class="pair">${WEAPONS[c.w[0]].i}<i>+</i>${WEAPONS[c.w[1]].i}</span>`;
function showCombos() {
  $('menu').hidden = true; $('combos').hidden = false; $('comboN').textContent = `${Object.keys(st.cb).length}/${Object.keys(COMBO).length}`;
  $('comboList').innerHTML = Object.entries(COMBO).map(([id, c]) => `<div class="feat${st.cb[id] ? ' ok' : ''}" style="--c:${c.c}">${pairIcons(c)}<div><b>${c.n}</b><small>${WEAPONS[c.w[0]].n} + ${WEAPONS[c.w[1]].n}</small><small>${c.d}</small><small style="color:${st.cb[id] ? c.c : '#8b99c0'}">${st.cb[id] ? 'Já descoberta' : 'Ainda não descoberta'}</small></div></div>`).join('');
}
/** Resumo na pausa: só os pares das armas que o jogador tem. */
function comboHtml() {
  const l = Object.entries(COMBO).filter(([, c]) => c.w.some(weaponLv)); return `<b>Combinações (as duas armas no nível ${COMBO_LV})</b><br>` + l.sort((a, b) => combo(b[0]) - combo(a[0])).map(([id, c]) => combo(id) ? `<span style="color:${c.c}">${c.n}</span> · ativa. ${c.d}` : `${c.n} · ${c.w.map(w => `${WEAPONS[w].n} ${Math.min(weaponLv(w), COMBO_LV)}/${COMBO_LV}`).join(' + ')}`).join('<br>') + '<br><br>';
}
function setupCombos() {
  st.cb ??= {}; $('btnCombo').innerHTML = `${ico('multi', '#ffd347')} Combinações`; $('btnCombo').onclick = showCombos; $('btnComboBack').onclick = () => { $('combos').hidden = true; showMenu(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('combos').hidden) $('btnComboBack').click(); });
}
